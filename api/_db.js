// Pembantu database dan pemeriksaan bersama. File berawalan "_" tidak dijadikan alamat API oleh Vercel.
import { neon } from "@neondatabase/serverless";
import { checkToken } from "./_auth.js";

let sql = null;
let ready = null;

export function db() {
  if (!process.env.DATABASE_URL) return null;
  if (!sql) sql = neon(process.env.DATABASE_URL);
  return sql;
}

async function createSchema(s) {
  await s`CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    waktu TIMESTAMPTZ DEFAULT now(),
    track_id INT, kelas TEXT, level INT, plat TEXT)`;
  await s`ALTER TABLE events ADD COLUMN IF NOT EXISTS foto TEXT`;
  await s`CREATE INDEX IF NOT EXISTS events_waktu_idx ON events (waktu DESC)`;
  await s`CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    waktu TIMESTAMPTZ DEFAULT now(),
    nama TEXT, instansi TEXT, email TEXT, tanggal DATE, area TEXT)`;
}

// Tabel dibuat sekali per instance fungsi. Bila dua instance membuat tabel bersamaan, ulangi sekali.
export function ensureSchema(s) {
  if (!ready) {
    ready = createSchema(s)
      .catch(() => createSchema(s))
      .catch((e) => { ready = null; throw e; });
  }
  return ready;
}

// Cek kunci, token, dan database. Mengembalikan fungsi sql, atau null bila respons error sudah dikirim.
export async function guard(req, res) {
  if (!process.env.NEARZERO_KEY) { res.status(500).json({ error: "NEARZERO_KEY belum diisi" }); return null; }
  if (!checkToken(req)) { res.status(401).json({ error: "belum masuk" }); return null; }
  const s = db();
  if (!s) { res.status(500).json({ error: "DATABASE_URL belum diisi" }); return null; }
  await ensureSchema(s);
  return s;
}

export function dbError(res, e) {
  console.error("[nearzero] database:", e);
  return res.status(500).json({ error: "database: " + String((e && e.message) || e).slice(0, 160) });
}
