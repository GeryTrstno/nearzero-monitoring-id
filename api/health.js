// GET /api/health -> status konfigurasi server tanpa membuka rahasia apa pun.
// Buka alamat ini setelah deploy untuk memastikan variabel Vercel dan database sudah benar.
import "../js/alarm.js";
import { db, ensureSchema } from "./_db.js";

export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  const out = {
    ok: false,
    env: {
      NEARZERO_KEY: Boolean(process.env.NEARZERO_KEY),
      DATABASE_URL: Boolean(process.env.DATABASE_URL),
      DEMO_USER_custom: Boolean(process.env.DEMO_USER)
    },
    database: "belum diisi",
    alarm_logic: "",
    node: process.version,
    time: new Date().toISOString()
  };
  const tests = globalThis.NZAlarm.runTests();
  const passed = tests.filter((t) => t.pass).length;
  out.alarm_logic = `${passed}/${tests.length} uji Stateflow lulus`;
  const s = db();
  if (s) {
    try {
      await ensureSchema(s);
      const r = await s`SELECT COUNT(*)::int AS n FROM events`;
      out.database = `tersambung (${r[0].n} catatan)`;
    } catch (e) {
      console.error("[nearzero] health:", e);
      out.database = "gagal tersambung, periksa DATABASE_URL";
    }
  }
  out.ok = out.env.NEARZERO_KEY && out.database.startsWith("tersambung") && passed === tests.length;
  return res.status(out.ok ? 200 : 503).json(out);
}
