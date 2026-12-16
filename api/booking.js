// GET  /api/booking  -> 20 jadwal demo terbaru (tanpa email, supaya data kontak tidak terbuka untuk akun demo)
// POST /api/booking  -> simpan satu jadwal demo {nama, instansi, email, tanggal, area}
// Butuh header Authorization: Bearer <token dari /api/login>
import { guard, dbError } from "./_db.js";

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  try {
    const sql = await guard(req, res);
    if (!sql) return;
    if (req.method === "POST") {
      const b = typeof req.body === "object" && req.body ? req.body : {};
      const nama = String(b.nama ?? "").trim().slice(0, 80);
      const instansi = String(b.instansi ?? "").trim().slice(0, 80);
      const email = String(b.email ?? "").trim().slice(0, 120);
      const tanggal = String(b.tanggal ?? "");
      const area = String(b.area ?? "").trim().slice(0, 200);
      if (!nama || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !validDate(tanggal))
        return res.status(400).json({ error: "data belum lengkap" });
      await sql`INSERT INTO bookings (nama, instansi, email, tanggal, area)
                VALUES (${nama}, ${instansi}, ${email}, ${tanggal}, ${area})`;
      return res.status(201).json({ ok: true });
    }
    if (req.method === "GET") {
      const rows = await sql`SELECT id, waktu, nama, instansi, to_char(tanggal,'YYYY-MM-DD') AS tanggal, area
                             FROM bookings ORDER BY id DESC LIMIT 20`;
      return res.status(200).json(rows);
    }
    res.setHeader("allow", "GET, POST");
    return res.status(405).json({ error: "metode tidak didukung" });
  } catch (e) {
    return dbError(res, e);
  }
}
