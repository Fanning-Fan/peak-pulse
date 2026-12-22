import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Camera,
  Dumbbell,
  Flame,
  Footprints,
  Moon,
  Droplets,
  Scale,
  CheckCircle2,
  Circle,
  ShoppingBag,
  Sparkles,
  Activity,
  Utensils
} from "lucide-react";
import { CONDO_GROCERY_LIST } from "../data/blueprintData";
import { formatFriendlyDate, shiftDateStr } from "../utils/dateAndStats";

export default function TodayView({
  selectedDate,
  todayStr,
  onSelectDate,
  dailyPlan,
  profile,
  dayLog,
  onUpdateDayLog,
  dayMeals,
  dayWorkouts,
  weightSeries,
  onGoToMeals,
  onGoToWorkout,
  onGoToProgress
}) {
  const [showGrocery, setShowGrocery] = useState(false);
  const [checkedGroceries, setCheckedGroceries] = useState({});

  const totalCalories = dayMeals.reduce((s, m) => s + (Number(m.calories) || 0), 0);
  const totalProtein = dayMeals.reduce((s, m) => s + (Number(m.protein) || 0), 0);
  const totalCarbs = dayMeals.reduce((s, m) => s + (Number(m.carbs) || 0), 0);
  const totalFat = dayMeals.reduce((s, m) => s + (Number(m.fat) || 0), 0);

  const calTarget = Number(profile.calorieTarget) || 1950;
  const protTarget = Number(profile.proteinTarget) || 160;
  const carbTarget = Number(profile.carbTarget) || 195;
  const fatTarget = Number(profile.fatTarget) || 60;
  const waterTarget = Number(profile.waterTargetMl) || 2750;

  const calRemaining = calTarget - totalCalories;
  const calPct = Math.min(100, Math.round((totalCalories / Math.max(1, calTarget)) * 100));
  const protPct = Math.min(100, Math.round((totalProtein / Math.max(1, protTarget)) * 100));

  const latestWeightPoint =
    weightSeries.find((p) => p.date === selectedDate) ||
    weightSeries[weightSeries.length - 1] ||
    null;

  const completedWorkoutToday = dayWorkouts.length > 0;
  const stepsVal = Number(dayLog.steps) || 0;
  const stepsPct = Math.min(
    100,
    Math.round((stepsVal / Math.max(1, dailyPlan.stepGoal)) * 100)
  );
  const waterVal = Number(dayLog.waterMl) || 0;

  // SVG Calorie Ring math
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (calPct / 100) * circumference;

  return (
    <div className="view-stack">
      {/* Date Strip */}
      <div className="date-bar card-glass">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectDate(shiftDateStr(selectedDate, -1))}
          aria-label="Previous day"
        >
          <ChevronLeft size={19} />
        </button>

        <div className="date-center">
          <span className="date-label">{formatFriendlyDate(selectedDate, todayStr)}</span>
          <div className="row-center gap-xs">
            <input
              type="date"
              className="date-native-picker"
              value={selectedDate}
              onChange={(e) => e.target.value && onSelectDate(e.target.value)}
            />
            {selectedDate !== todayStr && (
              <button
                type="button"
                className="pill-btn"
                onClick={() => onSelectDate(todayStr)}
              >
                Jump to Today
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectDate(shiftDateStr(selectedDate, 1))}
          aria-label="Next day"
        >
          <ChevronRight size={19} />
        </button>
      </div>

      {/* Today's Blueprint Mission Hero */}
      <section className="card hero-mission-card">
        <div className="row-between wrap-gap">
          <span className="pill pill-cyan">{dailyPlan.phaseBadge}</span>
          <span className="tiny-muted">{dailyPlan.dayName} Playbook</span>
        </div>

        <h2 className="hero-title">{dailyPlan.missionTitle}</h2>
        <p className="hero-summary">{dailyPlan.missionSummary}</p>

        {dailyPlan.postLiftCardioNote && (
          <div className="callout-chip">
            <Sparkles size={15} /> {dailyPlan.postLiftCardioNote}
          </div>
        )}

        <div className="nutrition-rule-box">
          <div className="rule-heading">
            <Utensils size={14} /> {dailyPlan.nutritionRuleTitle}
          </div>
          <p>{dailyPlan.nutritionRuleBody}</p>
        </div>

        <div className="hero-actions">
          {dailyPlan.recommendedWorkoutId ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onGoToWorkout(dailyPlan.recommendedWorkoutId)}
            >
              <Dumbbell size={17} />
              {completedWorkoutToday
                ? "Workout Logged ✓ (View / Edit)"
                : "Open Today's Workout"}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onGoToWorkout("cardio")}
            >
              <Activity size={17} />
              {completedWorkoutToday
                ? "Activity Logged ✓ (Add More)"
                : "Log Pickleball / Walk"}
            </button>
          )}

          <button
            type="button"
            className="btn btn-emerald-outline"
            onClick={() => onGoToMeals("scan")}
          >
            <Camera size={17} /> Snap Meal Photo
          </button>

          {dailyPlan.isSundayCheckIn && (
            <button type="button" className="btn btn-secondary" onClick={onGoToProgress}>
              <Sparkles size={16} /> Sunday Check-In
            </button>
          )}
        </div>
      </section>

      {/* Nutrition Ring + Macro Bars */}
      <section className="card">
        <div className="section-head">
          <div>
            <h3>Calories & Macros</h3>
            <span className="muted-sm">
              {dayMeals.length} {dayMeals.length === 1 ? "meal" : "meals"} logged
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onGoToMeals("presets")}
          >
            + Quick Log
          </button>
        </div>

        <div className="macro-overview-grid">
          <div className="cal-ring-wrap">
            <svg width="128" height="128" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="11"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={calRemaining < -120 ? "#f59e0b" : "#10b981"}
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 64 64)"
              />
            </svg>
            <div className="cal-ring-center">
              <span className="cal-big">
                {calRemaining >= 0 ? calRemaining : `+${Math.abs(calRemaining)}`}
              </span>
              <span className="cal-sub">
                {calRemaining >= 0 ? "kcal left" : "kcal over"}
              </span>
            </div>
          </div>

          <div className="macro-bars-stack">
            <div className="macro-row">
              <div className="row-between">
                <span className="macro-label">
                  <Flame size={13} className="text-emerald" /> Consumed
                </span>
                <strong>
                  {totalCalories} / {calTarget} kcal
                </strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill fill-emerald"
                  style={{ width: `${calPct}%` }}
                />
              </div>
            </div>

            <div className="macro-row">
              <div className="row-between">
                <span className="macro-label">Protein (Muscle & Hunger Shield)</span>
                <strong>
                  {totalProtein}g / {protTarget}g
                </strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill fill-cyan"
                  style={{ width: `${protPct}%` }}
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: "0.65rem", marginTop: "0.2rem" }}>
              <div className="mini-macro-pill">
                <span>Carbs</span>
                <strong>
                  {totalCarbs} / {carbTarget}g
                </strong>
              </div>
              <div className="mini-macro-pill">
                <span>Fats</span>
                <strong>
                  {totalFat} / {fatTarget}g
                </strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Morning Weight + Samsung Watch Steps/Sleep + Water */}
      <div className="dashboard-two-col">
        {/* Morning Scale Weight & Waist */}
        <section className="card">
          <div className="section-head">
            <div className="row-center gap-xs">
              <Scale size={18} className="text-cyan" />
              <h3>Morning Weigh-In</h3>
            </div>
            {dailyPlan.weighInDay && (
              <span className="pill pill-emerald">Weigh-In Day</span>
            )}
          </div>

          <div className="grid-2">
            <label className="field-label">
              Scale Weight (kg)
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 102.4"
                className="input"
                value={dayLog.weightKg ?? ""}
                onChange={(e) => onUpdateDayLog({ weightKg: e.target.value })}
              />
            </label>
            <label className="field-label">
              Waist (cm • every 2 wks)
              <input
                type="number"
                step="0.5"
                placeholder="Belly button"
                className="input"
                value={dayLog.waistCm ?? ""}
                onChange={(e) => onUpdateDayLog({ waistCm: e.target.value })}
              />
            </label>
          </div>

          <div className="stat-footnote">
            {latestWeightPoint ? (
              <>
                7-Day Rolling Average:{" "}
                <strong className="text-emerald">
                  {latestWeightPoint.rollingAvgKg} kg
                </strong>{" "}
                <span className="muted-sm">(focus on weekly trend, ignore daily water jumps)</span>
              </>
            ) : (
              <span className="muted-sm">
                Weigh fasted 3 mornings/week (Mon/Wed/Fri) after bathroom.
              </span>
            )}
          </div>
        </section>

        {/* Samsung Watch Steps & Sleep */}
        <section className="card">
          <div className="section-head">
            <div className="row-center gap-xs">
              <Footprints size={18} className="text-emerald" />
              <h3>Galaxy Watch 7 Tracker</h3>
            </div>
            <span className="pill pill-slate">
              Goal: {dailyPlan.stepGoal.toLocaleString()}
            </span>
          </div>

          <div className="grid-2">
            <label className="field-label">
              Daily Steps
              <input
                type="number"
                step="250"
                placeholder={String(dailyPlan.stepGoal)}
                className="input"
                value={dayLog.steps ?? ""}
                onChange={(e) => onUpdateDayLog({ steps: e.target.value })}
              />
            </label>
            <label className="field-label">
              <span className="row-center gap-xs">
                <Moon size={13} /> Sleep (hrs)
              </span>
              <input
                type="number"
                step="0.25"
                placeholder="7.5"
                className="input"
                value={dayLog.sleepHours ?? ""}
                onChange={(e) => onUpdateDayLog({ sleepHours: e.target.value })}
              />
            </label>
          </div>

          <div className="progress-track" style={{ marginTop: "0.6rem" }}>
            <div
              className="progress-fill fill-emerald"
              style={{ width: `${stepsPct}%` }}
            />
          </div>
          <div className="quick-chip-row" style={{ marginTop: "0.55rem" }}>
            <button
              type="button"
              className="chip-btn"
              onClick={() => onUpdateDayLog({ steps: stepsVal + 1500 })}
            >
              +1,500 (15m Walk)
            </button>
            <button
              type="button"
              className="chip-btn"
              onClick={() => onUpdateDayLog({ steps: stepsVal + 4500 })}
            >
              +4,500 (Pickleball)
            </button>
          </div>
        </section>
      </div>

      {/* Hydration & Blueprint Safety Habits */}
      <div className="dashboard-two-col">
        <section className="card">
          <div className="section-head">
            <div className="row-center gap-xs">
              <Droplets size={18} className="text-cyan" />
              <h3>Hydration (De-Bloat & Cravings)</h3>
            </div>
            <strong>
              {waterVal} / {waterTarget} ml
            </strong>
          </div>
          <div className="progress-track" style={{ marginBottom: "0.7rem" }}>
            <div
              className="progress-fill fill-cyan"
              style={{
                width: `${Math.min(100, Math.round((waterVal / waterTarget) * 100))}%`
              }}
            />
          </div>
          <div className="quick-chip-row">
            <button
              type="button"
              className="chip-btn"
              onClick={() => onUpdateDayLog({ waterMl: waterVal + 250 })}
            >
              +250 ml Glass
            </button>
            <button
              type="button"
              className="chip-btn"
              onClick={() => onUpdateDayLog({ waterMl: waterVal + 500 })}
            >
              +500 ml Tumbler
            </button>
            {waterVal > 0 && (
              <button
                type="button"
                className="chip-btn chip-muted"
                onClick={() =>
                  onUpdateDayLog({ waterMl: Math.max(0, waterVal - 250) })
                }
              >
                -250 ml
              </button>
            )}
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <h3>Blueprint Non-Negotiables</h3>
          </div>
          <div className="habit-list">
            <button
              type="button"
              className={dayLog.veggiesFirstOk ? "habit-item done" : "habit-item"}
              onClick={() =>
                onUpdateDayLog({ veggiesFirstOk: !dayLog.veggiesFirstOk })
              }
            >
              {dayLog.veggiesFirstOk ? (
                <CheckCircle2 size={18} className="text-emerald" />
              ) : (
                <Circle size={18} className="muted" />
              )}
              <div>
                <strong>Veggies & Chicken Before Rice</strong>
                <span>+ 10m walk after meal (cuts insulin spike ~30%)</span>
              </div>
            </button>

            <button
              type="button"
              className={dayLog.caffeineOk ? "habit-item done" : "habit-item"}
              onClick={() => onUpdateDayLog({ caffeineOk: !dayLog.caffeineOk })}
            >
              {dayLog.caffeineOk ? (
                <CheckCircle2 size={18} className="text-emerald" />
              ) : (
                <Circle size={18} className="muted" />
              )}
              <div>
                <strong>≤ 2 Cups Coffee & 8h Bedtime Cutoff</strong>
                <span>Protects blood pressure & deep sleep</span>
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* Condo Grocery Shortlist Drawer */}
      <section className="card">
        <div
          className="row-between clickable"
          onClick={() => setShowGrocery((prev) => !prev)}
        >
          <div className="row-center gap-sm">
            <ShoppingBag size={18} className="text-emerald" />
            <div>
              <h3>Condo Grocery Run Checklist</h3>
              <span className="muted-sm">
                {dailyPlan.isGroceryDay
                  ? "Saturday Restock Day! Tap to check items as you shop."
                  : "Tap anytime during family supermarket runs"}
              </span>
            </div>
          </div>
          <span className="pill pill-slate">{showGrocery ? "Hide" : "Open"}</span>
        </div>

        {(showGrocery || dailyPlan.isGroceryDay) && (
          <div className="grocery-grid" style={{ marginTop: "0.85rem" }}>
            {CONDO_GROCERY_LIST.map((item) => {
              const done = Boolean(checkedGroceries[item]);
              return (
                <button
                  key={item}
                  type="button"
                  className={done ? "grocery-row done" : "grocery-row"}
                  onClick={() =>
                    setCheckedGroceries((p) => ({ ...p, [item]: !p[item] }))
                  }
                >
                  {done ? (
                    <CheckCircle2 size={16} className="text-emerald" />
                  ) : (
                    <Circle size={16} className="muted" />
                  )}
                  <span>{item}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
