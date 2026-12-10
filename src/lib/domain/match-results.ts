export type MatchPhase = "groups" | "elimination" | "final";
export type Side = 0 | 1;

export type MatchSetScore = {
  games: [number, number];
  tieBreak?: [number, number];
};

export type NormalMatchScore = {
  sets: MatchSetScore[];
  superTieBreak?: [number, number];
};

export type ScoreValidation =
  | { valid: true; winner: Side }
  | { valid: false; errors: string[] };

export type MatchClosure = "normal" | "walkover" | "injury";

export type ClosureValidation = { valid: true } | { valid: false; errors: string[] };

/** Enforces the confirmed scoreless closure shape for WO and injury outcomes. */
export function validateMatchClosure(closure: MatchClosure, score?: NormalMatchScore | null): ClosureValidation {
  if (closure === "normal" && !score) {
    return { valid: false, errors: ["A normal completed match requires set scores."] };
  }
  if (closure !== "normal" && score) {
    return { valid: false, errors: ["Walkover and injury closures cannot contain a sporting score."] };
  }
  return { valid: true };
}

export type PhaseFormat = {
  setsToWin: number;
  gamesToWin: number;
  tieBreakAt: number;
  tieBreakPoints: number;
  tieBreakDifference: number;
  superTieBreakPoints?: number;
  superTieBreakDifference?: number;
};

export type MatchFormatConfig = {
  phases: Record<MatchPhase, PhaseFormat>;
};

function validTieBreak(score: [number, number], pointsToWin: number, difference: number) {
  const [a, b] = score;
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a === b) {
    return false;
  }
  const high = Math.max(a, b);
  const low = Math.min(a, b);
  return high >= pointsToWin && high - low >= difference;
}

function setWinner(set: MatchSetScore, format: PhaseFormat, index: number, errors: string[]) {
  const [a, b] = set.games;
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a === b) {
    errors.push(`Set ${index + 1}: games must be distinct non-negative integers.`);
    return null;
  }

  if (set.tieBreak) {
    const isASetScore = a === format.tieBreakAt + 1 && b === format.tieBreakAt;
    const isBSetScore = b === format.tieBreakAt + 1 && a === format.tieBreakAt;
    if (!isASetScore && !isBSetScore) {
      errors.push(`Set ${index + 1}: a tie-break requires games tied at ${format.tieBreakAt}.`);
      return null;
    }
    if (!validTieBreak(set.tieBreak, format.tieBreakPoints, format.tieBreakDifference)) {
      errors.push(`Set ${index + 1}: tie-break must reach ${format.tieBreakPoints} points with a ${format.tieBreakDifference}-point margin.`);
      return null;
    }
    return set.tieBreak[0] > set.tieBreak[1] ? 0 : 1;
  }

  if (a === format.tieBreakAt && b === format.tieBreakAt) {
    errors.push(`Set ${index + 1}: a tie-break is required at ${format.tieBreakAt}-${format.tieBreakAt}.`);
    return null;
  }
  const winnerGames = Math.max(a, b);
  const loserGames = Math.min(a, b);
  if (loserGames >= format.tieBreakAt) {
    errors.push(`Set ${index + 1}: a tie-break is required at ${format.tieBreakAt}-${format.tieBreakAt}.`);
    return null;
  }
  const requiredWinnerGames = loserGames === format.gamesToWin - 1
    ? format.gamesToWin + 1
    : format.gamesToWin;
  if (winnerGames !== requiredWinnerGames) {
    errors.push(`Set ${index + 1}: the game score does not end at the configured target.`);
    return null;
  }
  return a > b ? 0 : 1;
}

/** Validates a completed normal match. WO and injury closures have no score by rule. */
export function validateNormalMatchScore(
  phase: MatchPhase,
  score: NormalMatchScore,
  formats: MatchFormatConfig,
): ScoreValidation {
  const format = formats.phases[phase];
  const errors: string[] = [];

  if (!Array.isArray(score.sets) || score.sets.length === 0) {
    return { valid: false, errors: ["A normal completed match requires set scores."] };
  }

  if (phase !== "final" && score.superTieBreak) {
    errors.push("A super tie-break is only configured for finals.");
  }

  const winners = score.sets.map((set, index) => setWinner(set, format, index, errors));
  if (winners.includes(null)) {
    return { valid: false, errors };
  }

  const wins: [number, number] = [0, 0];
  for (const winner of winners as Side[]) wins[winner] += 1;
  const maxSets = format.setsToWin * 2 - 1;
  if (score.sets.length > maxSets || wins[0] > format.setsToWin || wins[1] > format.setsToWin) {
    errors.push("The score contains more sets than the configured phase allows.");
  }

  if (phase !== "final") {
    if (score.sets.length !== 1) errors.push("This phase is configured for exactly one set.");
    if (score.superTieBreak) errors.push("This phase does not use a super tie-break.");
    if (errors.length) return { valid: false, errors };
    return { valid: true, winner: winners[0] as Side };
  }

  if (wins[0] === 1 && wins[1] === 1) {
    if (!score.superTieBreak) {
      errors.push("A final tied at one set each requires a super tie-break.");
    } else if (!validTieBreak(
      score.superTieBreak,
      format.superTieBreakPoints ?? 10,
      format.superTieBreakDifference ?? 2,
    )) {
      errors.push("The final super tie-break must reach 10 points with a 2-point margin.");
    }
  } else {
    if (score.sets.length !== 2) errors.push("A final decided in two sets must contain exactly two sets.");
    if (score.superTieBreak) errors.push("A super tie-break replaces the third set only when each side won one set.");
  }

  if (errors.length) return { valid: false, errors };
  if (wins[0] === wins[1]) {
    return { valid: true, winner: (score.superTieBreak![0] > score.superTieBreak![1] ? 0 : 1) };
  }
  return { valid: true, winner: wins[0] > wins[1] ? 0 : 1 };
}
