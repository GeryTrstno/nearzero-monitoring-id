// GET    /api/log            -> 60 kejadian terbaru
// GET    /api/log?limit=200  -> sampai 200 kejadian (untuk ekspor)
// POST   /api/log            -> simpan satu kejadian {track_id, kelas, level, plat, foto}
// DELETE /api/log            -> kosongkan log
// Semua butuh header Authorization: Bearer <token dari /api/login>
import { guard, dbError } from "./_db.js";

const KELAS = ["pelanggaran", "uji", "alarm"];

export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  try {
    const sql = await guard(req, res);
    if (!sql) return;

    if (req.method === "POST") {
      const b = typeof req.body === "object" && req.body ? req.body : {};
      const kelas = KELAS.includes(b.kelas) ? b.kelas : "alarm";
      const level = Math.max(0, Math.min(3, parseInt(b.level, 10) || 0));
      const track = Math.max(0, parseInt(b.track_id, 10) || 0);
      const plat = String(b.plat ?? "").replace(/[^\w .\-]/g, "").slice(0, 24);
      const foto =
        typeof b.foto === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.foto) && b.foto.length < 60000
          ? b.foto
          : null;
      const rows = await sql`INSERT INTO events (track_id, kelas, level, plat, foto)
                             VALUES (${track}, ${kelas}, ${level}, ${plat}, ${foto})
                             RETURNING id, waktu`;
      return res.status(201).json({ ok: true, id: rows[0].id, waktu: rows[0].waktu });
    }
    if (req.method === "DELETE") {
      await sql`TRUNCATE events`;
      return res.status(200).json({ ok: true });
    }
    if (req.method === "GET") {
      const limit = Math.max(1, Math.min(200, parseInt((req.query || {}).limit, 10) || 60));
      const rows = await sql`SELECT id, waktu, track_id, kelas, level, plat, foto
                             FROM events ORDER BY id DESC LIMIT ${limit}`;
      return res.status(200).json(rows);
    }
    res.setHeader("allow", "GET, POST, DELETE");
    return res.status(405).json({ error: "metode tidak didukung" });
  } catch (e) {
    return dbError(res, e);
  }
}
