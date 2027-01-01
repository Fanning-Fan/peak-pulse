const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      ...CORS_HEADERS,
      "Cache-Control": "no-store"
    }
  });
}

function normalizeHandle(raw) {
  return String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9_-]/g, "");
}

async function hashPin(handle, pin) {
  const data = new TextEncoder().encode(`peak-pulse:v1:${handle}:${pin}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

function hashesMatch(aHex, bHex) {
  const enc = new TextEncoder();
  const a = enc.encode(String(aHex || ""));
  const b = enc.encode(String(bHex || ""));
  if (a.byteLength !== b.byteLength) return false;
  return crypto.subtle.timingSafeEqual(a, b);
}

function parseState(raw) {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return typeof raw === "object" ? raw : {};
}

function mergeEntityLists(serverList, clientList, deletedIdsSet, maxItems = 600) {
  const map = new Map();
  const ingest = (arr) => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      if (!item || typeof item !== "object") continue;
      if (typeof item.id !== "string" || !item.id) continue;
      if (deletedIdsSet.has(item.id)) continue;
      const existing = map.get(item.id);
      const incomingTs = Number(item.updatedAt ?? 0);
      const existingTs = Number(existing?.updatedAt ?? 0);
      if (!existing || incomingTs >= existingTs) {
        map.set(item.id, item);
      }
    }
  };
  ingest(serverList);
  ingest(clientList);

  const merged = Array.from(map.values());
  merged.sort((a, b) => Number(b.updatedAt ?? 0) - Number(a.updatedAt ?? 0));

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

function mergeDailyLogs(serverLogs, clientLogs) {
  const result = {};
  const sObj = serverLogs && typeof serverLogs === "object" && !Array.isArray(serverLogs) ? serverLogs : {};
  const cObj = clientLogs && typeof clientLogs === "object" && !Array.isArray(clientLogs) ? clientLogs : {};

  const allDates = new Set([...Object.keys(sObj), ...Object.keys(cObj)]);
  for (const dateKey of allDates) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
    const sDay = sObj[dateKey];
    const cDay = cObj[dateKey];
    if (sDay && !cDay) result[dateKey] = sDay;
    else if (cDay && !sDay) result[dateKey] = cDay;
    else if (sDay && cDay) {
      const sTs = Number(sDay.updatedAt ?? 0);
      const cTs = Number(cDay.updatedAt ?? 0);
      result[dateKey] = cTs >= sTs ? { ...sDay, ...cDay } : { ...cDay, ...sDay };
    }
  }
  return result;
}

function mergeAppStates(serverStateRaw, clientStateRaw) {
  const s = serverStateRaw && typeof serverStateRaw === "object" ? serverStateRaw : {};
  const c = clientStateRaw && typeof clientStateRaw === "object" ? clientStateRaw : {};

  const deletedIdsArr = [
    ...(Array.isArray(s.deletedIds) ? s.deletedIds : []),
    ...(Array.isArray(c.deletedIds) ? c.deletedIds : [])
  ]
    .filter((id) => typeof id === "string" && id.length > 0)
    .slice(-300);
  const deletedSet = new Set(deletedIdsArr);

  const sProfile = s.profile && typeof s.profile === "object" ? s.profile : {};
  const cProfile = c.profile && typeof c.profile === "object" ? c.profile : {};
  const mergedProfile =
    Number(cProfile.updatedAt ?? 0) >= Number(sProfile.updatedAt ?? 0)
      ? { ...sProfile, ...cProfile }
      : { ...cProfile, ...sProfile };

  const sDraft = s.activeWorkoutDraft && typeof s.activeWorkoutDraft === "object" ? s.activeWorkoutDraft : null;
  const cDraft = c.activeWorkoutDraft && typeof c.activeWorkoutDraft === "object" ? c.activeWorkoutDraft : null;
  let activeWorkoutDraft = cDraft ?? sDraft ?? null;
  if (sDraft && cDraft) {
    activeWorkoutDraft = Number(cDraft.updatedAt ?? 0) >= Number(sDraft.updatedAt ?? 0) ? cDraft : sDraft;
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

const NUTRITION_SYSTEM_PROMPT = `You are Uziah's expert Filipino & Cebuano sports nutritionist AI built into PeakPulse.
Analyze the user's meal photo and/or text description and return an accurate, practical calorie and macro breakdown.

Important context:
- User goal: Body recomposition & fat loss (~1,950 kcal/day, 160g protein/day), managing blood pressure (watch high sodium) and insulin sensitivity (eat veggies & protein before rice).
- Filipino & Cebuano food calibration:
  * 1 standard rice-cooker cup cooked white rice (~155g) = ~200 kcal, 4g protein, 44g carbs, 0.5g fat.
  * Chicken McDo / Jollibee Chickenjoy: 1 pc w/ skin ~310 kcal (21g P, 11g C, 20g F); skin peeled off ~205 kcal (21g P, 5g C, 11g F); gravy serving ~45 kcal.
  * Rotisserie chicken / Lechon Manok: 1/4 chicken skinless breast/wing ~290 kcal, 44g P, 2g C, 11g F.
  * Condo meals: cooked chicken breast (100g raw = 120 kcal, 26g P; 200g raw = 240 kcal, 52g P), whole egg = 72 kcal, 6.3g P, 5g F.
  * Silog meals, Chowking siomai (4 pcs ~190 kcal, 10g P), Tinola, Sinigang, Grilled Bangus/Tuna, Coke Zero (0 kcal).

Return STRICT JSON ONLY (no markdown fences, no commentary) matching this exact shape:
{
  "mealName": "Short clear title of the meal",
  "calories": 580,
  "protein": 46,
  "carbs": 48,
  "fat": 20,
  "sodiumLevel": "low",
  "confidence": "high",
  "items": [
    {
      "name": "Item name",
      "portion": "Estimated portion",
      "calories": 200,
      "protein": 4,
      "carbs": 44,
      "fat": 1
    }
  ],
  "coachTip": "One concise, encouraging sentence."
}`;

function sanitizeAnalysis(raw, source) {
  const obj = raw && typeof raw === "object" ? raw : {};
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items = rawItems.slice(0, 12).map((it) => {
    const row = it && typeof it === "object" ? it : {};
    return {
      name: String(row.name ?? "Food item").slice(0, 90),
      portion: String(row.portion ?? "1 serving").slice(0, 60),
      calories: Math.max(0, Math.round(Number(row.calories ?? 0) || 0)),
      protein: Math.max(0, Math.round(Number(row.protein ?? 0) || 0)),
      carbs: Math.max(0, Math.round(Number(row.carbs ?? 0) || 0)),
      fat: Math.max(0, Math.round(Number(row.fat ?? 0) || 0))
    };
  });

  const sumCal = items.reduce((acc, i) => acc + i.calories, 0);
  const sumP = items.reduce((acc, i) => acc + i.protein, 0);
  const sumC = items.reduce((acc, i) => acc + i.carbs, 0);
  const sumF = items.reduce((acc, i) => acc + i.fat, 0);

  const calories = Math.max(0, Math.round(Number(obj.calories ?? sumCal) || sumCal));
  const protein = Math.max(0, Math.round(Number(obj.protein ?? sumP) || sumP));
  const carbs = Math.max(0, Math.round(Number(obj.carbs ?? sumC) || sumC));
  const fat = Math.max(0, Math.round(Number(obj.fat ?? sumF) || sumF));

  const sodiumRaw = String(obj.sodiumLevel ?? "moderate").toLowerCase();
  const sodiumLevel = sodiumRaw === "low" || sodiumRaw === "high" ? sodiumRaw : "moderate";
  const confRaw = String(obj.confidence ?? "medium").toLowerCase();
  const confidence = confRaw === "high" || confRaw === "low" ? confRaw : "medium";

  return {
    mealName: String(obj.mealName ?? "Logged Meal").slice(0, 100),
    calories,
    protein,
    carbs,
    fat,
    sodiumLevel,
    confidence,
    items,
    coachTip: String(
      obj.coachTip ?? "Eat your protein and veggies before rice, and sip water with your meal."
    ).slice(0, 240),
    source
  };
}

function extractJsonObject(text) {
  if (text && typeof text === "object") return text;
  const cleaned = String(text ?? "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Could not parse JSON from AI response");
  }
}

function heuristicFallback(description) {
  const text = description.toLowerCase();
  const items = [];
  if (text.includes("rice")) {
    const half = text.includes("half") || text.includes("1/2") || text.includes("0.5");
    items.push({
      name: "Steamed White Rice",
      portion: half ? "1/2 cup" : "1 cup",
      calories: half ? 100 : 200,
      protein: half ? 2 : 4,
      carbs: half ? 22 : 44,
      fat: 0
    });
  }
  if (text.includes("egg")) {
    const countMatch = text.match(/(\d+)\s*egg/);
    const count = countMatch ? Math.min(8, Math.max(1, Number(countMatch[1]))) : 2;
    items.push({
      name: "Whole Eggs",
      portion: `${count} eggs`,
      calories: count * 75,
      protein: Math.round(count * 6.3),
      carbs: 1,
      fat: count * 5
    });
  }
  if (text.includes("chicken") || text.includes("mcdo") || text.includes("jollibee")) {
    const fried = text.includes("mcdo") || text.includes("jollibee") || text.includes("fried");
    items.push({
      name: fried ? "Chicken (Fast Food / Fried)" : "Lean Cooked Chicken",
      portion: fried ? "2 pieces (light skin)" : "~200g portion",
      calories: fried ? 420 : 280,
      protein: fried ? 42 : 48,
      carbs: fried ? 10 : 2,
      fat: fried ? 22 : 8
    });
  }
  if (text.includes("siomai")) {
    items.push({
      name: "Pork Siomai",
      portion: "4 pieces",
      calories: 200,
      protein: 11,
      carbs: 14,
      fat: 11
    });
  }
  if (items.length === 0) {
    items.push({
      name: description ? description.slice(0, 60) : "Balanced Plate",
      portion: "1 plate",
      calories: 520,
      protein: 35,
      carbs: 48,
      fat: 18
    });
  }
  return sanitizeAnalysis(
    {
      mealName: description ? description.slice(0, 65) : "Estimated Meal",
      items,
      sodiumLevel: "moderate",
      confidence: "low",
      coachTip: "Quick estimate generated—feel free to fine-tune the numbers below before saving!"
    },
    "smart-estimator"
  );
}

async function handleSync(req, env) {
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return jsonResponse({ error: "Invalid JSON body." }, 400);

  const mode = String(body.mode ?? "sync");
  const handle = normalizeHandle(body.handle);
  const pin = String(body.pin ?? "").trim();

  if (handle.length < 2 || handle.length > 24) {
    return jsonResponse({ error: "Profile name must be 2–24 letters or numbers." }, 400);
  }
  if (pin.length < 4 || pin.length > 12) {
    return jsonResponse({ error: "PIN must be 4–12 characters." }, 400);
  }

  const incomingHash = await hashPin(handle, pin);
  const nowIso = new Date().toISOString();

  const existing = await env.DB.prepare(
    "SELECT handle, pin_hash, state, updated_at FROM user_profiles WHERE handle = ? LIMIT 1"
  )
    .bind(handle)
    .first();

  if (!existing) {
    if (mode === "unlock" && body.createIfMissing === false) {
      return jsonResponse(
        {
          ok: false,
          code: "NOT_FOUND",
          error: `No cloud vault found for "${handle}" yet. Tap "Create New Vault" to set up this PIN.`
        },
        404
      );
    }

    const initialState = mergeAppStates({}, body.state ?? {});
    const stateJson = JSON.stringify(initialState);

    await env.DB.prepare(
      "INSERT INTO user_profiles (handle, pin_hash, state, updated_at) VALUES (?, ?, ?, ?)"
    )
      .bind(handle, incomingHash, stateJson, nowIso)
      .run();

    return jsonResponse(
      {
        ok: true,
        created: true,
        handle,
        state: initialState,
        updatedAt: nowIso
      },
      201
    );
  }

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
    const newPin = String(body.newPin ?? "").trim();
    if (newPin.length < 4 || newPin.length > 12) {
      return jsonResponse({ error: "New PIN must be 4–12 characters." }, 400);
    }
    const nextHash = await hashPin(handle, newPin);
    await env.DB.prepare("UPDATE user_profiles SET pin_hash = ?, updated_at = ? WHERE handle = ?")
      .bind(nextHash, nowIso, handle)
      .run();
    return jsonResponse({ ok: true, pinUpdated: true });
  }

  const existingState = parseState(existing.state);
  const mergedState = body.state ? mergeAppStates(existingState, body.state) : existingState;
  const mergedJson = JSON.stringify(mergedState);

  await env.DB.prepare("UPDATE user_profiles SET state = ?, updated_at = ? WHERE handle = ?")
    .bind(mergedJson, nowIso, handle)
    .run();

  return jsonResponse({
    ok: true,
    created: false,
    handle,
    state: mergedState,
    updatedAt: nowIso
  });
}

async function handleAnalyzeMeal(req, env) {
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return jsonResponse({ error: "Invalid JSON body." }, 400);

  const handle = normalizeHandle(body.handle);
  const pin = String(body.pin ?? "").trim();
  const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64 : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const mealSlot = typeof body.mealSlot === "string" ? body.mealSlot : "Meal";

  if (!imageBase64 && !description) {
    return jsonResponse({ error: "Please attach a meal photo or enter what you ate." }, 400);
  }
  if (imageBase64.length > 6_000_000) {
    return jsonResponse({ error: "Image payload too large. Try a smaller photo." }, 413);
  }

  if (handle && pin) {
    try {
      const row = await env.DB.prepare("SELECT pin_hash FROM user_profiles WHERE handle = ? LIMIT 1")
        .bind(handle)
        .first();
      if (row && !hashesMatch(row.pin_hash, await hashPin(handle, pin))) {
        return jsonResponse({ error: "Unauthorized PIN." }, 403);
      }
    } catch {
      // allow analysis if DB check skipped
    }
  }

  const userPrompt = [
    `Meal slot: ${mealSlot}.`,
    description ? `User notes / description: "${description}".` : "Analyze everything visible on the plate/container.",
    "Return STRICT JSON ONLY estimating calories, protein (g), carbs (g), fat (g), item breakdown, sodiumLevel, confidence, and coachTip."
  ].join(" ");

  if (env.AI) {
    try {
      if (imageBase64 && imageBase64.startsWith("data:image/")) {
        const aiRes = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
          messages: [
            { role: "system", content: NUTRITION_SYSTEM_PROMPT },
            { role: "user", content: userPrompt }
          ],
          image: imageBase64,
          max_tokens: 900,
          temperature: 0.2
        });
        const rawOut = aiRes?.response ?? aiRes;
        const parsed = extractJsonObject(rawOut);
        return jsonResponse({
          ok: true,
          analysis: sanitizeAnalysis(parsed, "Cloudflare Workers AI (Llama 3.2 Vision)")
        });
      } else {
        const aiRes = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
          messages: [
            { role: "system", content: NUTRITION_SYSTEM_PROMPT },
            { role: "user", content: userPrompt }
          ],
          max_tokens: 900,
          temperature: 0.2
        });
        const rawOut = aiRes?.response ?? aiRes;
        const parsed = extractJsonObject(rawOut);
        return jsonResponse({
          ok: true,
          analysis: sanitizeAnalysis(parsed, "Cloudflare Workers AI (Llama 3.1 8B)")
        });
      }
    } catch (aiErr) {
      console.warn(JSON.stringify({ level: "warn", service: "peak-pulse-api", aiFallback: String(aiErr) }));
    }
  }

  return jsonResponse({
    ok: true,
    analysis: heuristicFallback(description || "Scanned Plate")
  });
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(req.url);
    if (url.pathname === "/" || url.pathname === "/api/health") {
      return jsonResponse({ ok: true, service: "peak-pulse-api", runtime: "cloudflare-workers" });
    }
    try {
      if (url.pathname === "/api/sync") return await handleSync(req, env);
      if (url.pathname === "/api/analyze-meal") return await handleAnalyzeMeal(req, env);
      return jsonResponse({ error: "Not found." }, 404);
    } catch (err) {
      console.error(JSON.stringify({ level: "error", service: "peak-pulse-api", message: String(err) }));
      return jsonResponse({ error: "Cloud error processing request." }, 500);
    }
  }
};
