import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));

test("proposed model has unique tables and resolvable foreign keys", async () => {
  const contract = await readJson("../config/modelo-datos-contract-propuesto.json");
  const tables = new Set(contract.tables);
  assert.equal(contract.status, "proposal_only_not_deployed");
  assert.equal(tables.size, contract.tables.length, "table names must be unique");
  for (const [table, column, referencedTable, referencedColumn] of contract.foreignKeys) {
    assert(tables.has(table), `unknown source table ${table}.${column}`);
    assert(referencedColumn, `missing referenced column for ${table}.${column}`);
    if (referencedTable !== "auth.users") {
      assert(tables.has(referencedTable), `unknown target table ${referencedTable}`);
    }
  }
});

test("contract preserves confirmed category, modality, capacity and pair rules", async () => {
  const { invariants } = await readJson("../config/modelo-datos-contract-propuesto.json");
  const byId = new Map(invariants.map((item) => [item.id, item]));
  assert.deepEqual(byId.get("C-01").values, ["1", "2", "3", "4"]);
  assert.deepEqual(byId.get("M-01/M-02/M-03").values, ["masculina", "mixta"]);
  assert.equal(byId.get("I-06/T-02").kind, "required_no_default");
  assert.equal(byId.get("MODALITY_CAPACITY_SPLIT").kind, "capacity_mode_must_be_null_until_approval");
  assert.equal(byId.get("I-19/I-20").kind, "required_before_open_no_default");
  assert.equal(byId.get("P-01/P-05").kind, "distinct_required_pair_members");
  assert.equal(byId.get("P-02").kind, "cross_column_unique_player_per_tournament_trigger");
  assert.equal(byId.get("I-21").kind, "transactional_capacity_guard");
});

test("points stay separated and pair totals cannot double-count two recipients", async () => {
  const { invariants } = await readJson("../config/modelo-datos-contract-propuesto.json");
  const points = invariants.find((item) => item.id === "HIST-POINTS");
  assert.deepEqual(points, {
    id: "HIST-POINTS",
    kind: "separate_ledgers",
    source: "historical_award_sources",
    individual: "point_recipients",
    pair_total: "pair_point_contributions",
  });
  assert.equal(invariants.find((item) => item.id === "R-01").kind, "individual_only");
});

test("pending decisions are recorded as unresolved, never promoted to rules", async () => {
  const contract = await readJson("../config/modelo-datos-contract-propuesto.json");
  for (const decision of ["A-03", "A-04", "A-05", "I-07", "I-10", "I-11", "D-02", "D-06", "L-05", "R-10"]) {
    assert(contract.notImplementedPendingDecisions.includes(decision), `${decision} must remain blocked`);
  }
});

test("historical audit still preserves 36 awards and all identity candidates without conversion", async () => {
  const summary = await readJson("../src/data/historical-audit-summary.json");
  assert.equal(summary.counts.pointAwards, 36);
  assert.equal(summary.historicalInterpretation.pointAwardsConvertedInAudit, false);
  assert.equal(summary.historicalInterpretation.currentFormatConversion, false);
  assert.equal(summary.importReadiness, "blocked");
  assert.equal(summary.issues.find((issue) => issue.code === "CROSS_TEST_IDENTITIES").recordCount, 12);
  assert.equal(summary.issues.find((issue) => issue.code === "NAME_VARIANTS").recordCount, 1);
});
