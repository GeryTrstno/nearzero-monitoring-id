// Server lokal yang meniru Vercel: file statis + fungsi di api/*.js.
// Jalankan: node scripts/dev-server.mjs  (default port 3000)
// Variabel lingkungan dibaca dari .env.local bila ada (format KUNCI=nilai).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 3000);

const envFile = path.join(ROOT, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".wasm": "application/wasm", ".gz": "application/gzip", ".onnx": "application/octet-stream", ".slx": "application/octet-stream",
  ".m": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8", ".txt": "text/plain; charset=utf-8"
};
const HIDDEN = /^\/(api|scripts|tests|docs|node_modules|\.git|\.env)/;

// Header dari vercel.json ikut dipasang supaya uji lokal sama dengan produksi.
let RULES = [];
try {
  const vj = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
  RULES = (vj.headers || []).map((h) => ({ re: new RegExp("^" + h.source.replace(/\(\.\*\)/g, ".*") + "$"), headers: h.headers }));
} catch {}
function applyHeaders(p, res) { for (const r of RULES) if (r.re.test(p)) for (const h of r.headers) res.setHeader(h.key, h.value); }

function helpers(req, res) {
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { if (!res.getHeader("content-type")) res.setHeader("content-type", "application/json; charset=utf-8"); res.end(JSON.stringify(o)); return res; };
  res.send = (b) => { res.end(typeof b === "string" || Buffer.isBuffer(b) ? b : JSON.stringify(b)); return res; };
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return undefined;
  if ((req.headers["content-type"] || "").includes("application/json")) { try { return JSON.parse(raw); } catch { return raw; } }
  return raw;
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost");
  let p = decodeURIComponent(u.pathname);
  applyHeaders(p, res);
  try {
    const api = p.match(/^\/api\/([a-z0-9-]+)\/?$/i);
    if (api) {
      const file = path.join(ROOT, "api", api[1] + ".js");
      if (api[1].startsWith("_") || !fs.existsSync(file)) { res.statusCode = 404; return res.end("not found"); }
      helpers(req, res);
      req.query = Object.fromEntries(u.searchParams);
      req.body = await readBody(req);
      const mod = await import(url.pathToFileURL(file).href);
      return await mod.default(req, res);
    }
    if (HIDDEN.test(p)) { res.statusCode = 404; return res.end("not found"); }
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end("not found"); }
    res.setHeader("content-type", MIME[path.extname(f)] || "application/octet-stream");
    if (req.method === "HEAD") { res.setHeader("content-length", fs.statSync(f).size); return res.end(); }
    fs.createReadStream(f).pipe(res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) { res.statusCode = 500; res.end("server error: " + e.message); }
  }
}).listen(PORT, () => console.log("NearZero dev server: http://localhost:" + PORT));
