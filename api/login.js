// POST /api/login  {u, p}  ->  {user, token, exp}
// Akun percobaan sengaja terbuka (Demo / Testing1). Boleh diganti lewat variabel DEMO_USER dan DEMO_PASS di Vercel.
import { makeToken, sameText } from "./_auth.js";

export default function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") { res.setHeader("allow", "POST"); return res.status(405).json({ error: "gunakan POST" }); }
  if (!process.env.NEARZERO_KEY) return res.status(500).json({ error: "NEARZERO_KEY belum diisi" });
  const b = typeof req.body === "object" && req.body ? req.body : {};
  const user = process.env.DEMO_USER || "Demo";
  const pass = process.env.DEMO_PASS || "Testing1";
  const okU = sameText(b.u ?? "", user);
  const okP = sameText(b.p ?? "", pass);
  if (!(okU && okP)) return res.status(401).json({ error: "username atau password salah" });
  const { token, exp } = makeToken(user);
  return res.status(200).json({ user, token, exp });
}
