/* NearZero — persiapan citra pelat untuk OCR.
 *
 * Kotak dari model lebih lebar dari pelat (label pelatihan mencakup tepi kertas) dan pelat sering miring.
 * Tesseract membaca satu baris teks dengan baik hanya bila barisnya lurus dan bersih, jadi langkahnya:
 *   1. ambang Otsu, coba dua polaritas (huruf gelap di pelat terang, dan sebaliknya)
 *   2. komponen terhubung, ambil yang berbentuk huruf (ukuran mirip, segaris)
 *   3. sudut baris dari garis lurus melalui pusat huruf, untuk diluruskan oleh pemanggil
 *   4. gambar ulang hanya huruf-huruf itu, hitam di atas putih, dengan tepi kosong
 * Lalu fixFormat merapikan hasil OCR mengikuti pola pelat Indonesia: huruf, angka, huruf.
 * Murni JavaScript tanpa DOM, jadi bisa diuji di Node (tests/plate.test.mjs).
 */
(function (root) {
  "use strict";

  function gray(img) {
    var n = img.width * img.height, g = new Uint8Array(n), d = img.data;
    for (var i = 0, j = 0; i < n; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    return g;
  }
  function otsu(g) {
    var h = new Float64Array(256), n = g.length, i;
    for (i = 0; i < n; i++) h[g[i]]++;
    var sum = 0; for (i = 0; i < 256; i++) sum += i * h[i];
    var sB = 0, wB = 0, best = 0, T = 128;
    for (i = 0; i < 256; i++) {
      wB += h[i]; if (!wB) continue;
      var wF = n - wB; if (!wF) break;
      sB += i * h[i];
      var mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
      if (v > best) { best = v; T = i; }
    }
    return T;
  }
  /* komponen terhubung 8-arah pada piksel fg; kembalikan label per piksel dan statistik tiap komponen */
  function components(fg, W, H) {
    var lab = new Int32Array(W * H), comps = [], stack = new Int32Array(W * H), id = 0;
    for (var s = 0; s < W * H; s++) {
      if (!fg[s] || lab[s]) continue;
      id++; var top = 0; stack[top++] = s; lab[s] = id;
      var c = { id: id, x1: W, y1: H, x2: 0, y2: 0, area: 0, sx: 0, sy: 0 };
      while (top) {
        var p = stack[--top], x = p % W, y = (p - x) / W;
        c.area++; c.sx += x; c.sy += y;
        if (x < c.x1) c.x1 = x; if (x > c.x2) c.x2 = x; if (y < c.y1) c.y1 = y; if (y > c.y2) c.y2 = y;
        for (var dy = -1; dy <= 1; dy++) {
          var yy = y + dy; if (yy < 0 || yy >= H) continue;
          for (var dx = -1; dx <= 1; dx++) {
            var xx = x + dx; if (xx < 0 || xx >= W) continue;
            var q = yy * W + xx;
            if (fg[q] && !lab[q]) { lab[q] = id; stack[top++] = q; }
          }
        }
      }
      c.w = c.x2 - c.x1 + 1; c.h = c.y2 - c.y1 + 1; c.cx = c.sx / c.area; c.cy = c.sy / c.area;
      comps.push(c);
    }
    return { lab: lab, comps: comps };
  }
  function median(a) { var b = a.slice().sort(function (p, q) { return p - q; }); return b.length ? b[b.length >> 1] : 0; }
  function fitLine(cs) {
    var n = cs.length, mx = 0, my = 0, sxx = 0, sxy = 0, i;
    for (i = 0; i < n; i++) { mx += cs[i].cx; my += cs[i].cy; } mx /= n; my /= n;
    for (i = 0; i < n; i++) { var dx = cs[i].cx - mx; sxx += dx * dx; sxy += dx * (cs[i].cy - my); }
    var k = sxx > 1e-6 ? sxy / sxx : 0;
    return { k: k, mx: mx, my: my };
  }
  /* pilih komponen yang berbentuk huruf dan segaris */
  function fillOf(o) { return o.area / (o.w * o.h); }
  function charLike(comps, W, H) {
    var base = comps.filter(function (o) {
      /* menyentuh tepi potongan: latar atau bingkai */
      return !(o.x1 === 0 || o.y1 === 0 || o.x2 === W - 1 || o.y2 === H - 1) && o.h >= 8 && o.h <= 0.7 * H && o.area >= 18;
    });
    var c = base.filter(function (o) {
      var f = fillOf(o), asp = o.h / o.w;
      return o.w >= 2 && o.w <= 0.3 * W && f > 0.1 && f < 0.95 && asp > 0.6 && asp < 9;
    });
    var L = null, mh = 0, nrm = 1;
    for (var pass = 0; pass < 2 && c.length >= 3; pass++) {
      mh = median(c.map(function (o) { return o.h; }));
      c = c.filter(function (o) { return o.h > 0.6 * mh && o.h < 1.6 * mh; });
      if (c.length < 3) break;
      L = fitLine(c); nrm = Math.sqrt(1 + L.k * L.k);
      c = c.filter(function (o) { return Math.abs((o.cy - L.my) - L.k * (o.cx - L.mx)) / nrm < 0.6 * mh; });
    }
    if (c.length < 2 || !L) return [];
    /* huruf yang menempel satu sama lain menjadi satu komponen lebar: terima bila tingginya sama dan segaris */
    var extra = base.filter(function (o) {
      if (c.indexOf(o) >= 0) return false;
      var f = fillOf(o);
      return o.h > 0.75 * mh && o.h < 1.35 * mh && o.w <= 5 * mh && f > 0.15 && f < 0.95 &&
        Math.abs((o.cy - L.my) - L.k * (o.cx - L.mx)) / nrm < 0.6 * mh;
    });
    c = c.concat(extra);
    return c.length >= 3 && c.length <= 12 ? c : [];
  }

  /* rata-rata lokal (citra integral) untuk ambang adaptif Bradley: tahan terhadap bayangan dan kertas yang tidak rata */
  function localMean(g, W, H, r) {
    var I = new Float64Array((W + 1) * (H + 1)), m = new Float32Array(W * H), x, y;
    for (y = 0; y < H; y++) { var row = 0; for (x = 0; x < W; x++) { row += g[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + row; } }
    for (y = 0; y < H; y++) {
      var y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
      for (x = 0; x < W; x++) {
        var x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1);
        m[y * W + x] = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      }
    }
    return m;
  }
  /* analisis satu potongan RGBA: kembalikan null bila tidak ada baris huruf */
  function analyze(img) {
    var W = img.width, H = img.height, g = gray(img), T = otsu(g), best = null, N = W * H;
    var m = localMean(g, W, H, Math.max(7, Math.min(30, Math.round(Math.min(W, H) / 12))));
    /* beberapa cara memisah huruf: ambang global/adaptif (tiga kepekaan) x huruf gelap/terang; pakai yang menemukan baris huruf terpanjang */
    [["otsu", 0], ["otsu", 1], ["adapt", 0, 0.15], ["adapt", 1, 0.15], ["adapt", 0, 0.08], ["adapt", 0, 0.24], ["adapt", 1, 0.08]].forEach(function (v) {
      var fg = new Uint8Array(N), i, q = v[2];
      if (v[0] === "otsu") for (i = 0; i < N; i++) fg[i] = v[1] === 0 ? (g[i] < T ? 1 : 0) : (g[i] >= T ? 1 : 0);
      else for (i = 0; i < N; i++) fg[i] = v[1] === 0 ? (g[i] < m[i] * (1 - q) - 2 ? 1 : 0) : (g[i] > m[i] * (1 + q) + 2 ? 1 : 0);
      var cc = components(fg, W, H), chars = charLike(cc.comps, W, H);
      if (chars.length && (!best || chars.length > best.chars.length)) best = { pol: v[1], mode: v[0], lab: cc.lab, chars: chars };
    });
    if (!best) return null;
    var L = fitLine(best.chars), b = { x1: W, y1: H, x2: 0, y2: 0 };
    best.chars.forEach(function (o) { b.x1 = Math.min(b.x1, o.x1); b.y1 = Math.min(b.y1, o.y1); b.x2 = Math.max(b.x2, o.x2); b.y2 = Math.max(b.y2, o.y2); });
    best.chars.sort(function (p, q) { return p.cx - q.cx; });
    return {
      W: W, H: H, polarity: best.pol === 0 ? "gelap-di-terang" : "terang-di-gelap", mode: best.mode,
      angle: Math.atan(L.k) * 180 / Math.PI, n: best.chars.length, box: b,
      medH: median(best.chars.map(function (o) { return o.h; })), lab: best.lab, chars: best.chars
    };
  }
  /* gambar ulang huruf terpilih: hitam di atas putih, tinggi huruf ~targetH, tepi kosong */
  function render(a, targetH) {
    targetH = targetH || 48;
    var s = Math.max(0.5, Math.min(4, targetH / a.medH)), pad = Math.round(a.medH * 0.6);
    var bx = a.box.x1 - pad, by = a.box.y1 - pad, bw = a.box.x2 - a.box.x1 + 1 + 2 * pad, bh = a.box.y2 - a.box.y1 + 1 + 2 * pad;
    var w = Math.max(1, Math.round(bw * s)), h = Math.max(1, Math.round(bh * s)), out = new Uint8ClampedArray(w * h * 4);
    var keep = {}; a.chars.forEach(function (o) { keep[o.id] = 1; });
    for (var y = 0; y < h; y++) {
      var sy = Math.floor(by + y / s);
      for (var x = 0; x < w; x++) {
        var sx = Math.floor(bx + x / s), v = 255;
        if (sx >= 0 && sy >= 0 && sx < a.W && sy < a.H && keep[a.lab[sy * a.W + sx]]) v = 0;
        var k = (y * w + x) * 4; out[k] = out[k + 1] = out[k + 2] = v; out[k + 3] = 255;
      }
    }
    return { width: w, height: h, data: out };
  }

  /* rapikan teks OCR: pola pelat Indonesia "B 1234 XYZ" (1–2 huruf, 1–4 angka, 0–3 huruf) */
  var TO_L = { "0": "O", "1": "I", "2": "Z", "3": "B", "4": "A", "5": "S", "6": "G", "7": "T", "8": "B" };
  var TO_D = { O: "0", D: "0", Q: "0", U: "0", I: "1", L: "1", J: "1", Z: "2", S: "5", B: "8", G: "6", T: "7", A: "4" };
  function asL(s) { return s.split("").map(function (c) { return TO_L[c] || c; }).join(""); }
  function asD(s) { return s.split("").map(function (c) { return TO_D[c] || c; }).join(""); }
  function fixFormat(raw) {
    var s = String(raw || "").toUpperCase().replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    var tok = s.split(" ").filter(Boolean), out = s;
    if (tok.length >= 3) {
      /* buang sisa pendek di ujung (sering dari bingkai) bila ada lebih dari tiga potong */
      while (tok.length > 3 && tok[0].length === 1 && tok[1].length <= 2 && /^[A-Z]/.test(tok[1])) tok.shift();
      while (tok.length > 3) tok.pop();
      out = asL(tok[0]) + " " + asD(tok[1]) + " " + asL(tok[2]);
    } else if (tok.length === 2) {
      var m = /^([A-Z0-9]{1,2}?)([0-9OIZSBGDLT]{1,4})$/.exec(tok[0]);
      if (/^[A-Z0-9]{1,2}$/.test(tok[0])) out = asL(tok[0]) + " " + asD(tok[1].replace(/[A-Z]+$/, "")) + (/[A-Z]+$/.test(tok[1]) ? " " + tok[1].match(/[A-Z]+$/)[0] : "");
      else if (m) out = asL(m[1]) + " " + asD(m[2]) + " " + asL(tok[1]);
    } else if (tok.length === 1) {
      var r = /^([A-Z]{1,2})([0-9]{1,4})([A-Z]{0,3})$/.exec(tok[0]);
      if (r) out = [r[1], r[2], r[3]].filter(Boolean).join(" ");
    }
    out = out.replace(/\s+/g, " ").trim();
    return { text: out, valid: /^[A-Z]{1,2} [0-9]{1,4}( [A-Z]{1,3})?$/.test(out) };
  }

  var API = { analyze: analyze, render: render, fixFormat: fixFormat, otsu: otsu };
  root.NZPlate = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
