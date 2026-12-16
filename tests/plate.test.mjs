// Uji unit persiapan OCR pelat (js/plate.js). Jalankan: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import "../js/plate.js";
const P = globalThis.NZPlate;

/* citra sintetis: latar terang, "huruf" berupa balok gelap di sepanjang garis miring, plus bingkai yang menyentuh tepi */
function scene({ W = 320, H = 160, n = 7, slope = 0, dark = false, merged = false } = {}) {
  const d = new Uint8ClampedArray(W * H * 4), bg = dark ? 25 : 235, fg = dark ? 235 : 20;
  for (let i = 0; i < W * H; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = bg; d[i * 4 + 3] = 255; }
  const put = (x, y) => { if (x >= 0 && y >= 0 && x < W && y < H) { const k = (y * W + x) * 4; d[k] = d[k + 1] = d[k + 2] = fg; } };
  for (let x = 0; x < W; x++) { put(x, 0); put(x, 1); put(x, H - 1); }          // bingkai di tepi
  for (let c = 0; c < n; c++) {
    const x0 = 40 + c * 34, y0 = Math.round(60 + slope * (x0 - 40));
    const w = merged && c === 2 ? 52 : 14;                                       // satu komponen lebar = dua huruf menempel
    if (merged && c === 3) continue;
    for (let y = y0; y < y0 + 32; y++) for (let x = x0; x < x0 + w; x++) if ((x - x0) < 4 || (y - y0) < 4 || (y - y0) > 27 || (x - x0) > w - 5) put(x, y);
  }
  return { width: W, height: H, data: d };
}

test("analyze menemukan baris huruf dan mengabaikan bingkai di tepi", () => {
  const a = P.analyze(scene());
  assert.ok(a, "hasil tidak null");
  assert.equal(a.n, 7);
  assert.ok(Math.abs(a.angle) < 1, "sudut ~0, didapat " + a.angle);
  assert.equal(a.polarity, "gelap-di-terang");
});

test("analyze mengukur sudut pelat miring", () => {
  const a = P.analyze(scene({ slope: 0.25 }));
  const deg = Math.atan(0.25) * 180 / Math.PI;
  assert.ok(Math.abs(a.angle - deg) < 1.5, `sudut ${a.angle} seharusnya ~${deg.toFixed(1)}`);
});

test("analyze menangani pelat gelap berhuruf terang", () => {
  const a = P.analyze(scene({ dark: true }));
  assert.equal(a.polarity, "terang-di-gelap");
  assert.equal(a.n, 7);
});

test("analyze menerima dua huruf yang menempel", () => {
  const a = P.analyze(scene({ merged: true }));
  assert.equal(a.n, 6);
});

test("render menghasilkan citra hitam-putih dengan tepi kosong", () => {
  const a = P.analyze(scene()), r = P.render(a, 48);
  assert.ok(r.width > r.height);
  const px = (x, y) => r.data[(y * r.width + x) * 4];
  assert.equal(px(0, 0), 255); assert.equal(px(r.width - 1, r.height - 1), 255);
  let black = 0; for (let i = 0; i < r.width * r.height; i++) if (r.data[i * 4] === 0) black++;
  assert.ok(black > 100);
});

test("fixFormat merapikan salah baca umum sesuai pola pelat", () => {
  const cases = [
    ["3 1234 NZ", "B 1234 NZ", true],
    ["B 12S4 NZ", "B 1254 NZ", true],
    ["AG 9O2 TX", "AG 902 TX", true],
    ["b-1234-nz", "B 1234 NZ", true],
    ["B1234NZ", "B 1234 NZ", true],
    ["L 9012", "L 9012", true],
    ["", "", false],
  ];
  for (const [raw, want, valid] of cases) {
    const f = P.fixFormat(raw);
    assert.equal(f.text, want, raw);
    assert.equal(f.valid, valid, raw);
  }
});
