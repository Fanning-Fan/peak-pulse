import React, { useState } from "react";
import {
  Lock,
  ShieldCheck,
  Sparkles,
  Smartphone,
  Laptop,
  Settings,
  X,
  RefreshCw,
  LogOut,
  Download
} from "lucide-react";

export function VaultLockScreen({ onUnlock, busy, errorMsg, defaultHandle = "uziah" }) {
  const [mode, setMode] = useState("unlock"); // "unlock" | "create"
  const [handle, setHandle] = useState(defaultHandle);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [localErr, setLocalErr] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalErr("");
    const cleanHandle = handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (cleanHandle.length < 2) {
      setLocalErr("Enter a profile ID (at least 2 characters, e.g. uziah).");
      return;
    }
    if (pin.trim().length < 4) {
      setLocalErr("PIN must be at least 4 digits/characters.");
      return;
    }
    if (mode === "create" && pin !== confirmPin) {
      setLocalErr("PIN confirmation does not match.");
      return;
    }
    onUnlock({
      handle: cleanHandle,
      pin: pin.trim(),
      createIfMissing: mode === "create"
    });
  };

  return (
    <div className="vault-backdrop">
      <div className="vault-card">
        <div className="vault-brand">
          <div className="vault-icon-ring">
            <ShieldCheck size={28} />
          </div>
          <div>
            <span className="pill pill-emerald">Cloud PWA • Encrypted PIN</span>
            <h1>PeakPulse</h1>
            <p className="muted">
              Your personal Peak Physique coach, AI meal photo tracker & cross-device
              progress vault.
            </p>
          </div>
        </div>

        <div className="segmented-tabs" style={{ marginBottom: "1rem" }}>
          <button
            type="button"
            className={mode === "unlock" ? "seg-btn active" : "seg-btn"}
            onClick={() => {
              setMode("unlock");
              setLocalErr("");
            }}
          >
            <Lock size={15} /> Unlock My Vault
          </button>
          <button
            type="button"
            className={mode === "create" ? "seg-btn active" : "seg-btn"}
            onClick={() => {
              setMode("create");
              setLocalErr("");
            }}
          >
            <Sparkles size={15} /> First-Time Setup
          </button>
        </div>

        <form onSubmit={handleSubmit} className="vault-form">
          <label className="field-label">
            Profile Handle
            <input
              type="text"
              className="input"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="uziah"
              autoComplete="username"
            />
          </label>

          <label className="field-label">
            Personal PIN (4–12 digits or characters)
            <input
              type="password"
              inputMode="numeric"
              className="input input-pin"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              maxLength={12}
              autoFocus
              autoComplete={mode === "create" ? "new-password" : "current-password"}
            />
          </label>

          {mode === "create" && (
            <label className="field-label">
              Confirm Personal PIN
              <input
                type="password"
                inputMode="numeric"
                className="input input-pin"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="••••"
                maxLength={12}
                autoComplete="new-password"
              />
            </label>
          )}

          {(localErr || errorMsg) && (
            <div className="alert-box alert-danger">
              {localErr || errorMsg}
              {errorMsg && errorMsg.includes("Create New Vault") && mode === "unlock" && (
                <button
                  type="button"
                  className="link-inline-btn"
                  onClick={() => setMode("create")}
                >
                  Switch to First-Time Setup →
                </button>
              )}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy
              ? "Connecting to Cloud Vault..."
              : mode === "create"
              ? "Create & Sync My Cloud Vault"
              : "Unlock & Sync Data"}
          </button>
        </form>

        <div className="vault-footer-note">
          <div className="device-badges">
            <span>
              <Smartphone size={14} /> Galaxy S26 Ultra
            </span>
            <span>•</span>
            <span>
              <Laptop size={14} /> Lenovo Yoga 7i
            </span>
          </div>
          <p>
            Use the same Handle & PIN on your phone and laptop to sync meals, workouts,
            and weigh-ins automatically.
          </p>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({
  open,
  onClose,
  profile,
  onSaveProfile,
  auth,
  syncStatus,
  onForceSync,
  onLockVault,
  appState
}) {
  const [form, setForm] = useState(() => ({ ...profile }));

  if (!open) return null;

  const updateField = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSaveProfile({
      ...form,
      startWeightKg: Number(form.startWeightKg) || 102.8,
      goalWeightKg: Number(form.goalWeightKg) || 70,
      calorieTarget: Number(form.calorieTarget) || 1950,
      proteinTarget: Number(form.proteinTarget) || 160,
      carbTarget: Number(form.carbTarget) || 195,
      fatTarget: Number(form.fatTarget) || 60,
      waterTargetMl: Number(form.waterTargetMl) || 2750,
      sleepTargetHours: Number(form.sleepTargetHours) || 7.5
    });
    onClose();
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(appState, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `peakpulse-${auth?.handle || "uziah"}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="row-center gap-sm">
            <Settings size={19} className="text-emerald" />
            <h3>Targets, Schedule & Cloud Sync</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="card-subtle" style={{ marginBottom: "1rem" }}>
          <div className="row-between">
            <div>
              <div className="tiny-label">Connected Cloud Profile</div>
              <strong>@{auth?.handle || "uziah"}</strong>
              <span className="muted" style={{ marginLeft: 8, fontSize: "0.8rem" }}>
                ({syncStatus})
              </span>
            </div>
            <div className="row-center gap-xs">
              <button type="button" className="btn btn-secondary btn-sm" onClick={onForceSync}>
                <RefreshCw size={14} /> Sync Now
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onLockVault}>
                <LogOut size={14} /> Lock
              </button>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="settings-grid">
          <div className="grid-2">
            <label className="field-label">
              Daily Calories (kcal)
              <input
                type="number"
                className="input"
                value={form.calorieTarget}
                onChange={(e) => updateField("calorieTarget", e.target.value)}
              />
            </label>
            <label className="field-label">
              Daily Protein (g)
              <input
                type="number"
                className="input"
                value={form.proteinTarget}
                onChange={(e) => updateField("proteinTarget", e.target.value)}
              />
            </label>
          </div>

          <div className="grid-2">
            <label className="field-label">
              Daily Carbs (g)
              <input
                type="number"
                className="input"
                value={form.carbTarget}
                onChange={(e) => updateField("carbTarget", e.target.value)}
              />
            </label>
            <label className="field-label">
              Daily Fats (g)
              <input
                type="number"
                className="input"
                value={form.fatTarget}
                onChange={(e) => updateField("fatTarget", e.target.value)}
              />
            </label>
          </div>

          <div className="grid-2">
            <label className="field-label">
              Starting Weight (kg)
              <input
                type="number"
                step="0.1"
                className="input"
                value={form.startWeightKg}
                onChange={(e) => updateField("startWeightKg", e.target.value)}
              />
            </label>
            <label className="field-label">
              Long-Term Goal Weight (kg)
              <input
                type="number"
                step="0.1"
                className="input"
                value={form.goalWeightKg}
                onChange={(e) => updateField("goalWeightKg", e.target.value)}
              />
            </label>
          </div>

          <div className="grid-2">
            <label className="field-label">
              Anytime Fitness Launch Date
              <input
                type="date"
                className="input"
                value={form.gymStartDate || "2027-01-05"}
                onChange={(e) => updateField("gymStartDate", e.target.value)}
              />
            </label>
            <label className="field-label">
              Weekly Gym Days
              <select
                className="input"
                value={form.gymDaysMode || "MWF"}
                onChange={(e) => updateField("gymDaysMode", e.target.value)}
              >
                <option value="MWF">Mon / Wed / Fri (Default)</option>
                <option value="TTS">Tue / Thu / Sat (Class Swap)</option>
              </select>
            </label>
          </div>

          <div className="grid-2">
            <label className="field-label">
              Water Goal (ml)
              <input
                type="number"
                step="250"
                className="input"
                value={form.waterTargetMl}
                onChange={(e) => updateField("waterTargetMl", e.target.value)}
              />
            </label>
            <label className="field-label">
              Sleep Target (hours)
              <input
                type="number"
                step="0.5"
                className="input"
                value={form.sleepTargetHours}
                onChange={(e) => updateField("sleepTargetHours", e.target.value)}
              />
            </label>
          </div>

          <div className="row-between" style={{ marginTop: "0.75rem" }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportJson}>
              <Download size={14} /> Backup JSON
            </button>
            <div className="row-center gap-xs">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
