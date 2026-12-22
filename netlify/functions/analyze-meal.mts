import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { createHash, timingSafeEqual } from "node:crypto";
import process from "node:process";

const db = getDatabase();

interface PinRow {
  pin_hash: string;
}

interface MealItem {
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface MealAnalysis {
  mealName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sodiumLevel: "low" | "moderate" | "high";
  confidence: "high" | "medium" | "low";
  items: MealItem[];
  coachTip: string;
  source: string;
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
    headers: { "Cache-Control": "no-store" }
  });
}

const NUTRITION_SYSTEM_PROMPT = `You are Uziah's expert Filipino & Cebuano sports nutritionist AI built into PeakPulse.
Analyze the user's meal photo and/or text description and return an accurate, practical calorie and macro breakdown.

Important context:
- User goal: Body recomposition & fat loss (~1,950 kcal/day, 160g protein/day), managing blood pressure (watch high sodium) and insulin sensitivity (eat veggies & protein before rice).
- Filipino & Cebuano food calibration:
  * 1 standard rice-cooker cup cooked white rice (~155g) = ~200 kcal, 4g protein, 44g carbs, 0.5g fat.
  * Chicken McDo / Jollibee Chickenjoy: 1 pc w/ skin ~310 kcal (21g P, 11g C, 20g F); skin peeled off ~205 kcal (21g P, 5g C, 11g F); gravy serving ~45 kcal.
  * Rotisserie chicken / Lechon Manok (Chooks-to-Go, Sr. Pedro, Andok's): 1/4 chicken skinless breast/wing ~290 kcal, 44g P, 2g C, 11g F (with skin ~410 kcal).
  * Condo meals: cooked chicken breast (100g raw / ~75g cooked = 120 kcal, 26g P; 200g raw = 240 kcal, 52g P), whole egg = 72 kcal, 6.3g P, 5g F.
  * Silog meals (Don Silog / Tapsilog / Porksilog / Bangsilog), Chowking siomai (4 pcs steamed pork siomai ~190 kcal, 10g P), Tinola, Sinigang, Grilled Bangus/Tuna, Lechon Baboy, Pechay/Bok Choy/Cabbage, Coke Zero (0 kcal).
- Be realistic—do not wildly overestimate lean home-cooked protein, and do account for cooking oil, breading, or sweet glazes when visible.

Return STRICT JSON ONLY (no markdown fences, no commentary) matching this exact shape:
{
  "mealName": "Short clear title of the meal",
  "calories": 580,
  "protein": 46,
  "carbs": 48,
  "fat": 20,
  "sodiumLevel": "low" | "moderate" | "high",
  "confidence": "high" | "medium" | "low",
  "items": [
    {
      "name": "Item name",
      "portion": "Estimated portion (e.g. 1 cup / ~155g, 2 pieces)",
      "calories": 200,
      "protein": 4,
      "carbs": 44,
      "fat": 1
    }
  ],
  "coachTip": "One concise, encouraging, actionable sentence tailored to protein, blood pressure/sodium, or eating veggies/protein before rice."
}`;

function parseDataUrl(dataUrl: string): { mimeType: string; base64Data: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], base64Data: match[2] };
}

function sanitizeAnalysis(raw: unknown, source: string): MealAnalysis {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: MealItem[] = rawItems.slice(0, 12).map((it) => {
    const row = it && typeof it === "object" ? (it as Record<string, unknown>) : {};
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
  const sodiumLevel: "low" | "moderate" | "high" =
    sodiumRaw === "low" || sodiumRaw === "high" ? sodiumRaw : "moderate";

  const confRaw = String(obj.confidence ?? "medium").toLowerCase();
  const confidence: "high" | "medium" | "low" =
    confRaw === "high" || confRaw === "low" ? confRaw : "medium";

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
      obj.coachTip ??
        "Eat your protein and veggies before rice, and sip water with your meal."
    ).slice(0, 240),
    source
  };
}

function extractJsonObject(text: string): unknown {
  const cleaned = text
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

function heuristicFallback(description: string): MealAnalysis {
  const text = description.toLowerCase();
  const items: MealItem[] = [];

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
      coachTip:
        "Quick estimate generated—feel free to fine-tune the numbers below before saving!"
    },
    "smart-estimator"
  );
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
    const handle = normalizeHandle(payload.handle);
    const pin = String(payload.pin ?? "").trim();
    const imageBase64 = typeof payload.imageBase64 === "string" ? payload.imageBase64 : "";
    const description = typeof payload.description === "string" ? payload.description.trim() : "";
    const mealSlot = typeof payload.mealSlot === "string" ? payload.mealSlot : "Meal";

    if (!imageBase64 && !description) {
      return jsonResponse(
        { error: "Please attach a meal photo or enter what you ate." },
        400
      );
    }

    if (imageBase64.length > 6_000_000) {
      return jsonResponse({ error: "Image payload too large. Try a smaller photo." }, 413);
    }

    // Verify PIN against Postgres profile if handle exists so unauthorized visitors cannot burn AI credits
    if (handle && pin) {
      try {
        const rows = await db.sql<PinRow>`
          SELECT pin_hash FROM user_profiles WHERE handle = ${handle} LIMIT 1
        `;
        if (rows.length > 0 && !hashesMatch(rows[0].pin_hash, hashPin(handle, pin))) {
          return jsonResponse({ error: "Unauthorized PIN." }, 403);
        }
      } catch (dbErr) {
        console.warn("DB auth check skipped:", dbErr);
      }
    }

    const userPrompt = [
      `Meal slot: ${mealSlot}.`,
      description
        ? `User notes / description: "${description}".`
        : "Analyze everything visible on the plate/container.",
      "Estimate calories, protein (g), carbs (g), fat (g), item breakdown, sodium level, and one short coach tip."
    ].join(" ");

    const parsedImage = imageBase64 ? parseDataUrl(imageBase64) : null;

    // 1. Primary path: Google Gemini via Netlify AI Gateway (@google/genai auto-reads GEMINI_API_KEY & GOOGLE_GEMINI_BASE_URL)
    if (process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_BASE_URL) {
      const genAI = new GoogleGenAI({});
      const geminiModels = ["gemini-flash-latest", "gemini-3.8-flash", "gemini-3.5-flash"];

      for (const modelName of geminiModels) {
        try {
          const parts: Array<Record<string, unknown>> = [
            { text: `${NUTRITION_SYSTEM_PROMPT}\n\n${userPrompt}` }
          ];
          if (parsedImage) {
            parts.push({
              inlineData: {
                mimeType: parsedImage.mimeType,
                data: parsedImage.base64Data
              }
            });
          }

          const result = await genAI.models.generateContent({
            model: modelName,
            contents: [{ role: "user", parts }],
            config: {
              responseMimeType: "application/json",
              temperature: 0.2
            }
          });

          const textOut = result.text ?? "";
          if (textOut) {
            const parsed = extractJsonObject(textOut);
            return jsonResponse({
              ok: true,
              analysis: sanitizeAnalysis(parsed, `gemini (${modelName})`)
            });
          }
        } catch (gemErr) {
          console.warn(`Gemini model ${modelName} attempt failed:`, gemErr);
        }
      }
    }

    // 2. Secondary path: OpenAI Vision via Netlify AI Gateway (auto-reads OPENAI_API_KEY & OPENAI_BASE_URL)
    if (process.env.OPENAI_API_KEY || process.env.OPENAI_BASE_URL) {
      try {
        const openai = new OpenAI();
        const userContent: Array<Record<string, unknown>> = [{ type: "text", text: userPrompt }];
        if (imageBase64 && parsedImage) {
          userContent.push({
            type: "image_url",
            image_url: { url: imageBase64, detail: "low" }
          });
        }

        const completion = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: NUTRITION_SYSTEM_PROMPT },
            { role: "user", content: userContent as never }
          ]
        });

        const textOut = completion.choices?.[0]?.message?.content ?? "";
        if (textOut) {
          const parsed = extractJsonObject(textOut);
          return jsonResponse({
            ok: true,
            analysis: sanitizeAnalysis(parsed, "openai (gpt-4o-mini)")
          });
        }
      } catch (oaiErr) {
        console.warn("OpenAI fallback attempt failed:", oaiErr);
      }
    }

    // 3. Offline / Pre-activation heuristic estimator fallback
    return jsonResponse({
      ok: true,
      analysis: heuristicFallback(description || "Scanned Plate")
    });
  } catch (err) {
    console.error("analyze-meal error:", err);
    return jsonResponse(
      { error: "Failed to analyze meal. Please try again or adjust manually." },
      500
    );
  }
};

export const config: Config = {
  path: "/api/analyze-meal"
};
