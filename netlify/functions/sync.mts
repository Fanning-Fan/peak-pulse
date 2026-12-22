import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { createHash, timingSafeEqual } from "node:crypto";

const db = getDatabase();

interface ProfileRow {
  handle: string;
  pin_hash: string;
  state: Record<string, unknown>;
  updated_at: string;
}

interface TimedEntity {
  id: string;
  updatedAt?: number;
  [key: string]: unknown;
}

function normalizeHandle(raw: unknown): string {
  return String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9_-]/g, "");
}

function hashPin(handle: string, pin: string): string {
  return createHash("sha256")
    .update(`peak-pulse:v1:${handle}:${pin}`)
    .digest("hex");
}

function hashesMatch(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, "utf8");
  const b = Buffer.from(bHex, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store"
    }
  });
}

function mergeEntityLists(
  serverList: unknown,
  clientList: unknown,
  deletedIdsSet: Set<string>,
  maxItems = 600
): TimedEntity[] {
  const map = new Map<string, TimedEntity>();

  const ingest = (arr: unknown) => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      if (!item || typeof item !== "object") continue;
      const obj = item as TimedEntity;
      if (typeof obj.id !== "string" || !obj.id) continue;
      if (deletedIdsSet.has(obj.id)) continue;
      const existing = map.get(obj.id);
      const incomingTs = Number(obj.updatedAt ?? 0);
      const existingTs = Number(existing?.updatedAt ?? 0);
      if (!existing || incomingTs >= existingTs) {
        map.set(obj.id, obj);
      }
    }
  };

  ingest(serverList);
  ingest(clientList);

  const merged = Array.from(map.values());
  merged.sort((a, b) => Number(b.updatedAt ?? 0) - Number(a.updatedAt ?? 0));

  // Prune old meal photo thumbnails (>45 days) while preserving all nutrition history
  const cutoffMs = Date.now() - 45 * 24 * 60 * 60 * 1000;
  return merged.slice(0, maxItems).map((entry) => {
    if (
      typeof entry.thumbnailDataUrl === "string" &&
      entry.thumbnailDataUrl.length > 0 &&
      Number(entry.updatedAt ?? Date.now()) < cutoffMs
    ) {
      const { thumbnailDataUrl: _removed, ...rest } = entry;
      return rest;
    }
    return entry;
  });
}

function mergeDailyLogs(
  serverLogs: unknown,
  clientLogs: unknown
): Record<string, Record<string, unknown>> {
  const result: Record<string, Record<string, unknown>> = {};
  const sObj =
    serverLogs && typeof serverLogs === "object" && !Array.isArray(serverLogs)
      ? (serverLogs as Record<string, Record<string, unknown>>)
      : {};
  const cObj =
    clientLogs && typeof clientLogs === "object" && !Array.isArray(clientLogs)
      ? (clientLogs as Record<string, Record<string, unknown>>)
      : {};

  const allDates = new Set([...Object.keys(sObj), ...Object.keys(cObj)]);
  for (const dateKey of allDates) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
    const sDay = sObj[dateKey];
    const cDay = cObj[dateKey];
    if (sDay && !cDay) {
      result[dateKey] = sDay;
    } else if (cDay && !sDay) {
      result[dateKey] = cDay;
    } else if (sDay && cDay) {
      const sTs = Number(sDay.updatedAt ?? 0);
      const cTs = Number(cDay.updatedAt ?? 0);
      result[dateKey] = cTs >= sTs ? { ...sDay, ...cDay } : { ...cDay, ...sDay };
    }
  }
  return result;
}

function mergeAppStates(
  serverStateRaw: unknown,
  clientStateRaw: unknown
): Record<string, unknown> {
  const s =
    serverStateRaw && typeof serverStateRaw === "object"
      ? (serverStateRaw as Record<string, unknown>)
      : {};
  const c =
    clientStateRaw && typeof clientStateRaw === "object"
      ? (clientStateRaw as Record<string, unknown>)
      : {};

  const deletedIdsArr = [
    ...(Array.isArray(s.deletedIds) ? s.deletedIds : []),
    ...(Array.isArray(c.deletedIds) ? c.deletedIds : [])
  ]
    .filter((id): id is string => typeof id === "string" && id.length > 0)
    .slice(-300);
  const deletedSet = new Set<string>(deletedIdsArr);

  const sProfile =
    s.profile && typeof s.profile === "object"
      ? (s.profile as Record<string, unknown>)
      : {};
  const cProfile =
    c.profile && typeof c.profile === "object"
      ? (c.profile as Record<string, unknown>)
      : {};
  const sProfTs = Number(sProfile.updatedAt ?? 0);
  const cProfTs = Number(cProfile.updatedAt ?? 0);
  const mergedProfile =
    cProfTs >= sProfTs ? { ...sProfile, ...cProfile } : { ...cProfile, ...sProfile };

  const sDraft =
    s.activeWorkoutDraft && typeof s.activeWorkoutDraft === "object"
      ? (s.activeWorkoutDraft as Record<string, unknown>)
      : null;
  const cDraft =
    c.activeWorkoutDraft && typeof c.activeWorkoutDraft === "object"
      ? (c.activeWorkoutDraft as Record<string, unknown>)
      : null;

  let activeWorkoutDraft = cDraft ?? sDraft ?? null;
  if (sDraft && cDraft) {
    activeWorkoutDraft =
      Number(cDraft.updatedAt ?? 0) >= Number(sDraft.updatedAt ?? 0) ? cDraft : sDraft;
  }

  return {
    version: 1,
    profile: mergedProfile,
    meals: mergeEntityLists(s.meals, c.meals, deletedSet, 600),
    workouts: mergeEntityLists(s.workouts, c.workouts, deletedSet, 400),
    dailyLogs: mergeDailyLogs(s.dailyLogs, c.dailyLogs),
    deletedIds: Array.from(deletedSet),
    activeWorkoutDraft
  };
}

export default async (req: Request, _context: Context): Promise<Response> => {
  try {
    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed." }, 405);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return jsonResponse({ error: "Invalid JSON body." }, 400);
    }

    const payload = body as Record<string, unknown>;
    const mode = String(payload.mode ?? "sync");
    const handle = normalizeHandle(payload.handle);
    const pin = String(payload.pin ?? "").trim();

    if (handle.length < 2 || handle.length > 24) {
      return jsonResponse(
        { error: "Profile name must be 2–24 letters or numbers." },
        400
      );
    }
    if (pin.length < 4 || pin.length > 12) {
      return jsonResponse({ error: "PIN must be 4–12 characters." }, 400);
    }

    const incomingHash = hashPin(handle, pin);

    const rows = await db.sql<ProfileRow>`
      SELECT handle, pin_hash, state, updated_at
      FROM user_profiles
      WHERE handle = ${handle}
      LIMIT 1
    `;

    if (rows.length === 0) {
      if (mode === "unlock" && payload.createIfMissing === false) {
        return jsonResponse(
          {
            ok: false,
            code: "NOT_FOUND",
            error: `No cloud vault found for "${handle}" yet. Tap "Create New Vault" to set up this PIN.`
          },
          404
        );
      }

      const initialState = mergeAppStates({}, payload.state ?? {});
      const stateJson = JSON.stringify(initialState);

      const created = await db.sql<ProfileRow>`
        INSERT INTO user_profiles (handle, pin_hash, state, updated_at)
        VALUES (${handle}, ${incomingHash}, ${stateJson}::jsonb, NOW())
        RETURNING handle, state, updated_at
      `;

      return jsonResponse(
        {
          ok: true,
          created: true,
          handle: created[0].handle,
          state: created[0].state,
          updatedAt: created[0].updated_at
        },
        201
      );
    }

    const existing = rows[0];
    if (!hashesMatch(existing.pin_hash, incomingHash)) {
      return jsonResponse(
        {
          ok: false,
          code: "BAD_PIN",
          error: `Incorrect PIN for @${handle}. Please check your PIN and try again.`
        },
        403
      );
    }

    if (mode === "change-pin") {
      const newPin = String(payload.newPin ?? "").trim();
      if (newPin.length < 4 || newPin.length > 12) {
        return jsonResponse({ error: "New PIN must be 4–12 characters." }, 400);
      }
      const nextHash = hashPin(handle, newPin);
      await db.sql`
        UPDATE user_profiles
        SET pin_hash = ${nextHash}, updated_at = NOW()
        WHERE handle = ${handle}
      `;
      return jsonResponse({ ok: true, pinUpdated: true });
    }

    const mergedState = payload.state
      ? mergeAppStates(existing.state, payload.state)
      : existing.state;
    const mergedJson = JSON.stringify(mergedState);

    const updated = await db.sql<ProfileRow>`
      UPDATE user_profiles
      SET state = ${mergedJson}::jsonb,
          updated_at = NOW()
      WHERE handle = ${handle}
      RETURNING handle, state, updated_at
    `;

    return jsonResponse({
      ok: true,
      created: false,
      handle: updated[0].handle,
      state: updated[0].state,
      updatedAt: updated[0].updated_at
    });
  } catch (err) {
    console.error("sync function error:", err);
    return jsonResponse(
      { error: "Cloud database error while syncing your wellness vault." },
      500
    );
  }
};

export const config: Config = {
  path: "/api/sync"
};
