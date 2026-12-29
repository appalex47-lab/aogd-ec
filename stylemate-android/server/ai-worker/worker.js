// StyleMate AI: recibe la descripción de un outfit y pide a Cohere 3–4 frases. La clave vive solo aquí (secreto COHERE_KEY).
// No guarda ni registra nada. Arma el prompt él mismo, así que no sirve como proxy genérico de IA.
const MODEL = "command-a-03-2025";
const VISION_MODEL = "command-a-vision-07-2025";
const MATERIALS = ["COTTON", "LINEN", "WOOL", "POLYESTER", "VISCOSE", "DENIM", "LEATHER", "SYNTHETIC_LEATHER", "KNIT", "SILK", "NYLON", "BLEND"];
const FITS = ["SLIM", "REGULAR", "RELAXED", "OVERSIZE"];
const CATEGORY_ES = { TOP: "parte de arriba", BOTTOM: "parte de abajo", FULL_BODY: "prenda completa", OUTERWEAR: "capa exterior", FOOTWEAR: "calzado" };
const MAX_PIECES = 8;

const clean = (v, max) => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t || t.length > max || /[\u0000-\u001f\u007f<>{}]/.test(t)) return null;
  return t;
};

export function render({ occasion, weather, pieces }) {
  let s = "Eres un asesor de imagen personal. Explica en español de México, en 3 o 4 frases claras y amables, por qué este outfit funciona y da un consejo para llevarlo.\n";
  s += "Reglas: usa solo las prendas de la lista, no inventes otras, no opines sobre el cuerpo de la persona y no uses viñetas.\n\n";
  s += `Ocasión: ${occasion}\n`;
  if (weather) s += `Clima: ${weather}\n`;
  s += "Prendas:\n";
  for (const p of pieces) s += `- ${p}\n`;
  return s;
}

export function validate(body) {
  if (!body || typeof body !== "object") return null;
  const occasion = clean(body.occasion, 40);
  if (!occasion) return null;
  let weather = null;
  if (body.weather != null) { weather = clean(body.weather, 60); if (!weather) return null; }
  if (!Array.isArray(body.pieces) || body.pieces.length < 1 || body.pieces.length > MAX_PIECES) return null;
  const pieces = body.pieces.map((p) => clean(p, 120));
  if (pieces.some((p) => p === null)) return null;
  return { occasion, weather, pieces };
}

export function validateAnalyze(body) {
  if (!body || typeof body !== "object") return null;
  const img = body.image;
  // Solo JPEG en base64 ("/9j/" son los primeros bytes FF D8 FF).
  if (typeof img !== "string" || img.length < 100 || img.length > 400000 || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(img)) return null;
  if (!Object.hasOwn(CATEGORY_ES, body.category)) return null;
  const subs = body.subcategories;
  if (!Array.isArray(subs) || subs.length < 1 || subs.length > 40 || subs.some((x) => typeof x !== "string" || !/^[A-Z0-9_]{1,40}$/.test(x))) return null;
  return { image: img, category: body.category, subcategories: subs };
}

export function analyzePrompt({ category, subcategories }) {
  return `Eres un experto en ropa. Mira la imagen de UNA prenda de la categoría "${CATEGORY_ES[category]}" y responde SOLO con un objeto JSON, sin texto extra, con estas claves:
"subcategory": uno de ${JSON.stringify(subcategories)} o null si no estás seguro;
"material": uno de ${JSON.stringify(MATERIALS)} o null;
"fit": uno de ${JSON.stringify(FITS)} o null;
"confidence": número de 0 a 1.
No describas a ninguna persona. Si dudas, usa null.`;
}

export function cleanAnalysis(text, subcategories) {
  let o;
  try { o = JSON.parse(text); } catch { return null; }
  if (!o || typeof o !== "object") return null;
  const pick = (v, list) => (typeof v === "string" && list.includes(v) ? v : null);
  const c = Number(o.confidence);
  return {
    subcategory: pick(o.subcategory, subcategories),
    material: pick(o.material, MATERIALS),
    fit: pick(o.fit, FITS),
    confidence: Number.isFinite(c) ? Math.min(1, Math.max(0, c)) : 0,
  };
}

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/explain" && url.pathname !== "/analyze") return json({ error: "No encontrado" }, 404);
    if (request.method !== "POST") return json({ error: "Método no permitido" }, 405);
    if (!env.COHERE_KEY) return json({ error: "La IA todavía no está configurada en el servidor." }, 503);
    if (url.pathname === "/analyze") return analyze(request, env);

    if (env.RL) {
      const ip = request.headers.get("cf-connecting-ip") || "anon";
      const { success } = await env.RL.limit({ key: ip });
      if (!success) return json({ error: "Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo." }, 429);
    }

    const len = Number(request.headers.get("content-length") || 0);
    if (len > 4000) return json({ error: "Solicitud demasiado grande." }, 413);
    let body;
    try { body = JSON.parse(await request.text()); } catch { return json({ error: "Solicitud no válida." }, 400); }
    const input = validate(body);
    if (!input) return json({ error: "Solicitud no válida." }, 400);

    let r;
    try {
      r = await fetch("https://api.cohere.com/v2/chat", {
        method: "POST",
        headers: { authorization: `Bearer ${env.COHERE_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ model: MODEL, temperature: 0.3, max_tokens: 350, messages: [{ role: "user", content: render(input) }] }),
      });
    } catch { return json({ error: "No se pudo contactar a la IA. Inténtalo más tarde." }, 502); }

    if (r.status === 429) return json({ error: "La IA está saturada en este momento. Inténtalo en un minuto." }, 429);
    if (!r.ok) return json({ error: "La IA no pudo responder ahora. Inténtalo más tarde." }, 502);
    let data;
    try { data = await r.json(); } catch { return json({ error: "Respuesta de la IA no válida." }, 502); }
    const text = (data?.message?.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
    if (!text) return json({ error: "La IA no devolvió texto." }, 502);
    return json({ text: text.slice(0, 1200) });
  },
};

async function analyze(request, env) {
  if (env.RL_IMG) {
    const ip = request.headers.get("cf-connecting-ip") || "anon";
    const { success } = await env.RL_IMG.limit({ key: ip });
    if (!success) return json({ error: "Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo." }, 429);
  }
  if (Number(request.headers.get("content-length") || 0) > 450000) return json({ error: "La imagen es demasiado grande." }, 413);
  let body;
  try { body = JSON.parse(await request.text()); } catch { return json({ error: "Solicitud no válida." }, 400); }
  const input = validateAnalyze(body);
  if (!input) return json({ error: "Solicitud no válida." }, 400);
  let r;
  try {
    r = await fetch("https://api.cohere.com/v2/chat", {
      method: "POST",
      headers: { authorization: `Bearer ${env.COHERE_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: VISION_MODEL, temperature: 0, max_tokens: 200, response_format: { type: "json_object" },
        messages: [{ role: "user", content: [
          { type: "text", text: analyzePrompt(input) },
          { type: "image_url", image_url: { url: "data:image/jpeg;base64," + input.image } },
        ] }],
      }),
    });
  } catch { return json({ error: "No se pudo contactar a la IA. Inténtalo más tarde." }, 502); }
  if (r.status === 429) return json({ error: "La IA está saturada en este momento. Inténtalo en un minuto." }, 429);
  if (!r.ok) return json({ error: "La IA no pudo analizar la imagen ahora. Inténtalo más tarde." }, 502);
  let data;
  try { data = await r.json(); } catch { return json({ error: "Respuesta de la IA no válida." }, 502); }
  const text = (data?.message?.content || []).filter((c) => c.type === "text").map((c) => c.text).join("").trim();
  const out = cleanAnalysis(text, input.subcategories);
  if (!out) return json({ error: "La IA no devolvió un resultado válido." }, 502);
  return json(out);
}
