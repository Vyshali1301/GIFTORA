import { describe, expect, it } from 'vitest';
import { processParticipantWithdrawal } from '../utils/dropoutEngine';
import { verifySecretSantaMatching } from '../utils/matchingEngine';
import type { ExclusionRule, Participant } from '../types/giftora';

const baseParticipants: Pick<Participant, 'id' | 'name' | 'status'>[] = [
  { id: 'a', name: 'Alice', status: 'joined' },
  { id: 'b', name: 'Bob', status: 'joined' },
  { id: 'c', name: 'Clara', status: 'joined' },
  { id: 'd', name: 'David', status: 'joined' },
  { id: 'e', name: 'Elena', status: 'joined' },
];

describe('Safe Late Participant Dropout Engine', () => {
  it('Scenario A: marks participant withdrawn before matching with zero assignments', () => {
    const res = processParticipantWithdrawal({
      eventId: 'ev-1',
      participants: baseParticipants,
      exclusions: [],
      matchingStatus: 'not-run',
      currentAssignments: {},
      revealedGiverIds: [],
      withdrawnParticipantId: 'c',
      currentVersion: 1,
      expectedVersion: 1,
      idempotencyKey: 'idem-a-1',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.scenario).toBe('before-matching');
    expect(res.strategy).toBe('removed-before-matching');
    expect(res.newVersion).toBe(2);
    expect(res.nextAssignments).toEqual({});
    expect(res.notifications).toHaveLength(0);
    expect(res.auditRecord.withdrawnParticipantId).toBe('c');
  });

  it('Scenario B: rematches all remaining active participants before any reveal', () => {
    const exclusions: ExclusionRule[] = [
      { id: 'ex1', giverId: 'a', receiverId: 'b', bidirectional: true },
    ];
    const currentAssignments: Record<string, string> = {
      a: 'c',
      c: 'b',
      b: 'd',
      d: 'e',
      e: 'a',
    };

    const res = processParticipantWithdrawal({
      eventId: 'ev-2',
      participants: baseParticipants,
      exclusions,
      matchingStatus: 'matched',
      currentAssignments,
      revealedGiverIds: [],
      withdrawnParticipantId: 'c',
      currentVersion: 2,
      expectedVersion: 2,
      idempotencyKey: 'idem-b-1',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.scenario).toBe('after-matching-no-reveals');
    expect(res.strategy).toBe('full-rematch-unrevealed');
    const remaining = baseParticipants.filter((p) => p.id !== 'c');
    const activeEx = exclusions.filter(
      (r) => r.giverId !== 'c' && r.receiverId !== 'c'
    );
    expect(verifySecretSantaMatching(remaining, res.nextAssignments, activeEx)).toBe(true);
    expect(res.nextAssignments['c']).toBeUndefined();
    expect(Object.values(res.nextAssignments)).not.toContain('c');
  });

  it('Scenario C1: preserves all revealed assignments via minimal splice when valid', () => {
    // Cycle: a -> b -> c -> d -> e -> a. Remove c. Splice b -> d.
    const currentAssignments: Record<string, string> = {
      a: 'b',
      b: 'c',
      c: 'd',
      d: 'e',
      e: 'a',
    };

    const res = processParticipantWithdrawal({
      eventId: 'ev-3',
      participants: baseParticipants,
      exclusions: [],
      matchingStatus: 'matched',
      currentAssignments,
      revealedGiverIds: ['a', 'd', 'e'],
      withdrawnParticipantId: 'c',
      currentVersion: 3,
      expectedVersion: 3,
      idempotencyKey: 'idem-c1',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.scenario).toBe('after-matching-partial-reveal');
    expect(res.strategy).toBe('minimal-splice');
    expect(res.affectedParticipantIds).toEqual(['b']);
    expect(res.preservedRevealCount).toBe(3);
    // All revealed assignments untouched!
    expect(res.nextAssignments['a']).toBe('b');
    expect(res.nextAssignments['d']).toBe('e');
    expect(res.nextAssignments['e']).toBe('a');
    expect(res.nextAssignments['b']).toBe('d');
    const remaining = baseParticipants.filter((p) => p.id !== 'c');
    expect(verifySecretSantaMatching(remaining, res.nextAssignments, [])).toBe(true);
  });

  it('Scenario C2: uses constrained exact re-solve when direct splice is blocked by exclusion', () => {
    // Cycle: a -> b -> c -> d -> e -> a. Remove c.
    // Block b -> d so direct splice fails, but a and e are unrevealed and can swap!
    const currentAssignments: Record<string, string> = {
      a: 'b',
      b: 'c',
      c: 'd',
      d: 'e',
      e: 'a',
    };
    const exclusions: ExclusionRule[] = [
      { id: 'ex-block-splice', giverId: 'b', receiverId: 'd', bidirectional: false },
    ];

    const res = processParticipantWithdrawal({
      eventId: 'ev-4',
      participants: baseParticipants,
      exclusions,
      matchingStatus: 'matched',
      currentAssignments,
      revealedGiverIds: ['d'], // d -> e MUST stay preserved
      withdrawnParticipantId: 'c',
      currentVersion: 4,
      expectedVersion: 4,
      idempotencyKey: 'idem-c2',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.scenario).toBe('after-matching-partial-reveal');
    expect(res.strategy).toBe('constrained-resolve-preserved-revealed');
    expect(res.nextAssignments['d']).toBe('e');
    expect(res.preservedRevealCount).toBe(1);
    const remaining = baseParticipants.filter((p) => p.id !== 'c');
    expect(verifySecretSantaMatching(remaining, res.nextAssignments, exclusions)).toBe(true);
  });

  it('Scenario C3: refuses to silently overwrite revealed assignments when preservation is impossible', () => {
    // 3 remaining participants: a, b, d. c withdraws.
    // Revealed: a -> b and d -> a. Only b -> d is left.
    // Add exclusion b -> d so preserving both revealed edges is mathematically impossible.
    const four = baseParticipants.slice(0, 4); // a, b, c, d
    const currentAssignments: Record<string, string> = {
      a: 'b',
      b: 'c',
      c: 'd',
      d: 'a',
    };
    const exclusions: ExclusionRule[] = [
      { id: 'ex-imp', giverId: 'b', receiverId: 'd', bidirectional: false },
    ];

    const res = processParticipantWithdrawal({
      eventId: 'ev-5',
      participants: four,
      exclusions,
      matchingStatus: 'matched',
      currentAssignments,
      revealedGiverIds: ['a', 'd'],
      withdrawnParticipantId: 'c',
      currentVersion: 5,
      expectedVersion: 5,
      idempotencyKey: 'idem-c3',
      policy: 'preserve-revealed',
    });

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.reason).toBe('revealed-constraints-unsatisfiable');
    expect(res.requiresOrganizerAction).toBe(true);
  });

  it('Scenario C4: explicit controlled-rematch policy resolves impossible preservation', () => {
    const four = baseParticipants.slice(0, 4); // a, b, c, d
    const currentAssignments: Record<string, string> = {
      a: 'b',
      b: 'c',
      c: 'd',
      d: 'a',
    };
    const exclusions: ExclusionRule[] = [
      { id: 'ex-imp', giverId: 'b', receiverId: 'd', bidirectional: false },
    ];

    const res = processParticipantWithdrawal({
      eventId: 'ev-6',
      participants: four,
      exclusions,
      matchingStatus: 'matched',
      currentAssignments,
      revealedGiverIds: ['a', 'd'],
      withdrawnParticipantId: 'c',
      currentVersion: 5,
      expectedVersion: 5,
      idempotencyKey: 'idem-c4',
      policy: 'controlled-rematch',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.strategy).toBe('controlled-rematch');
    const remaining = four.filter((p) => p.id !== 'c');
    expect(verifySecretSantaMatching(remaining, res.nextAssignments, exclusions)).toBe(true);
    expect(res.notifications.length).toBeGreaterThan(0);
  });

  it('rejects withdrawal when fewer than 2 active participants would remain', () => {
    const two = baseParticipants.slice(0, 2);
    const res = processParticipantWithdrawal({
      eventId: 'ev-7',
      participants: two,
      exclusions: [],
      matchingStatus: 'matched',
      currentAssignments: { a: 'b', b: 'a' },
      revealedGiverIds: [],
      withdrawnParticipantId: 'b',
      currentVersion: 1,
      expectedVersion: 1,
      idempotencyKey: 'idem-min',
    });

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.reason).toBe('insufficient-participants');
    expect(res.requiresOrganizerAction).toBe(true);
  });

  it('handles duplicate idempotency keys safely without re-mutating', () => {
    const res = processParticipantWithdrawal({
      eventId: 'ev-8',
      participants: baseParticipants,
      exclusions: [],
      matchingStatus: 'matched',
      currentAssignments: { a: 'b', b: 'c', c: 'd', d: 'e', e: 'a' },
      revealedGiverIds: [],
      withdrawnParticipantId: 'c',
      currentVersion: 3,
      expectedVersion: 3,
      idempotencyKey: 'already-used-key',
      processedIdempotencyKeys: ['already-used-key'],
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.idempotentReplay).toBe(true);
    expect(res.newVersion).toBe(3);
    expect(res.notifications).toHaveLength(0);
  });

  it('rejects concurrent requests when expectedVersion mismatches', () => {
    const res = processParticipantWithdrawal({
      eventId: 'ev-9',
      participants: baseParticipants,
      exclusions: [],
      matchingStatus: 'matched',
      currentAssignments: { a: 'b', b: 'c', c: 'd', d: 'e', e: 'a' },
      revealedGiverIds: [],
      withdrawnParticipantId: 'c',
      currentVersion: 4,
      expectedVersion: 3,
      idempotencyKey: 'idem-stale',
    });

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.reason).toBe('version-conflict');
  });

  it('rejects withdrawing a participant who is already withdrawn', () => {
    const withWithdrawn = baseParticipants.map((p) =>
      p.id === 'c' ? { ...p, status: 'withdrawn' as const } : p
    );
    const res = processParticipantWithdrawal({
      eventId: 'ev-10',
      participants: withWithdrawn,
      exclusions: [],
      matchingStatus: 'not-run',
      currentAssignments: {},
      revealedGiverIds: [],
      withdrawnParticipantId: 'c',
      currentVersion: 2,
      expectedVersion: 2,
      idempotencyKey: 'idem-dup',
    });

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.reason).toBe('already-withdrawn');
  });

  it('never leaks private giver->receiver assignments in audit records or notifications', () => {
    const res = processParticipantWithdrawal({
      eventId: 'ev-11',
      participants: baseParticipants,
      exclusions: [],
      matchingStatus: 'matched',
      currentAssignments: { a: 'b', b: 'c', c: 'd', d: 'e', e: 'a' },
      revealedGiverIds: ['a', 'd', 'e'],
      withdrawnParticipantId: 'c',
      currentVersion: 1,
      expectedVersion: 1,
      idempotencyKey: 'idem-privacy',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const serializedAudit = JSON.stringify(res.auditRecord);
    const serializedNotifs = JSON.stringify(res.notifications);
    expect(serializedAudit).not.toContain('David');
    expect(serializedNotifs).not.toContain('David');
    expect(serializedNotifs).not.toContain('Alice');
    expect(serializedNotifs).not.toContain('Elena');
  });

  it('handles 2-cycle withdrawal (a <-> c) without self-assignment', () => {
    // Disjoint cycles: (a <-> c) and (b -> d -> e -> b). Removing c MUST NOT produce a -> a!
    const currentAssignments: Record<string, string> = {
      a: 'c',
      c: 'a',
      b: 'd',
      d: 'e',
      e: 'b',
    };

    const res = processParticipantWithdrawal({
      eventId: 'ev-12',
      participants: baseParticipants,
      exclusions: [],
      matchingStatus: 'matched',
      currentAssignments,
      revealedGiverIds: ['b', 'd'], // b->d and d->e should remain preserved if possible
      withdrawnParticipantId: 'c',
      currentVersion: 1,
      expectedVersion: 1,
      idempotencyKey: 'idem-2cycle',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.strategy).toBe('constrained-resolve-preserved-revealed');
    expect(res.nextAssignments['a']).not.toBe('a');
    expect(res.nextAssignments['c']).toBeUndefined();
    const remaining = baseParticipants.filter((p) => p.id !== 'c');
    expect(verifySecretSantaMatching(remaining, res.nextAssignments, [])).toBe(true);
    // Revealed edges b->d and d->e preserved!
    expect(res.nextAssignments['b']).toBe('d');
    expect(res.nextAssignments['d']).toBe('e');
  });

  it('deduplicates revealedGiverIds and excludes withdrawn giver from preservedRevealCount', () => {
    const currentAssignments: Record<string, string> = {
      a: 'b',
      b: 'c',
      c: 'd',
      d: 'e',
      e: 'a',
    };

    const res = processParticipantWithdrawal({
      eventId: 'ev-13',
      participants: baseParticipants,
      exclusions: [],
      matchingStatus: 'matched',
      currentAssignments,
      revealedGiverIds: ['a', 'a', 'c', 'd', 'd'], // duplicate 'a','d' + withdrawn 'c'
      withdrawnParticipantId: 'c',
      currentVersion: 1,
      expectedVersion: 1,
      idempotencyKey: 'idem-dedup',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.preservedRevealCount).toBe(2); // strictly 'a' and 'd'
  });

  it('supports sequential late withdrawals while preserving valid invariants', () => {
    const initial: Record<string, string> = {
      a: 'b',
      b: 'c',
      c: 'd',
      d: 'e',
      e: 'a',
    };
    const exclusions: ExclusionRule[] = [
      { id: 'ex-mut', giverId: 'a', receiverId: 'e', bidirectional: true },
    ];

    const first = processParticipantWithdrawal({
      eventId: 'ev-14',
      participants: baseParticipants,
      exclusions,
      matchingStatus: 'matched',
      currentAssignments: initial,
      revealedGiverIds: ['a'],
      withdrawnParticipantId: 'c',
      currentVersion: 1,
      expectedVersion: 1,
      idempotencyKey: 'idem-seq-1',
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const afterFirst = baseParticipants.map((p) =>
      p.id === 'c' ? { ...p, status: 'withdrawn' as const } : p
    );

    const second = processParticipantWithdrawal({
      eventId: 'ev-14',
      participants: afterFirst,
      exclusions,
      matchingStatus: 'matched',
      currentAssignments: first.nextAssignments,
      revealedGiverIds: ['a'],
      withdrawnParticipantId: 'e',
      currentVersion: first.newVersion,
      expectedVersion: first.newVersion,
      idempotencyKey: 'idem-seq-2',
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;

    const remaining = afterFirst.filter((p) => p.id !== 'e' && p.status !== 'withdrawn');
    expect(remaining.map((p) => p.id)).toEqual(['a', 'b', 'd']);
    expect(second.nextAssignments['a']).toBe('b');
    expect(verifySecretSantaMatching(remaining, second.nextAssignments, [])).toBe(true);
  });
});
