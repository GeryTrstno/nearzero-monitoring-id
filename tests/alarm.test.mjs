// Uji port Stateflow Alarm_Logic. Jalankan: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import "../js/alarm.js";

const A = globalThis.NZAlarm;

test("semua skenario uji bawaan lulus", () => {
  const rows = A.runTests();
  for (const r of rows) assert.ok(r.pass, `${r.id} ${r.name}: harap ${r.expect}, dapat ${r.actual}`);
  assert.equal(rows.length, 9);
});

test("langkah pertama hanya menjalankan transisi default ke SIAGA", () => {
  const c = new A.Chart();
  const r = c.step(3);
  assert.equal(r.name, "SIAGA");
  assert.equal(r.fired, "default");
  assert.equal(r.t, 0);
});

test("satu transisi per langkah: 0 ke 3 butuh tiga langkah setelah inisialisasi", () => {
  const tr = A.simulate([3, 3, 3, 3, 3]);
  assert.deepEqual(tr.map((r) => r.status), [0, 1, 2, 3, 3]);
  assert.equal(tr[3].t, 0.3);
});

test("urutan eksekusi: dari LEVEL2 dengan level<2 selalu turun dulu", () => {
  const tr = A.simulate([2, 2, 2, 0]);
  assert.equal(tr[2].name, "LEVEL2");
  assert.equal(tr[3].name, "LEVEL1");
});

test("tabel keluaran (Tabel 11 laporan) sama dengan aksi entry chart", () => {
  const want = [
    [0, 0, 0, 0],
    [1, 0, 0, 1],
    [1, 1, 0, 2],
    [1, 1, 1, 3]
  ];
  for (let lv = 0; lv <= 3; lv++) {
    const s = A.steady(lv);
    assert.deepEqual([s.speaker, s.strobo_on, s.buzzer_on, s.status], want[lv]);
    const last = A.simulate(A.hold(lv, 10)).at(-1);
    assert.deepEqual([last.speaker, last.strobo_on, last.buzzer_on, last.status], want[lv]);
  }
});

test("Kedip: pulsa 1 Hz, lebar 50 %, sampel 0,1 s", () => {
  const seq = Array.from({ length: 20 }, (_, k) => A.kedip(k)).join("");
  assert.equal(seq, "11111000001111100000");
});

test("lampu strobo = strobo_on AND Kedip; mati pada LEVEL1", () => {
  const l1 = A.simulate(A.hold(1, 20));
  assert.ok(l1.every((r) => r.lamp_strobo === 0));
  const l3 = A.simulate(A.hold(3, 20));
  for (const r of l3) assert.equal(r.lamp_strobo, r.strobo_on && A.kedip(r.k) ? 1 : 0);
});

test("masukan tidak valid (NaN) tidak memicu transisi", () => {
  const tr = A.simulate([0, NaN, NaN]);
  assert.ok(tr.every((r) => r.name === "SIAGA"));
});
