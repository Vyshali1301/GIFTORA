import type { ExclusionRule, MatchingResult, Participant } from '../types/giftora';

/**
 * Generates a valid one-to-one Secret Santa matching (derangement) honoring
 * both directed and mutual exclusion rules.
 *
 * Guarantees:
 * - Every participant gives to exactly one other participant.
 * - Every participant receives from exactly one other participant.
 * - No participant is assigned to themselves.
 * - No forbidden (giver -> receiver) edge from `exclusions` is used.
 * - Returns an explicit error if no valid matching exists.
 */
export function generateSecretSantaMatching(
  participants: Pick<Participant, 'id' | 'name'>[],
  exclusions: ExclusionRule[] = [],
  randomFn: () => number = Math.random
): MatchingResult {
  if (participants.length < 2) {
    return {
      ok: false,
      reason: 'insufficient-participants',
      error:
        'At least 2 participants are required to run Secret Santa matching.',
    };
  }

  const ids = participants.map((p) => p.id);
  const uniqueIds = new Set(ids);
  if (uniqueIds.size !== ids.length) {
    return {
      ok: false,
      reason: 'duplicate-participants',
      error:
        'Duplicate participant IDs were detected. Remove duplicates before matching.',
    };
  }

  const nameById = new Map(participants.map((p) => [p.id, p.name]));

  // Build forbidden adjacency map: giverId -> Set<receiverId>
  const forbidden = new Map<string, Set<string>>();
  for (const id of ids) {
    forbidden.set(id, new Set([id])); // Always forbid self-assignment
  }

  for (const rule of exclusions) {
    if (!uniqueIds.has(rule.giverId) || !uniqueIds.has(rule.receiverId)) {
      continue;
    }
    forbidden.get(rule.giverId)?.add(rule.receiverId);
    if (rule.bidirectional) {
      forbidden.get(rule.receiverId)?.add(rule.giverId);
    }
  }

  // Precompute candidate receivers for each giver
  const candidates = new Map<string, string[]>();
  for (const giverId of ids) {
    const blocked = forbidden.get(giverId)!;
    const allowed = ids.filter((rid) => !blocked.has(rid));
    if (allowed.length === 0) {
      return {
        ok: false,
        reason: 'no-valid-receiver',
        error: `No eligible recipient exists for ${nameById.get(giverId) ?? giverId} due to the current exclusion rules.`,
      };
    }
    candidates.set(giverId, shuffleArray(allowed, randomFn));
  }

  // Also verify every participant can receive from at least one person
  for (const receiverId of ids) {
    const canReceive = ids.some((giverId) => !forbidden.get(giverId)!.has(receiverId));
    if (!canReceive) {
      return {
        ok: false,
        reason: 'no-valid-receiver',
        error: `Nobody is allowed to give a gift to ${nameById.get(receiverId) ?? receiverId} under the current exclusion rules.`,
      };
    }
  }

  // Order givers with Minimum Remaining Values (MRV) heuristic for fast constraint solving
  const orderedGivers = [...ids].sort(
    (a, b) => (candidates.get(a)?.length ?? 0) - (candidates.get(b)?.length ?? 0)
  );

  const assignment: Record<string, string> = {};
  const usedReceivers = new Set<string>();

  function backtrack(index: number): boolean {
    if (index === orderedGivers.length) {
      return true;
    }

    const giverId = orderedGivers[index];
    const allowedReceivers = candidates.get(giverId) ?? [];

    for (const receiverId of allowedReceivers) {
      if (usedReceivers.has(receiverId)) continue;

      assignment[giverId] = receiverId;
      usedReceivers.add(receiverId);

      // Forward check: ensure every remaining giver still has >= 1 unused valid receiver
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

      delete assignment[giverId];
      usedReceivers.delete(receiverId);
    }

    return false;
  }

  if (!backtrack(0)) {
    return {
      ok: false,
      reason: 'unsatisfiable-constraints',
      error:
        'No valid one-to-one Secret Santa matching exists with the current exclusions. Try removing one or more exclusion rules.',
    };
  }

  return {
    ok: true,
    assignments: assignment,
  };
}

/**
 * Verifies that an assignment object is a complete, valid Secret Santa matching.
 */
export function verifySecretSantaMatching(
  participants: Pick<Participant, 'id'>[],
  assignments: Record<string, string>,
  exclusions: ExclusionRule[] = []
): boolean {
  const ids = new Set(participants.map((p) => p.id));
  if (ids.size < 2) return false;
  if (Object.keys(assignments).length !== ids.size) return false;

  const receivers = new Set<string>();
  for (const [giverId, receiverId] of Object.entries(assignments)) {
    if (!ids.has(giverId) || !ids.has(receiverId)) return false;
    if (giverId === receiverId) return false;
    if (receivers.has(receiverId)) return false;
    for (const rule of exclusions) {
      if (rule.giverId === giverId && rule.receiverId === receiverId) return false;
      if (rule.bidirectional && rule.giverId === receiverId && rule.receiverId === giverId) {
        return false;
      }
    }
    receivers.add(receiverId);
  }

  return receivers.size === ids.size;
}

function shuffleArray<T>(items: T[], randomFn: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
