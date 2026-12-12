// StyleMate AI: recibe la descripción de un outfit y pide a Cohere 3–4 frases. La clave vive solo aquí (secreto COHERE_KEY).
// No guarda ni registra nada. Arma el prompt él mismo, así que no sirve como proxy genérico de IA.
const MODEL = "command-a-03-2025";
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

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/explain") return json({ error: "No encontrado" }, 404);
    if (request.method !== "POST") return json({ error: "Método no permitido" }, 405);
    if (!env.COHERE_KEY) return json({ error: "La IA todavía no está configurada en el servidor." }, 503);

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
