import type {
  ExclusionRule,
  Participant,
  ParticipantNotification,
  WithdrawalAuditRecord,
  WithdrawalPolicy,
  WithdrawalScenario,
} from '../types/giftora';
import {
  generateSecretSantaMatching,
  verifySecretSantaMatching,
} from './matchingEngine';

export interface WithdrawalInput {
  eventId: string;
  participants: Pick<Participant, 'id' | 'name' | 'status'>[];
  exclusions: ExclusionRule[];
  matchingStatus: 'not-run' | 'matched';
  currentAssignments: Record<string, string>;
  /** Participant IDs who have already viewed their own assignment. */
  revealedGiverIds: string[];
  withdrawnParticipantId: string;
  currentVersion: number;
  expectedVersion?: number;
  idempotencyKey: string;
  processedIdempotencyKeys?: string[];
  policy?: WithdrawalPolicy;
  randomFn?: () => number;
  nowIso?: string;
}

export type WithdrawalFailureReason =
  | 'participant-not-found'
  | 'already-withdrawn'
  | 'version-conflict'
  | 'insufficient-participants'
  | 'revealed-constraints-unsatisfiable'
  | 'unsatisfiable-constraints';

export interface WithdrawalSuccess {
  ok: true;
  idempotentReplay: boolean;
  scenario: WithdrawalScenario;
  strategy: WithdrawalAuditRecord['strategy'];
  newVersion: number;
  nextAssignments: Record<string, string>;
  /** Participant IDs whose assigned recipient changed (or who need notice). */
  affectedParticipantIds: string[];
  /** Number of previously revealed assignments preserved untouched. */
  preservedRevealCount: number;
  /** Privacy-safe audit entry (contains ZERO giver -> receiver mappings). */
  auditRecord: WithdrawalAuditRecord;
  /** Privacy-safe notifications (contain ZERO unrelated private assignments). */
  notifications: ParticipantNotification[];
  message: string;
}

export interface WithdrawalFailure {
  ok: false;
  reason: WithdrawalFailureReason;
  requiresOrganizerAction: boolean;
  error: string;
  scenario?: WithdrawalScenario;
  auditRecord?: WithdrawalAuditRecord;
}

export type WithdrawalResult = WithdrawalSuccess | WithdrawalFailure;

function isForbiddenEdge(
  giverId: string,
  receiverId: string,
  exclusions: ExclusionRule[]
): boolean {
  if (giverId === receiverId) return true;
  for (const rule of exclusions) {
    if (rule.giverId === giverId && rule.receiverId === receiverId) return true;
    if (
      rule.bidirectional &&
      rule.giverId === receiverId &&
      rule.receiverId === giverId
    ) {
      return true;
    }
  }
  return false;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Constrained MRV backtracking solver that locks every pinned assignment
 * (already revealed givers) and searches for a valid completion over the
 * remaining active participants while preferring previous valid edges to
 * minimize churn.
 */
function solveWithPinnedAssignments(
  activeParticipants: Pick<Participant, 'id' | 'name'>[],
  exclusions: ExclusionRule[],
  pinnedAssignments: Record<string, string>,
  preferredAssignments: Record<string, string>,
  randomFn: () => number
): Record<string, string> | null {
  const activeIds = new Set(activeParticipants.map((p) => p.id));
  const usedReceivers = new Set<string>();
  const result: Record<string, string> = {};

  // Validate and place all pinned edges first
  for (const [giverId, receiverId] of Object.entries(pinnedAssignments)) {
    if (!activeIds.has(giverId) || !activeIds.has(receiverId)) return null;
    if (isForbiddenEdge(giverId, receiverId, exclusions)) return null;
    if (usedReceivers.has(receiverId)) return null;
    result[giverId] = receiverId;
    usedReceivers.add(receiverId);
  }

  const remainingGivers = activeParticipants
    .map((p) => p.id)
    .filter((id) => !(id in result));

  const candidates = new Map<string, string[]>();
  for (const giverId of remainingGivers) {
    const allowed = activeParticipants
      .map((p) => p.id)
      .filter(
        (rid) => !usedReceivers.has(rid) && !isForbiddenEdge(giverId, rid, exclusions)
      );

    if (allowed.length === 0) return null;

    // Prefer keeping the previous valid assignment first to minimize disruption
    const preferred = preferredAssignments[giverId];
    const rest = allowed.filter((rid) => rid !== preferred);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(randomFn() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    candidates.set(
      giverId,
      preferred && allowed.includes(preferred) ? [preferred, ...rest] : rest
    );
  }

  // MRV ordering
  const orderedGivers = [...remainingGivers].sort(
    (a, b) => (candidates.get(a)?.length ?? 0) - (candidates.get(b)?.length ?? 0)
  );

  function backtrack(index: number): boolean {
    if (index === orderedGivers.length) return true;

    const giverId = orderedGivers[index];
    const options = candidates.get(giverId) ?? [];

    for (const receiverId of options) {
      if (usedReceivers.has(receiverId)) continue;

      result[giverId] = receiverId;
      usedReceivers.add(receiverId);

      // Forward check
      let viable = true;
      for (let j = index + 1; j < orderedGivers.length; j++) {
        const nextGiver = orderedGivers[j];
        const nextOptions = candidates.get(nextGiver) ?? [];
        if (!nextOptions.some((opt) => !usedReceivers.has(opt))) {
          viable = false;
          break;
        }
      }

      if (viable && backtrack(index + 1)) {
        return true;
      }

      delete result[giverId];
      usedReceivers.delete(receiverId);
    }

    return false;
  }

  if (!backtrack(0)) return null;
  return result;
}

function buildNotifications(
  eventId: string,
  affectedIds: string[],
  scenario: WithdrawalScenario,
  strategy: WithdrawalAuditRecord['strategy'],
  nowIso: string
): ParticipantNotification[] {
  return affectedIds.map((pid) => {
    let title = 'Gift Exchange Updated';
    let message =
      'A participant withdrew from the circle. Please check your private reveal card for your updated Secret Santa status.';
    let severity: ParticipantNotification['severity'] = 'info';

    if (strategy === 'minimal-splice' || strategy === 'constrained-resolve-preserved-revealed') {
      title = 'Your Secret Santa Assignment Was Safely Updated';
      message =
        'Because another participant withdrew, your assigned recipient has been updated automatically while keeping all other revealed assignments intact.';
      severity = 'action-required';
    } else if (strategy === 'controlled-rematch') {
      title = 'Organizer Ran a Controlled Rematch';
      message =
        'Due to a late withdrawal where existing reveals could not be preserved, the organizer re-ran the match. Please open your reveal card to view your current recipient.';
      severity = 'warning';
    } else if (scenario === 'after-matching-no-reveals') {
      title = 'Circle Rematched Before Reveals';
      message =
        'A participant withdrew before any assignments were revealed, so the circle was securely rematched with all remaining active members.';
      severity = 'info';
    }

    return {
      id: makeId('notif'),
      eventId,
      recipientParticipantId: pid,
      title,
      message,
      severity,
      createdAt: nowIso,
      read: false,
    };
  });
}

/**
 * Pure, atomic, privacy-safe late participant withdrawal & reassignment engine.
 * Designed to run identically on AWS Lambda (with DynamoDB transactions) and in
 * the local browser fallback store.
 */
export function processParticipantWithdrawal(input: WithdrawalInput): WithdrawalResult {
  const {
    eventId,
    participants,
    exclusions,
    matchingStatus,
    currentAssignments,
    revealedGiverIds,
    withdrawnParticipantId,
    currentVersion,
    expectedVersion,
    idempotencyKey,
    processedIdempotencyKeys = [],
    policy = 'preserve-revealed',
    randomFn = Math.random,
    nowIso = new Date().toISOString(),
  } = input;

  // Deduplicate revealed giver IDs so preservedRevealCount is never inflated
  const uniqueRevealedGiverIds = Array.from(new Set(revealedGiverIds));

  // 1. Idempotency protection: never double-apply the same withdrawal key
  if (processedIdempotencyKeys.includes(idempotencyKey)) {
    const target = participants.find((p) => p.id === withdrawnParticipantId);
    const activeSetForReplay = new Set(
      participants.filter((p) => p.status !== 'withdrawn').map((p) => p.id)
    );
    const activeRevealedForReplay = uniqueRevealedGiverIds.filter((id) =>
      activeSetForReplay.has(id)
    );
    const scenario: WithdrawalScenario =
      matchingStatus === 'not-run'
        ? 'before-matching'
        : activeRevealedForReplay.length === 0
          ? 'after-matching-no-reveals'
          : 'after-matching-partial-reveal';
    const replayStrategy: WithdrawalAuditRecord['strategy'] =
      scenario === 'before-matching'
        ? 'removed-before-matching'
        : scenario === 'after-matching-no-reveals'
          ? 'full-rematch-unrevealed'
          : 'constrained-resolve-preserved-revealed';

    return {
      ok: true,
      idempotentReplay: true,
      scenario,
      strategy: replayStrategy,
      newVersion: currentVersion,
      nextAssignments: { ...currentAssignments },
      affectedParticipantIds: [],
      preservedRevealCount: activeRevealedForReplay.length,
      auditRecord: {
        id: makeId('audit'),
        eventId,
        withdrawnParticipantId,
        withdrawnParticipantName: target?.name ?? 'Participant',
        scenario,
        policyApplied: policy,
        strategy: replayStrategy,
        affectedParticipantCount: 0,
        preservedRevealCount: activeRevealedForReplay.length,
        timestamp: nowIso,
        idempotencyKey,
        summary: 'Duplicate withdrawal request safely ignored (idempotent replay).',
      },
      notifications: [],
      message: 'This withdrawal request was already processed.',
    };
  }

  // 2. Optimistic concurrency check (prevents simultaneous withdrawal/match races)
  if (expectedVersion !== undefined && expectedVersion !== currentVersion) {
    return {
      ok: false,
      reason: 'version-conflict',
      requiresOrganizerAction: false,
      error:
        'This event was updated by another request. Please refresh and retry the withdrawal.',
    };
  }

  const target = participants.find((p) => p.id === withdrawnParticipantId);
  if (!target) {
    return {
      ok: false,
      reason: 'participant-not-found',
      requiresOrganizerAction: false,
      error: 'Participant could not be found in this event.',
    };
  }

  if (target.status === 'withdrawn') {
    return {
      ok: false,
      reason: 'already-withdrawn',
      requiresOrganizerAction: false,
      error: `${target.name} has already withdrawn from this event.`,
    };
  }

  const activeAfterWithdrawal = participants.filter(
    (p) => p.id !== withdrawnParticipantId && p.status !== 'withdrawn'
  );
  const activeIdSet = new Set(activeAfterWithdrawal.map((p) => p.id));
  const filteredExclusions = exclusions.filter(
    (r) => activeIdSet.has(r.giverId) && activeIdSet.has(r.receiverId)
  );

  const activeRevealedGivers = uniqueRevealedGiverIds.filter(
    (id) => id !== withdrawnParticipantId && activeIdSet.has(id)
  );

  // SCENARIO A — Withdrawal before matching
  if (matchingStatus !== 'matched' || Object.keys(currentAssignments).length === 0) {
    const auditRecord: WithdrawalAuditRecord = {
      id: makeId('audit'),
      eventId,
      withdrawnParticipantId,
      withdrawnParticipantName: target.name,
      scenario: 'before-matching',
      policyApplied: policy,
      strategy: 'removed-before-matching',
      affectedParticipantCount: 0,
      preservedRevealCount: 0,
      timestamp: nowIso,
      idempotencyKey,
      summary: `${target.name} withdrew before matching. They will be excluded from the draw.`,
    };

    return {
      ok: true,
      idempotentReplay: false,
      scenario: 'before-matching',
      strategy: 'removed-before-matching',
      newVersion: currentVersion + 1,
      nextAssignments: {},
      affectedParticipantIds: [],
      preservedRevealCount: 0,
      auditRecord,
      notifications: [],
      message: `${target.name} was marked as withdrawn before matching.`,
    };
  }

  // Remaining scenarios require at least 2 active participants
  if (activeAfterWithdrawal.length < 2) {
    return {
      ok: false,
      reason: 'insufficient-participants',
      requiresOrganizerAction: true,
      scenario:
        activeRevealedGivers.length > 0
          ? 'after-matching-partial-reveal'
          : 'after-matching-no-reveals',
      error:
        'Removing this participant leaves fewer than 2 active members. Add another participant or cancel the match.',
      auditRecord: {
        id: makeId('audit'),
        eventId,
        withdrawnParticipantId,
        withdrawnParticipantName: target.name,
        scenario:
          activeRevealedGivers.length > 0
            ? 'after-matching-partial-reveal'
            : 'after-matching-no-reveals',
        policyApplied: policy,
        strategy: 'rejected',
        affectedParticipantCount: 0,
        preservedRevealCount: activeRevealedGivers.length,
        timestamp: nowIso,
        idempotencyKey,
        summary: `Withdrawal rejected: fewer than 2 active participants would remain.`,
      },
    };
  }

  // SCENARIO B — Withdrawal after matching, before ANY assignment is revealed
  if (activeRevealedGivers.length === 0) {
    const rematch = generateSecretSantaMatching(
      activeAfterWithdrawal,
      filteredExclusions,
      randomFn
    );

    if (!rematch.ok) {
      return {
        ok: false,
        reason: 'unsatisfiable-constraints',
        requiresOrganizerAction: true,
        scenario: 'after-matching-no-reveals',
        error: rematch.error,
        auditRecord: {
          id: makeId('audit'),
          eventId,
          withdrawnParticipantId,
          withdrawnParticipantName: target.name,
          scenario: 'after-matching-no-reveals',
          policyApplied: policy,
          strategy: 'rejected',
          affectedParticipantCount: 0,
          preservedRevealCount: 0,
          timestamp: nowIso,
          idempotencyKey,
          summary: `Rematch failed after withdrawal: ${rematch.error}`,
        },
      };
    }

    if (!verifySecretSantaMatching(activeAfterWithdrawal, rematch.assignments, filteredExclusions)) {
      return {
        ok: false,
        reason: 'unsatisfiable-constraints',
        requiresOrganizerAction: true,
        scenario: 'after-matching-no-reveals',
        error: 'Internal validation failed while verifying the rematched circle.',
      };
    }

    const affectedIds = activeAfterWithdrawal
      .map((p) => p.id)
      .filter((id) => currentAssignments[id] !== rematch.assignments[id]);

    const auditRecord: WithdrawalAuditRecord = {
      id: makeId('audit'),
      eventId,
      withdrawnParticipantId,
      withdrawnParticipantName: target.name,
      scenario: 'after-matching-no-reveals',
      policyApplied: policy,
      strategy: 'full-rematch-unrevealed',
      affectedParticipantCount: affectedIds.length,
      preservedRevealCount: 0,
      timestamp: nowIso,
      idempotencyKey,
      summary: `${target.name} withdrew before any reveals. Circle securely rematched with ${activeAfterWithdrawal.length} active participants.`,
    };

    return {
      ok: true,
      idempotentReplay: false,
      scenario: 'after-matching-no-reveals',
      strategy: 'full-rematch-unrevealed',
      newVersion: currentVersion + 1,
      nextAssignments: rematch.assignments,
      affectedParticipantIds: affectedIds,
      preservedRevealCount: 0,
      auditRecord,
      notifications: buildNotifications(
        eventId,
        affectedIds,
        'after-matching-no-reveals',
        'full-rematch-unrevealed',
        nowIso
      ),
      message: `${target.name} withdrew before any reveals. Assignments were securely regenerated for the remaining ${activeAfterWithdrawal.length} participants.`,
    };
  }

  // SCENARIO C — Withdrawal after ONE OR MORE assignments have already been revealed
  const scenario: WithdrawalScenario = 'after-matching-partial-reveal';

  // Fast Path C1: Minimal cycle splice (giverOfWithdrawn -> receiverOfWithdrawn)
  const giverOfWithdrawn = Object.keys(currentAssignments).find(
    (g) => currentAssignments[g] === withdrawnParticipantId
  );
  const receiverOfWithdrawn = currentAssignments[withdrawnParticipantId];

  if (
    giverOfWithdrawn &&
    receiverOfWithdrawn &&
    activeIdSet.has(giverOfWithdrawn) &&
    activeIdSet.has(receiverOfWithdrawn) &&
    !isForbiddenEdge(giverOfWithdrawn, receiverOfWithdrawn, filteredExclusions)
  ) {
    const spliced: Record<string, string> = {};
    for (const p of activeAfterWithdrawal) {
      spliced[p.id] = currentAssignments[p.id];
    }
    spliced[giverOfWithdrawn] = receiverOfWithdrawn;

    if (verifySecretSantaMatching(activeAfterWithdrawal, spliced, filteredExclusions)) {
      // Notice: only giverOfWithdrawn changed. Everyone else (including revealed!) is untouched.
      const affectedIds = [giverOfWithdrawn];
      const preservedRevealCount = activeRevealedGivers.filter(
        (id) => spliced[id] === currentAssignments[id]
      ).length;

      // Only accept fast path if EVERY revealed giver whose recipient wasn't the withdrawn person stays untouched
      const allNonWithdrawnRevealsPreserved = activeRevealedGivers
        .filter((id) => id !== giverOfWithdrawn)
        .every((id) => spliced[id] === currentAssignments[id]);

      if (allNonWithdrawnRevealsPreserved) {
        const auditRecord: WithdrawalAuditRecord = {
          id: makeId('audit'),
          eventId,
          withdrawnParticipantId,
          withdrawnParticipantName: target.name,
          scenario,
          policyApplied: policy,
          strategy: 'minimal-splice',
          affectedParticipantCount: affectedIds.length,
          preservedRevealCount,
          timestamp: nowIso,
          idempotencyKey,
          summary: `${target.name} withdrew after reveals. Minimal splice reassigned only 1 affected giver while preserving ${preservedRevealCount} revealed assignment(s).`,
        };

        return {
          ok: true,
          idempotentReplay: false,
          scenario,
          strategy: 'minimal-splice',
          newVersion: currentVersion + 1,
          nextAssignments: spliced,
          affectedParticipantIds: affectedIds,
          preservedRevealCount,
          auditRecord,
          notifications: buildNotifications(
            eventId,
            affectedIds,
            scenario,
            'minimal-splice',
            nowIso
          ),
          message: `Safe reassignment complete: only 1 affected participant was updated; all other revealed assignments were preserved.`,
        };
      }
    }
  }

  // Path C2: Exact constrained re-solve pinning every revealed giver whose recipient is still active
  const pinned: Record<string, string> = {};
  for (const giverId of activeRevealedGivers) {
    const rec = currentAssignments[giverId];
    if (rec && activeIdSet.has(rec)) {
      pinned[giverId] = rec;
    }
  }

  const resolved = solveWithPinnedAssignments(
    activeAfterWithdrawal,
    filteredExclusions,
    pinned,
    currentAssignments,
    randomFn
  );

  if (
    resolved &&
    verifySecretSantaMatching(activeAfterWithdrawal, resolved, filteredExclusions)
  ) {
    const affectedIds = activeAfterWithdrawal
      .map((p) => p.id)
      .filter((id) => currentAssignments[id] !== resolved[id]);
    const preservedRevealCount = Object.keys(pinned).length;

    const auditRecord: WithdrawalAuditRecord = {
      id: makeId('audit'),
      eventId,
      withdrawnParticipantId,
      withdrawnParticipantName: target.name,
      scenario,
      policyApplied: policy,
      strategy: 'constrained-resolve-preserved-revealed',
      affectedParticipantCount: affectedIds.length,
      preservedRevealCount,
      timestamp: nowIso,
      idempotencyKey,
      summary: `${target.name} withdrew after reveals. Reassigned ${affectedIds.length} participant(s) while preserving all ${preservedRevealCount} unaffected revealed assignment(s).`,
    };

    return {
      ok: true,
      idempotentReplay: false,
      scenario,
      strategy: 'constrained-resolve-preserved-revealed',
      newVersion: currentVersion + 1,
      nextAssignments: resolved,
      affectedParticipantIds: affectedIds,
      preservedRevealCount,
      auditRecord,
      notifications: buildNotifications(
        eventId,
        affectedIds,
        scenario,
        'constrained-resolve-preserved-revealed',
        nowIso
      ),
      message: `Safe reassignment complete: ${affectedIds.length} affected participant(s) were updated while preserving all ${preservedRevealCount} unaffected revealed assignment(s).`,
    };
  }

  // Path C3: Preserving all revealed assignments is mathematically impossible.
  // Never silently overwrite revealed assignments!
  if (policy !== 'controlled-rematch') {
    const auditRecord: WithdrawalAuditRecord = {
      id: makeId('audit'),
      eventId,
      withdrawnParticipantId,
      withdrawnParticipantName: target.name,
      scenario,
      policyApplied: policy,
      strategy: 'rejected',
      affectedParticipantCount: 0,
      preservedRevealCount: Object.keys(pinned).length,
      timestamp: nowIso,
      idempotencyKey,
      summary: `Withdrawal requires organizer action: preserving ${Object.keys(pinned).length} revealed assignment(s) is mathematically impossible with current exclusions.`,
    };

    return {
      ok: false,
      reason: 'revealed-constraints-unsatisfiable',
      requiresOrganizerAction: true,
      scenario,
      error:
        'Preserving all already-revealed assignments is mathematically impossible under the current exclusion rules. No assignments were changed. An organizer must explicitly authorize a controlled rematch (and note that previously viewed assignments cannot be erased).',
      auditRecord,
    };
  }

  // Explicit organizer-authorized controlled rematch
  const controlled = generateSecretSantaMatching(
    activeAfterWithdrawal,
    filteredExclusions,
    randomFn
  );

  if (
    !controlled.ok ||
    !verifySecretSantaMatching(activeAfterWithdrawal, controlled.assignments, filteredExclusions)
  ) {
    return {
      ok: false,
      reason: 'unsatisfiable-constraints',
      requiresOrganizerAction: true,
      scenario,
      error: controlled.ok
        ? 'Internal validation failed while verifying the controlled rematch.'
        : controlled.error,
    };
  }

  const affectedIds = activeAfterWithdrawal
    .map((p) => p.id)
    .filter((id) => currentAssignments[id] !== controlled.assignments[id]);

  const auditRecord: WithdrawalAuditRecord = {
    id: makeId('audit'),
    eventId,
    withdrawnParticipantId,
    withdrawnParticipantName: target.name,
    scenario,
    policyApplied: 'controlled-rematch',
    strategy: 'controlled-rematch',
    affectedParticipantCount: affectedIds.length,
    preservedRevealCount: activeRevealedGivers.filter(
      (id) => controlled.assignments[id] === currentAssignments[id]
    ).length,
    timestamp: nowIso,
    idempotencyKey,
    summary: `Organizer authorized a controlled rematch after ${target.name} withdrew. ${affectedIds.length} participant(s) notified.`,
  };

  return {
    ok: true,
    idempotentReplay: false,
    scenario,
    strategy: 'controlled-rematch',
    newVersion: currentVersion + 1,
    nextAssignments: controlled.assignments,
    affectedParticipantIds: affectedIds,
    preservedRevealCount: auditRecord.preservedRevealCount,
    auditRecord,
    notifications: buildNotifications(
      eventId,
      affectedIds,
      scenario,
      'controlled-rematch',
      nowIso
    ),
    message: `Controlled rematch completed for ${activeAfterWithdrawal.length} active participants. Previously viewed assignments cannot be erased, so affected members have been notified.`,
  };
}
