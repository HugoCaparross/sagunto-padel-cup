export type ScheduleMatch = {
  id: string;
  pairIds: [string, string] | null;
  courtId: string | null;
  startAt: string | null;
  endAt: string | null;
  turnId: string | null;
};

export type ScheduleTurn = {
  id: string;
  order: number;
  startsAt: string | null;
};

export type AvailabilityWindow = {
  courtId: string;
  startsAt: string;
  endsAt: string;
};

export type ScheduleRules = {
  minimumRestMinutes?: number | null;
  availability: AvailabilityWindow[];
};

export type ScheduleIssue = {
  ruleId: "PL-04" | "PL-05" | "PL-07" | "PL-08" | "CL-04" | "CL-06" | "TURNO-01";
  matchId?: string;
  message: string;
};

type IntervalMatch = ScheduleMatch & { start: number; end: number };

function parseTime(value: string | null) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function overlaps(a: IntervalMatch, b: IntervalMatch) {
  return a.start < b.end && b.start < a.end;
}

function getIntervals(matches: ScheduleMatch[]) {
  const intervals: IntervalMatch[] = [];
  const issues: ScheduleIssue[] = [];

  for (const match of matches) {
    const start = parseTime(match.startAt);
    const end = parseTime(match.endAt);
    if (start === null || end === null || end <= start) continue;
    intervals.push({ ...match, start, end });
  }

  for (let i = 0; i < intervals.length; i += 1) {
    for (let j = i + 1; j < intervals.length; j += 1) {
      const current = intervals[i];
      const other = intervals[j];
      if (!overlaps(current, other)) continue;

      if (current.courtId && current.courtId === other.courtId) {
        issues.push({
          ruleId: "PL-04",
          matchId: other.id,
          message: `Court ${current.courtId} overlaps matches ${current.id} and ${other.id}.`,
        });
      }

      const currentPairs: readonly string[] = current.pairIds ?? [];
      const otherPairs: readonly string[] = other.pairIds ?? [];
      if (currentPairs.some((pairId) => otherPairs.includes(pairId))) {
        issues.push({
          ruleId: "PL-04",
          matchId: other.id,
          message: `A pair is assigned to overlapping matches ${current.id} and ${other.id}.`,
        });
      }
    }
  }

  return { intervals, issues };
}

/** Rejects hard court and pair conflicts when saving complete draft assignments. */
export function validateScheduleConflicts(matches: ScheduleMatch[]): ScheduleIssue[] {
  return getIntervals(matches).issues;
}

/** Validates the complete competition schedule before it can be published. */
export function validateScheduleForPublication(
  matches: ScheduleMatch[],
  turns: ScheduleTurn[],
  rules: ScheduleRules,
): ScheduleIssue[] {
  const issues = validateScheduleConflicts(matches);
  const intervalData = getIntervals(matches);
  const intervalById = new Map(intervalData.intervals.map((match) => [match.id, match]));

  if (matches.length === 0) {
    issues.push({ ruleId: "PL-05", message: "A schedule with no matches cannot be published." });
  }
  if (rules.minimumRestMinutes !== undefined
    && rules.minimumRestMinutes !== null
    && (!Number.isFinite(rules.minimumRestMinutes) || rules.minimumRestMinutes < 0)) {
    issues.push({ ruleId: "CL-06", message: "Configured minimum rest must be a non-negative number of minutes." });
  }
  if (rules.availability.length === 0) {
    issues.push({ ruleId: "PL-07", message: "Court and time availability must be configured before publication." });
  }

  const turnById = new Map<string, ScheduleTurn>();
  const turnOrderSet = new Set<number>();
  for (const turn of turns) {
    if (turnById.has(turn.id) || turnOrderSet.has(turn.order)) {
      issues.push({ ruleId: "TURNO-01", message: "Turn IDs and order values must be unique." });
    }
    turnById.set(turn.id, turn);
    turnOrderSet.add(turn.order);
  }

  const sortedTurns = [...turns].sort((a, b) => a.order - b.order);
  let previousTurnStart = Number.NEGATIVE_INFINITY;
  for (const turn of sortedTurns) {
    const start = parseTime(turn.startsAt);
    if (start === null) {
      issues.push({ ruleId: "PL-05", message: `Turn ${turn.id} is missing a valid start time.` });
      continue;
    }
    if (start < previousTurnStart) {
      issues.push({ ruleId: "CL-06", message: `Turn ${turn.id} starts before an earlier turn.` });
    }
    previousTurnStart = start;
  }

  const matchesByTurn = new Map<string, ScheduleMatch[]>();
  const pairMatches = new Map<string, IntervalMatch[]>();
  for (const match of matches) {
    const interval = intervalById.get(match.id);
    if (!match.courtId || !interval || !match.pairIds || !match.turnId) {
      issues.push({ ruleId: "PL-05", matchId: match.id, message: "Match court, times, pairs, and turn must be assigned." });
      continue;
    }
    if (match.pairIds[0] === match.pairIds[1]) {
      issues.push({ ruleId: "PL-05", matchId: match.id, message: "A match must contain two distinct pairs." });
    }
    if (!turnById.has(match.turnId)) {
      issues.push({ ruleId: "TURNO-01", matchId: match.id, message: `Turn ${match.turnId} is not configured.` });
      continue;
    }

    const turnMatches = matchesByTurn.get(match.turnId) ?? [];
    turnMatches.push(match);
    matchesByTurn.set(match.turnId, turnMatches);

    for (const pairId of match.pairIds) {
      const pairAssignments = pairMatches.get(pairId) ?? [];
      pairAssignments.push(interval);
      pairMatches.set(pairId, pairAssignments);
    }

    const start = interval.start;
    const end = interval.end;
    const inAvailability = rules.availability.some((window) => {
      const windowStart = parseTime(window.startsAt);
      const windowEnd = parseTime(window.endsAt);
      return window.courtId === match.courtId
        && windowStart !== null
        && windowEnd !== null
        && windowEnd > windowStart
        && start >= windowStart
        && end <= windowEnd;
    });
    if (!inAvailability) {
      issues.push({ ruleId: "PL-07", matchId: match.id, message: "Match is outside the configured court availability." });
    }
  }

  for (const turn of turns) {
    if (!matchesByTurn.has(turn.id)) {
      issues.push({ ruleId: "TURNO-01", message: `Turn ${turn.id} has no matches and cannot be published as an empty round.` });
    }
  }

  const turnIndex = new Map(sortedTurns.map((turn, index) => [turn.id, index]));
  for (const [pairId, assignments] of pairMatches) {
    assignments.sort((a, b) => a.start - b.start);

    if (rules.minimumRestMinutes !== undefined && rules.minimumRestMinutes !== null) {
      for (let index = 1; index < assignments.length; index += 1) {
        const previous = assignments[index - 1];
        const current = assignments[index];
        const restMinutes = (current.start - previous.end) / 60_000;
        if (restMinutes < rules.minimumRestMinutes) {
          issues.push({
            ruleId: "CL-06",
            matchId: current.id,
            message: `Pair ${pairId} has ${Math.max(0, restMinutes)} minutes of rest; ${rules.minimumRestMinutes} are required.`,
          });
        }
      }
    }

    for (let index = 2; index < assignments.length; index += 1) {
      const first = assignments[index - 2];
      const second = assignments[index - 1];
      const third = assignments[index];
      const firstTurn = first.turnId ? turnIndex.get(first.turnId) : undefined;
      const secondTurn = second.turnId ? turnIndex.get(second.turnId) : undefined;
      const thirdTurn = third.turnId ? turnIndex.get(third.turnId) : undefined;
      if (firstTurn !== undefined && secondTurn !== undefined && thirdTurn !== undefined
        && secondTurn - firstTurn === 1 && thirdTurn - secondTurn < 2) {
        issues.push({
          ruleId: "CL-04",
          matchId: third.id,
          message: `Pair ${pairId} needs one full global turn without a match before its third consecutive assignment.`,
        });
      }
    }
  }

  return issues;
}
