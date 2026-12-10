export type OfficialCategory = 1 | 2 | 3 | 4;
export type OfficialModality = "masculina" | "mixta";

export type CapacityAllocation = {
  category: OfficialCategory;
  maxPairs: number | null;
};

export type RegistrationIssue = {
  decisionId: "C-01" | "C-02" | "C-04" | "I-06" | "I-18" | "I-20" | "P-01" | "P-02" | "M-01";
  code: string;
  message: string;
};

export function validateCompetitionCapacities(
  globalMaxPairs: number | null,
  allocations: CapacityAllocation[],
): RegistrationIssue[] {
  const issues: RegistrationIssue[] = [];
  if (!Number.isInteger(globalMaxPairs) || (globalMaxPairs ?? 0) <= 0) {
    issues.push({ decisionId: "I-06", code: "GLOBAL_CAPACITY_REQUIRED", message: "Set a positive global capacity; no default is applied." });
  }

  const seen = new Set<number>();
  let total = 0;
  for (const allocation of allocations) {
    if (![1, 2, 3, 4].includes(allocation.category)) {
      issues.push({ decisionId: "C-01", code: "UNKNOWN_CATEGORY", message: "Only the four official categories are allowed." });
      continue;
    }
    if (seen.has(allocation.category)) {
      issues.push({ decisionId: "C-04", code: "DUPLICATE_CATEGORY_CAPACITY", message: "Each category can have one capacity allocation." });
      continue;
    }
    seen.add(allocation.category);
    if (typeof allocation.maxPairs !== "number" || !Number.isInteger(allocation.maxPairs) || allocation.maxPairs <= 0) {
      issues.push({ decisionId: "C-04", code: "CATEGORY_CAPACITY_REQUIRED", message: `Category ${allocation.category} needs a positive capacity; no default is applied.` });
      continue;
    }
    total += allocation.maxPairs;
  }

  if (Number.isInteger(globalMaxPairs) && total > (globalMaxPairs ?? 0)) {
    issues.push({ decisionId: "C-04", code: "CATEGORY_CAPACITIES_EXCEED_GLOBAL", message: "The sum of category capacities cannot exceed the global capacity." });
  }
  return issues;
}

export function validateCategoryOpening(input: {
  pairCount: number;
  exceptionalThreePairApproval: boolean;
  usesRoundRobin: boolean;
}): RegistrationIssue[] {
  const { pairCount, exceptionalThreePairApproval, usesRoundRobin } = input;
  if (!Number.isInteger(pairCount) || pairCount < 1) {
    return [{ decisionId: "C-02", code: "INVALID_PAIR_COUNT", message: "A category needs a positive number of registered pairs." }];
  }
  if (pairCount >= 4) return [];
  if (pairCount === 3 && exceptionalThreePairApproval && usesRoundRobin) return [];
  return [{
    decisionId: "C-02",
    code: pairCount === 3
      ? !exceptionalThreePairApproval ? "THREE_PAIR_APPROVAL_REQUIRED" : "THREE_PAIR_FORMAT_MUST_BE_ROUND_ROBIN"
      : "CATEGORY_MINIMUM_NOT_MET",
    message: pairCount === 3
      ? !exceptionalThreePairApproval
        ? "Opening with three pairs requires explicit organizer approval."
        : "The approved three-pair exception requires round-robin format."
      : "A category does not open with fewer than three pairs.",
  }];
}

export type RegistrationAttempt = {
  category: number;
  modality: string;
  playerIds: string[];
  playerIdsAlreadyEnteredInCompetition: string[];
  globalMaxPairs: number | null;
  globalRegisteredPairs: number;
  categoryMaxPairs: number | null;
  categoryRegisteredPairs: number;
  registrationClosesAt: string | null;
  now: string;
};

export type RegistrationAttemptResult = {
  accepted: boolean;
  availability: "open" | "last_places" | "full" | "not_configured";
  globalPlacesRemaining: number | null;
  categoryPlacesRemaining: number | null;
  issues: RegistrationIssue[];
};

/** Pure server-side preflight for a public registration RPC; it never creates a waitlist entry. */
export function validateRegistrationAttempt(attempt: RegistrationAttempt): RegistrationAttemptResult {
  const issues: RegistrationIssue[] = [];
  const validGlobalCapacity = Number.isInteger(attempt.globalMaxPairs) && (attempt.globalMaxPairs ?? 0) > 0;
  const validCategoryCapacity = Number.isInteger(attempt.categoryMaxPairs) && (attempt.categoryMaxPairs ?? 0) > 0;
  const globalPlacesRemaining = validGlobalCapacity
    ? (attempt.globalMaxPairs as number) - attempt.globalRegisteredPairs
    : null;
  const categoryPlacesRemaining = validCategoryCapacity
    ? (attempt.categoryMaxPairs as number) - attempt.categoryRegisteredPairs
    : null;

  if (![1, 2, 3, 4].includes(attempt.category)) {
    issues.push({ decisionId: "C-01", code: "UNKNOWN_CATEGORY", message: "Only the four official categories are allowed." });
  }
  if (attempt.modality !== "masculina" && attempt.modality !== "mixta") {
    issues.push({ decisionId: "M-01", code: "UNKNOWN_MODALITY", message: "Only the official masculine and mixed modalities are allowed." });
  }
  if (attempt.playerIds.length !== 2 || !attempt.playerIds[0]?.trim() || !attempt.playerIds[1]?.trim()
    || attempt.playerIds[0].trim().toLowerCase() === attempt.playerIds[1].trim().toLowerCase()) {
    issues.push({ decisionId: "P-01", code: "PAIR_REQUIRES_TWO_DISTINCT_PLAYERS", message: "A pair must contain two distinct players." });
  }
  if (attempt.playerIds.some((playerId) => attempt.playerIdsAlreadyEnteredInCompetition.includes(playerId))) {
    issues.push({ decisionId: "P-02", code: "PLAYER_ALREADY_ENTERED", message: "A player cannot enter a second pair in the same competition." });
  }

  const closesAt = attempt.registrationClosesAt ? Date.parse(attempt.registrationClosesAt) : Number.NaN;
  const now = Date.parse(attempt.now);
  if (!Number.isFinite(closesAt) || !Number.isFinite(now)) {
    issues.push({ decisionId: "I-20", code: "REGISTRATION_CLOSE_REQUIRED", message: "A valid registration closing time is required; no default is applied." });
  } else if (now >= closesAt) {
    issues.push({ decisionId: "I-20", code: "REGISTRATION_CLOSED", message: "Registration is closed." });
  }
  if (!validGlobalCapacity || !validCategoryCapacity) {
    issues.push({ decisionId: "I-06", code: "CAPACITY_NOT_CONFIGURED", message: "Global and category capacities must both be configured." });
  }
  if (!validCategoryCapacity) {
    issues.push({ decisionId: "C-04", code: "CATEGORY_CAPACITY_REQUIRED", message: "This category needs an explicit positive capacity." });
  }
  if (globalPlacesRemaining !== null && globalPlacesRemaining <= 0) {
    issues.push({ decisionId: "I-18", code: "GLOBAL_CAPACITY_REACHED", message: "The competition is full; no waitlist or provisional entry is created." });
  }
  if (categoryPlacesRemaining !== null && categoryPlacesRemaining <= 0) {
    issues.push({ decisionId: "I-18", code: "CATEGORY_CAPACITY_REACHED", message: "The category is full; no waitlist or provisional entry is created." });
  }

  const capacityMissing = !validGlobalCapacity || !validCategoryCapacity;
  const full = (globalPlacesRemaining !== null && globalPlacesRemaining <= 0)
    || (categoryPlacesRemaining !== null && categoryPlacesRemaining <= 0);
  const availability = capacityMissing ? "not_configured" : full ? "full"
    : Math.min(globalPlacesRemaining as number, categoryPlacesRemaining as number) <= 5 ? "last_places" : "open";

  return { accepted: issues.length === 0, availability, globalPlacesRemaining, categoryPlacesRemaining, issues };
}
