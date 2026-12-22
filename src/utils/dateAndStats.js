/**
 * Returns YYYY-MM-DD in Cebu/Manila timezone (UTC+8) so late-night logging
 * always lands on the right local calendar day.
 */
export function getTodayDateStr() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeLabel() {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date());
}

export function shiftDateStr(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function formatFriendlyDate(dateStr, todayStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  const shortLabel = dt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
  if (dateStr === todayStr) return `Today • ${shortLabel}`;
  if (dateStr === shiftDateStr(todayStr, -1)) return `Yesterday • ${shortLabel}`;
  if (dateStr === shiftDateStr(todayStr, 1)) return `Tomorrow • ${shortLabel}`;
  return shortLabel;
}

export function makeId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Computes weight entries sorted ascending by date, with 7-day rolling averages.
 */
export function computeWeightSeries(dailyLogs = {}) {
  const points = Object.entries(dailyLogs)
    .filter(([, log]) => Number(log?.weightKg) > 20)
    .map(([date, log]) => ({
      date,
      weightKg: Number(log.weightKg),
      waistCm: Number(log.waistCm) > 20 ? Number(log.waistCm) : null
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return points.map((pt, idx) => {
    const startCut = shiftDateStr(pt.date, -6);
    const windowPts = points
      .slice(0, idx + 1)
      .filter((p) => p.date >= startCut && p.date <= pt.date);
    const avg =
      windowPts.reduce((sum, p) => sum + p.weightKg, 0) /
      Math.max(1, windowPts.length);
    return {
      ...pt,
      rollingAvgKg: Number(avg.toFixed(2))
    };
  });
}

/**
 * Finds the most recent logged performance for a given exerciseId, and determines
 * whether Uziah hit the top of the rep range on all sets (triggering +2.5kg overload!).
 */
export function getLastExerciseStats(workouts = [], exerciseId, targetTopReps = 12) {
  const sorted = [...workouts]
    .filter((w) => Array.isArray(w.exercises))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  for (const session of sorted) {
    const ex = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex || !Array.isArray(ex.sets)) continue;
    const completedSets = ex.sets.filter(
      (s) => s.completed && (Number(s.reps) > 0 || Number(s.weightKg) > 0)
    );
    if (completedSets.length === 0) continue;

    const topWeight = Math.max(...completedSets.map((s) => Number(s.weightKg) || 0));
    const summaryStr = completedSets
      .map((s) =>
        Number(s.weightKg) > 0 ? `${s.weightKg}kg×${s.reps}` : `${s.reps} reps`
      )
      .join(", ");

    const hitAllTopReps =
      completedSets.length >= 2 &&
      completedSets.every((s) => Number(s.reps) >= targetTopReps);

    return {
      date: session.date,
      topWeight,
      sets: completedSets,
      summaryStr,
      overloadReady: hitAllTopReps,
      suggestedWeight: hitAllTopReps && topWeight > 0 ? topWeight + 2.5 : topWeight
    };
  }
  return null;
}

/**
 * Builds the 4-line Weekly Sunday Check-In message from the last 7 days of logs.
 */
export function generateSundayCheckInText({
  endDateStr,
  dailyLogs = {},
  meals = [],
  workouts = [],
  profile = {}
}) {
  const dates = [];
  for (let i = 6; i >= 0; i--) {
    dates.push(shiftDateStr(endDateStr, -i));
  }
  const dateSet = new Set(dates);

  const weights = dates
    .map((d) => Number(dailyLogs[d]?.weightKg))
    .filter((w) => w > 20);
  const avgWeight = weights.length
    ? `${(weights.reduce((a, b) => a + b, 0) / weights.length).toFixed(1)} kg (${weights.length} weigh-ins)`
    : "No weigh-ins logged yet this week";

  const waists = Object.entries(dailyLogs)
    .filter(([d, l]) => d <= endDateStr && Number(l?.waistCm) > 20)
    .sort((a, b) => b[0].localeCompare(a[0]));
  const latestWaist = waists.length ? ` | Waist: ${waists[0][1].waistCm} cm` : "";

  const weekWorkouts = workouts.filter((w) => dateSet.has(w.date));
  const strengthSessions = weekWorkouts.filter((w) => w.type !== "cardio");
  const cardioSessions = weekWorkouts.filter((w) => w.type === "cardio");

  const liftHighlights = [];
  for (const w of strengthSessions.slice(0, 3)) {
    if (Array.isArray(w.exercises)) {
      const topEx = w.exercises[1] || w.exercises[0];
      if (topEx && Array.isArray(topEx.sets) && topEx.sets[0]) {
        const bestSet = topEx.sets.find((s) => s.completed) || topEx.sets[0];
        if (Number(bestSet.weightKg) > 0) {
          liftHighlights.push(`${topEx.name}: ${bestSet.weightKg}kg×${bestSet.reps}`);
        }
      }
    }
  }
  const jointNotes = strengthSessions
    .map((w) => w.jointFeel)
    .filter(Boolean);
  const jointSummary = jointNotes.length
    ? jointNotes[jointNotes.length - 1]
    : "Knees & back felt solid";

  const stepsArr = dates
    .map((d) => Number(dailyLogs[d]?.steps))
    .filter((s) => s > 0);
  const avgSteps = stepsArr.length
    ? `${Math.round(stepsArr.reduce((a, b) => a + b, 0) / stepsArr.length).toLocaleString()} steps/day`
    : "not logged";

  const sleepArr = dates
    .map((d) => Number(dailyLogs[d]?.sleepHours))
    .filter((s) => s > 0);
  const avgSleep = sleepArr.length
    ? `${(sleepArr.reduce((a, b) => a + b, 0) / sleepArr.length).toFixed(1)} hrs/night`
    : "not logged";

  const daysWithMeals = dates.filter((d) => meals.some((m) => m.date === d));
  let avgKcalStr = "not logged";
  let avgProtStr = "";
  if (daysWithMeals.length > 0) {
    const totalKcal = daysWithMeals.reduce(
      (sum, d) =>
        sum +
        meals
          .filter((m) => m.date === d)
          .reduce((s, m) => s + (Number(m.calories) || 0), 0),
      0
    );
    const totalProt = daysWithMeals.reduce(
      (sum, d) =>
        sum +
        meals
          .filter((m) => m.date === d)
          .reduce((s, m) => s + (Number(m.protein) || 0), 0),
      0
    );
    avgKcalStr = `${Math.round(totalKcal / daysWithMeals.length)} kcal/day`;
    avgProtStr = `, ${Math.round(totalProt / daysWithMeals.length)}g protein/day`;
  }

  const dietScores = dates
    .map((d) => Number(dailyLogs[d]?.dietScore))
    .filter((s) => s >= 1 && s <= 10);
  const avgDietScore = dietScores.length
    ? `${(dietScores.reduce((a, b) => a + b, 0) / dietScores.length).toFixed(1)}/10`
    : daysWithMeals.length >= 5
    ? "8.5/10"
    : "—/10";

  return [
    `Weekly Sunday Check-In (${dates[0]} to ${endDateStr})`,
    `1. Morning Weight Average: ${avgWeight}${latestWaist}`,
    `2. Workouts Completed: ${strengthSessions.length}/3 lifting${
      cardioSessions.length ? ` + ${cardioSessions.length} pickleball/cardio` : ""
    }${liftHighlights.length ? ` (${liftHighlights.join("; ")})` : ""} • Joints: ${jointSummary}`,
    `3. Samsung Watch Averages: ${avgSteps} | Sleep: ${avgSleep}`,
    `4. Diet Score: ${avgDietScore} (Avg intake: ${avgKcalStr}${avgProtStr} vs ${
      profile.calorieTarget || 1950
    } kcal target)`
  ].join("\n");
}

/**
 * Plays a gentle dual-tone completion chime using Web Audio API when rest timer finishes.
 */
export function playRestTimerBeep() {
  try {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate([180, 90, 220]);
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + startOffset + duration
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration);
    };
    playTone(660, 0, 0.16);
    playTone(880, 0.19, 0.26);
  } catch {
    // Ignore audio errors if browser blocked autoplay
  }
}
