import test from "node:test";
import assert from "node:assert/strict";
import { validateScheduleConflicts, validateScheduleForPublication } from "../.test-dist/lib/domain/schedule.js";

const window = (courtId) => ({
  courtId,
  startsAt: "2026-12-09T08:00:00Z",
  endsAt: "2026-12-09T16:00:00Z",
});

function match(id, pairIds, courtId, startAt, endAt, turnId) {
  return { id, pairIds, courtId, startAt, endAt, turnId };
}

function turn(id, order, hour) {
  return { id, order, startsAt: `2026-12-09T${String(hour).padStart(2, "0")}:00:00Z` };
}

const rules = {
  minimumRestMinutes: 30,
  availability: ["court-1", "court-2", "court-3", "court-4"].map(window),
};

test("draft conflict validation rejects court and pair overlaps", () => {
  const first = match("m1", ["pair-a", "pair-b"], "court-1", "2026-12-09T09:00:00Z", "2026-12-09T10:00:00Z", "t1");
  const sameCourt = match("m2", ["pair-c", "pair-d"], "court-1", "2026-12-09T09:30:00Z", "2026-12-09T10:30:00Z", "t1");
  const samePair = match("m3", ["pair-a", "pair-e"], "court-2", "2026-12-09T09:30:00Z", "2026-12-09T10:30:00Z", "t1");
  const issues = validateScheduleConflicts([first, sameCourt, samePair]);
  assert.equal(issues.filter((issue) => issue.ruleId === "PL-04").length, 2);
});

test("draft conflict validation allows touching intervals and incomplete assignments", () => {
  const first = match("m1", ["pair-a", "pair-b"], "court-1", "2026-12-09T09:00:00Z", "2026-12-09T10:00:00Z", "t1");
  const next = match("m2", ["pair-a", "pair-c"], "court-1", "2026-12-09T10:00:00Z", "2026-12-09T11:00:00Z", "t2");
  const incomplete = match("m3", null, null, null, null, null);
  assert.deepEqual(validateScheduleConflicts([first, next, incomplete]), []);
});

test("publication validates minimum rest and court availability", () => {
  const matches = [
    match("m1", ["pair-a", "pair-b"], "court-1", "2026-12-09T09:00:00Z", "2026-12-09T09:30:00Z", "t1"),
    match("m2", ["pair-a", "pair-c"], "court-2", "2026-12-09T09:45:00Z", "2026-12-09T10:15:00Z", "t2"),
  ];
  const turns = [turn("t1", 1, 9), turn("t2", 2, 9)];
  const issues = validateScheduleForPublication(matches, turns, rules);
  assert(issues.some((issue) => issue.ruleId === "CL-06"));

  const unavailable = matches.map((item) => ({ ...item, courtId: "court-outside" }));
  assert(validateScheduleForPublication(unavailable, turns, rules).some((issue) => issue.ruleId === "PL-07"));
});

test("a third match for a pair needs a full global turn without that pair", () => {
  const matches = [
    match("a1", ["pair-a", "pair-b"], "court-1", "2026-12-09T09:00:00Z", "2026-12-09T09:30:00Z", "t1"),
    match("a2", ["pair-a", "pair-c"], "court-2", "2026-12-09T10:00:00Z", "2026-12-09T10:30:00Z", "t2"),
    match("other", ["pair-x", "pair-y"], "court-3", "2026-12-09T11:00:00Z", "2026-12-09T11:30:00Z", "t3"),
    match("a3", ["pair-a", "pair-d"], "court-4", "2026-12-09T12:00:00Z", "2026-12-09T12:30:00Z", "t4"),
  ];
  const turns = [turn("t1", 1, 9), turn("t2", 2, 10), turn("t3", 3, 11), turn("t4", 4, 12)];
  const issues = validateScheduleForPublication(matches, turns, rules);
  assert.deepEqual(issues, []);

  const noRestTurn = validateScheduleForPublication(matches.filter((item) => item.id !== "other"), turns.filter((item) => item.id !== "t3"), rules);
  assert(noRestTurn.some((issue) => issue.ruleId === "CL-04"));
});

test("a skipped global turn breaks the consecutive-match run", () => {
  const matches = [
    match("a1", ["pair-a", "pair-b"], "court-1", "2026-12-09T09:00:00Z", "2026-12-09T09:30:00Z", "t1"),
    match("other", ["pair-x", "pair-y"], "court-2", "2026-12-09T10:00:00Z", "2026-12-09T10:30:00Z", "t2"),
    match("a2", ["pair-a", "pair-c"], "court-3", "2026-12-09T11:00:00Z", "2026-12-09T11:30:00Z", "t3"),
    match("a3", ["pair-a", "pair-d"], "court-4", "2026-12-09T12:00:00Z", "2026-12-09T12:30:00Z", "t4"),
  ];
  const turns = [turn("t1", 1, 9), turn("t2", 2, 10), turn("t3", 3, 11), turn("t4", 4, 12)];
  assert(!validateScheduleForPublication(matches, turns, rules).some((issue) => issue.ruleId === "CL-04"));
});

test("turns must be chronological and cannot be empty", () => {
  const matches = [
    match("m1", ["pair-a", "pair-b"], "court-1", "2026-12-09T09:00:00Z", "2026-12-09T09:30:00Z", "t1"),
    match("m2", ["pair-c", "pair-d"], "court-2", "2026-12-09T10:00:00Z", "2026-12-09T10:30:00Z", "t2"),
  ];
  const turns = [turn("t1", 1, 10), turn("t2", 2, 9), turn("empty", 3, 11)];
  const issues = validateScheduleForPublication(matches, turns, rules);
  assert(issues.some((issue) => issue.ruleId === "CL-06"));
  assert(issues.some((issue) => issue.ruleId === "TURNO-01"));
});

test("publication rejects incomplete assignments and missing court availability", () => {
  const matches = [match("m1", null, null, null, null, null)];
  const issues = validateScheduleForPublication(matches, [], { availability: [] });
  assert(issues.some((issue) => issue.ruleId === "PL-05"));
  assert(issues.some((issue) => issue.ruleId === "PL-07"));
});
