import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  LayoutDashboard,
  Utensils,
  Dumbbell,
  TrendingUp,
  Settings,
  Cloud,
  CloudOff,
  RefreshCw,
  Download
} from "lucide-react";
import { DEFAULT_PROFILE, getDailyPlanForDate } from "./data/blueprintData";
import {
  getTodayDateStr,
  computeWeightSeries
} from "./utils/dateAndStats";
import { VaultLockScreen, SettingsModal } from "./components/VaultLockModal";
import TodayView from "./components/TodayView";
import MealsView from "./components/MealsView";
import WorkoutView from "./components/WorkoutView";
import ProgressView from "./components/ProgressView";

const STORAGE_STATE_KEY = "peakpulse_app_state_v1";
const STORAGE_AUTH_KEY = "peakpulse_vault_session_v1";

function createInitialState() {
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE, updatedAt: Date.now() },
    meals: [],
    workouts: [],
    dailyLogs: {},
    deletedIds: [],
    activeWorkoutDraft: null
  };
}

function loadCachedState() {
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    return {
      ...createInitialState(),
      ...parsed,
      profile: { ...DEFAULT_PROFILE, ...(parsed.profile || {}) }
    };
  } catch {
    return createInitialState();
  }
}

function loadCachedSession() {
  try {
    const raw = localStorage.getItem(STORAGE_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.handle && parsed?.pin) return parsed;
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const todayStr = getTodayDateStr();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [activeTab, setActiveTab] = useState("today"); // "today" | "meals" | "workout" | "progress"
  const [mealsFocusMode, setMealsFocusMode] = useState("");
  const [requestedWorkoutTab, setRequestedWorkoutTab] = useState("");

  const [auth, setAuth] = useState(() => loadCachedSession());
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  const [appState, setAppState] = useState(() => loadCachedState());
  const [syncStatus, setSyncStatus] = useState("Saved locally");
  const [settingsOpen, setSettingsOpen] = useState(false);

  // PWA Install prompt
  const [installPromptEvent, setInstallPromptEvent] = useState(null);

  const syncTimerRef = useRef(null);
  const latestStateRef = useRef(appState);
  latestStateRef.current = appState;

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  // Persist every change locally immediately for instant offline reliability
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(appState));
    } catch {
      // Ignore storage quota warnings
    }
  }, [appState]);

  const performCloudSync = useCallback(
    async (sessionOverride, stateOverride) => {
      const activeAuth = sessionOverride || auth;
      if (!activeAuth?.handle || !activeAuth?.pin) return;

      setSyncStatus("Syncing...");
      try {
        const res = await fetch("https://peak-pulse-api.uziah-eslit.workers.dev/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "sync",
            handle: activeAuth.handle,
            pin: activeAuth.pin,
            state: stateOverride || latestStateRef.current
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 403) {
            setSyncStatus("PIN mismatch — re-unlock");
            return;
          }
          throw new Error(data.error || "Sync failed");
        }

        if (data.state) {
          setAppState((prev) => ({
            ...prev,
            ...data.state,
            profile: { ...DEFAULT_PROFILE, ...(data.state.profile || {}) }
          }));
        }
        setSyncStatus("Synced to Cloud ✓");
      } catch {
        setSyncStatus("Offline cache (auto-syncs online)");
      }
    },
    [auth]
  );

  // Initial pull/merge when unlocked
  useEffect(() => {
    if (auth?.handle && auth?.pin) {
      performCloudSync(auth, latestStateRef.current);
    }
  }, [auth, performCloudSync]);

  // Schedule debounced background cloud sync after user edits
  const scheduleSync = useCallback(
    (nextState) => {
      if (!auth?.handle || !auth?.pin) return;
      setSyncStatus("Saving...");
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        performCloudSync(auth, nextState);
      }, 900);
    },
    [auth, performCloudSync]
  );

  const handleUnlockVault = async ({ handle, pin, createIfMissing }) => {
    setAuthBusy(true);
    setAuthError("");
    try {
      const res = await fetch("https://peak-pulse-api.uziah-eslit.workers.dev/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "unlock",
          handle,
          pin,
          createIfMissing,
          state: latestStateRef.current
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(
          data.error || "Could not unlock cloud vault. Check your PIN and try again."
        );
        return;
      }

      const sessionObj = { handle, pin };
      localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(sessionObj));
      if (data.state) {
        setAppState({
          ...createInitialState(),
          ...data.state,
          profile: { ...DEFAULT_PROFILE, ...(data.state.profile || {}) }
        });
      }
      setAuth(sessionObj);
      setSyncStatus("Synced to Cloud ✓");
    } catch {
      // Allow local offline access if currently without internet or running local preview
      const sessionObj = { handle, pin };
      localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(sessionObj));
      setAuth(sessionObj);
      setSyncStatus("Local mode (will sync when online)");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLockVault = () => {
    localStorage.removeItem(STORAGE_AUTH_KEY);
    setAuth(null);
    setSettingsOpen(false);
  };

  const mutateState = (updater) => {
    setAppState((prev) => {
      const next = updater(prev);
      scheduleSync(next);
      return next;
    });
  };

  const handleUpdateDayLog = (patch) => {
    mutateState((prev) => {
      const existingDay = prev.dailyLogs[selectedDate] || {};
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [selectedDate]: {
            ...existingDay,
            ...patch,
            updatedAt: Date.now()
          }
        }
      };
    });
  };

  const handleAddMeal = (mealObj) => {
    mutateState((prev) => ({
      ...prev,
      meals: [mealObj, ...prev.meals]
    }));
  };

  const handleDeleteMeal = (mealId) => {
    mutateState((prev) => ({
      ...prev,
      meals: prev.meals.filter((m) => m.id !== mealId),
      deletedIds: [...(prev.deletedIds || []), mealId].slice(-300)
    }));
  };

  const handleSaveWorkout = (workoutObj) => {
    mutateState((prev) => ({
      ...prev,
      workouts: [workoutObj, ...prev.workouts]
    }));
  };

  const handleDeleteWorkout = (workoutId) => {
    mutateState((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((w) => w.id !== workoutId),
      deletedIds: [...(prev.deletedIds || []), workoutId].slice(-300)
    }));
  };

  const handleChangeWorkoutDraft = (draftObj) => {
    mutateState((prev) => ({
      ...prev,
      activeWorkoutDraft: draftObj
    }));
  };

  const handleSaveProfile = (nextProfile) => {
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...nextProfile,
        updatedAt: Date.now()
      }
    }));
  };

  const handleInstallPwa = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    await installPromptEvent.userChoice.catch(() => {});
    setInstallPromptEvent(null);
  };

  if (!auth) {
    return (
      <VaultLockScreen
        onUnlock={handleUnlockVault}
        busy={authBusy}
        errorMsg={authError}
        defaultHandle="uziah"
      />
    );
  }

  const dailyPlan = getDailyPlanForDate(selectedDate, appState.profile);
  const dayLog = appState.dailyLogs[selectedDate] || {};
  const dayMeals = appState.meals.filter((m) => m.date === selectedDate);
  const dayWorkouts = appState.workouts.filter((w) => w.date === selectedDate);
  const weightSeries = computeWeightSeries(appState.dailyLogs);

  const navItems = [
    { id: "today", label: "Today", icon: LayoutDashboard },
    { id: "meals", label: "Meals", icon: Utensils },
    { id: "workout", label: "Workout", icon: Dumbbell },
    { id: "progress", label: "Progress", icon: TrendingUp }
  ];

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="desktop-sidebar">
        <div className="sidebar-brand">
          <img src="./icons/icon.svg" alt="PeakPulse" className="brand-logo" />
          <div>
            <h1>PeakPulse</h1>
            <span>@{auth.handle}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={activeTab === item.id ? "snav-btn active" : "snav-btn"}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {installPromptEvent && (
            <button
              type="button"
              className="btn btn-emerald-outline btn-block btn-sm"
              style={{ marginBottom: "0.55rem" }}
              onClick={handleInstallPwa}
            >
              <Download size={14} /> Install App
            </button>
          )}

          <button
            type="button"
            className="sync-pill-btn"
            onClick={() => performCloudSync()}
          >
            {syncStatus.includes("Offline") ? (
              <CloudOff size={14} />
            ) : syncStatus.includes("Syncing") || syncStatus.includes("Saving") ? (
              <RefreshCw size={14} className="spin" />
            ) : (
              <Cloud size={14} className="text-emerald" />
            )}
            <span>{syncStatus}</span>
          </button>

          <button
            type="button"
            className="snav-btn"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings size={18} />
            <span>Targets & Vault</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-column">
        {/* Mobile / Compact Top Header */}
        <header className="top-bar">
          <div className="row-center gap-sm">
            <img src="./icons/icon.svg" alt="PeakPulse" className="brand-logo-sm" />
            <div>
              <strong className="top-brand-name">PeakPulse</strong>
              <span className="sync-dot-label">{syncStatus}</span>
            </div>
          </div>

          <div className="row-center gap-xs">
            {installPromptEvent && (
              <button
                type="button"
                className="pill-btn"
                onClick={handleInstallPwa}
              >
                <Download size={13} /> Install
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={() => performCloudSync()}
              title="Sync with cloud now"
            >
              <RefreshCw
                size={17}
                className={syncStatus.includes("Syncing") ? "spin" : ""}
              />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSettingsOpen(true)}
              title="Settings & PIN lock"
            >
              <Settings size={18} />
            </button>
          </div>
        </header>

        <main className="content-container">
          {activeTab === "today" && (
            <TodayView
              selectedDate={selectedDate}
              todayStr={todayStr}
              onSelectDate={setSelectedDate}
              dailyPlan={dailyPlan}
              profile={appState.profile}
              dayLog={dayLog}
              onUpdateDayLog={handleUpdateDayLog}
              dayMeals={dayMeals}
              dayWorkouts={dayWorkouts}
              weightSeries={weightSeries}
              onGoToMeals={(focus) => {
                setMealsFocusMode(focus || "");
                setActiveTab("meals");
              }}
              onGoToWorkout={(wTab) => {
                setRequestedWorkoutTab(wTab || "");
                setActiveTab("workout");
              }}
              onGoToProgress={() => setActiveTab("progress")}
            />
          )}

          {activeTab === "meals" && (
            <MealsView
              selectedDate={selectedDate}
              dayMeals={dayMeals}
              profile={appState.profile}
              auth={auth}
              onAddMeal={handleAddMeal}
              onDeleteMeal={handleDeleteMeal}
              initialFocusMode={mealsFocusMode}
            />
          )}

          {activeTab === "workout" && (
            <WorkoutView
              selectedDate={selectedDate}
              dailyPlan={dailyPlan}
              allWorkouts={appState.workouts}
              dayWorkouts={dayWorkouts}
              activeDraft={appState.activeWorkoutDraft}
              onChangeDraft={handleChangeWorkoutDraft}
              onSaveWorkout={handleSaveWorkout}
              onDeleteWorkout={handleDeleteWorkout}
              requestedTab={requestedWorkoutTab}
            />
          )}

          {activeTab === "progress" && (
            <ProgressView
              todayStr={todayStr}
              selectedDate={selectedDate}
              profile={appState.profile}
              dailyLogs={appState.dailyLogs}
              meals={appState.meals}
              workouts={appState.workouts}
              weightSeries={weightSeries}
              onUpdateDayLog={handleUpdateDayLog}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={activeTab === item.id ? "mnav-btn active" : "mnav-btn"}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profile={appState.profile}
        onSaveProfile={handleSaveProfile}
        auth={auth}
        syncStatus={syncStatus}
        onForceSync={() => performCloudSync()}
        onLockVault={handleLockVault}
        appState={appState}
      />
    </div>
  );
}
