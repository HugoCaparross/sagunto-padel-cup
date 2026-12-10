import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateMatchClosure, validateNormalMatchScore } from "../.test-dist/lib/domain/match-results.js";

const formats = JSON.parse(readFileSync(new URL("../config/formatos_oficiales_2026-12-09.json", import.meta.url), "utf8"));

test("groups accept a completed set and its approved tie-break", () => {
  assert.deepEqual(validateNormalMatchScore("groups", { sets: [{ games: [6, 3] }] }, formats), {
    valid: true,
    winner: 0,
  });
  assert.deepEqual(validateNormalMatchScore("groups", {
    sets: [{ games: [7, 6], tieBreak: [7, 5] }],
  }, formats), { valid: true, winner: 0 });
});

test("groups reject a fabricated set score or an invalid tie-break", () => {
  assert.equal(validateNormalMatchScore("groups", { sets: [{ games: [6, 5] }] }, formats).valid, false);
  assert.equal(validateNormalMatchScore("groups", {
    sets: [{ games: [7, 6], tieBreak: [7, 6] }],
  }, formats).valid, false);
});

test("elimination uses nine games and the tie-break at eight-all", () => {
  assert.deepEqual(validateNormalMatchScore("elimination", { sets: [{ games: [9, 7] }] }, formats), {
    valid: true,
    winner: 0,
  });
  assert.deepEqual(validateNormalMatchScore("elimination", {
    sets: [{ games: [9, 8], tieBreak: [8, 10] }],
  }, formats), { valid: true, winner: 1 });
});

test("a final accepts two sets or a super tie-break after one set each", () => {
  assert.deepEqual(validateNormalMatchScore("final", {
    sets: [{ games: [6, 4] }, { games: [6, 2] }],
  }, formats), { valid: true, winner: 0 });
  assert.deepEqual(validateNormalMatchScore("final", {
    sets: [{ games: [6, 4] }, { games: [4, 6] }],
    superTieBreak: [10, 8],
  }, formats), { valid: true, winner: 0 });
});

test("a final cannot omit a required super tie-break or add a third set", () => {
  assert.equal(validateNormalMatchScore("final", {
    sets: [{ games: [6, 4] }, { games: [4, 6] }],
  }, formats).valid, false);
  assert.equal(validateNormalMatchScore("final", {
    sets: [{ games: [6, 4] }, { games: [6, 2] }, { games: [6, 0] }],
  }, formats).valid, false);
});

test("a normal completed match cannot omit scores", () => {
  assert.equal(validateNormalMatchScore("groups", { sets: [] }, formats).valid, false);
});

test("walkover and injury closures stay scoreless", () => {
  assert.deepEqual(validateMatchClosure("walkover"), { valid: true });
  assert.deepEqual(validateMatchClosure("injury"), { valid: true });
  assert.equal(validateMatchClosure("walkover", { sets: [{ games: [6, 0] }] }).valid, false);
  assert.equal(validateMatchClosure("injury", { sets: [{ games: [6, 2] }] }).valid, false);
  assert.equal(validateMatchClosure("normal").valid, false);
});
