// GET /api/level?window=5
// Level alarm tertinggi dalam <window> detik terakhir (bawaan 5 s, sama seperti pembacaan log di MATLAB),
// ditambah keluaran akhir chart Stateflow Alarm_Logic untuk level itu (dihitung dengan js/alarm.js).
// Dipakai oleh matlab/baca_level_api.m dan halaman Simulink. Butuh header Authorization: Bearer <token>.
import "../js/alarm.js";
import { guard, dbError } from "./_db.js";

const A = globalThis.NZAlarm;

export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "GET") { res.setHeader("allow", "GET"); return res.status(405).json({ error: "gunakan GET" }); }
  try {
    const sql = await guard(req, res);
    if (!sql) return;
    const win = Math.max(1, Math.min(300, parseInt((req.query || {}).window, 10) || 5));
    const rows = await sql`SELECT COALESCE(MAX(level), 0)::int AS level, COUNT(*)::int AS n, MAX(waktu) AS terakhir, now() AS sekarang
                           FROM events WHERE waktu > now() - make_interval(secs => ${win})`;
    const r = rows[0] || { level: 0, n: 0, terakhir: null, sekarang: new Date().toISOString() };
    const level = Math.max(0, Math.min(3, Number(r.level) || 0));
    return res.status(200).json({
      level,
      window_s: win,
      events: Number(r.n) || 0,
      latest_at: r.terakhir,
      server_time: r.sekarang,
      alarm: A.steady(level)
    });
  } catch (e) {
    return dbError(res, e);
  }
}
