import React, { useState, useRef } from "react";
import {
  Camera,
  Image as ImageIcon,
  Sparkles,
  Plus,
  Trash2,
  ChefHat,
  Check,
  AlertTriangle,
  Utensils,
  Loader2,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { MEAL_PRESETS, CONDO_RECIPES } from "../data/blueprintData";
import { processMealPhoto } from "../utils/imageUtils";
import { getCurrentTimeLabel, makeId } from "../utils/dateAndStats";

const MEAL_SLOTS = ["Breakfast", "Lunch", "Dinner", "Night Armor", "Snack"];

export default function MealsView({
  selectedDate,
  dayMeals,
  profile,
  auth,
  onAddMeal,
  onDeleteMeal,
  initialFocusMode
}) {
  const [slot, setSlot] = useState(() => {
    const hr = new Date().getHours();
    if (hr < 11) return "Breakfast";
    if (hr < 15) return "Lunch";
    if (hr < 21) return "Dinner";
    return "Night Armor";
  });

  const [photoPreview, setPhotoPreview] = useState("");
  const [aiImagePayload, setAiImagePayload] = useState("");
  const [thumbPayload, setThumbPayload] = useState("");
  const [description, setDescription] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [scanError, setScanError] = useState("");

  // Editable draft returned by AI or manual form
  const [draft, setDraft] = useState(null);
  const [showRecipes, setShowRecipes] = useState(false);
  const [showManual, setShowManual] = useState(false);

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const totalCalories = dayMeals.reduce((s, m) => s + (Number(m.calories) || 0), 0);
  const totalProtein = dayMeals.reduce((s, m) => s + (Number(m.protein) || 0), 0);

  const handleFileChosen = async (file) => {
    if (!file) return;
    setScanError("");
    try {
      const { aiDataUrl, thumbnailDataUrl } = await processMealPhoto(file);
      setPhotoPreview(aiDataUrl);
      setAiImagePayload(aiDataUrl);
      setThumbPayload(thumbnailDataUrl);
    } catch (err) {
      setScanError(err.message || "Could not process photo.");
    }
  };

  const handlePaste = async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          await handleFileChosen(file);
          break;
        }
      }
    }
  };

  const handleAnalyzeWithAI = async () => {
    if (!aiImagePayload && !description.trim()) {
      setScanError("Snap/choose a photo or type what you ate first.");
      return;
    }
    setAnalyzing(true);
    setScanError("");
    try {
      const res = await fetch("https://peak-pulse-api.uziah-eslit.workers.dev/api/analyze-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: auth?.handle,
          pin: auth?.pin,
          imageBase64: aiImagePayload || undefined,
          description: description.trim() || undefined,
          mealSlot: slot
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || "AI meal scanner unavailable right now.");
      }

      setDraft({
        slot,
        name: data.analysis.mealName,
        calories: data.analysis.calories,
        protein: data.analysis.protein,
        carbs: data.analysis.carbs,
        fat: data.analysis.fat,
        sodiumLevel: data.analysis.sodiumLevel || "moderate",
        coachTip: data.analysis.coachTip || "",
        items: data.analysis.items || [],
        source: data.analysis.source || "ai",
        thumbnailDataUrl: thumbPayload || ""
      });
    } catch (err) {
      setScanError(err.message || "Failed to analyze meal.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveDraft = () => {
    if (!draft) return;
    onAddMeal({
      id: makeId("meal"),
      date: selectedDate,
      time: getCurrentTimeLabel(),
      slot: draft.slot || slot,
      name: draft.name || "Logged Meal",
      calories: Math.max(0, Math.round(Number(draft.calories) || 0)),
      protein: Math.max(0, Math.round(Number(draft.protein) || 0)),
      carbs: Math.max(0, Math.round(Number(draft.carbs) || 0)),
      fat: Math.max(0, Math.round(Number(draft.fat) || 0)),
      sodiumLevel: draft.sodiumLevel || "low",
      coachTip: draft.coachTip || "",
      items: draft.items || [],
      thumbnailDataUrl: draft.thumbnailDataUrl || "",
      updatedAt: Date.now()
    });
    setDraft(null);
    setPhotoPreview("");
    setAiImagePayload("");
    setThumbPayload("");
    setDescription("");
    setShowManual(false);
  };

  const handleQuickLogPreset = (preset) => {
    onAddMeal({
      id: makeId("meal"),
      date: selectedDate,
      time: getCurrentTimeLabel(),
      slot: preset.slot || slot,
      name: preset.name,
      calories: preset.calories,
      protein: preset.protein,
      carbs: preset.carbs,
      fat: preset.fat,
      sodiumLevel: preset.sodiumLevel || "low",
      coachTip: preset.coachTip || "",
      items: preset.items || [],
      thumbnailDataUrl: "",
      updatedAt: Date.now()
    });
  };

  const openBlankManual = () => {
    setShowManual(true);
    setDraft({
      slot,
      name: "",
      calories: 500,
      protein: 40,
      carbs: 45,
      fat: 15,
      sodiumLevel: "low",
      coachTip: "Manual nutrition log.",
      items: [],
      source: "manual",
      thumbnailDataUrl: thumbPayload || ""
    });
  };

  return (
    <div className="view-stack" onPaste={handlePaste}>
      {/* Daily Summary Strip */}
      <div className="card-glass summary-strip">
        <div>
          <span className="tiny-label">Logged Today</span>
          <strong>
            {totalCalories} / {profile.calorieTarget || 1950} kcal
          </strong>
        </div>
        <div>
          <span className="tiny-label">Protein</span>
          <strong className="text-cyan">
            {totalProtein} / {profile.proteinTarget || 160}g
          </strong>
        </div>
        <div>
          <span className="tiny-label">Remaining</span>
          <strong className="text-emerald">
            {(profile.calorieTarget || 1950) - totalCalories} kcal
          </strong>
        </div>
      </div>

      {/* AI Photo & Quick Text Meal Scanner */}
      <section className="card scanner-card">
        <div className="section-head">
          <div>
            <span className="pill pill-emerald" style={{ marginBottom: 6 }}>
              <Sparkles size={12} /> AI Vision + Filipino Food Calibration
            </span>
            <h3>Snap or Describe Your Meal</h3>
            <span className="muted-sm">
              Take a photo of your plate, upload from gallery, paste a screenshot, or type
              what you ate.
            </span>
          </div>
        </div>

        {/* Meal Slot Pills */}
        <div className="slot-pills">
          {MEAL_SLOTS.map((s) => (
            <button
              key={s}
              type="button"
              className={slot === s ? "slot-pill active" : "slot-pill"}
              onClick={() => {
                setSlot(s);
                if (draft) setDraft({ ...draft, slot: s });
              }}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Hidden file inputs: camera vs gallery */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: "none" }}
          onChange={(e) => handleFileChosen(e.target.files?.[0])}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={(e) => handleFileChosen(e.target.files?.[0])}
        />

        <div className="photo-capture-row">
          <button
            type="button"
            className="capture-tile primary-tile"
            onClick={() => cameraInputRef.current?.click()}
          >
            <Camera size={24} />
            <strong>Take Photo</strong>
            <span>Rear camera snap</span>
          </button>

          <button
            type="button"
            className="capture-tile"
            onClick={() => galleryInputRef.current?.click()}
          >
            <ImageIcon size={24} />
            <strong>Upload Photo</strong>
            <span>Gallery or Ctrl+V paste</span>
          </button>
        </div>

        {photoPreview && (
          <div className="photo-preview-box">
            <img src={photoPreview} alt="Meal preview" />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setPhotoPreview("");
                setAiImagePayload("");
                setThumbPayload("");
              }}
            >
              Remove Photo
            </button>
          </div>
        )}

        <label className="field-label" style={{ marginTop: "0.75rem" }}>
          Optional Note or Quick Text Entry (works with or without a photo!)
          <input
            type="text"
            className="input"
            placeholder='e.g. "2 pcs Chicken McDo peeled half skin, 1 cup rice, Coke Zero"'
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAnalyzeWithAI();
              }
            }}
          />
        </label>

        {scanError && (
          <div className="alert-box alert-danger" style={{ marginTop: "0.6rem" }}>
            {scanError}
          </div>
        )}

        <div className="row-between wrap-gap" style={{ marginTop: "0.85rem" }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={analyzing}
            onClick={handleAnalyzeWithAI}
            style={{ flex: 1 }}
          >
            {analyzing ? (
              <>
                <Loader2 size={17} className="spin" /> Scanning Calories & Macros...
              </>
            ) : (
              <>
                <Sparkles size={17} /> Calculate Calories with AI
              </>
            )}
          </button>

          <button type="button" className="btn btn-secondary" onClick={openBlankManual}>
            Manual Numbers
          </button>
        </div>

        {/* Editable Draft Result Card */}
        {(draft || showManual) && draft && (
          <div className="ai-result-card">
            <div className="row-between wrap-gap">
              <span className="pill pill-cyan">
                Review & Fine-Tune ({draft.source})
              </span>
              {draft.sodiumLevel === "high" && (
                <span className="pill pill-amber">
                  <AlertTriangle size={12} /> Higher Sodium — Drink Extra Water
                </span>
              )}
            </div>

            <label className="field-label" style={{ marginTop: "0.6rem" }}>
              Meal Name
              <input
                type="text"
                className="input"
                value={draft.name}
                placeholder="e.g. Garlic Calamansi Chicken & Rice"
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>

            <div className="grid-4" style={{ marginTop: "0.6rem" }}>
              <label className="field-label">
                Calories
                <input
                  type="number"
                  className="input"
                  value={draft.calories}
                  onChange={(e) => setDraft({ ...draft, calories: e.target.value })}
                />
              </label>
              <label className="field-label">
                Protein (g)
                <input
                  type="number"
                  className="input"
                  value={draft.protein}
                  onChange={(e) => setDraft({ ...draft, protein: e.target.value })}
                />
              </label>
              <label className="field-label">
                Carbs (g)
                <input
                  type="number"
                  className="input"
                  value={draft.carbs}
                  onChange={(e) => setDraft({ ...draft, carbs: e.target.value })}
                />
              </label>
              <label className="field-label">
                Fat (g)
                <input
                  type="number"
                  className="input"
                  value={draft.fat}
                  onChange={(e) => setDraft({ ...draft, fat: e.target.value })}
                />
              </label>
            </div>

            {Array.isArray(draft.items) && draft.items.length > 0 && (
              <div className="detected-items">
                {draft.items.map((it, idx) => (
                  <div key={idx} className="detected-row">
                    <span>
                      <strong>{it.name}</strong>{" "}
                      <em className="muted-sm">({it.portion})</em>
                    </span>
                    <span>
                      {it.calories} kcal • {it.protein}g P
                    </span>
                  </div>
                ))}
              </div>
            )}

            {draft.coachTip && (
              <div className="coach-tip-box">
                <Sparkles size={14} className="text-emerald" />
                <span>{draft.coachTip}</span>
              </div>
            )}

            <div className="row-end gap-xs" style={{ marginTop: "0.8rem" }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setDraft(null);
                  setShowManual(false);
                }}
              >
                Discard
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSaveDraft}>
                <Check size={16} /> Save to {draft.slot}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Today's Visual Food Diary */}
      <section className="card">
        <div className="section-head">
          <div className="row-center gap-xs">
            <Utensils size={18} className="text-emerald" />
            <h3>Food Diary ({dayMeals.length})</h3>
          </div>
        </div>

        {dayMeals.length === 0 ? (
          <div className="empty-box">
            No meals logged for this day yet. Snap a photo above or tap a 1-click Condo
            preset below!
          </div>
        ) : (
          <div className="meal-diary-list">
            {dayMeals.map((meal) => (
              <div key={meal.id} className="meal-entry-card">
                {meal.thumbnailDataUrl ? (
                  <img
                    src={meal.thumbnailDataUrl}
                    alt={meal.name}
                    className="meal-thumb"
                  />
                ) : (
                  <div className="meal-thumb-placeholder">
                    <Utensils size={18} />
                  </div>
                )}

                <div className="meal-entry-body">
                  <div className="row-between">
                    <span className="tiny-badge">{meal.slot}</span>
                    <span className="tiny-muted">{meal.time || ""}</span>
                  </div>
                  <h4>{meal.name}</h4>
                  <div className="macro-pills-inline">
                    <span className="mpill mpill-cal">{meal.calories} kcal</span>
                    <span className="mpill mpill-prot">{meal.protein}g P</span>
                    <span className="mpill">{meal.carbs}g C</span>
                    <span className="mpill">{meal.fat}g F</span>
                  </div>
                  {meal.coachTip && <p className="meal-tip-tiny">{meal.coachTip}</p>}
                </div>

                <button
                  type="button"
                  className="icon-btn danger-hover"
                  onClick={() => onDeleteMeal(meal.id)}
                  title="Remove meal"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 1-Tap Blueprint Condo & Fast-Food Swap Presets */}
      <section
        className="card"
        id="presets-section"
        style={
          initialFocusMode === "presets"
            ? { borderColor: "rgba(16, 185, 129, 0.45)" }
            : undefined
        }
      >
        <div className="section-head">
          <div>
            <h3>1-Tap Blueprint Meals & PH Swaps</h3>
            <span className="muted-sm">
              Your Condo Rice-Cooker / Electric-Pan staples, Night Armor & McDo Swap
            </span>
          </div>
        </div>

        <div className="presets-grid">
          {MEAL_PRESETS.map((p) => (
            <div key={p.id} className="preset-card">
              <div className="preset-info">
                <span className="tiny-badge">{p.slot}</span>
                <h4>{p.name}</h4>
                <p>{p.subtitle}</p>
                <div className="macro-pills-inline">
                  <span className="mpill mpill-cal">{p.calories} kcal</span>
                  <span className="mpill mpill-prot">{p.protein}g Protein</span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleQuickLogPreset(p)}
              >
                <Plus size={15} /> Log
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Foolproof Condo Recipes Drawer */}
      <section className="card">
        <div
          className="row-between clickable"
          onClick={() => setShowRecipes((r) => !r)}
        >
          <div className="row-center gap-sm">
            <ChefHat size={19} className="text-cyan" />
            <div>
              <h3>4 Foolproof Condo Recipes</h3>
              <span className="muted-sm">1 Rice Cooker + 1 Electric Skillet • Cook Once, Eat Twice</span>
            </div>
          </div>
          {showRecipes ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>

        {showRecipes && (
          <div className="recipes-stack" style={{ marginTop: "0.9rem" }}>
            {CONDO_RECIPES.map((rec) => (
              <div key={rec.title} className="recipe-box">
                <div className="row-between wrap-gap">
                  <h4>{rec.title}</h4>
                  <span className="pill pill-emerald">{rec.macros}</span>
                </div>
                <span className="tiny-muted">{rec.gear}</span>
                <ol>
                  {rec.steps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
