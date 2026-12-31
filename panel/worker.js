// SwipePhoto anonymous statistics: daily counters only, no identifier and no IP is stored.
// Cloudflare Worker with a D1 binding "DB" and a secret "PANEL_PASSWORD".
// Table: CREATE TABLE counts (day TEXT NOT NULL, metric TEXT NOT NULL, value INTEGER NOT NULL, PRIMARY KEY (day, metric))
const PLATFORMS = ["ios", "android"], LANGS = ["fr", "en", "es"], ACTIONS = ["kept", "trashed", "deleted", "converted"];
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" };
const UPSERT = "INSERT INTO counts (day, metric, value) VALUES (?1, ?2, ?3) ON CONFLICT (day, metric) DO UPDATE SET value = value + ?3";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/ping") return ping(request, env);
    if (pathname === "/") return panel(request, env);
    return new Response("Introuvable", { status: 404 });
  },
};

async function ping(request, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: CORS });
  let data;
  try {
    const text = await request.text();
    if (text.length > 1000) throw new Error();
    data = JSON.parse(text);
    if (!data || !PLATFORMS.includes(data.platform)) throw new Error();
  } catch { return new Response(null, { status: 400, headers: CORS }); }
  const rows = [];
  if (data.install === true) rows.push(["installs", 1]);
  if (data.month === true) rows.push(["active_month", 1]);
  if (data.day === true) {
    rows.push(["active_day", 1], ["os:" + data.platform, 1]);
    if (LANGS.includes(data.lang)) rows.push(["lang:" + data.lang, 1]);
    if (/^\d{1,2}\.\d{1,2}\.\d{1,2}$/.test(data.version)) rows.push(["version:" + data.version, 1]);
  }
  for (const action of ACTIONS) {
    const n = Math.min(10000, Math.max(0, Math.floor(Number(data[action]) || 0)));
    if (n) rows.push([action, n]);
  }
  const day = new Date().toISOString().slice(0, 10);
  if (rows.length) await env.DB.batch(rows.map(([metric, value]) => env.DB.prepare(UPSERT).bind(day, metric, value)));
  return new Response(null, { status: 204, headers: CORS });
}

async function panel(request, env) {
  const header = request.headers.get("authorization") || "";
  let user = "", password = "";
  try {
    const parts = atob(header.replace(/^Basic /, "")).split(":");
    user = parts[0];
    password = parts.slice(1).join(":");
  } catch {}
  if (!env.PANEL_PASSWORD || user !== "admin" || password !== env.PANEL_PASSWORD) {
    return new Response("Acces reserve", { status: 401, headers: { "www-authenticate": 'Basic realm="SwipePhoto"' } });
  }
  const today = new Date().toISOString().slice(0, 10);
  const since = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const query = async (sql, ...args) => (await env.DB.prepare(sql).bind(...args).all()).results;
  const totals = Object.fromEntries((await query("SELECT metric, SUM(value) AS n FROM counts GROUP BY metric")).map((r) => [r.metric, r.n]));
  const month = (await query("SELECT COALESCE(SUM(value), 0) AS n FROM counts WHERE metric = 'active_month' AND substr(day, 1, 7) = ?1", today.slice(0, 7)))[0].n;
  const recent = await query("SELECT day, metric, value FROM counts WHERE day >= ?1", since);
  const days = [...Array(30)].map((_, i) => new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  const get = (day, metric) => recent.find((r) => r.day === day && r.metric === metric)?.value || 0;
  const max = Math.max(1, ...days.map((d) => get(d, "active_day")));
  const share = (prefix) => {
    const sums = {};
    for (const r of recent) if (r.metric.startsWith(prefix)) sums[r.metric.slice(prefix.length)] = (sums[r.metric.slice(prefix.length)] || 0) + r.value;
    const rows = Object.entries(sums).sort((a, b) => b[1] - a[1]).map(([k, v]) => "<tr><td>" + k.replace(/[<>&]/g, "") + "</td><td>" + v + "</td></tr>").join("");
    return "<table>" + (rows || "<tr><td>Aucune donn\u00e9e</td></tr>") + "</table>";
  };
  const card = (label, n) => "<div class=card><b>" + (n || 0) + "</b><span>" + label + "</span></div>";
  const html = "<!doctype html><html lang=fr><head><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>SwipePhoto - panel</title><style>"
    + "body{margin:0;background:#0c0c10;color:#eee;font:15px system-ui;padding:20px;max-width:720px;margin:auto}"
    + ".grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.card{background:#191920;border-radius:14px;padding:14px}"
    + ".card b{display:block;font-size:30px}.card span,small{color:#999}table{width:100%;border-collapse:collapse}td{padding:5px 0;border-bottom:1px solid #222}"
    + "td:last-child{text-align:right}.bar{height:8px;background:#6ee7a8;border-radius:4px}h2{margin-top:28px;font-size:16px}</style></head><body><h1>SwipePhoto</h1><div class=grid>"
    + card("Installations", totals.installs) + card("Actifs aujourd'hui", get(today, "active_day")) + card("Actifs ce mois-ci", month)
    + card("Photos gard\u00e9es", totals.kept) + card("Mises en corbeille", totals.trashed) + card("Supprim\u00e9es", totals.deleted) + card("Conversions MP3", totals.converted)
    + "</div><h2>30 derniers jours</h2><table><tr><td>Jour</td><td></td><td>Actifs / nouveaux</td></tr>"
    + days.map((d) => "<tr><td>" + d + "</td><td style='width:55%'><div class=bar style='width:" + Math.round(100 * get(d, "active_day") / max) + "%'></div></td><td>" + get(d, "active_day") + " / " + get(d, "installs") + "</td></tr>").join("")
    + "</table><h2>Syst\u00e8me (ouvertures par jour, 30 j)</h2>" + share("os:") + "<h2>Langue</h2>" + share("lang:") + "<h2>Version</h2>" + share("version:")
    + "<p><small>Chiffres approximatifs : une r\u00e9installation compte comme une nouvelle installation, les personnes qui d\u00e9sactivent les statistiques ne sont pas compt\u00e9es, et le point d'envoi \u00e9tant public, quelqu'un pourrait gonfler les chiffres. Dates en UTC.</small></p></body></html>";
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
