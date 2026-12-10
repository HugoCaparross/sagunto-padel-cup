import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const requiredMatchFields = [
  "id", "category", "test", "phase", "pair1", "pair2",
  "player1", "player2", "player3", "player4", "format", "date",
];
const requiredAwardFields = [
  "id", "category", "test", "player1", "player2", "pairKey", "points", "updatedAt",
];
const categories = new Set(["1", "2", "3", "4"]);
const tests = new Set(["1", "2"]);
const phases = new Set(["groups", "finals"]);
const draws = new Set(["", "Oro", "Plata", "Bronce"]);
const rounds = new Set(["", "Cuartos", "Semifinal", "Final"]);

export function normalizeHistoricalName(value) {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

function validLegacySingleSet(score1, score2, target) {
  if (!Number.isInteger(score1) || !Number.isInteger(score2) || score1 < 0 || score2 < 0) return false;
  const winner = Math.max(score1, score2);
  const loser = Math.min(score1, score2);
  return (winner === target && loser <= target - 2)
    || (target === 9 && winner === 9 && loser === 8)
    || (winner === target + 1 && loser === target - 1)
    || (winner === target + 1 && loser === target);
}

function validLegacySet(score1, score2) {
  if (!Number.isInteger(score1) || !Number.isInteger(score2) || score1 < 0 || score2 < 0) return false;
  const winner = Math.max(score1, score2);
  const loser = Math.min(score1, score2);
  return (winner === 6 && loser <= 4) || (winner === 7 && (loser === 5 || loser === 6));
}

function validLegacySuperTieBreak(score1, score2) {
  if (!Number.isInteger(score1) || !Number.isInteger(score2) || score1 < 0 || score2 < 0) return false;
  return Math.max(score1, score2) >= 10 && Math.abs(score1 - score2) >= 2;
}

function validLegacyFormatScore(match) {
  const format = String(match?.format ?? "");
  if (format === "6" || format === "9") {
    return validLegacySingleSet(match?.score1, match?.score2, Number(format));
  }
  if (format !== "super") return false;

  const firstSetValid = validLegacySet(match?.set1a, match?.set1b);
  const secondSetValid = validLegacySet(match?.set2a, match?.set2b);
  if (!firstSetValid || !secondSetValid) return false;
  const firstSetWinner = match.set1a > match.set1b;
  const secondSetWinner = match.set2a > match.set2b;
  const hasSuperTieBreak = match.tb1 !== undefined || match.tb2 !== undefined;
  if (firstSetWinner === secondSetWinner) return !hasSuperTieBreak;
  return match.tb1 !== undefined && match.tb2 !== undefined && validLegacySuperTieBreak(match.tb1, match.tb2);
}

function unique(values) {
  return [...new Set(values)];
}

function duplicateIds(rows) {
  const counts = new Map();
  for (const row of rows) counts.set(row?.id, (counts.get(row?.id) ?? 0) + 1);
  return [...counts].filter(([id, count]) => !id || count > 1).map(([id, count]) => ({ id: id ?? null, count }));
}

function isValidDate(value) {
  return typeof value === "string" && value.length > 0 && Number.isFinite(Date.parse(value));
}

function pairNames(match, pairField, playerFields) {
  return {
    pairLabel: String(match[pairField] ?? "").split("/").map((name) => normalizeHistoricalName(name)),
    players: playerFields.map((field) => normalizeHistoricalName(match[field])),
  };
}

export function reconcileHistoryExport(data, { sourceSha256 = null } = {}) {
  const issues = [];
  const addIssue = (severity, code, message, records = []) => issues.push({ severity, code, message, records });
  const matches = Array.isArray(data?.matches) ? data.matches : [];
  const pointAwards = Array.isArray(data?.pointAwards) ? data.pointAwards : [];

  if (!Array.isArray(data?.matches)) addIssue("critical", "MATCHES_NOT_ARRAY", "matches must be an array.");
  if (!Array.isArray(data?.pointAwards)) addIssue("critical", "AWARDS_NOT_ARRAY", "pointAwards must be an array.");
  if (matches.length !== 96) addIssue("critical", "MATCH_COUNT", `Expected 96 matches; found ${matches.length}.`);
  if (pointAwards.length !== 36) addIssue("critical", "AWARD_COUNT", `Expected 36 pointAwards; found ${pointAwards.length}.`);

  const missingMatchFields = [];
  const badMatchDates = [];
  const invalidMatchEnums = [];
  const incompleteScores = [];
  const malformedScores = [];
  const invalidLegacyFormatScores = [];
  const pairMismatches = [];
  const scoreRepresentationCounts = { score1Score2: 0, setFields: 0, incomplete: 0 };
  const formatPhaseCounts = new Map();
  const playerNamesByScope = new Map();
  const pairsByScope = new Map();

  for (const match of matches) {
    const absent = requiredMatchFields.filter((field) => match?.[field] === undefined || match?.[field] === null || match?.[field] === "");
    if (absent.length) missingMatchFields.push({ id: match?.id ?? null, fields: absent });
    if (!isValidDate(match?.date)) badMatchDates.push(match?.id ?? null);
    if (!categories.has(String(match?.category)) || !tests.has(String(match?.test))
      || !phases.has(String(match?.phase)) || !draws.has(String(match?.draw ?? ""))
      || !rounds.has(String(match?.round ?? ""))) {
      invalidMatchEnums.push({
        id: match?.id ?? null,
        category: match?.category,
        test: match?.test,
        phase: match?.phase,
        draw: match?.draw,
        round: match?.round,
      });
    }

    const hasSummaryScore = Number.isInteger(match?.score1) && Number.isInteger(match?.score2);
    const setFields = ["set1a", "set1b", "set2a", "set2b"];
    const hasAnySetField = setFields.some((field) => match?.[field] !== undefined && match?.[field] !== null);
    const hasAllSetFields = setFields.every((field) => Number.isInteger(match?.[field]));
    if (hasSummaryScore) scoreRepresentationCounts.score1Score2 += 1;
    else if (hasAllSetFields) scoreRepresentationCounts.setFields += 1;
    if (!hasSummaryScore && !hasAllSetFields) {
      scoreRepresentationCounts.incomplete += 1;
      incompleteScores.push({ id: match?.id ?? null, format: match?.format, score1: match?.score1, score2: match?.score2 });
    }
    if (hasSummaryScore && (match.score1 < 0 || match.score2 < 0 || match.score1 === match.score2)) {
      malformedScores.push({ id: match?.id ?? null, score1: match.score1, score2: match.score2 });
    }
    if (hasAnySetField && !hasAllSetFields) {
      scoreRepresentationCounts.incomplete += 1;
      incompleteScores.push({ id: match?.id ?? null, format: match?.format, fields: setFields.filter((field) => !Number.isInteger(match?.[field])) });
    }

    const format = String(match?.format ?? "");
    const formatPhase = `${format}::${match?.phase}`;
    formatPhaseCounts.set(formatPhase, (formatPhaseCounts.get(formatPhase) ?? 0) + 1);
    if (!validLegacyFormatScore(match)) invalidLegacyFormatScores.push({ id: match?.id ?? null, format });

    for (const [pairField, playerFields] of [["pair1", ["player1", "player2"]], ["pair2", ["player3", "player4"]]]) {
      const { pairLabel, players } = pairNames(match, pairField, playerFields);
      if (pairLabel.length !== 2 || pairLabel.some((name) => !name)
        || [...pairLabel].sort().join("|") !== [...players].sort().join("|")) {
        pairMismatches.push({ id: match?.id ?? null, pairField });
      }
      const scope = `${match?.test}::${match?.category}`;
      const pairKey = [...players].sort().join("|");
      if (players.every(Boolean)) {
        if (!playerNamesByScope.has(scope)) playerNamesByScope.set(scope, new Map());
        for (const field of playerFields) {
          const name = String(match[field] ?? "");
          const key = normalizeHistoricalName(name);
          if (!playerNamesByScope.get(scope).has(key)) playerNamesByScope.get(scope).set(key, new Set());
          playerNamesByScope.get(scope).get(key).add(name);
        }
        if (!pairsByScope.has(scope)) pairsByScope.set(scope, new Set());
        pairsByScope.get(scope).add(pairKey);
      }
    }
  }

  const awardMissingFields = [];
  const awardBadDates = [];
  const awardInvalidValues = [];
  const awardScopeMissing = [];
  const awardPairMissingFromMatches = [];
  const awardPairKeyMismatches = [];
  const awardCompositeCounts = new Map();
  const allMatchPlayers = new Set(matches.flatMap((match) => ["player1", "player2", "player3", "player4"]
    .map((field) => normalizeHistoricalName(match?.[field])).filter(Boolean)));
  const unmatchedAwardPlayers = [];
  const awardPlayersByScope = new Map();

  for (const award of pointAwards) {
    const absent = requiredAwardFields.filter((field) => award?.[field] === undefined || award?.[field] === null || award?.[field] === "");
    if (absent.length) awardMissingFields.push({ id: award?.id ?? null, fields: absent });
    if (!isValidDate(award?.updatedAt)) awardBadDates.push(award?.id ?? null);
    if (!Number.isFinite(award?.points) || award.points < 0) awardInvalidValues.push(award?.id ?? null);
    if (!categories.has(String(award?.category)) || !tests.has(String(award?.test))) {
      awardScopeMissing.push({ id: award?.id ?? null, test: award?.test, category: award?.category });
    }

    const names = [award?.player1, award?.player2].map(normalizeHistoricalName);
    const scope = `${award?.test}::${award?.category}`;
    const pairKey = [...names].sort().join("|");
    const sourcePairParts = String(award?.pairKey ?? "").split("|").map(normalizeHistoricalName).sort();
    if (sourcePairParts.length !== 2 || sourcePairParts.join("|") !== pairKey) {
      awardPairKeyMismatches.push({ id: award?.id ?? null });
    }
    if (!names.every(Boolean) || !pairsByScope.get(scope)?.has(pairKey)) {
      awardPairMissingFromMatches.push({ id: award?.id ?? null, scope });
    }
    for (const [index, name] of [award?.player1, award?.player2].entries()) {
      if (!allMatchPlayers.has(names[index])) unmatchedAwardPlayers.push({ id: award?.id ?? null, name });
    }
    if (!awardPlayersByScope.has(scope)) awardPlayersByScope.set(scope, new Set());
    names.forEach((name) => awardPlayersByScope.get(scope).add(name));

    const composite = `${scope}::${pairKey}`;
    awardCompositeCounts.set(composite, (awardCompositeCounts.get(composite) ?? 0) + 1);
  }

  const duplicateAwardPairs = [...awardCompositeCounts].filter(([, count]) => count > 1).map(([key, count]) => ({ key, count }));
  const nameVariants = new Map();
  for (const match of matches) {
    for (const field of ["player1", "player2", "player3", "player4"]) {
      const name = String(match?.[field] ?? "").trim();
      const key = normalizeHistoricalName(name);
      if (!key) continue;
      if (!nameVariants.has(key)) nameVariants.set(key, new Set());
      nameVariants.get(key).add(name);
    }
  }
  for (const award of pointAwards) {
    for (const field of ["player1", "player2"]) {
      const name = String(award?.[field] ?? "").trim();
      const key = normalizeHistoricalName(name);
      if (!key) continue;
      if (!nameVariants.has(key)) nameVariants.set(key, new Set());
      nameVariants.get(key).add(name);
    }
  }
  const candidateNameVariants = [...nameVariants]
    .filter(([, variants]) => variants.size > 1)
    .map(([normalizedCandidate, variants]) => ({ normalizedCandidate, originalNames: [...variants].sort() }));

  const identityScopes = new Map();
  const collectIdentityScope = (name, test) => {
    const originalName = String(name ?? "").trim();
    const key = normalizeHistoricalName(originalName);
    if (!key) return;
    if (!identityScopes.has(key)) identityScopes.set(key, { originalNames: new Set(), tests: new Set() });
    identityScopes.get(key).originalNames.add(originalName);
    identityScopes.get(key).tests.add(String(test));
  };
  for (const match of matches) {
    for (const field of ["player1", "player2", "player3", "player4"]) collectIdentityScope(match?.[field], match?.test);
  }
  for (const award of pointAwards) {
    for (const field of ["player1", "player2"]) collectIdentityScope(award?.[field], award?.test);
  }
  const crossTestIdentityCandidates = [...identityScopes]
    .filter(([, value]) => value.tests.has("1") && value.tests.has("2"))
    .map(([normalizedCandidate, value]) => ({
      normalizedCandidate,
      originalNames: [...value.originalNames].sort(),
      tests: [...value.tests].sort(),
    }));

  const duplicateMatchIds = duplicateIds(matches);
  const duplicateAwardIds = duplicateIds(pointAwards);
  const zeroMatchPointFields = matches.every((match) => match?.points1 === 0 && match?.points2 === 0);
  const pointScaleStatus = "not_checked_official_scale_file_missing";
  const matchByFormat = Object.fromEntries(unique(matches.map((match) => String(match?.format ?? "")))
    .sort().map((format) => [format, matches.filter((match) => String(match?.format ?? "") === format).length]));
  const matchByTestCategory = Object.fromEntries([...new Set(matches.map((match) => `${match?.test}::${match?.category}`))]
    .sort().map((scope) => [scope, {
      matches: matches.filter((match) => `${match?.test}::${match?.category}` === scope).length,
      uniquePairs: pairsByScope.get(scope)?.size ?? 0,
      players: playerNamesByScope.get(scope)?.size ?? 0,
      awardedPlayers: awardPlayersByScope.get(scope)?.size ?? 0,
    }]));

  if (duplicateMatchIds.length) addIssue("critical", "DUPLICATE_MATCH_IDS", "Match source IDs are missing or duplicated.", duplicateMatchIds);
  if (duplicateAwardIds.length) addIssue("critical", "DUPLICATE_AWARD_IDS", "Point-award source IDs are missing or duplicated.", duplicateAwardIds);
  if (missingMatchFields.length) addIssue("critical", "MATCH_REQUIRED_FIELDS", "Matches contain missing required source fields.", missingMatchFields);
  if (badMatchDates.length) addIssue("critical", "MATCH_DATES", "Some match dates are missing or invalid.", badMatchDates);
  if (invalidMatchEnums.length) addIssue("review", "MATCH_ENUM_VALUES", "Unexpected category, test, phase, draw, or round values need review.", invalidMatchEnums);
  if (incompleteScores.length) addIssue("review", "SCORE_REPRESENTATION", "Some matches do not have a complete recognized score representation.", incompleteScores);
  if (invalidLegacyFormatScores.length) addIssue("review", "LEGACY_SCORE_RULES", "Some scores fail the original CRM validator for their stored format. Preserve the raw fields and review before import.", invalidLegacyFormatScores);
  if (malformedScores.length) addIssue("review", "SCORE_VALUES", "Some numeric score pairs are negative or tied.", malformedScores);
  if (pairMismatches.length) addIssue("critical", "PAIR_PLAYER_MISMATCH", "A pair label disagrees with its player fields.", pairMismatches);
  if (awardMissingFields.length) addIssue("critical", "AWARD_REQUIRED_FIELDS", "Point awards contain missing required fields.", awardMissingFields);
  if (awardBadDates.length) addIssue("review", "AWARD_DATES", "Some point-award timestamps are missing or invalid.", awardBadDates);
  if (awardInvalidValues.length) addIssue("critical", "AWARD_VALUES", "Some point values are not finite non-negative numbers.", awardInvalidValues);
  if (awardScopeMissing.length) addIssue("critical", "AWARD_SCOPE", "Some awards use an unknown test or category.", awardScopeMissing);
  if (awardPairKeyMismatches.length) addIssue("review", "AWARD_PAIR_KEY", "Some source pairKey values disagree with the award player fields.", awardPairKeyMismatches);
  if (awardPairMissingFromMatches.length) addIssue("review", "AWARD_PAIR_NO_MATCH", "Some awarded pairs do not appear in matches for the same test and category.", awardPairMissingFromMatches);
  if (unmatchedAwardPlayers.length) addIssue("review", "AWARD_PLAYER_NO_MATCH", "Some awarded players do not appear in any match record.", unmatchedAwardPlayers);
  if (duplicateAwardPairs.length) addIssue("review", "DUPLICATE_AWARD_PAIR", "A player pair has multiple point-award records in the same test and category.", duplicateAwardPairs);
  if (candidateNameVariants.length) addIssue("review", "NAME_VARIANTS", "Orthographic variants are candidate identity matches only and must not be auto-merged.", candidateNameVariants);
  if (crossTestIdentityCandidates.length) addIssue("review", "CROSS_TEST_IDENTITIES", "Names appearing in both test series are candidate identity matches only; confirm identity before combining player history.", crossTestIdentityCandidates);
  addIssue("blocked", "POINT_SCALE_MISSING", "The official scale file is required before validating or importing pointAwards.");

  return {
    source: { app: data?.app ?? null, version: data?.version ?? null, exportedAt: data?.exportedAt ?? null, sha256: sourceSha256 },
    counts: { matches: matches.length, pointAwards: pointAwards.length },
    fieldInventory: {
      matches: unique(matches.flatMap((match) => Object.keys(match ?? {}))).sort(),
      pointAwards: unique(pointAwards.flatMap((award) => Object.keys(award ?? {}))).sort(),
    },
    coverage: {
      categories: unique(matches.map((match) => String(match?.category))).sort(),
      tests: unique(matches.map((match) => String(match?.test))).sort(),
      phases: unique(matches.map((match) => String(match?.phase))).sort(),
      draws: unique(matches.map((match) => String(match?.draw ?? "(blank)"))).sort(),
      rounds: unique(matches.map((match) => String(match?.round ?? "(blank)"))).sort(),
      matchByFormat,
      matchByFormatAndPhase: Object.fromEntries([...formatPhaseCounts].sort(([a], [b]) => a.localeCompare(b))),
      matchByTestCategory,
    },
    integrity: {
      duplicateMatchIds: duplicateMatchIds.length,
      duplicateAwardIds: duplicateAwardIds.length,
      pairLabelMismatches: pairMismatches.length,
      awardPairKeyMismatches: awardPairKeyMismatches.length,
      awardsWithoutMatchingPairInSameTestCategory: awardPairMissingFromMatches.length,
      awardPlayersMissingFromMatches: unmatchedAwardPlayers.length,
      duplicatePairAwardsInSameTestCategory: duplicateAwardPairs.length,
      invalidMatchDates: badMatchDates.length,
      invalidAwardDates: awardBadDates.length,
      incompleteScores: incompleteScores.length,
      invalidLegacyFormatScores: invalidLegacyFormatScores.length,
    },
    scoreRepresentation: scoreRepresentationCounts,
    historicalInterpretation: {
      source: "crm-sagunto-padel-corregido.html",
      sourceSha256: "cbf9e78d3c3b26fa56b7c582c7aec0cbe669b4366ba965974eb9b31a76017e2f",
      formatDefinitions: {
        "6": "one set to six games",
        "9": "one set to nine games",
        super: "two sets to six games, with a super tie-break only if sets are split",
      },
      phaseAndFormatWereIndependentSelectors: true,
      recordsValidUnderOriginalFormatValidator: matches.length - invalidLegacyFormatScores.length,
      pointAwardMeaning: "one award amount for each named pair member; legacy ranking also adds that amount once to the pair aggregate",
      pointAwardsConvertedInAudit: false,
      currentFormatConversion: false,
    },
    identity: {
      uniqueNormalizedPlayerNames: nameVariants.size,
      candidateNameVariants,
      crossTestIdentityCandidates,
      automaticMerges: 0,
    },
    points: {
      awardValues: unique(pointAwards.map((award) => award?.points)).sort((a, b) => Number(a) - Number(b)),
      scaleStatus: pointScaleStatus,
      allMatchEmbeddedPointsZero: zeroMatchPointFields,
      matchEmbeddedPointFieldsAreNotUsedAsPointAwards: true,
    },
    dates: {
      firstMatchAt: matches.map((match) => match?.date).filter(isValidDate).sort()[0] ?? null,
      lastMatchAt: matches.map((match) => match?.date).filter(isValidDate).sort().at(-1) ?? null,
    },
    issues,
    importReadiness: issues.some((issue) => issue.severity === "critical" || issue.severity === "blocked")
      ? "blocked"
      : issues.length ? "review_required" : "ready_for_model_review",
    readOnly: true,
  };
}

export function renderReconciliationMarkdown(report) {
  const issueLines = report.issues.length
    ? report.issues.map((issue) => `- **${issue.severity.toUpperCase()} · ${issue.code}:** ${issue.message}${issue.records?.length ? ` (${issue.records.length} registros)` : ""}`).join("\n")
    : "- Sin incidencias detectadas por esta validación estructural.";
  const variants = report.identity.candidateNameVariants.length
    ? report.identity.candidateNameVariants.map((entry) => `- Clave candidata «${entry.normalizedCandidate}»: ${entry.originalNames.map((name) => `“${name}”`).join(" / ")}. No se fusiona automáticamente.`).join("\n")
    : "- No se detectaron variantes ortográficas bajo la normalización heredada de espacios, acentos y mayúsculas.";
  const crossTestCandidates = report.identity.crossTestIdentityCandidates.length
    ? report.identity.crossTestIdentityCandidates.map((entry) => `- ${entry.originalNames.map((name) => `“${name}”`).join(" / ")} (pruebas ${entry.tests.join(" y ")}); clave candidata ${entry.normalizedCandidate}. Requiere revisión; no se fusiona automáticamente.`).join("\n")
    : "- No se encontraron nombres candidatos presentes en ambas pruebas.";
  const byScope = Object.entries(report.coverage.matchByTestCategory)
    .map(([scope, row]) => `| ${scope.replace("::", " / ")} | ${row.matches} | ${row.uniquePairs} | ${row.players} | ${row.awardedPlayers} |`).join("\n");
  return `# Conciliación estructural del historial SPC\n\n` +
    `- **Fuente:** ${report.source.app}, exportación v${report.source.version} (${report.source.exportedAt}).\n` +
    `- **SHA-256 del archivo original:** ${report.source.sha256 ?? "no disponible"}.\n` +
    `- **Resultado:** ${report.importReadiness}. Esta revisión es de solo lectura y no importa ni modifica registros.\n` +
    `- **Registros:** ${report.counts.matches} partidos y ${report.counts.pointAwards} asignaciones de puntos.\n\n` +
    `## Cobertura\n\n` +
    `- Categorías: ${report.coverage.categories.join(", ")}.\n` +
    `- Pruebas: ${report.coverage.tests.join(", ")}.\n` +
    `- Fases: ${report.coverage.phases.join(", ")}.\n` +
    `- Cuadros: ${report.coverage.draws.join(", ")}.\n` +
    `- Rondas: ${report.coverage.rounds.join(", ")}.\n` +
    `- Formatos históricos sin conversión: ${Object.entries(report.coverage.matchByFormat).map(([format, count]) => `${format} (${count})`).join(", ")}.\n` +
    `- Formato / fase: ${Object.entries(report.coverage.matchByFormatAndPhase).map(([format, count]) => `${format.replace("::", " / ")} (${count})`).join(", ")}.\n` +
    `- Representación de marcadores: score1/score2 en ${report.scoreRepresentation.score1Score2}; cuatro campos set1/set2 en ${report.scoreRepresentation.setFields}; incompletos ${report.scoreRepresentation.incomplete}.\n` +
    `- Semántica v9 verificada en ${report.historicalInterpretation.source} (SHA-256 ${report.historicalInterpretation.sourceSha256}): 6 = un set a 6; 9 = un set a 9; super = dos sets a 6 y super tie-break si se dividen. El selector de fase era independiente del formato, así que las 7 combinaciones 6/finales y super/grupos son válidas en el CRM antiguo. Los ${report.historicalInterpretation.recordsValidUnderOriginalFormatValidator} resultados pasan su validador original; se conservan como históricos y no se convierten a la regla actual de fase.\n\n` +
    `| Prueba / categoría | Partidos | Parejas distintas | Nombres normalizados | Jugadores con puntos |\n|---|---:|---:|---:|---:|\n${byScope}\n\n` +
    `## Identificadores y relaciones\n\n` +
    `- IDs duplicados: partidos ${report.integrity.duplicateMatchIds}; puntos ${report.integrity.duplicateAwardIds}.\n` +
    `- Desacuerdos entre nombre de pareja y jugadores: ${report.integrity.pairLabelMismatches}.\n` +
    `- Parejas de puntos sin partido asociado en prueba/categoría: ${report.integrity.awardsWithoutMatchingPairInSameTestCategory}.\n` +
    `- Jugadores de pointAwards ausentes de partidos: ${report.integrity.awardPlayersMissingFromMatches}.\n` +
    `- Claves de pareja de pointAwards inconsistentes: ${report.integrity.awardPairKeyMismatches}.\n` +
    `- Nombres normalizados distintos detectados: ${report.identity.uniqueNormalizedPlayerNames}.\n` +
    `- Fusiones automáticas realizadas: 0.\n\n` +
    `### Nombres candidatos compartidos entre pruebas\n\n${crossTestCandidates}\n\n` +
    `### Variantes que requieren revisión\n\n${variants}\n\n` +
    `## Marcadores y puntuaciones\n\n` +
    `- Formatos y valores de marcador se conservan literalmente; no se convierten al formato deportivo actual.\n` +
    `- Significado histórico de pointAwards verificado en la fuente CRM: la cantidad es para cada integrante y el CRM también suma una vez al total de pareja. Las 36 filas siguen intactas como asignaciones de pareja; no se generaron 72 filas individuales ni se fusionaron identidades.\n` +
    `- Todos los campos points1/points2 de partidos son cero: ${report.points.allMatchEmbeddedPointsZero ? "sí" : "no"}. No se usan como asignaciones de puntos.\n` +
    `- Valores originales de pointAwards: ${report.points.awardValues.join(", ")}.\n` +
    `- Contraste con escala oficial: pendiente; el CSV oficial no estaba disponible. No se recalculan ni sustituyen estos puntos.\n\n` +
    `## Incidencias\n\n${issueLines}\n\n` +
    `## Bloqueos antes de importar\n\n` +
    `1. Aportar y aprobar el modelo de datos preliminar/final.\n` +
    `2. Aportar la escala oficial para conciliar los 36 pointAwards.\n` +
    `3. Revisar la variante nominal indicada sin fusionarla automáticamente.\n` +
    `4. Mantener el formato legado separado de los formatos actuales; la semántica v9 ya se verificó contra el código fuente CRM.\n` +
    `5. Revisar candidatos de identidad antes de asociar las asignaciones a IDs canónicos.\n` +
    `6. Revisar la estrategia transaccional e idempotente tras aprobar el modelo; no se ha conectado ni modificado Supabase.\n`;
}

async function main(args) {
  const sourcePath = args[0];
  const outIndex = args.indexOf("--out");
  const outputPath = outIndex >= 0 ? args[outIndex + 1] : null;
  const summaryOutIndex = args.indexOf("--summary-out");
  const summaryOutputPath = summaryOutIndex >= 0 ? args[summaryOutIndex + 1] : null;
  if (!sourcePath) {
    console.error("Usage: node scripts/reconcile-history.mjs <source.json> [--out report.md]");
    process.exitCode = 2;
    return;
  }

  const sourceBytes = await readFile(sourcePath);
  const data = JSON.parse(sourceBytes.toString("utf8"));
  const sourceSha256 = createHash("sha256").update(sourceBytes).digest("hex");
  const report = reconcileHistoryExport(data, { sourceSha256 });
  const markdown = renderReconciliationMarkdown(report);
  if (outputPath) {
    const resolved = resolve(outputPath);
    await mkdir(dirname(resolved), { recursive: true });
    await writeFile(resolved, markdown, "utf8");
    console.log(`Wrote read-only reconciliation report to ${resolved}`);
  } else {
    process.stdout.write(markdown);
  }
  if (summaryOutputPath) {
    const summary = {
      source: report.source,
      counts: report.counts,
      importReadiness: report.importReadiness,
      readOnly: report.readOnly,
      coverage: report.coverage,
      integrity: report.integrity,
      scoreRepresentation: report.scoreRepresentation,
      historicalInterpretation: report.historicalInterpretation,
      issues: report.issues.map(({ severity, code, message, records }) => ({ severity, code, message, recordCount: records?.length ?? 0 })),
    };
    const resolved = resolve(summaryOutputPath);
    await mkdir(dirname(resolved), { recursive: true });
    await writeFile(resolved, `${JSON.stringify(summary, null, 2)}\n`, "utf8");
    console.log(`Wrote PII-minimized audit summary to ${resolved}`);
  }
  console.log(`Import readiness: ${report.importReadiness}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
