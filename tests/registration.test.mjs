import test from "node:test";
import assert from "node:assert/strict";
import {
  validateCategoryOpening,
  validateCompetitionCapacities,
  validateRegistrationAttempt,
} from "../.test-dist/lib/domain/registration.js";

const validAttempt = {
  category: 2,
  modality: "mixta",
  playerIds: ["player-a", "player-b"],
  playerIdsAlreadyEnteredInCompetition: [],
  globalMaxPairs: 24,
  globalRegisteredPairs: 18,
  categoryMaxPairs: 8,
  categoryRegisteredPairs: 4,
  registrationClosesAt: "2026-12-10T20:00:00+01:00",
  now: "2026-12-09T12:00:00+01:00",
};

test("capacity configuration has no implicit limits and caps add up globally", () => {
  assert(validateCompetitionCapacities(null, []).some((issue) => issue.decisionId === "I-06"));
  assert(validateCompetitionCapacities(10, [
    { category: 1, maxPairs: 6 },
    { category: 2, maxPairs: 5 },
  ]).some((issue) => issue.code === "CATEGORY_CAPACITIES_EXCEED_GLOBAL"));
  assert.deepEqual(validateCompetitionCapacities(10, [{ category: 1, maxPairs: 10 }]), []);
});

test("three-pair categories need explicit approval; fewer than three cannot open", () => {
  assert.equal(validateCategoryOpening({ pairCount: 4, exceptionalThreePairApproval: false, usesRoundRobin: false }).length, 0);
  assert.equal(validateCategoryOpening({ pairCount: 3, exceptionalThreePairApproval: false, usesRoundRobin: true })[0].code, "THREE_PAIR_APPROVAL_REQUIRED");
  assert.equal(validateCategoryOpening({ pairCount: 3, exceptionalThreePairApproval: true, usesRoundRobin: true }).length, 0);
  assert.equal(validateCategoryOpening({ pairCount: 3, exceptionalThreePairApproval: true, usesRoundRobin: false })[0].code, "THREE_PAIR_FORMAT_MUST_BE_ROUND_ROBIN");
  assert.equal(validateCategoryOpening({ pairCount: 2, exceptionalThreePairApproval: true, usesRoundRobin: true })[0].code, "CATEGORY_MINIMUM_NOT_MET");
});

test("registration rejects missing close time and never applies a default", () => {
  const result = validateRegistrationAttempt({ ...validAttempt, registrationClosesAt: null });
  assert.equal(result.accepted, false);
  assert(result.issues.some((issue) => issue.decisionId === "I-20"));
});

test("registration rejects duplicate players and a second pair in the competition", () => {
  assert(validateRegistrationAttempt({ ...validAttempt, playerIds: ["player-a", "player-a"] })
    .issues.some((issue) => issue.decisionId === "P-01"));
  assert(validateRegistrationAttempt({ ...validAttempt, playerIdsAlreadyEnteredInCompetition: ["player-a"] })
    .issues.some((issue) => issue.decisionId === "P-02"));
});

test("full category or global capacity rejects without waitlist or override", () => {
  const result = validateRegistrationAttempt({
    ...validAttempt,
    globalRegisteredPairs: 24,
    categoryRegisteredPairs: 8,
  });
  assert.equal(result.accepted, false);
  assert.equal(result.availability, "full");
  assert(result.issues.some((issue) => issue.code === "GLOBAL_CAPACITY_REACHED"));
  assert(result.issues.some((issue) => issue.code === "CATEGORY_CAPACITY_REACHED"));
});

test("the confirmed last-five signal is derived from remaining places", () => {
  const result = validateRegistrationAttempt({ ...validAttempt, categoryRegisteredPairs: 3 });
  assert.equal(result.availability, "last_places");
  assert.equal(result.categoryPlacesRemaining, 5);
});
