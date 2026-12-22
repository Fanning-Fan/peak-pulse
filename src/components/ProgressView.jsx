import React, { useState } from "react";
import {
  TrendingDown,
  Copy,
  Check,
  Award,
  Ruler,
  Footprints,
  Moon,
  Flame,
  Dumbbell,
  Calendar
} from "lucide-react";
import {
  generateSundayCheckInText,
  shiftDateStr
} from "../utils/dateAndStats";
import { WORKOUT_TEMPLATES } from "../data/blueprintData";

function WeightTrendChart({ series, goalWeightKg }) {
  if (!series || series.length === 0) {
    return (
      <div className="empty-box">
        Log your first morning weigh-in on the Today tab to unlock your daily vs. 7-day
        rolling average curve!
      </div>
    );
  }

  const recent = series.slice(-24);
  const values = recent.flatMap((p) => [p.weightKg, p.rollingAvgKg]);
  const minVal = Math.min(...values) - 0.8;
  const maxVal = Math.max(...values) + 0.8;
  const span = Math.max(1.5, maxVal - minVal);

  const W = 560;
  const H = 190;
  const padL = 42;
  const padR = 18;
  const padT = 18;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (i) =>
    recent.length === 1
      ? padL + plotW / 2
      : padL + (i / (recent.length - 1)) * plotW;
  const toY = (v) => padT + ((maxVal - v) / span) * plotH;

  const avgPolyline = recent
    .map((pt, i) => `${toX(i).toFixed(1)},${toY(pt.rollingAvgKg).toFixed(1)}`)
    .join(" ");

  const dailyPolyline = recent
    .map((pt, i) => `${toX(i).toFixed(1)},${toY(pt.weightKg).toFixed(1)}`)
    .join(" ");

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="weight-svg">
        {/* Horizontal reference lines */}
        {[0, 0.5, 1].map((frac) => {
          const y = padT + frac * plotH;
          const val = (maxVal - frac * span).toFixed(1);
          return (
            <g key={frac}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="rgba(148, 163, 184, 0.14)"
                strokeDasharray="4 4"
              />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                fill="#94a3b8"
                fontSize="11"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Daily scale fluctuation line */}
        {recent.length > 1 && (
          <polyline
            fill="none"
            stroke="rgba(56, 189, 248, 0.35)"
            strokeWidth="1.75"
            strokeDasharray="3 3"
            points={dailyPolyline}
          />
        )}

        {/* 7-day rolling average line */}
        {recent.length > 1 && (
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={avgPolyline}
          />
        )}

        {/* Points */}
        {recent.map((pt, i) => (
          <g key={pt.date}>
            <circle
              cx={toX(i)}
              cy={toY(pt.weightKg)}
              r="3.2"
              fill="#38bdf8"
              opacity="0.7"
            />
            <circle
              cx={toX(i)}
              cy={toY(pt.rollingAvgKg)}
              r="4.5"
              fill="#10b981"
              stroke="#090d16"
              strokeWidth="1.5"
            />
          </g>
        ))}

        {/* First & last date labels */}
        <text x={padL} y={H - 6} fill="#94a3b8" fontSize="11">
          {recent[0].date.slice(5)}
        </text>
        {recent.length > 1 && (
          <text
            x={W - padR}
            y={H - 6}
            textAnchor="end"
            fill="#94a3b8"
            fontSize="11"
          >
            {recent[recent.length - 1].date.slice(5)}
          </text>
        )}
      </svg>

      <div className="chart-legend">
        <span>
          <i className="dot dot-emerald" /> 7-Day Rolling Average (True Trend)
        </span>
        <span>
          <i className="dot dot-cyan" /> Daily Scale Weight
        </span>
        <span className="muted-sm">Goal: {goalWeightKg} kg</span>
      </div>
    </div>
  );
}

export default function ProgressView({
  todayStr,
  selectedDate,
  profile,
  dailyLogs,
  meals,
  workouts,
  weightSeries,
  onUpdateDayLog
}) {
  const [copied, setCopied] = useState(false);

  const startWeight =
    Number(profile.startWeightKg) ||
    (weightSeries[0]?.weightKg ?? 102.8);
  const latestPoint = weightSeries[weightSeries.length - 1] || null;
  const currentAvg = latestPoint ? latestPoint.rollingAvgKg : startWeight;
  const weightDelta = Number((currentAvg - startWeight).toFixed(1));
  const goalWeight = Number(profile.goalWeightKg) || 70;
  const ninetyDayTargetLoss = Number(profile.ninetyDayTargetLossKg) || 11;
  const lostSoFar = Math.max(0, Number((startWeight - currentAvg).toFixed(1)));
  const ninetyDayPct = Math.min(
    100,
    Math.round((lostSoFar / Math.max(1, ninetyDayTargetLoss)) * 100)
  );

  // Waist entries
  const waistEntries = Object.entries(dailyLogs)
    .filter(([, l]) => Number(l?.waistCm) > 20)
    .map(([date, l]) => ({ date, waistCm: Number(l.waistCm) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const latestWaist = waistEntries[waistEntries.length - 1]?.waistCm ?? null;
  const firstWaist = waistEntries[0]?.waistCm ?? null;
  const waistDelta =
    latestWaist && firstWaist
      ? Number((latestWaist - firstWaist).toFixed(1))
      : null;

  // Last 7 days rollup ending at selectedDate
  const last7Dates = Array.from({ length: 7 }, (_, i) =>
    shiftDateStr(selectedDate, -(6 - i))
  );
  const last7Set = new Set(last7Dates);

  const weekWorkouts = workouts.filter(
    (w) => last7Set.has(w.date) && w.type !== "cardio"
  );
  const weekCardio = workouts.filter(
    (w) => last7Set.has(w.date) && w.type === "cardio"
  );

  const stepsVals = last7Dates
    .map((d) => Number(dailyLogs[d]?.steps))
    .filter((v) => v > 0);
  const avgSteps = stepsVals.length
    ? Math.round(stepsVals.reduce((a, b) => a + b, 0) / stepsVals.length)
    : 0;

  const sleepVals = last7Dates
    .map((d) => Number(dailyLogs[d]?.sleepHours))
    .filter((v) => v > 0);
  const avgSleep = sleepVals.length
    ? (sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length).toFixed(1)
    : "—";

  const mealDays = last7Dates.filter((d) => meals.some((m) => m.date === d));
  const avgProtein = mealDays.length
    ? Math.round(
        mealDays.reduce(
          (sum, d) =>
            sum +
            meals
              .filter((m) => m.date === d)
              .reduce((s, m) => s + (Number(m.protein) || 0), 0),
          0
        ) / mealDays.length
      )
    : 0;

  // Top Lifts PR board
  const keyExercises = [
    ...WORKOUT_TEMPLATES.workoutA.exercises.slice(0, 4),
    ...WORKOUT_TEMPLATES.workoutB.exercises.slice(0, 4)
  ];
  const prRecords = keyExercises
    .map((ex) => {
      let bestWeight = 0;
      let bestReps = 0;
      let bestDate = "";
      for (const wk of workouts) {
        if (!Array.isArray(wk.exercises)) continue;
        const found = wk.exercises.find((e) => e.exerciseId === ex.id);
        if (!found || !Array.isArray(found.sets)) continue;
        for (const st of found.sets) {
          const w = Number(st.weightKg) || 0;
          const r = Number(st.reps) || 0;
          if (st.completed && (w > bestWeight || (w === bestWeight && r > bestReps))) {
            bestWeight = w;
            bestReps = r;
            bestDate = wk.date;
          }
        }
      }
      return bestWeight > 0
        ? { id: ex.id, name: ex.name, bestWeight, bestReps, bestDate }
        : null;
    })
    .filter(Boolean);

  const currentDietScore = dailyLogs[selectedDate]?.dietScore ?? 9;

  const checkInText = generateSundayCheckInText({
    endDateStr: selectedDate,
    dailyLogs,
    meals,
    workouts,
    profile
  });

  const handleCopyCheckIn = async () => {
    try {
      await navigator.clipboard.writeText(checkInText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2800);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="view-stack">
      {/* Top KPI Cards */}
      <div className="kpi-grid">
        <div className="card kpi-card">
          <span className="tiny-label">
            <TrendingDown size={13} /> 7-Day Rolling Weight
          </span>
          <strong>{latestPoint ? `${currentAvg} kg` : "— kg"}</strong>
          <span className={weightDelta <= 0 ? "text-emerald tiny" : "tiny-muted"}>
            {latestPoint
              ? `${weightDelta <= 0 ? "" : "+"}${weightDelta} kg from ${startWeight} kg`
              : `Start: ${startWeight} kg`}
          </span>
        </div>

        <div className="card kpi-card">
          <span className="tiny-label">
            <Ruler size={13} /> Belly-Button Waist
          </span>
          <strong>{latestWaist ? `${latestWaist} cm` : "— cm"}</strong>
          <span className="tiny-muted">
            {waistDelta !== null
              ? `${waistDelta <= 0 ? "" : "+"}${waistDelta} cm change`
              : "Log every 2 weeks"}
          </span>
        </div>

        <div className="card kpi-card">
          <span className="tiny-label">
            <Dumbbell size={13} /> 7-Day Workouts
          </span>
          <strong>
            {weekWorkouts.length}/3{" "}
            {weekCardio.length > 0 ? `+ ${weekCardio.length} cardio` : ""}
          </strong>
          <span className="tiny-muted">Blueprint 3-day split</span>
        </div>

        <div className="card kpi-card">
          <span className="tiny-label">
            <Footprints size={13} /> 7-Day Watch Avg
          </span>
          <strong>{avgSteps ? avgSteps.toLocaleString() : "—"}</strong>
          <span className="tiny-muted">
            <Moon size={11} /> Sleep: {avgSleep}h • <Flame size={11} /> {avgProtein}g P
          </span>
        </div>
      </div>

      {/* 90-Day Blueprint Milestone Bar */}
      <section className="card">
        <div className="row-between">
          <div>
            <h3>90-Day Transformation Milestone (-{ninetyDayTargetLoss} kg)</h3>
            <span className="muted-sm">
              Start: {startWeight} kg → 90-Day Target:{" "}
              {(startWeight - ninetyDayTargetLoss).toFixed(1)} kg (Long-term: {goalWeight}{" "}
              kg)
            </span>
          </div>
          <strong className="text-emerald">{ninetyDayPct}%</strong>
        </div>
        <div className="progress-track" style={{ marginTop: "0.65rem" }}>
          <div
            className="progress-fill fill-emerald"
            style={{ width: `${ninetyDayPct}%` }}
          />
        </div>
      </section>

      {/* Weight Trend SVG Chart */}
      <section className="card">
        <div className="section-head">
          <div>
            <h3>Weight Trend (Rolling Average vs. Daily Scale)</h3>
            <span className="muted-sm">
              Never stress single-day sodium or muscle water jumps—watch the green curve!
            </span>
          </div>
        </div>
        <WeightTrendChart series={weightSeries} goalWeightKg={goalWeight} />
      </section>

      {/* 1-Click Weekly Sunday Check-In Generator */}
      <section className="card checkin-card">
        <div className="row-between wrap-gap">
          <div>
            <span className="pill pill-emerald" style={{ marginBottom: 6 }}>
              <Calendar size={12} /> Blueprint Section 6 • Sunday Check-In
            </span>
            <h3>1-Click Weekly Sunday Check-In</h3>
            <span className="muted-sm">
              Auto-compiled from your past 7 days ending {selectedDate}. Copy & paste on
              Sunday night!
            </span>
          </div>

          <label className="diet-score-inline">
            <span>Diet Score (1–10):</span>
            <input
              type="number"
              min="1"
              max="10"
              className="input input-sm"
              value={currentDietScore}
              onChange={(e) =>
                onUpdateDayLog({ dietScore: Number(e.target.value) || 8 })
              }
            />
          </label>
        </div>

        <pre className="checkin-pre">{checkInText}</pre>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleCopyCheckIn}
        >
          {copied ? (
            <>
              <Check size={16} /> Copied to Clipboard!
            </>
          ) : (
            <>
              <Copy size={16} /> Copy Weekly Check-In Summary
            </>
          )}
        </button>
      </section>

      {/* Strength PRs */}
      <section className="card">
        <div className="section-head">
          <div className="row-center gap-xs">
            <Award size={19} className="text-cyan" />
            <h3>Anytime Fitness Top Lift PRs</h3>
          </div>
        </div>

        {prRecords.length === 0 ? (
          <div className="empty-box">
            Complete your first weighted gym session on the Workout tab to see your
            personal records here!
          </div>
        ) : (
          <div className="pr-grid">
            {prRecords.map((pr) => (
              <div key={pr.id} className="pr-item">
                <div>
                  <strong>{pr.name}</strong>
                  <span className="tiny-muted">{pr.bestDate}</span>
                </div>
                <span className="pill pill-cyan">
                  {pr.bestWeight} kg × {pr.bestReps}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
