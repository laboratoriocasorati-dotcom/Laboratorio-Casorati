// Laboratorio Casorati — collegamento una-tantum del canale YouTube.
// verify_jwt=false perché /callback arriva da Google senza JWT, ma
// /start è protetto a mano: serve il JWT di un super amministratore
// approvato (il pulsante sta in Studio → Dati). Così nessuno può
// collegare il proprio canale al sito. Lo state OAuth è casuale,
// salvato come hash, monouso e scade in 10 minuti.
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const CLIENT_ID = (Deno.env.get("YOUTUBE_CLIENT_ID") || "").replace(/\s+/g, "");
const CLIENT_SECRET = (Deno.env.get("YOUTUBE_CLIENT_SECRET") || "").replace(/\s+/g, "");
const REDIRECT_URI = SUPABASE_URL + "/functions/v1/youtube-auth/callback";
const SITE = "https://laboratoriocasorati-dotcom.github.io/Laboratorio-Casorati/";

const cors = (req: Request) => {
  const o = req.headers.get("Origin") || "";
  const ok = o === "https://laboratoriocasorati-dotcom.github.io" ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
  return {
    "Access-Control-Allow-Origin": ok ? o : "https://laboratoriocasorati-dotcom.github.io",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Vary": "Origin",
  };
};
const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status, headers: { ...cors(req), "Content-Type": "application/json" },
  });
const page = (title: string, msg: string, status = 200) =>
  new Response(`<!doctype html><html lang="it"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><body style="font-family:system-ui;max-width:32rem;margin:3rem auto;padding:0 1rem">
<h1>${title}</h1><p>${msg}</p><p><a href="${SITE}">Torna a Laboratorio Casorati</a></p>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8" } });

async function rest(path: string, init: RequestInit = {}) {
  return fetch(SUPABASE_URL + "/rest/v1/" + path, {
    ...init,
    headers: {
      apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY,
      "Content-Type": "application/json", ...(init.headers || {}),
    },
  });
}
async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
let lastReason="";
async function requireSuper(req: Request): Promise<boolean> {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) { lastReason="no-token"; return false; }
  const u = await fetch(SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: ANON_KEY, Authorization: auth },
  });
  if (!u.ok) { lastReason="user-"+u.status; return false; }
  const user = await u.json();
  const p = await rest(`profiles?id=eq.${user.id}&select=ruolo,approvato`);
  if (!p.ok) { lastReason="profiles-"+p.status; return false; }
  const rows = await p.json();
  lastReason="ruolo="+(rows[0]?.ruolo||"none");
  return rows[0]?.ruolo === "super" && rows[0]?.approvato === true;
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/.*\/youtube-auth/, "") || "/";
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });

  if (path === "/start" || path === "/") {
    if (!(await requireSuper(req))) {
      return json(req, { error: "Solo il super amministratore può collegare YouTube ("+lastReason+")." }, 403);
    }
    if (!CLIENT_ID || !CLIENT_SECRET) {
      return json(req, { error: "Credenziali Google mancanti nei Secrets di Supabase." }, 500);
    }
    const state = crypto.randomUUID() + crypto.randomUUID();
    await rest("youtube_oauth_state?scade=lt." + new Date().toISOString(),
      { method: "DELETE" });
    const ins = await rest("youtube_oauth_state", {
      method: "POST",
      body: JSON.stringify({
        state_hash: await sha256(state),
        scade: new Date(Date.now() + 10 * 60000).toISOString(),
      }),
    });
    if (!ins.ok) return json(req, { error: "Impossibile preparare il collegamento (tabella state)." }, 500);
    const q = new URLSearchParams({
      client_id: CLIENT_ID, redirect_uri: REDIRECT_URI, response_type: "code",
      scope: "https://www.googleapis.com/auth/youtube.upload",
      access_type: "offline", prompt: "consent", state,
    });
    return json(req, { url: "https://accounts.google.com/o/oauth2/v2/auth?" + q });
  }

  if (path === "/callback") {
    const code = url.searchParams.get("code") || "";
    const state = url.searchParams.get("state") || "";
    const err = url.searchParams.get("error") || "";
    if (err) return page("Collegamento annullato",
      "Google ha risposto: " + err + ". Riprova da Studio → Dati.", 400);
    if (!code || !state) return page("Collegamento non riuscito",
      "Mancano codice o state. Riprova da Studio → Dati.", 400);
    const hash = await sha256(state);
    const found = await rest(
      `youtube_oauth_state?state_hash=eq.${hash}&select=scade`);
    const rows = found.ok ? await found.json() : [];
    await rest(`youtube_oauth_state?state_hash=eq.${hash}`, { method: "DELETE" });
    if (!rows.length || new Date(rows[0].scade) < new Date()) {
      return page("Collegamento scaduto",
        "Lo state non è valido o è scaduto (10 minuti). Riprova da Studio → Dati.", 400);
    }
    const tok = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code, client_id: CLIENT_ID, client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI, grant_type: "authorization_code",
      }),
    });
    const data = await tok.json().catch(() => ({}));
    if (!tok.ok || !data.refresh_token) {
      return page("Collegamento non riuscito",
        "Google non ha dato il refresh token (" + (data.error || tok.status) +
        "). Riprova e accetta tutti i permessi.", 502);
    }
    let channelId = null;
    try {
      const ch = await fetch(
        "https://www.googleapis.com/youtube/v3/channels?part=id&mine=true",
        { headers: { Authorization: "Bearer " + data.access_token } });
      if (ch.ok) channelId = (await ch.json()).items?.[0]?.id || null;
    } catch (_) { /* il canale si può verificare dopo */ }
    const up = await rest("youtube_auth?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({
        id: 1, refresh_token: data.refresh_token, channel_id: channelId,
        aggiornato: new Date().toISOString(),
      }),
    });
    if (!up.ok) return page("Collegamento non riuscito",
      "Token ricevuto ma non salvato. Riprova da Studio → Dati.", 500);
    return page("YouTube collegato ✓",
      "Il canale è collegato: i nuovi video caricati dal sito andranno lì, non elencati. Puoi chiudere questa pagina.");
  }

  return json(req, { error: "Percorso sconosciuto." }, 404);
});
