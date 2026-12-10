import test from "node:test";
import assert from "node:assert/strict";
import { normalizeHistoricalName, reconcileHistoryExport } from "../scripts/reconcile-history.mjs";

function makeMatch(id, player1 = "Ana D'Angelo", player2 = "Carles Soler") {
  return {
    id,
    category: "1",
    test: "1",
    phase: "groups",
    group: "A",
    draw: "",
    round: "",
    pair1: `${player1} / ${player2}`,
    pair2: "Marta Gil / Pau Roig",
    player1,
    player2,
    player3: "Marta Gil",
    player4: "Pau Roig",
    format: "6",
    date: "2026-11-19T10:00:00.000Z",
    score1: 6,
    score2: 4,
    points1: 0,
    points2: 0,
  };
}

function makeAward() {
  return {
    id: "award-1",
    category: "1",
    test: "1",
    player1: "Ana D'Angelo",
    player2: "Carles Soler",
    pairKey: "ana d'angelo|carles soler",
    points: 10,
    updatedAt: "2026-11-19T14:00:00.000Z",
  };
}

test("name normalization matches the legacy CRM identity key", () => {
  assert.equal(normalizeHistoricalName("D'Ángelo"), normalizeHistoricalName("d'angelo"));
  assert.notEqual(normalizeHistoricalName("D'Ángelo"), normalizeHistoricalName("dangelo"));
});

test("reconciliation never auto-merges spelling variants", () => {
  const report = reconcileHistoryExport({
    app: "test",
    version: 1,
    exportedAt: "2026-12-09T12:00:00Z",
    matches: [makeMatch("m1"), makeMatch("m2", "Ana d'Angelo")],
    pointAwards: [makeAward()],
  });
  assert.equal(report.identity.automaticMerges, 0);
  assert(report.identity.candidateNameVariants.some((entry) => entry.originalNames.length === 2));
  assert.equal(report.readOnly, true);
});

test("reconciliation flags cross-test names as identity candidates without merging", () => {
  const report = reconcileHistoryExport({
    matches: [makeMatch("m1"), { ...makeMatch("m2"), test: "2" }],
    pointAwards: [],
  });
  assert(report.identity.crossTestIdentityCandidates.some((entry) => entry.normalizedCandidate === "ana d'angelo"));
  assert(report.issues.some((issue) => issue.code === "CROSS_TEST_IDENTITIES"));
  assert.equal(report.identity.automaticMerges, 0);
});

test("reconciliation flags duplicate source IDs and incomplete score representation", () => {
  const incomplete = makeMatch("duplicate");
  delete incomplete.score1;
  delete incomplete.score2;
  const report = reconcileHistoryExport({
    matches: [makeMatch("duplicate"), incomplete],
    pointAwards: [makeAward()],
  });
  assert(report.issues.some((issue) => issue.code === "DUPLICATE_MATCH_IDS"));
  assert(report.issues.some((issue) => issue.code === "SCORE_REPRESENTATION"));
  assert.equal(report.importReadiness, "blocked");
});

test("pointAwards use their player and pair fields independently of match point fields", () => {
  const report = reconcileHistoryExport({
    matches: [makeMatch("m1")],
    pointAwards: [makeAward()],
  });
  assert.equal(report.points.allMatchEmbeddedPointsZero, true);
  assert.equal(report.points.matchEmbeddedPointFieldsAreNotUsedAsPointAwards, true);
  assert(!report.issues.some((issue) => issue.code === "AWARD_PAIR_KEY"));
  assert(!report.issues.some((issue) => issue.code === "AWARD_PAIR_NO_MATCH"));
});

test("legacy format meanings are sourced and awards are not expanded during audit", () => {
  const report = reconcileHistoryExport({ matches: [makeMatch("m1")], pointAwards: [makeAward()] });
  assert.equal(report.historicalInterpretation.currentFormatConversion, false);
  assert.equal(report.historicalInterpretation.pointAwardsConvertedInAudit, false);
  assert.match(report.historicalInterpretation.pointAwardMeaning, /each named pair member/);
});

test("legacy match scores are checked against the source CRM format validator", () => {
  const invalid = { ...makeMatch("m1"), score1: 6, score2: 5 };
  const report = reconcileHistoryExport({ matches: [invalid], pointAwards: [] });
  assert(report.issues.some((issue) => issue.code === "LEGACY_SCORE_RULES"));
});
