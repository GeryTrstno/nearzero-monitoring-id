/* Mesin ruang kontrol: sumber gambar, deteksi YOLO (ONNX), pelacakan, logika alarm Stateflow, suara, log.
 *
 * Alur per bingkai:
 *   sumber (kamera / video / simulasi) -> kanvas "frame" 640x480 (bersih, letterbox abu-abu 114)
 *   -> deteksi (async, terpisah dari gambar layar) -> pelacakan + waktu diam di ZONA
 *   -> level waktu (jeda, L2, L3) -> chart Stateflow (js/alarm.js, langkah 0,1 s) -> speaker / strobo / buzzer
 */
(function () {
  var NZ = window.NZ, A = window.NZAlarm, $ = NZ.$, t = NZ.t;
  var CFG = {
    normal: { buffer: 10, dwell: 3, l2: 15, l3: 25, span: 30 },   /* detik sejak sirine */
    fast:   { buffer: 3, dwell: 1.5, l2: 6, l3: 10, span: 12 }
  };
  var ZONA = { x1: 200, y1: 150, x2: 440, y2: 400 };          /* zona rel di kanvas 640x480 */
  var W = 640, H = 480;
  var MODEL = "models/my_model.onnx";
  var ORT_DIR = "vendor/ort-1.31.1/";
  var TESS_DIR = "vendor/tesseract-7.0.0/";
  var CONF = 0.3;
  var LCOL = { 1: "#F59E0B", 2: "#EA580C", 3: "#DC2626" };

  var E = NZ.engine = {
    CFG: CFG, ZONA: ZONA, fast: false, sound: true, src: "sim", autoSiren: true,
    siren: null, tracks: [], nextId: 1, logged: new Set(), plates: [], uid: 1,
    session: null, modelState: "none", loading: null, stream: null, videoURL: null, facing: "environment",
    gen: 0, running: false, msg: "", status: "", force: null,
    chart: new A.Chart(), sf: null, reqLevel: 0, timeLvl: 0,
    lastSay: 0, lastChime: 0, lastBuzz: 0, lastSirenTone: 0, sirTog: false, ac: null, voiceText: "",
    dets: [], detMs: 0, lastDet: 0, fps: 0, lastPlat: "",
    v: null, c: null, g: null, onChange: null
  };
  E.cfg = function () { return E.fast ? CFG.fast : CFG.normal; };
  E.elapsed = function () { return E.siren ? (Date.now() - E.siren) / 1000 : null; };
  E.timeLevel = function () {
    var e = E.elapsed(), c = E.cfg();
    if (e === null || e < c.buffer) return 0;
    return e < c.l2 ? 1 : e < c.l3 ? 2 : 3;
  };
  function changed() { if (E.onChange) E.onChange(); }

  /* kanvas kerja */
  var frame = document.createElement("canvas"); frame.width = W; frame.height = H;
  var fg = frame.getContext("2d", { willReadFrequently: true });
  var inp = document.createElement("canvas"); inp.width = inp.height = 640;
  var ig = inp.getContext("2d", { willReadFrequently: true });
  var LB = { s: 1, ox: 0, oy: 0 };   /* transformasi letterbox video -> frame */

  /* ---------- pasang / lepas ---------- */
  E.mount = function () {
    E.gen++; E.running = true;
    E.v = $("v"); E.c = $("c"); E.g = E.c.getContext("2d");
    E.chart.reset(); E.sf = E.chart.step(0);
    E.setSource(NZ.sel.src, true);
    var gen = E.gen, last = performance.now(), fpsT = last, frames = 0;
    (function loop(now) {
      if (!E.running || gen !== E.gen) return;
      var dt = Math.min(0.5, (now - last) / 1000); last = now;
      try { E.tick(dt); } catch (e) { E.msg = "Error: " + e.message; console.error(e); }
      frames++; if (now - fpsT > 1000) { E.fps = Math.round(frames * 1000 / (now - fpsT)); frames = 0; fpsT = now; }
      requestAnimationFrame(loop);
    })(last);
    E.detLoop(gen);
    E.sfTimer = setInterval(E.sfStep, A.TS * 1000);
    E.paint();
  };
  E.unmount = function () {
    E.running = false; E.gen++; clearInterval(E.sfTimer);
    E.stopStream(); E.siren = null; E.tracks = []; E.logged.clear(); E.plates = []; E.force = null; E.dets = [];
    E.reqLevel = 0; E.chart.reset(); E.sf = null; E.strobe(false);
    try { speechSynthesis.cancel(); } catch (e) {}
  };

  /* ---------- sumber gambar ---------- */
  E.stopStream = function () {
    if (E.stream) { E.stream.getTracks().forEach(function (tr) { tr.stop(); }); E.stream = null; }
    if (E.v) { try { E.v.pause(); } catch (e) {} E.v.srcObject = null; E.v.removeAttribute("src"); try { E.v.load(); } catch (e) {} }
    if (E.videoURL) { URL.revokeObjectURL(E.videoURL); E.videoURL = null; }
  };
  E.setSource = function (src, silent) {
    E.stopStream(); E.src = src; NZ.sel.src = src; NZ.saveSel();
    E.tracks = []; E.logged.clear(); E.plates = []; E.dets = []; E.siren = null; E.lastPlat = "";
    E.msg = src === "sim" ? t("sim_hint") : "";
    if (!silent) changed();
  };
  E.live = function () { return E.src !== "sim" && E.v && E.v.readyState >= 2 && (E.v.videoWidth > 0); };
  E.openCamera = async function () {
    ensureAudio();
    if (!window.isSecureContext) { E.msg = t("cam_https"); changed(); return false; }
    try {
      E.stopStream();
      E.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: E.facing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false
      });
      E.v.srcObject = E.stream; E.v.muted = true; E.v.setAttribute("playsinline", "");
      await E.v.play();
    } catch (e) { console.warn("[NearZero] kamera:", e); E.msg = t("cam_fail"); changed(); return false; }
    changed(); E.loadModel(); return true;
  };
  E.flipCamera = function () { E.facing = E.facing === "environment" ? "user" : "environment"; return E.openCamera(); };
  E.chooseVideo = function (file) {
    if (!file) return;
    ensureAudio(); E.stopStream();
    E.videoURL = URL.createObjectURL(file);
    E.v.src = E.videoURL; E.v.loop = true; E.v.muted = true; E.v.setAttribute("playsinline", "");
    E.v.play().catch(function () {});
    changed(); E.loadModel();
  };

  /* ---------- model ---------- */
  async function fetchModel(onp) {
    var res = await fetch(MODEL);
    if (!res.ok) throw new Error("HTTP " + res.status + " " + MODEL);
    var total = +res.headers.get("content-length") || 0;
    if (!res.body || !res.body.getReader) return await res.arrayBuffer();
    var rd = res.body.getReader(), parts = [], got = 0;
    for (;;) {
      var r = await rd.read(); if (r.done) break;
      parts.push(r.value); got += r.value.length;
      onp(total ? Math.round(got / total * 100) + "%" : (got / 1048576).toFixed(1) + " MB");
    }
    var out = new Uint8Array(got), o = 0;
    parts.forEach(function (p) { out.set(p, o); o += p.length; });
    return out.buffer;
  }
  E.threads = function () { return self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1; };
  E.loadModel = function () {
    if (E.session) { E.msg = t("mdl_ok", { ms: E.detMs || "?" }); changed(); return Promise.resolve(E.session); }
    if (E.loading) return E.loading;
    E.modelState = "loading"; E.msg = t("mdl_load", { p: "0%" }); changed();
    E.loading = (async function () {
      await NZ.loadScript(ORT_DIR + "ort.wasm.min.js");
      var ort = window.ort;
      ort.env.wasm.wasmPaths = new URL(ORT_DIR, location.href).href;
      ort.env.wasm.numThreads = E.threads();
      var buf = await fetchModel(function (p) { E.msg = t("mdl_load", { p: p }); });
      E.msg = t("mdl_init"); changed();
      var s = await ort.InferenceSession.create(buf, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
      var z = new Float32Array(3 * 640 * 640).fill(114 / 255), feed = {};
      feed[s.inputNames[0]] = new ort.Tensor("float32", z, [1, 3, 640, 640]);
      var t0 = performance.now(); await s.run(feed); E.detMs = Math.round(performance.now() - t0);
      E.session = s; E.modelState = "ready"; E.msg = t("mdl_ok", { ms: E.detMs }); changed();
      return s;
    })().catch(function (e) {
      E.modelState = "missing"; E.loading = null;
      console.error("[NearZero] model gagal dimuat:", e);
      E.msg = t("mdl_miss") + " [" + String((e && e.message) || e).slice(0, 120) + "]"; changed();
      return null;
    });
    return E.loading;
  };

  /* ---------- gambar sumber ke frame ---------- */
  function drawVideoFrame() {
    var vw = E.v.videoWidth, vh = E.v.videoHeight, s = Math.min(W / vw, H / vh);
    LB = { s: s, ox: (W - vw * s) / 2, oy: (H - vh * s) / 2 };
    fg.fillStyle = "rgb(114,114,114)"; fg.fillRect(0, 0, W, H);
    fg.drawImage(E.v, LB.ox, LB.oy, vw * s, vh * s);
    E.portrait = vh > vw;
  }
  /* simulasi: jalan, rel, tiang sirine, pelat kertas */
  var LET = ["NZ", "KA", "RT", "PL", "AB", "DK"];
  E.addPlate = function () {
    if (E.src !== "sim") return;
    var lanes = [250, 320, 390];
    var x = lanes[E.plates.length % 3] + (Math.random() * 16 - 8);
    var ty = 235 + Math.random() * 95;
    var txt = "B " + (1000 + Math.floor(Math.random() * 9000)) + " " + LET[Math.floor(Math.random() * LET.length)];
    E.plates.push({ uid: E.uid++, x: x, y: 478, w: 86, h: 30, ty: ty, text: txt });
    if (E.plates.length > 6) E.plates.shift();
  };
  function stepSim(dt) { E.plates.forEach(function (p) { if (p.y > p.ty) p.y = Math.max(p.ty, p.y - 75 * dt); }); }
  function drawScene(g) {
    g.fillStyle = "#2b2220"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#403735"; g.fillRect(170, 0, 300, H);
    g.strokeStyle = "#8d8079"; g.lineWidth = 2; g.setLineDash([16, 14]);
    g.beginPath(); g.moveTo(320, 0); g.lineTo(320, H); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#5b4636"; for (var x = 6; x < W; x += 20) g.fillRect(x, 212, 8, 112);
    g.fillStyle = "#c4c4c4"; g.fillRect(0, 222, W, 5); g.fillRect(0, 306, W, 5);
    g.fillStyle = "rgba(255,255,255,.55)"; g.font = "600 12px sans-serif"; g.fillText("REL", 12, 217);
    var on = !!E.siren, flash = on && Math.floor(Date.now() / 500) % 2 === 0;
    [[150, 180], [490, 180]].forEach(function (p, i) {
      g.fillStyle = "#e5e5e5"; g.fillRect(p[0] - 3, p[1], 6, 60);
      g.fillStyle = on && (flash === (i === 0)) ? "#ff3b30" : "#5a2b27";
      g.beginPath(); g.arc(p[0], p[1] - 8, 8, 0, 7); g.fill();
      var len = 165;
      for (var k = 0; k < 8; k++) {
        g.fillStyle = k % 2 ? "#ffffff" : "#dc2626";
        if (on) g.fillRect(i === 0 ? p[0] + k * len / 8 : p[0] - (k + 1) * len / 8, p[1] + 14, len / 8, 8);
        else g.fillRect(p[0] - 4 + (i === 0 ? 6 : -6), p[1] - k * 9, 8, 9);
      }
    });
    E.plates.forEach(function (p) {
      g.fillStyle = "#F4F2EC"; g.strokeStyle = "#141414"; g.lineWidth = 2;
      g.beginPath(); if (g.roundRect) g.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, 5); else g.rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); g.fill(); g.stroke();
      g.fillStyle = "#111"; g.font = "700 15px ui-monospace,Menlo,monospace"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(p.text, p.x, p.y + 1); g.textAlign = "left"; g.textBaseline = "alphabetic";
    });
  }
  function simDets() {
    return E.plates.map(function (p) { return { k: 0, s: 1, x1: p.x - p.w / 2, y1: p.y - p.h / 2, x2: p.x + p.w / 2, y2: p.y + p.h / 2, uid: p.uid, text: p.text }; });
  }

  /* ---------- deteksi model (YOLO11n, keluaran [1, 4+kelas, 8400]) ---------- */
  async function detect() {
    var ort = window.ort;
    /* letterbox seperti saat pelatihan: bingkai 4:3 di tengah kanvas 640x640, sisanya abu-abu 114 */
    ig.fillStyle = "rgb(114,114,114)"; ig.fillRect(0, 0, 640, 640);
    ig.drawImage(frame, 0, 80, 640, 480);
    var d = ig.getImageData(0, 0, 640, 640).data, N = 640 * 640, f = new Float32Array(3 * N), i, j;
    for (i = 0, j = 0; i < N; i++, j += 4) { f[i] = d[j] / 255; f[N + i] = d[j + 1] / 255; f[2 * N + i] = d[j + 2] / 255; }
    var feed = {}; feed[E.session.inputNames[0]] = new ort.Tensor("float32", f, [1, 3, 640, 640]);
    var out = await E.session.run(feed);
    var o = out[E.session.outputNames[0]], n = o.dims[2], nc = o.dims[1] - 4, a = o.data, box = [];
    for (i = 0; i < n; i++) {
      var best = 0, k = 0;
      for (j = 0; j < nc; j++) { var s = a[(4 + j) * n + i]; if (s > best) { best = s; k = j; } }
      if (best < CONF) continue;
      var cx = a[i], cy = a[n + i], w = a[2 * n + i], h = a[3 * n + i];
      box.push({ k: k, s: best, x1: cx - w / 2, y1: cy - h / 2 - 80, x2: cx + w / 2, y2: cy + h / 2 - 80 });
    }
    return nms(box);
  }
  function iou(a, b) {
    var x1 = Math.max(a.x1, b.x1), y1 = Math.max(a.y1, b.y1), x2 = Math.min(a.x2, b.x2), y2 = Math.min(a.y2, b.y2);
    var i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    return i / ((a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - i + 1e-6);
  }
  function nms(bs) {
    bs.sort(function (p, q) { return q.s - p.s; }); var keep = [];
    bs.forEach(function (b) { if (!keep.some(function (x) { return x.k === b.k && iou(x, b) > 0.5; })) keep.push(b); });
    return keep;
  }
  /* Deteksi berjalan sendiri, tidak menahan gambar layar. Setiap hasil baru memperbarui pelacakan. */
  E.detLoop = async function (gen) {
    while (E.running && gen === E.gen) {
      if (E.session && E.live()) {
        try {
          var t0 = performance.now(), dets = await detect();
          if (gen !== E.gen) return;
          var now = performance.now();
          E.detMs = Math.round(now - t0);
          var dt = E.lastDet ? Math.min(1.5, (now - E.lastDet) / 1000) : 0.1; E.lastDet = now;
          E.dets = dets; E.onDets(dets, dt);
        } catch (e) { E.msg = "Error deteksi: " + e.message; console.error(e); await sleep(500); }
        await sleep(10);
      } else { E.lastDet = 0; await sleep(150); }
    }
  };
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function inZone(b) { var x = (b.x1 + b.x2) / 2, y = (b.y1 + b.y2) / 2; return x > ZONA.x1 && x < ZONA.x2 && y > ZONA.y1 && y < ZONA.y2; }

  /* ---------- pelacakan sederhana: cocokkan pusat kotak terdekat ---------- */
  function track(objek, dt) {
    var baru = [];
    objek.forEach(function (b) {
      var cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2, tr = null;
      if (b.uid != null) tr = E.tracks.filter(function (q) { return q.uid === b.uid && !q.pakai; })[0];
      else {
        tr = E.tracks.filter(function (q) { return !q.pakai && q.uid == null; })
          .sort(function (p, q) { return Math.hypot(p.cx - cx, p.cy - cy) - Math.hypot(q.cx - cx, q.cy - cy); })[0];
        if (tr && Math.hypot(tr.cx - cx, tr.cy - cy) >= 80) tr = null;
      }
      if (!tr) tr = { id: E.nextId++, dwell: 0, uid: b.uid != null ? b.uid : null };
      tr.pakai = true; tr.miss = 0; tr.cx = cx; tr.cy = cy; tr.box = b; tr.text = b.text || tr.text;
      tr.inZone = inZone(b);
      tr.dwell = tr.inZone ? tr.dwell + dt : 0; baru.push(tr);
    });
    /* toleransi: deteksi hilang < 1 detik tidak menghapus hitungan (pelat kertas sering berkedip) */
    E.tracks.forEach(function (q) {
      if (q.pakai || q.uid != null) return;
      q.miss = (q.miss || 0) + dt;
      if (q.miss < 1.0) { if (q.inZone) q.dwell += dt; baru.push(q); }
    });
    E.tracks = baru; baru.forEach(function (q) { q.pakai = false; }); return baru;
  }
  /* dipanggil untuk setiap hasil deteksi baru (kamera/video) atau setiap bingkai (simulasi) */
  E.onDets = function (dets, dt) {
    var plates = dets.filter(function (b) { return b.k === 0; });
    /* sirine otomatis (kamera/video): menyala begitu ada pelat di zona rel, mewakili sinyal kereta datang */
    if (E.src !== "sim" && !E.siren && E.autoSiren && plates.some(inZone)) startSiren();
    var e = E.elapsed(), c = E.cfg();
    if (e === null || e < c.buffer) { E.tracks = []; return; }
    var lvl = E.timeLevel();
    track(plates, dt).forEach(function (tr) {
      if (tr.dwell >= c.dwell && !E.logged.has(tr.id)) { E.logged.add(tr.id); violation(tr, lvl); }
    });
  };

  /* ---------- satu bingkai layar ---------- */
  E.tick = function (dt) {
    var g = E.g;
    if (E.src === "sim") {
      stepSim(dt); drawScene(fg);
      var d = simDets(); E.dets = d; E.onDets(d, dt);
    } else if (E.live()) {
      drawVideoFrame();
    } else {
      fg.fillStyle = "#121416"; fg.fillRect(0, 0, W, H);
    }
    g.drawImage(frame, 0, 0);
    /* level yang diminta ke chart Stateflow */
    var c = E.cfg(), e = E.elapsed();
    E.timeLvl = E.timeLevel();
    var active = e !== null && e >= c.buffer && E.tracks.some(function (q) { return q.dwell >= c.dwell; });
    var req = active ? E.timeLvl : 0;
    if (E.force) { if (Date.now() > E.force.until) E.force = null; else req = E.force.level; }
    E.reqLevel = req;
    E.status = e === null ? (E.force ? "" : t("w_off")) : e < c.buffer ? t("w_buf") : t("w_act", { s: e.toFixed(0) });
    if (E.siren && E.sound && Date.now() - E.lastSirenTone > 1500) { E.sirTog = !E.sirTog; E.tone(E.sirTog ? 520 : 440, 0.12, 0.02); E.lastSirenTone = Date.now(); }
    drawOverlay(g, c);
  };
  function drawOverlay(g, c) {
    g.save();
    g.strokeStyle = "#F28C28"; g.lineWidth = 2; g.setLineDash([9, 6]);
    g.strokeRect(ZONA.x1, ZONA.y1, ZONA.x2 - ZONA.x1, ZONA.y2 - ZONA.y1); g.setLineDash([]);
    g.font = "700 11px ui-monospace,Menlo,monospace"; g.fillStyle = "#F28C28";
    g.fillText(t("hud_zone"), ZONA.x1 + 6, ZONA.y1 + 15);
    E.dets.forEach(function (b) {
      var z = inZone(b);
      g.strokeStyle = z ? "#F28C28" : "#7FD3A0"; g.lineWidth = 2; g.strokeRect(b.x1, b.y1, b.x2 - b.x1, b.y2 - b.y1);
      g.fillStyle = z ? "#F28C28" : "#7FD3A0"; g.beginPath(); g.arc((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2, 4, 0, 6.283); g.fill();
      if (b.uid == null) { g.font = "700 11px ui-monospace,Menlo,monospace"; g.fillText((b.s * 100).toFixed(0) + "%", b.x1 + 2, b.y2 + 13); }
    });
    E.tracks.forEach(function (tr) {
      if (tr.dwell <= 0 || !tr.box) return;
      var viol = tr.dwell >= c.dwell, txt = "#" + tr.id + (viol ? " " + t("hud_viol") + " " : " ") + tr.dwell.toFixed(1) + " s";
      g.font = "700 12px ui-monospace,Menlo,monospace"; var w = g.measureText(txt).width + 12;
      g.fillStyle = viol ? "#B91C1C" : "rgba(10,10,10,.78)"; g.fillRect(tr.box.x1, tr.box.y1 - 21, w, 19);
      g.fillStyle = "#fff"; g.fillText(txt, tr.box.x1 + 6, tr.box.y1 - 7);
    });
    g.restore();
  }

  /* ---------- keluaran alarm dari chart Stateflow ---------- */
  function ensureAudio() {
    try {
      E.ac = E.ac || new (window.AudioContext || window.webkitAudioContext)();
      if (E.ac.state === "suspended") E.ac.resume();
    } catch (e) {}
  }
  E.ensureAudio = ensureAudio;
  E.tone = function (freq, dur, gain, type) {
    if (!E.sound || !E.ac || E.ac.state !== "running") return;
    try {
      var o = E.ac.createOscillator(), gn = E.ac.createGain(), now = E.ac.currentTime;
      o.frequency.value = freq; o.type = type || "square";
      gn.gain.setValueAtTime(gain || 0.05, now); gn.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(gn); gn.connect(E.ac.destination); o.start(now); o.stop(now + dur + 0.02);
    } catch (e) {}
  };
  E.say = function (level) {
    E.voiceText = t("v" + level);
    if (!E.sound || !window.speechSynthesis) return;
    try {
      var u = new SpeechSynthesisUtterance(E.voiceText); u.lang = NZ.lang === "en" ? "en-US" : "id-ID"; u.rate = 1.05;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) {}
  };
  E.strobe = function (on) { var s = $("strobe"); if (s) s.classList.toggle("on", !!on); };
  /* dipanggil tiap 0,1 s: satu langkah chart, lalu keluarannya menggerakkan suara, strobo, buzzer */
  E.sfStep = function () {
    var prev = E.sf, o = E.chart.step(E.reqLevel), now = Date.now();
    E.sf = o;
    if (o.speaker) {
      if (!prev || !prev.speaker || prev.status !== o.status) { E.say(o.status); E.lastSay = now; }
      else if (now - E.lastSay > 7000) { E.say(o.status); E.lastSay = now; }
      if (!o.buzzer_on && now - E.lastChime > 1600) { E.tone(660 + 120 * o.status, 0.14, 0.04, "triangle"); E.lastChime = now; }
    } else if (prev && prev.speaker) {
      E.voiceText = ""; try { speechSynthesis.cancel(); } catch (e) {}
    }
    if (o.buzzer_on && now - E.lastBuzz > 450) { E.tone(1100, 0.16, 0.06); E.lastBuzz = now; }
    E.strobe(o.lamp_strobo);
    E.paint();
  };

  /* ---------- tombol ---------- */
  function startSiren() { E.siren = Date.now(); E.logged.clear(); E.tracks = []; E.lastSirenTone = 0; changed(); }
  E.toggleSiren = function () { ensureAudio(); if (E.siren) E.stopSiren(); else startSiren(); };
  E.stopSiren = function () { E.siren = null; E.tracks = []; E.logged.clear(); changed(); };
  E.reset = function () {
    E.siren = null; E.tracks = []; E.logged.clear(); E.plates = []; E.force = null; E.dets = [];
    try { speechSynthesis.cancel(); } catch (e) {}
    changed();
  };
  E.test = async function () {
    ensureAudio(); E.force = { level: 2, until: Date.now() + 4000 };
    await NZ.ev.add({ track_id: 0, kelas: "uji", level: 2, plat: "UJI-DUMMY", foto: null });
    NZ.toast(t("tst_done")); changed();
  };
  E.toggleFast = function () { E.fast = !E.fast; E.stopSiren(); };
  E.toggleSound = function () {
    E.sound = !E.sound;
    if (!E.sound) { try { speechSynthesis.cancel(); } catch (e) {} } else ensureAudio();
    changed();
  };

  /* ---------- foto bukti & baca pelat ---------- */
  function snap(box) {
    var cc = document.createElement("canvas"); cc.width = 240; cc.height = 180;
    var x = cc.getContext("2d"), k = 240 / W;
    x.drawImage(frame, 0, 0, 240, 180);
    x.strokeStyle = "#ef4444"; x.lineWidth = 3;
    x.strokeRect(box.x1 * k, box.y1 * k, (box.x2 - box.x1) * k, (box.y2 - box.y1) * k);
    return cc.toDataURL("image/jpeg", 0.6);
  }
  E.ocrWorker = null;
  async function ocrWorker() {
    if (E.ocrWorker) return E.ocrWorker;
    await NZ.loadScript(TESS_DIR + "tesseract.min.js");
    var base = new URL(TESS_DIR, location.href).href;
    var w = await window.Tesseract.createWorker("eng", 1, {
      workerPath: base + "worker.min.js",
      corePath: base + "tesseract-core-simd-lstm.wasm.js",
      langPath: base + "lang",
      workerBlobURL: false,
      cacheMethod: "none"
    });
    await w.setParameters({ tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ", tessedit_pageseg_mode: "7" });
    E.ocrWorker = w; return w;
  }
  /* Baca pelat: potong kotak model dari sumber asli, cari baris huruf, luruskan, bersihkan, lalu OCR.
     src opsional (untuk uji): gambar/kanvas berukuran sama dengan bingkai 640x480. */
  E.readPlate = async function (b, src) {
    try {
      var P = window.NZPlate, s = src || (E.live() ? E.v : frame), sx = 1, ox = 0, oy = 0;
      if (s === E.v) { sx = 1 / LB.s; ox = LB.ox; oy = LB.oy; }
      var sw = s.videoWidth || s.naturalWidth || s.width, sh = s.videoHeight || s.naturalHeight || s.height;
      var bw = b.x2 - b.x1, bh = b.y2 - b.y1;
      var rx = Math.max(0, (b.x1 - bw * 0.04 - ox) * sx), ry = Math.max(0, (b.y1 - bh * 0.04 - oy) * sx);
      var rw = Math.min(sw - rx, bw * 1.08 * sx), rh = Math.min(sh - ry, bh * 1.08 * sx);
      if (rw < 8 || rh < 8) return t("unread");
      /* skala kerja: tinggi potongan ~220 px */
      var k = Math.max(0.5, Math.min(4, 220 / rh));
      var c1 = canvasOf(Math.round(rw * k), Math.round(rh * k));
      c1.x.drawImage(s, rx, ry, rw, rh, 0, 0, c1.c.width, c1.c.height);
      var a = P.analyze(c1.x.getImageData(0, 0, c1.c.width, c1.c.height)), img = null, cands = [];
      if (a && Math.abs(a.angle) > 2.5) {
        /* luruskan: putar di sekitar pusat baris huruf, isi sudut kosong dengan warna latar pelat */
        var W2 = Math.ceil(Math.hypot(c1.c.width, c1.c.height)), H2 = W2, c2 = canvasOf(W2, H2);
        c2.x.fillStyle = a.polarity === "gelap-di-terang" ? "#fff" : "#000"; c2.x.fillRect(0, 0, W2, H2);
        var cx = (a.box.x1 + a.box.x2) / 2, cy = (a.box.y1 + a.box.y2) / 2;
        c2.x.translate(W2 / 2, H2 / 2); c2.x.rotate(-a.angle * Math.PI / 180); c2.x.drawImage(c1.c, -cx, -cy);
        var a2 = P.analyze(c2.x.getImageData(0, 0, W2, H2));
        if (a2 && a2.n >= a.n - 1) a = a2;
      }
      if (a) { img = P.render(a, 48); cands.push(imageCanvas(img)); }
      /* cadangan: potongan tengah tanpa segmentasi */
      var c3 = canvasOf(Math.round(rw * 0.84 * k), Math.round(rh * 0.6 * k));
      c3.x.filter = "grayscale(1) contrast(1.5)";
      c3.x.drawImage(c1.c, rw * 0.08 * k, rh * 0.2 * k, c3.c.width, c3.c.height, 0, 0, c3.c.width, c3.c.height);
      cands.push(c3.c);
      var w = await ocrWorker(), best = null;
      for (var i = 0; i < cands.length; i++) {
        var r = (await w.recognize(cands[i])).data, f = P.fixFormat(r.text);
        var score = (f.valid ? 100 : 0) + (r.confidence || 0) - i;
        if (/[0-9]/.test(f.text) && f.text.length >= 3 && (!best || score > best.score)) best = { text: f.text, score: score, valid: f.valid };
        if (best && best.valid && i === 0) break;
      }
      E.lastOcr = best;
      return best ? best.text.slice(0, 20) : t("unread");
    } catch (e) { console.warn("[NearZero] OCR:", e); return t("unread"); }
  };
  function canvasOf(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return { c: c, x: c.getContext("2d", { willReadFrequently: true }) }; }
  function imageCanvas(img) { var o = canvasOf(img.width, img.height); o.x.putImageData(new ImageData(img.data, img.width, img.height), 0, 0); return o.c; }
  async function violation(tr, level) {
    var foto = snap(tr.box);
    var plat = tr.text || await E.readPlate(tr.box);
    await NZ.ev.add({ track_id: tr.id, kelas: "pelanggaran", level: level, plat: plat, foto: foto });
    E.lastPlat = plat; changed();
  }

  /* ---------- isi DOM ruang kontrol (dipanggil tiap langkah chart) ---------- */
  E.paint = function () {
    if (!$("lvN")) return;
    var e = E.elapsed(), c = E.cfg(), o = E.sf || A.steady(0), lv = o.status;
    var pill = $("pill");
    if (e === null) { pill.className = "pill"; $("pillText").textContent = t("st0"); }
    else if (e < c.buffer) { pill.className = "pill buffer"; $("pillText").textContent = t("st1", { s: e.toFixed(0), b: c.buffer }); }
    else { pill.className = "pill aktif"; $("pillText").textContent = t("st2", { s: e.toFixed(0) }); }
    $("lvN").textContent = lv; $("lvN").className = "n" + (lv ? " l" + lv : "");
    $("lvT").textContent = t("lt" + lv);
    $("lvS").textContent = (e !== null && e >= c.buffer ? t("w_act", { s: e.toFixed(0) }) + " · " : "") + "Stateflow " + o.name + (E.force ? " · UJI" : "");
    setLamp("lmSp", o.speaker, LCOL[1]);
    setLamp("lmSt", o.lamp_strobo, LCOL[2]);
    setLamp("lmBz", o.buzzer_on, LCOL[3]);
    if ($("bufB")) {
      $("bufB").style.width = (e === null ? 0 : Math.min(100, e / c.buffer * 100)) + "%";
      $("bufT").textContent = (e === null ? 0 : Math.min(e, c.buffer)).toFixed(0) + " / " + c.buffer + " s";
    }
    $("status").textContent = E.status || "";
    $("hint").textContent = E.msg || "";
    $("vtext").textContent = o.speaker ? E.voiceText || "" : "";
    var hd = $("hudR");
    if (hd) hd.textContent = E.src === "sim" ? E.fps + " fps" : E.session ? "YOLO " + t("hud_det", { ms: E.detMs }) : "";
  };
  function setLamp(id, on, col) {
    var el = $(id); if (!el) return;
    el.classList.toggle("on", !!on); el.style.setProperty("--c", "var(--l" + ({ lmSp: 1, lmSt: 2, lmBz: 3 })[id] + ")");
    void col;
  }
})();
