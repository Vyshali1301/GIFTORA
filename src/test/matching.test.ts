import {
  generateSecretSantaMatching,
  verifySecretSantaMatching,
} from '../utils/matchingEngine';
import type { ExclusionRule } from '../types/giftora';

const makeGroup = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    id: `p-${i + 1}`,
    name: `Guest ${i + 1}`,
  }));

describe('Secret Santa Matching Engine', () => {
  it('rejects fewer than 2 participants', () => {
    expect(generateSecretSantaMatching([])).toMatchObject({
      ok: false,
      reason: 'insufficient-participants',
    });
    expect(generateSecretSantaMatching(makeGroup(1))).toMatchObject({
      ok: false,
      reason: 'insufficient-participants',
    });
  });

  it('rejects duplicate participant IDs', () => {
    const res = generateSecretSantaMatching([
      { id: 'p-1', name: 'Clara' },
      { id: 'p-1', name: 'Clara Duplicate' },
      { id: 'p-2', name: 'Julian' },
    ]);
    expect(res).toMatchObject({ ok: false, reason: 'duplicate-participants' });
  });

  it('creates a valid bijection with zero self-assignments for 2, 3, 5, and 10 participants', () => {
    for (const size of [2, 3, 5, 10]) {
      const group = makeGroup(size);
      const res = generateSecretSantaMatching(group);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(verifySecretSantaMatching(group, res.assignments)).toBe(true);
      }
    }
  });

  it('respects mutual (bidirectional) exclusions across many randomized runs', () => {
    const group = makeGroup(5);
    const exclusions: ExclusionRule[] = [
      { id: 'e1', giverId: 'p-1', receiverId: 'p-2', bidirectional: true },
      { id: 'e2', giverId: 'p-3', receiverId: 'p-4', bidirectional: true },
    ];

    for (let run = 0; run < 20; run++) {
      const res = generateSecretSantaMatching(group, exclusions);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(verifySecretSantaMatching(group, res.assignments, exclusions)).toBe(true);
        expect(res.assignments['p-1']).not.toBe('p-2');
        expect(res.assignments['p-2']).not.toBe('p-1');
        expect(res.assignments['p-3']).not.toBe('p-4');
        expect(res.assignments['p-4']).not.toBe('p-3');
      }
    }
  });

  it('respects one-way (directed) exclusions while allowing the reverse pair', () => {
    const group = makeGroup(3);
    const exclusions: ExclusionRule[] = [
      { id: 'd1', giverId: 'p-1', receiverId: 'p-2', bidirectional: false },
    ];

    const res = generateSecretSantaMatching(group, exclusions);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(verifySecretSantaMatching(group, res.assignments, exclusions)).toBe(true);
      // With 3 participants and p-1 -> p-2 blocked, p-1 MUST give to p-3, p-3 to p-2, p-2 to p-1
      expect(res.assignments['p-1']).toBe('p-3');
      expect(res.assignments['p-3']).toBe('p-2');
      expect(res.assignments['p-2']).toBe('p-1');
    }
  });

  it('detects when a participant has no valid receiver', () => {
    const group = makeGroup(3);
    const exclusions: ExclusionRule[] = [
      { id: 'x1', giverId: 'p-1', receiverId: 'p-2', bidirectional: false },
      { id: 'x2', giverId: 'p-1', receiverId: 'p-3', bidirectional: false },
    ];

    const res = generateSecretSantaMatching(group, exclusions);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe('no-valid-receiver');
      expect(res.error).toContain('Guest 1');
    }
  });

  it('detects when nobody is allowed to give to a participant', () => {
    const group = makeGroup(3);
    const exclusions: ExclusionRule[] = [
      { id: 'r1', giverId: 'p-1', receiverId: 'p-3', bidirectional: false },
      { id: 'r2', giverId: 'p-2', receiverId: 'p-3', bidirectional: false },
    ];

    const res = generateSecretSantaMatching(group, exclusions);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe('no-valid-receiver');
      expect(res.error).toContain('Guest 3');
    }
  });

  it('detects globally unsatisfiable mutual exclusion graphs', () => {
    const group = makeGroup(4);
    // p-1 can only give to p-2; p-3 and p-4 are both blocked from each other AND from p-1/p-2 -> impossible
    const exclusions: ExclusionRule[] = [
      { id: 'u1', giverId: 'p-1', receiverId: 'p-3', bidirectional: true },
      { id: 'u2', giverId: 'p-1', receiverId: 'p-4', bidirectional: true },
      { id: 'u3', giverId: 'p-2', receiverId: 'p-3', bidirectional: true },
      { id: 'u4', giverId: 'p-2', receiverId: 'p-4', bidirectional: true },
      { id: 'u5', giverId: 'p-3', receiverId: 'p-4', bidirectional: true },
    ];

    const res = generateSecretSantaMatching(group, exclusions);
    expect(res.ok).toBe(false);
  });

  it('verifier rejects self-assignment and duplicate recipients', () => {
    const group = makeGroup(3);
    expect(
      verifySecretSantaMatching(group, {
        'p-1': 'p-1',
        'p-2': 'p-3',
        'p-3': 'p-2',
      })
    ).toBe(false);

    expect(
      verifySecretSantaMatching(group, {
        'p-1': 'p-2',
        'p-2': 'p-2',
        'p-3': 'p-1',
      })
    ).toBe(false);
  });
});
