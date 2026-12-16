// Pembantu token masuk. File berawalan "_" tidak dijadikan alamat API oleh Vercel.
import crypto from "node:crypto";

const secret = () => process.env.NEARZERO_KEY || "";

export function sameText(a, b) {
  // bandingkan lewat hash supaya panjang teks tidak bocor
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function makeToken(user) {
  const exp = Date.now() + 12 * 3600e3; // berlaku 12 jam
  const body = Buffer.from(JSON.stringify({ u: user, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return { token: `${body}.${sig}`, exp };
}

export function checkToken(req) {
  const h = req.headers.authorization || "";
  const tok = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [body, sig] = tok.split(".");
  if (!body || !sig || !secret()) return null;
  const want = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(sig), b = Buffer.from(want);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const o = JSON.parse(Buffer.from(body, "base64url").toString());
    return o.exp > Date.now() ? o : null;
  } catch {
    return null;
  }
}
