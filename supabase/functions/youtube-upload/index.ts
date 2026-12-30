// Laboratorio Casorati — avvia upload video sul canale YouTube.
// verify_jwt=true (gateway) + controllo profilo approvato qui.
// Il file NON passa da Supabase: restituiamo l'URL di sessione
// resumable di Google e il browser carica diretto lì (Origin
// inoltrato, così Google abilita CORS per il sito).
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const CLIENT_ID = (Deno.env.get("YOUTUBE_CLIENT_ID") || "").replace(/\s+/g, "");
const CLIENT_SECRET = (Deno.env.get("YOUTUBE_CLIENT_SECRET") || "").replace(/\s+/g, "");
const SITE_ORIGIN = "https://laboratoriocasorati-dotcom.github.io";

const allowedOrigin = (req: Request) => {
  const o = req.headers.get("Origin") || "";
  return (o === SITE_ORIGIN || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o))
    ? o : SITE_ORIGIN;
};
const cors = (req: Request) => ({
  "Access-Control-Allow-Origin": allowedOrigin(req),
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status, headers: { ...cors(req), "Content-Type": "application/json" },
  });
async function rest(path: string, init: RequestInit = {}) {
  return fetch(SUPABASE_URL + "/rest/v1/" + path, {
    ...init,
    headers: { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY,
      "Content-Type": "application/json", ...(init.headers || {}) },
  });
}
async function accessToken(): Promise<string | null> {
  const r = await rest("youtube_auth?id=eq.1&select=refresh_token");
  if (!r.ok) return null;
  const rows = await r.json();
  if (!rows[0]?.refresh_token) return null;
  const tok = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: CLIENT_ID, client_secret: CLIENT_SECRET,
      refresh_token: rows[0].refresh_token, grant_type: "refresh_token",
    }),
  });
  if (!tok.ok) return null;
  return (await tok.json()).access_token || null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "Metodo non supportato." }, 405);

  const auth = req.headers.get("Authorization") || "";
  const u = await fetch(SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: ANON_KEY, Authorization: auth },
  });
  if (!u.ok) return json(req, { error: "Sessione scaduta: accedi di nuovo." }, 401);
  const user = await u.json();
  const p = await rest(`profiles?id=eq.${user.id}&select=ruolo,approvato`);
  const prof = p.ok ? (await p.json())[0] : null;
  if (!prof?.approvato) {
    return json(req, { error: "Account non ancora approvato: non puoi caricare video." }, 403);
  }

  const body = await req.json().catch(() => ({}));
  const action = body.action || "init";
  const token = await accessToken();
  if (!token) {
    return json(req, {
      error: "Servizio video non disponibile: riprova più tardi o avvisa l'amministratore.",
      code: "video_not_connected",
    }, 409);
  }

  if (action === "check") return json(req, { connected: true });

  if (action === "status") {
    const id = String(body.videoId || "");
    if (!/^[\w-]{6,20}$/.test(id)) return json(req, { error: "ID video non valido." }, 400);
    const r = await fetch(
      "https://www.googleapis.com/youtube/v3/videos?part=status,processingDetails&id=" +
        encodeURIComponent(id),
      { headers: { Authorization: "Bearer " + token } });
    const d = await r.json().catch(() => ({}));
    const item = d.items?.[0];
    if (!r.ok || !item) return json(req, { error: "Video non trovato." }, 404);
    return json(req, {
      uploadStatus: item.status?.uploadStatus || "",
      processingStatus: item.processingDetails?.processingStatus || "",
      privacyStatus: item.status?.privacyStatus || "",
    });
  }

  // action=init: crea la sessione resumable su Google.
  const size = Number(body.fileSize) || 0;
  const type = String(body.contentType || "");
  if (!size || size > 2 * 1024 * 1024 * 1024 || !type.startsWith("video/")) {
    return json(req, { error: "File video non valido o oltre 2 GB." }, 400);
  }
  /* Limite per utente: max 20 avvii al giorno (il canale è condiviso). */
  const dayAgo = new Date(Date.now() - 86400000).toISOString();
  const log = await rest("youtube_upload_log?user_id=eq." + user.id +
    "&creato=gte." + encodeURIComponent(dayAgo) + "&select=id");
  const recent = log.ok ? await log.json() : [];
  if (Array.isArray(recent) && recent.length >= 20) {
    return json(req, {
      error: "Hai raggiunto il limite di caricamenti di oggi: riprova domani.",
    }, 429);
  }
  const title = (String(body.title || body.fileName || "Video Laboratorio Casorati")
    .replace(/[<>]/g, "").replace(/\s+/g, "") || "Video Laboratorio Casorati").slice(0, 100);
  const description = String(body.description ||
    "Video caricato da Laboratorio Casorati (Liceo Artistico Felice Casorati, Novara).")
    .slice(0, 5000);
  const r = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        "X-Upload-Content-Length": String(size),
        "X-Upload-Content-Type": type,
        Origin: allowedOrigin(req),
      },
      body: JSON.stringify({
        snippet: { title, description, categoryId: "27" },
        status: { privacyStatus: "unlisted", selfDeclaredMadeForKids: false },
      }),
    });
  const sessionUrl = r.headers.get("Location") || "";
  if (!r.ok || !sessionUrl) {
    const d = await r.json().catch(() => ({}));
    const reason = d.error?.errors?.[0]?.reason || "";
    return json(req, {
      error: reason === "quotaExceeded" || reason === "uploadLimitExceeded"
        ? "Limite giornaliero di caricamenti raggiunto: riprova domani."
        : "Avvio del caricamento rifiutato (" + r.status + "): riprova più tardi.",
      code: reason || "video_init_failed",
    }, 502);
  }
  await rest("youtube_upload_log", {
    method: "POST", body: JSON.stringify({ user_id: user.id, bytes: size }),
  }).catch(() => {});
  return json(req, { sessionUrl });
});
