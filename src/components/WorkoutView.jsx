import React, { useState, useEffect } from "react";
import {
  Dumbbell,
  Timer,
  Check,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ShieldAlert,
  Activity,
  Trophy,
  Plus,
  Trash2,
  RotateCcw
} from "lucide-react";
import { WORKOUT_TEMPLATES, CARDIO_PRESETS } from "../data/blueprintData";
import {
  getLastExerciseStats,
  makeId,
  playRestTimerBeep
} from "../utils/dateAndStats";

function buildSessionDraft(templateId, monthNumber, allWorkouts) {
  const tpl = WORKOUT_TEMPLATES[templateId] || WORKOUT_TEMPLATES.workoutA;
  const exercises = tpl.exercises.map((ex) => {
    const numSets =
      ex.defaultSets + (ex.month2ExtraSet && monthNumber >= 2 ? 1 : 0);
    const prev = getLastExerciseStats(allWorkouts, ex.id, ex.targetTopReps);
    const defaultWeight = prev?.suggestedWeight ?? "";

    const sets = Array.from({ length: numSets }, (_, idx) => ({
      setNum: idx + 1,
      weightKg: ex.bodyweightOnly ? 0 : defaultWeight,
      reps: ex.targetTopReps,
      completed: false
    }));

    return {
      exerciseId: ex.id,
      order: ex.order,
      name: ex.name,
      sets
    };
  });

  return {
    templateId: tpl.id,
    startedAt: Date.now(),
    jointFeel: "Knees & back felt great",
    notes: "",
    exercises,
    updatedAt: Date.now()
  };
}

export default function WorkoutView({
  selectedDate,
  dailyPlan,
  allWorkouts,
  dayWorkouts,
  activeDraft,
  onChangeDraft,
  onSaveWorkout,
  onDeleteWorkout,
  requestedTab
}) {
  const defaultTab =
    requestedTab ||
    dailyPlan.recommendedWorkoutId ||
    (dailyPlan.phaseCode === "PHASE_B" ? "primer" : "workoutA");

  const [selectedTab, setSelectedTab] = useState(defaultTab);
  const [expandedCues, setExpandedCues] = useState({});
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [restTotalSeconds, setRestTotalSeconds] = useState(0);
  const [restLabel, setRestLabel] = useState("");

  // Cardio logger state
  const [cardioPresetId, setCardioPresetId] = useState(CARDIO_PRESETS[0].id);
  const [cardioMins, setCardioMins] = useState(CARDIO_PRESETS[0].defaultMins);
  const [cardioNotes, setCardioNotes] = useState("");
  const [justSavedMsg, setJustSavedMsg] = useState("");

  useEffect(() => {
    if (requestedTab) {
      setSelectedTab(requestedTab);
    }
  }, [requestedTab]);

  // Countdown rest timer effect
  useEffect(() => {
    if (restSecondsLeft <= 0) return undefined;
    const id = setInterval(() => {
      setRestSecondsLeft((prev) => {
        if (prev <= 1) {
          playRestTimerBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restSecondsLeft]);

  const isCardioTab = selectedTab === "cardio";
  const currentTemplate = !isCardioTab
    ? WORKOUT_TEMPLATES[selectedTab] || WORKOUT_TEMPLATES.workoutA
    : null;

  // Ensure activeDraft matches selected strength template
  const session =
    !isCardioTab && activeDraft && activeDraft.templateId === currentTemplate.id
      ? activeDraft
      : !isCardioTab
      ? buildSessionDraft(currentTemplate.id, dailyPlan.monthNumber, allWorkouts)
      : null;

  const updateSetField = (exIdx, setIdx, field, value) => {
    if (!session) return;
    const nextExercises = session.exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      const nextSets = ex.sets.map((s, j) =>
        j === setIdx ? { ...s, [field]: value } : s
      );
      return { ...ex, sets: nextSets };
    });
    onChangeDraft({
      ...session,
      exercises: nextExercises,
      updatedAt: Date.now()
    });
  };

  const toggleSetComplete = (exIdx, setIdx, tplExercise) => {
    if (!session) return;
    const targetSet = session.exercises[exIdx].sets[setIdx];
    const nextCompleted = !targetSet.completed;

    updateSetField(exIdx, setIdx, "completed", nextCompleted);

    if (nextCompleted && tplExercise.restSeconds > 0) {
      setRestTotalSeconds(tplExercise.restSeconds);
      setRestSecondsLeft(tplExercise.restSeconds);
      setRestLabel(`${tplExercise.name} • Set ${setIdx + 1} done`);
    }
  };

  const addExtraSet = (exIdx) => {
    if (!session) return;
    const ex = session.exercises[exIdx];
    const lastSet = ex.sets[ex.sets.length - 1] || { weightKg: "", reps: 10 };
    const nextExercises = session.exercises.map((item, idx) =>
      idx === exIdx
        ? {
            ...item,
            sets: [
              ...item.sets,
              {
                setNum: item.sets.length + 1,
                weightKg: lastSet.weightKg,
                reps: lastSet.reps,
                completed: false
              }
            ]
          }
        : item
    );
    onChangeDraft({ ...session, exercises: nextExercises, updatedAt: Date.now() });
  };

  const handleFinishStrengthWorkout = () => {
    if (!session || !currentTemplate) return;
    const completedCount = session.exercises.reduce(
      (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
      0
    );

    const normalizedExercises = session.exercises.map((ex) => ({
      ...ex,
      sets: ex.sets.map((s, idx) => ({
        ...s,
        // If user entered weights/reps and tapped Finish without ticking every box, count first sets if none ticked
        completed: completedCount > 0 ? s.completed : idx === 0
      }))
    }));

    onSaveWorkout({
      id: makeId("wk"),
      date: selectedDate,
      completedAt: new Date().toISOString(),
      type: currentTemplate.id,
      title: currentTemplate.title,
      durationMins: currentTemplate.durationMins,
      jointFeel: session.jointFeel || "Knees & back felt great",
      notes: session.notes || "",
      exercises: normalizedExercises,
      updatedAt: Date.now()
    });

    onChangeDraft(null);
    setRestSecondsLeft(0);
    setJustSavedMsg(`Saved "${currentTemplate.shortName}" to ${selectedDate}!`);
    setTimeout(() => setJustSavedMsg(""), 4500);
  };

  const handleSaveCardio = (e) => {
    e.preventDefault();
    const preset =
      CARDIO_PRESETS.find((c) => c.id === cardioPresetId) || CARDIO_PRESETS[0];
    const mins = Math.max(5, Number(cardioMins) || 30);
    onSaveWorkout({
      id: makeId("cardio"),
      date: selectedDate,
      completedAt: new Date().toISOString(),
      type: "cardio",
      title: preset.title,
      durationMins: mins,
      caloriesBurnedEst: Math.round(mins * preset.kcalPerMin),
      jointFeel: "Zero knee strain",
      notes: cardioNotes.trim(),
      exercises: [],
      updatedAt: Date.now()
    });
    setCardioNotes("");
    setJustSavedMsg(`Logged ${mins}m ${preset.title}!`);
    setTimeout(() => setJustSavedMsg(""), 4500);
  };

  const totalSetsInSession = session
    ? session.exercises.reduce((s, e) => s + e.sets.length, 0)
    : 0;
  const completedSetsInSession = session
    ? session.exercises.reduce(
        (s, e) => s + e.sets.filter((st) => st.completed).length,
        0
      )
    : 0;

  return (
    <div className="view-stack">
      {/* Routine Selector Tabs */}
      <div className="workout-tabs">
        {["primer", "workoutA", "workoutB"].map((id) => {
          const tpl = WORKOUT_TEMPLATES[id];
          const isRecommended = dailyPlan.recommendedWorkoutId === id;
          return (
            <button
              key={id}
              type="button"
              className={selectedTab === id ? "wtab active" : "wtab"}
              onClick={() => setSelectedTab(id)}
            >
              <span>{tpl.shortName}</span>
              {isRecommended && <em className="today-dot">Today</em>}
            </button>
          );
        })}
        <button
          type="button"
          className={selectedTab === "cardio" ? "wtab active" : "wtab"}
          onClick={() => setSelectedTab("cardio")}
        >
          <span>Pickleball / Walk</span>
        </button>
      </div>

      {justSavedMsg && (
        <div className="alert-box alert-emerald">
          <Trophy size={16} /> {justSavedMsg}
        </div>
      )}

      {/* Floating Rest Timer Bar */}
      {restSecondsLeft > 0 && (
        <div className="rest-timer-banner">
          <div>
            <div className="row-center gap-xs">
              <Timer size={16} className="text-emerald" />
              <strong>
                Rest Timer: {Math.floor(restSecondsLeft / 60)}:
                {String(restSecondsLeft % 60).padStart(2, "0")}
              </strong>
            </div>
            <span className="tiny-muted">{restLabel}</span>
          </div>
          <div className="row-center gap-xs">
            <button
              type="button"
              className="chip-btn"
              onClick={() => setRestSecondsLeft((s) => Math.max(0, s - 15))}
            >
              -15s
            </button>
            <button
              type="button"
              className="chip-btn"
              onClick={() => {
                setRestSecondsLeft((s) => s + 15);
                setRestTotalSeconds((t) => Math.max(t, restSecondsLeft + 15));
              }}
            >
              +15s
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setRestSecondsLeft(0)}
            >
              Skip
            </button>
          </div>
          <div
            className="rest-progress-bar"
            style={{
              width: `${Math.min(
                100,
                (restSecondsLeft / Math.max(1, restTotalSeconds)) * 100
              )}%`
            }}
          />
        </div>
      )}

      {/* Strength Workout Coach View */}
      {!isCardioTab && currentTemplate && session && (
        <>
          <section className="card">
            <div className="row-between wrap-gap">
              <div>
                <span className="pill pill-cyan">{currentTemplate.subtitle}</span>
                <h2 style={{ marginTop: 6 }}>{currentTemplate.title}</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                title="Reset current draft inputs"
                onClick={() =>
                  onChangeDraft(
                    buildSessionDraft(
                      currentTemplate.id,
                      dailyPlan.monthNumber,
                      allWorkouts
                    )
                  )
                }
              >
                <RotateCcw size={14} /> Reset Sets
              </button>
            </div>

            <div className="warmup-box">
              <strong>Warm-Up First (~5–6 Mins):</strong>
              <ul>
                {currentTemplate.warmup.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>

            <div className="safety-callout">
              <ShieldAlert size={16} className="text-emerald" />
              <span>{currentTemplate.safetyNote}</span>
            </div>

            <div className="row-between" style={{ marginTop: "0.75rem" }}>
              <span className="muted-sm">Session Progress</span>
              <strong>
                {completedSetsInSession} / {totalSetsInSession} sets completed
              </strong>
            </div>
            <div className="progress-track" style={{ marginTop: "0.35rem" }}>
              <div
                className="progress-fill fill-emerald"
                style={{
                  width: `${Math.round(
                    (completedSetsInSession / Math.max(1, totalSetsInSession)) * 100
                  )}%`
                }}
              />
            </div>
          </section>

          {/* Exercise Cards */}
          {currentTemplate.exercises.map((tplEx, exIdx) => {
            const sessionEx = session.exercises[exIdx];
            const prevStats = getLastExerciseStats(
              allWorkouts,
              tplEx.id,
              tplEx.targetTopReps
            );
            const showHowTo =
              expandedCues[tplEx.id] !== undefined
                ? expandedCues[tplEx.id]
                : exIdx === 0;

            return (
              <section key={tplEx.id} className="card exercise-card">
                <div className="exercise-header">
                  <div className="ex-order-badge">{tplEx.order}</div>
                  <div style={{ flex: 1 }}>
                    <h3>{tplEx.name}</h3>
                    <span className="muted-sm">
                      {tplEx.equipment} • Target: {sessionEx.sets.length} ×{" "}
                      {tplEx.repRange} • Rest {tplEx.restSeconds}s
                    </span>
                  </div>
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() =>
                      setExpandedCues((p) => ({ ...p, [tplEx.id]: !showHowTo }))
                    }
                  >
                    How-To {showHowTo ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                </div>

                {/* Joint Cue & Expandable Step-by-Step Guide */}
                <div className="joint-cue-line">
                  <Sparkles size={13} className="text-cyan" />
                  <span>{tplEx.jointCue}</span>
                </div>

                {showHowTo && (
                  <ol className="howto-steps">
                    {tplEx.howTo.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                )}

                {/* Previous Session & Progressive Overload Hint */}
                {prevStats && (
                  <div className="prev-lift-bar">
                    <span>
                      Last ({prevStats.date}): <strong>{prevStats.summaryStr}</strong>
                    </span>
                    {prevStats.overloadReady && !tplEx.bodyweightOnly && (
                      <span className="pill pill-emerald">
                        +2.5 kg Overload Ready → {prevStats.suggestedWeight} kg!
                      </span>
                    )}
                  </div>
                )}

                {/* Set Logger Table */}
                <div className="sets-table">
                  <div className="sets-head">
                    <span>Set</span>
                    <span>{tplEx.bodyweightOnly ? "Load" : "Weight (kg)"}</span>
                    <span>{tplEx.isTimedSeconds ? "Seconds" : "Reps"}</span>
                    <span>Done</span>
                  </div>

                  {sessionEx.sets.map((st, setIdx) => (
                    <div
                      key={setIdx}
                      className={st.completed ? "set-row completed" : "set-row"}
                    >
                      <span className="set-num">{setIdx + 1}</span>

                      {tplEx.bodyweightOnly ? (
                        <span className="bw-tag">Bodyweight</span>
                      ) : (
                        <input
                          type="number"
                          step="0.5"
                          placeholder="kg"
                          className="set-input"
                          value={st.weightKg}
                          onChange={(e) =>
                            updateSetField(exIdx, setIdx, "weightKg", e.target.value)
                          }
                        />
                      )}

                      <input
                        type="number"
                        className="set-input"
                        value={st.reps}
                        onChange={(e) =>
                          updateSetField(exIdx, setIdx, "reps", e.target.value)
                        }
                      />

                      <button
                        type="button"
                        className={
                          st.completed ? "set-check-btn checked" : "set-check-btn"
                        }
                        onClick={() => toggleSetComplete(exIdx, setIdx, tplEx)}
                        aria-label={`Complete set ${setIdx + 1}`}
                      >
                        <Check size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ marginTop: "0.45rem" }}
                  onClick={() => addExtraSet(exIdx)}
                >
                  <Plus size={14} /> Add Set
                </button>
              </section>
            );
          })}

          {/* Finish & Save Session Card */}
          <section className="card finish-workout-card">
            <h3>Finish & Log Session</h3>
            <div className="grid-2" style={{ marginTop: "0.6rem" }}>
              <label className="field-label">
                How did your knees & lower back feel?
                <select
                  className="input"
                  value={session.jointFeel}
                  onChange={(e) =>
                    onChangeDraft({ ...session, jointFeel: e.target.value })
                  }
                >
                  <option value="Knees & back felt great">
                    Knees & back felt great ✓
                  </option>
                  <option value="Good pump, mild stiffness">
                    Good pump, mild muscle stiffness
                  </option>
                  <option value="Watch knee/back form next session">
                    Watch knee/back form next session
                  </option>
                </select>
              </label>

              <label className="field-label">
                Session Notes (optional)
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Felt strong on Lat Pulldowns!"
                  value={session.notes}
                  onChange={(e) =>
                    onChangeDraft({ ...session, notes: e.target.value })
                  }
                />
              </label>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-block btn-lg"
              style={{ marginTop: "0.85rem" }}
              onClick={handleFinishStrengthWorkout}
            >
              <Trophy size={18} /> Complete & Save {currentTemplate.shortName}
            </button>
          </section>
        </>
      )}

      {/* Pickleball & Active Recovery Cardio Logger */}
      {isCardioTab && (
        <section className="card">
          <div className="row-center gap-xs" style={{ marginBottom: 6 }}>
            <Activity size={19} className="text-emerald" />
            <h2>Pickleball & Knee-Safe Cardio Logger</h2>
          </div>
          <p className="muted-sm">
            Skip pavement jogging for now—pickleball at Ulrak/PikPikol, brisk walking,
            and incline treadmill/cycling torch fat with zero harsh knee impact!
          </p>

          <div className="presets-grid" style={{ marginTop: "0.9rem" }}>
            {CARDIO_PRESETS.map((cp) => (
              <div
                key={cp.id}
                className={
                  cardioPresetId === cp.id
                    ? "preset-card selected-card"
                    : "preset-card clickable"
                }
                onClick={() => {
                  setCardioPresetId(cp.id);
                  setCardioMins(cp.defaultMins);
                }}
              >
                <div className="preset-info">
                  <span className="tiny-badge">{cp.badge}</span>
                  <h4>{cp.title}</h4>
                  <p>{cp.note}</p>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSaveCardio} style={{ marginTop: "0.9rem" }}>
            <div className="grid-2">
              <label className="field-label">
                Duration (minutes)
                <input
                  type="number"
                  className="input"
                  value={cardioMins}
                  onChange={(e) => setCardioMins(e.target.value)}
                />
              </label>
              <label className="field-label">
                Notes (optional)
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Doubles games w/ PikPikol"
                  value={cardioNotes}
                  onChange={(e) => setCardioNotes(e.target.value)}
                />
              </label>
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-block"
              style={{ marginTop: "0.85rem" }}
            >
              <Check size={17} /> Log Cardio / Pickleball Session
            </button>
          </form>
        </section>
      )}

      {/* Logged Sessions on Selected Date */}
      {dayWorkouts.length > 0 && (
        <section className="card">
          <h3>Completed on {selectedDate}</h3>
          <div className="meal-diary-list" style={{ marginTop: "0.6rem" }}>
            {dayWorkouts.map((wk) => (
              <div key={wk.id} className="meal-entry-card">
                <div className="meal-thumb-placeholder">
                  <Dumbbell size={18} />
                </div>
                <div className="meal-entry-body">
                  <span className="tiny-badge">
                    {wk.durationMins} mins • {wk.jointFeel}
                  </span>
                  <h4>{wk.title}</h4>
                  {wk.notes && <p className="meal-tip-tiny">{wk.notes}</p>}
                </div>
                <button
                  type="button"
                  className="icon-btn danger-hover"
                  onClick={() => onDeleteWorkout(wk.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
