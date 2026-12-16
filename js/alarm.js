/* Port JavaScript dari model Simulink nearzero_alarm.slx (MATLAB R2025a).
 *
 * Yang diporting, persis dari isi berkas .slx:
 *  - Chart Stateflow "Alarm_Logic": diskret, waktu sampel 0,1 s, keadaan SIAGA, LEVEL1, LEVEL2, LEVEL3.
 *    Transisi (urutan eksekusi sesuai chart):
 *      SIAGA  -> LEVEL1 [level>=1]
 *      LEVEL1 -> SIAGA  [level<1]  (1),  LEVEL1 -> LEVEL2 [level>=2] (2)
 *      LEVEL2 -> LEVEL1 [level<2]  (1),  LEVEL2 -> LEVEL3 [level>=3] (2)
 *      LEVEL3 -> LEVEL2 [level<3]  (1)
 *    Paling banyak satu transisi per langkah, jadi alarm naik/turun satu level tiap 0,1 s.
 *    Aksi entry: speaker, strobo_on, buzzer_on, status (0/0/0/0, 1/0/0/1, 1/1/0/2, 1/1/1/3).
 *  - Blok "Kedip": Discrete Pulse Generator, periode 1 s, lebar pulsa 50 %, sampel 0,1 s.
 *  - Blok "AND": Lamp_strobo = strobo_on AND Kedip (strobo berkedip 1 Hz).
 *
 * Dipakai di tiga tempat dengan kode yang sama:
 *  - browser (Ruang Kontrol dan halaman Simulink) lewat <script src="js/alarm.js">
 *  - fungsi Vercel api/level.js lewat  import "../js/alarm.js"
 *  - uji otomatis tests/alarm.test.mjs
 * Berkas ini sengaja tidak memakai export supaya bisa dimuat sebagai script biasa maupun modul.
 */
(function (g) {
  "use strict";
  var TS = 0.1;
  var STATES = ["SIAGA", "LEVEL1", "LEVEL2", "LEVEL3"];
  /* speaker, strobo_on, buzzer_on, status untuk tiap keadaan (aksi entry) */
  var ENTRY = [[0, 0, 0, 0], [1, 0, 0, 1], [1, 1, 0, 2], [1, 1, 1, 3]];
  var TRANS = [
    [{ to: 1, guard: "level>=1", ok: function (l) { return l >= 1; } }],
    [{ to: 0, guard: "level<1", ok: function (l) { return l < 1; } }, { to: 2, guard: "level>=2", ok: function (l) { return l >= 2; } }],
    [{ to: 1, guard: "level<2", ok: function (l) { return l < 2; } }, { to: 3, guard: "level>=3", ok: function (l) { return l >= 3; } }],
    [{ to: 2, guard: "level<3", ok: function (l) { return l < 3; } }]
  ];

  /* Discrete Pulse Generator "Kedip": 1 pada 0,0-0,4 s, 0 pada 0,5-0,9 s, berulang tiap 1 s */
  function kedip(k) { return ((k % 10) + 10) % 10 < 5 ? 1 : 0; }

  function Chart() { this.reset(); }
  Chart.prototype.reset = function () {
    this.k = 0;          /* nomor langkah; waktu = k * 0,1 s */
    this.state = -1;     /* -1: chart belum aktif (transisi default belum dijalankan) */
    this.last = null;
    return this;
  };
  /* Satu langkah simulasi dengan masukan level (0..3). Mengembalikan keluaran langkah ini. */
  Chart.prototype.step = function (level) {
    var l = Number(level), fired = null;
    if (this.state < 0) {
      this.state = 0; fired = "default";
    } else {
      var tr = TRANS[this.state];
      for (var i = 0; i < tr.length; i++) {
        if (tr[i].ok(l)) { fired = STATES[this.state] + "->" + STATES[tr[i].to]; this.state = tr[i].to; break; }
      }
    }
    var o = ENTRY[this.state], kd = kedip(this.k);
    this.last = {
      k: this.k, t: Math.round(this.k * TS * 10) / 10, level: l,
      state: this.state, name: STATES[this.state], fired: fired,
      speaker: o[0], strobo_on: o[1], buzzer_on: o[2], status: o[3],
      kedip: kd, lamp_strobo: o[1] && kd ? 1 : 0
    };
    this.k += 1;
    return this.last;
  };

  /* Keadaan akhir bila masukan level ditahan cukup lama (>= 3 langkah). */
  function steady(level) {
    var l = Number(level), s = l >= 3 ? 3 : l >= 2 ? 2 : l >= 1 ? 1 : 0, o = ENTRY[s];
    return { state: s, name: STATES[s], speaker: o[0], strobo_on: o[1], buzzer_on: o[2], status: o[3] };
  }

  /* Jalankan deret masukan (satu angka per langkah 0,1 s). */
  function simulate(levels) {
    var c = new Chart(), out = [];
    for (var i = 0; i < levels.length; i++) out.push(c.step(levels[i]));
    return out;
  }
  function hold(level, steps) { var a = []; for (var i = 0; i < steps; i++) a.push(level); return a; }

  /* Skenario uji: pengganti otomatis untuk uji_log_buatan(1/2/3) yang tabelnya belum terisi di laporan. */
  var TESTS = [
    { id: "T1", name: "Siaga ditahan", input: "level = 0 selama 1 s", seq: hold(0, 10),
      at: 9, expect: { name: "SIAGA", speaker: 0, strobo_on: 0, buzzer_on: 0, status: 0 } },
    { id: "T2", name: "Masuk level 1", input: "level = 1 selama 1 s", seq: hold(1, 10),
      at: 9, expect: { name: "LEVEL1", speaker: 1, strobo_on: 0, buzzer_on: 0, status: 1 } },
    { id: "T3", name: "Masuk level 2", input: "level = 2 selama 1 s", seq: hold(2, 10),
      at: 9, expect: { name: "LEVEL2", speaker: 1, strobo_on: 1, buzzer_on: 0, status: 2 } },
    { id: "T4", name: "Masuk level 3", input: "level = 3 selama 1 s", seq: hold(3, 10),
      at: 9, expect: { name: "LEVEL3", speaker: 1, strobo_on: 1, buzzer_on: 1, status: 3 } },
    { id: "T5", name: "Lompat 0 ke 3 naik bertahap", input: "level = 3 sejak t = 0", seq: hold(3, 4),
      path: ["SIAGA", "LEVEL1", "LEVEL2", "LEVEL3"] },
    { id: "T6", name: "Turun 3 ke 0 bertahap", input: "level 3 (1 s), lalu 0", seq: hold(3, 10).concat(hold(0, 4)),
      from: 9, path: ["LEVEL3", "LEVEL2", "LEVEL1", "SIAGA", "SIAGA"] },
    { id: "T7", name: "Turun 3 ke 1 berhenti di LEVEL1", input: "level 3 (1 s), lalu 1", seq: hold(3, 10).concat(hold(1, 5)),
      at: 14, expect: { name: "LEVEL1", speaker: 1, strobo_on: 0, buzzer_on: 0, status: 1 } },
    { id: "T8", name: "Level pecahan 2,5 tetap LEVEL2", input: "level = 2,5 selama 1 s", seq: hold(2.5, 10),
      at: 9, expect: { name: "LEVEL2", status: 2 } },
    { id: "T9", name: "Strobo berkedip 1 Hz pada LEVEL2", input: "level = 2 selama 2 s", seq: hold(2, 20),
      blink: true }
  ];

  function runTests() {
    return TESTS.map(function (T) {
      var tr = simulate(T.seq), ok = true, got = "", want = "";
      if (T.expect) {
        var r = tr[T.at];
        Object.keys(T.expect).forEach(function (k) { if (r[k] !== T.expect[k]) ok = false; });
        want = describe(T.expect); got = describe(pick(r, Object.keys(T.expect)));
      } else if (T.path) {
        var from = T.from || 0, names = tr.slice(from, from + T.path.length).map(function (r) { return r.name; });
        ok = names.join() === T.path.join(); want = T.path.join(" > "); got = names.join(" > ");
      } else if (T.blink) {
        /* setelah LEVEL2 tercapai (langkah 2), lampu strobo harus 1 pada 0,0-0,4 s dan 0 pada 0,5-0,9 s tiap detik */
        var lamp = tr.map(function (r) { return r.lamp_strobo; }), exp = tr.map(function (r) { return r.state >= 2 ? kedip(r.k) : 0; });
        ok = lamp.join("") === exp.join("") && lamp.slice(10, 20).join("") === "1111100000";
        want = "1111100000 tiap detik"; got = lamp.slice(10, 20).join("") + " (t = 1,0-1,9 s)";
      }
      return { id: T.id, name: T.name, input: T.input, expect: want, actual: got, pass: ok };
    });
  }
  function pick(o, keys) { var r = {}; keys.forEach(function (k) { r[k] = o[k]; }); return r; }
  function describe(o) { return Object.keys(o).map(function (k) { return k + "=" + o[k]; }).join(", "); }

  g.NZAlarm = {
    TS: TS, STATES: STATES, ENTRY: ENTRY, TRANS: TRANS,
    Chart: Chart, kedip: kedip, steady: steady, simulate: simulate, hold: hold,
    TESTS: TESTS, runTests: runTests
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
