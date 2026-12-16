/* Game motor 3D + panel integrasi MATLAB untuk halaman Demo. three.js dimuat saat dibutuhkan dari vendor/three-0.160.0 (lewat importmap di index.html). */
(function () {
  var NZ = window.NZ, esc = NZ.esc;
  var MFILES = { "baca_level_log.m": "function level = baca_level_log(berkas, batas_detik)\n% Membaca log CSV dari Python dan menentukan level alarm saat ini.\n% Aturan: ambil level TERTINGGI dari kejadian dalam 'batas_detik' detik terakhir.\n% Tidak ada kejadian baru dalam rentang itu -> level 0 (siaga).\n% Kolom CSV: waktu, track_id, kelas, risiko, level, plat, foto\n    level = 0;\n    try\n        teks  = fileread(berkas);\n        baris = regexp(strtrim(teks), '\\r?\\n', 'split');\n        sekarang = posixtime(datetime('now', 'TimeZone', 'UTC'));\n        for i = numel(baris):-1:2            % baris 1 = judul kolom\n            f = strsplit(baris{i}, ',');\n            if numel(f) < 5, continue; end\n            t  = str2double(f{1});           % waktu kejadian (detik, epoch)\n            lv = str2double(f{5});           % level kejadian\n            if isnan(t) || isnan(lv), continue; end\n            if sekarang - t > batas_detik, break; end\n            level = max(level, lv);\n        end\n    catch\n        level = 0;                           % berkas belum ada atau sedang ditulis\n    end\n    level = min(max(round(level), 0), 3);\nend\n", "baca_level.m": "function baca_level(model, berkas, batas_detik)\n% Dipanggil berkala oleh timer: baca log, lalu isi blok 'Level' di model.\n    level = baca_level_log(berkas, batas_detik);\n    try\n        set_param([model '/Level'], 'Value', num2str(level));\n    catch\n        % model belum terbuka atau blok Level belum ada: abaikan\n    end\nend\n", "uji_log_buatan.m": "function uji_log_buatan(level)\n% Menambahkan satu kejadian palsu ke log CSV, untuk menguji MATLAB tanpa Python.\n% Contoh: uji_log_buatan(2)   -> alarm level 2 menyala 5 detik lalu kembali siaga.\n    berkas = 'C:\\NEARZERO\\nearzero_log.csv';   % sama dengan FILE_LOG_CSV di Python\n    if ~ismember(level, [1 2 3])\n        error('Level harus 1, 2, atau 3.');\n    end\n    if ~isfile(berkas)\n        fid = fopen(berkas, 'w');\n        fprintf(fid, 'waktu,track_id,kelas,risiko,level,plat,foto\\n');\n        fclose(fid);\n    end\n    t = posixtime(datetime('now', 'TimeZone', 'UTC'));\n    fid = fopen(berkas, 'a');\n    fprintf(fid, '%.3f,99,uji,50,%d,UJI,-\\n', t, level);\n    fclose(fid);\n    fprintf('Kejadian uji level %d ditulis ke log.\\n', level);\nend\n" };
  var D = {
    id: { h: "Game simulasi: motor di perlintasan", sub: "Kendalikan motor. Nyalakan sirine, lalu coba lewati palang. Sistem bekerja dengan aturan yang sama seperti Ruang Kontrol.",
      ctl: "Klik area game lalu pakai W A S D atau tombol panah. Spasi = rem.", siren: "Mulai sirine", sirenOff: "Hentikan sirine", fast: "Mode cepat", cam: "Kamera", camChase: "Ikuti motor", camUnit: "Kamera unit", camTop: "Atas", reset: "Reset motor", scn: "Skenario: motor mogok di rel", sound: "Suara",
      s_off: "Sirine mati", s_buf: "Buffer: kamera belum aktif", s_act: "Kamera aktif", t: "Waktu sirine", lv: "Level", dw: "Waktu diam di zona", st_v: "Pelanggaran tercatat", st_n: "Menerobos palang", st_c: "Tertabrak kereta", st_ok: "Kereta lewat aman",
      f_n: "MENEROBOS PALANG!", f_v: "PELANGGARAN TERCATAT", f_c: "TERTABRAK KERETA! Inilah yang ingin dicegah NearZero.", f_ok: "Kereta lewat dengan aman.", f_buf: "Kamera belum aktif (buffer)", train: "Kereta datang", plate: "Plat",
      mh: "Integrasi MATLAB", msub: "Level alarm dari game dikirim ke logika Stateflow Alarm_Logic. Pilih cara menjalankannya.", m1: "Tiruan Stateflow di web", m2: "MATLAB sungguhan (berkas CSV)", st: ["SIAGA", "LEVEL 1", "LEVEL 2", "LEVEL 3"],
      sp: "Speaker", sb: "Strobo", bz: "Buzzer", on: "hidup", offl: "mati", csv: "Berkas nearzero_log.csv (isi sementara)", dl: "Unduh CSV", dlm: "Unduh skrip MATLAB", pick: "Tulis otomatis ke berkas (Chrome)", picked: "Menulis otomatis ke: ", clr: "Kosongkan log game",
      n1: "Mode ini hanya meniru diagram Stateflow di web. Level 0 sampai 3 dan keluaran lampu mengikuti tabel pada laporan.",
      n2: ["Unduh CSV (atau pilih berkas agar ditulis otomatis) lalu simpan sebagai C:\\NEARZERO\\nearzero_log.csv.", "Unduh skrip MATLAB, taruh di folder yang sama dengan model nearzero_alarm.slx.", "Di MATLAB: buka model, jalankan timer yang memanggil baca_level('nearzero_alarm','C:\\NEARZERO\\nearzero_log.csv',5).", "Web tidak bisa mengirim langsung ke MATLAB. Penghubungnya berkas CSV, dan MATLAB membacanya berkala."],
      err: "Model 3D tidak dapat dimuat. Periksa koneksi internet.", tz: "Dalam zona" },
    en: { h: "Game simulation: motorbike at the crossing", sub: "Ride the motorbike. Start the siren, then try to pass the barrier. The system uses the same rules as the Control Room.",
      ctl: "Click the game area, then use W A S D or the arrow keys. Space = brake.", siren: "Start siren", sirenOff: "Stop siren", fast: "Fast mode", cam: "Camera", camChase: "Follow bike", camUnit: "Unit camera", camTop: "Top", reset: "Reset bike", scn: "Scenario: bike stalls on track", sound: "Sound",
      s_off: "Siren off", s_buf: "Buffer: camera not active yet", s_act: "Camera active", t: "Siren time", lv: "Level", dw: "Dwell time in zone", st_v: "Violations logged", st_n: "Barrier breaches", st_c: "Hit by train", st_ok: "Trains passed safely",
      f_n: "BARRIER BREACH!", f_v: "VIOLATION LOGGED", f_c: "HIT BY TRAIN! This is what NearZero aims to prevent.", f_ok: "The train passed safely.", f_buf: "Camera not active yet (buffer)", train: "Train coming", plate: "Plate",
      mh: "MATLAB integration", msub: "The game's alarm level feeds the Stateflow Alarm_Logic logic. Choose how to run it.", m1: "Stateflow mimic in the web", m2: "Real MATLAB (CSV file)", st: ["STANDBY", "LEVEL 1", "LEVEL 2", "LEVEL 3"],
      sp: "Speaker", sb: "Strobe", bz: "Buzzer", on: "on", offl: "off", csv: "nearzero_log.csv (live contents)", dl: "Download CSV", dlm: "Download MATLAB scripts", pick: "Write to a file automatically (Chrome)", picked: "Writing automatically to: ", clr: "Clear game log",
      n1: "This mode only mimics the Stateflow chart in the browser. Levels 0 to 3 and lamp outputs follow the table in the report.",
      n2: ["Download the CSV (or pick a file so it is written automatically) and save it as C:\\NEARZERO\\nearzero_log.csv.", "Download the MATLAB scripts and place them in the same folder as the nearzero_alarm.slx model.", "In MATLAB: open the model and run a timer that calls baca_level('nearzero_alarm','C:\\NEARZERO\\nearzero_log.csv',5).", "The web cannot send to MATLAB directly. A CSV file is the link, and MATLAB reads it periodically."],
      err: "The 3D model could not be loaded. Check your internet connection.", tz: "In zone" }
  };
  function G(k) { return (D[NZ.lang === "en" ? "en" : "id"])[k]; }
  var S = null; // keadaan game aktif

  NZ.game3dHtml = function () {
    var cams = [["chase", "camChase"], ["unit", "camUnit"], ["top", "camTop"]];
    var h = '<section class="nz3d-wrap"><h2>' + esc(G("h")) + "</h2><p>" + esc(G("sub")) + "</p>" +
      '<div class="gm"><div class="gm-stage" id="gm-stage" tabindex="0"><div class="gm-hud" id="gm-hud"></div><div class="gm-msg" id="gm-msg"></div><div class="gm-box" id="gm-box"></div>' +
      '<div class="gm-hint">' + esc(G("ctl")) + '</div><div class="gm-pad"><button data-k="left">&#9664;</button><button data-k="up">&#9650;</button><button data-k="down">&#9660;</button><button data-k="right">&#9654;</button></div></div>' +
      '<div class="nz3d-bar"><button id="gm-siren" class="on" type="button"></button><label><input type="checkbox" id="gm-fast"> ' + esc(G("fast")) + "</label><label><input type=\"checkbox\" id=\"gm-snd\" checked> " + esc(G("sound")) + "</label>" +
      cams.map(function (c, i) { return '<button type="button" data-cam="' + c[0] + '"' + (i === 0 ? ' class="on"' : "") + ">" + esc(G(c[1])) + "</button>"; }).join("") + '<button type="button" id="gm-reset">' + esc(G("reset")) + "</button><button type=\"button\" id=\"gm-scn\">" + esc(G("scn")) + "</button></div>" +
      '<div class="gm-stats" id="gm-stats"></div></div>' +
      '<h2 style="margin-top:30px">' + esc(G("mh")) + "</h2><p>" + esc(G("msub")) + '</p><div class="mt"><div class="seg" role="group"><button type="button" data-mt="web" aria-pressed="true">' + esc(G("m1")) + '</button><button type="button" data-mt="real" aria-pressed="false">' + esc(G("m2")) + "</button></div>" +
      '<div class="mt-grid"><div class="mt-sf" id="mt-sf">' + G("st").map(function (n, i) { return '<div class="mt-st" data-i="' + i + '"><b>' + esc(n) + "</b><small></small></div>"; }).join("") + '</div>' +
      '<div class="mt-out"><div class="mt-lv"><span id="mt-n">0</span><small>' + esc(G("lv")) + '</small></div><div class="mt-lamps"><div id="mt-sp"><i></i>' + esc(G("sp")) + '</div><div id="mt-sb"><i></i>' + esc(G("sb")) + '</div><div id="mt-bz"><i></i>' + esc(G("bz")) + "</div></div></div></div>" +
      '<div id="mt-note" class="mt-note"></div><h6>' + esc(G("csv")) + '</h6><pre class="mt-csv" id="mt-csv"></pre><div class="nz3d-bar"><button type="button" id="mt-dl">' + esc(G("dl")) + '</button><button type="button" id="mt-dlm">' + esc(G("dlm")) + '</button><button type="button" id="mt-pick">' + esc(G("pick")) + '</button><button type="button" id="mt-clr">' + esc(G("clr")) + '</button><span id="mt-file" class="mt-file"></span></div></div></section>';
    return h;
  };

  function csvText(S) { return "waktu,track_id,kelas,risiko,level,plat,foto\n" + S.rows.map(function (r) { return r.join(","); }).join("\n") + (S.rows.length ? "\n" : ""); }
  function download(name, text, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain;charset=utf-8" })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  async function flushFile(S) { if (!S.fh) return; try { var w = await S.fh.createWritable(); await w.write(csvText(S)); await w.close(); } catch (e) { S.fh = null; var f = document.getElementById("mt-file"); if (f) f.textContent = ""; } }

  NZ.unmountGame = function () {
    if (!S) return; S.dead = true; if (S.cleanup) S.cleanup(); S = null;
  };

  NZ.mountGame = async function () {
    var stage = document.getElementById("gm-stage"); if (!stage) return;
    stage.classList.add("loading");
    var THREE;
    try { THREE = await import("three"); } catch (e) { stage.classList.remove("loading"); stage.innerHTML = '<div class="nz3d-err">' + esc(G("err")) + "</div>"; return; }
    if (!document.getElementById("gm-stage")) return;
    NZ.unmountGame();
    var E = NZ.engine;
    var st = S = { dead: false, rows: [], fh: null, siren: null, fast: !!E.fast, sound: true, cam: "chase", tid: 1, stats: { v: 0, n: 0, c: 0, ok: 0 }, level: 0, active: false, dwell: 0, gone: 0, outLv: 0, logged: false, lastLevelLogged: 0, wasIn: false,
      train: null, trainDone: false, plateTxt: "", keys: {}, last: performance.now(), lastSir: 0, lastBeep: 0, lastSay: 0, flash: null, tank: 0, barrier: 1 };
    function cfg() { return E.CFG[st.fast ? "fast" : "normal"]; }
    function elapsed() { return st.siren ? (performance.now() - st.siren) / 1000 : null; }

    var renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; stage.insertBefore(renderer.domElement, stage.firstChild);
    var scene = new THREE.Scene(); scene.background = new THREE.Color(0xdbe9f7); scene.fog = new THREE.Fog(0xdbe9f7, 40, 90);
    var camera = new THREE.PerspectiveCamera(50, 16 / 10, 0.1, 200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a60, 0.95));
    var sun = new THREE.DirectionalLight(0xfff0d0, 1.5); sun.position.set(10, 18, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); scene.add(sun);
    var M = function (c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0.1 }, o || {})); };
    var mt = { white: M(0xf4f4f2), grey: M(0x9aa0a6, { metalness: 0.5 }), dark: M(0x1c1c1e), orange: M(0xF28C28), cream: M(0xFFF1D0), cocoa: M(0x4A3028), red: M(0xd62828), asphalt: M(0x4b4b4f), ground: M(0x7d9a5a, { roughness: 1 }),
      gravel: M(0x8a8478, { roughness: 1 }), wood: M(0x5a3d2b), steel: M(0xb8bcc2, { metalness: 0.8, roughness: 0.35 }), blue: M(0x1e4fa8), black: M(0x050505) };
    function add(g, m, x, y, z, p) { var o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; }
    var box = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); }, cyl = function (a, b, h, s) { return new THREE.CylinderGeometry(a, b, h, s || 24); };
    add(box(120, 0.1, 120), mt.ground, 0, -0.06, 0); add(box(120, 0.12, 6), mt.asphalt, 0, 0, 0);
    for (var i = -28; i <= 28; i++) if (Math.abs(i * 2) > 4.5) add(box(1, 0.02, 0.12), mt.cream, i * 2, 0.07, 0);
    add(box(4.5, 0.14, 120), mt.gravel, 0, 0, 0);
    for (var z = -58; z <= 58; z += 0.9) add(box(3, 0.1, 0.35), mt.wood, 0, 0.12, z);
    [-0.72, 0.72].forEach(function (x) { add(box(0.12, 0.14, 120), mt.steel, x, 0.24, 0); });
    // zona deteksi
    var ZX = 2.25, ZZ = 3;
    var zoneMat = new THREE.MeshBasicMaterial({ color: 0xF28C28, transparent: true, opacity: 0.3 });
    var zone = new THREE.Mesh(box(ZX * 2, 0.04, ZZ * 2), zoneMat); zone.position.y = 0.32; scene.add(zone);
    // palang (dua lengan)
    var arms = [];
    function palang(x, z, ry, len) {
      var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
      add(box(0.5, 1.1, 0.5), mt.dark, 0, 0.55, 0, g);
      var arm = new THREE.Group(); arm.position.y = 1.1; g.add(arm);
      var n = Math.round(len / 0.5);
      for (var i = 0; i < n; i++) add(box(0.5, 0.14, 0.1), i % 2 ? mt.white : mt.red, 0.25 + i * 0.5, 0, 0, arm);
      add(box(0.3, 0.2, 0.3), mt.dark, -0.2, 0, 0, arm);
      arm.rotation.z = Math.PI / 2; arms.push(arm);
    }
    palang(-3.6, -3.3, -Math.PI / 2, 3.7); palang(3.6, 3.3, Math.PI / 2, 3.7);
    function rambuX(x, z, ry) { var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); add(cyl(0.05, 0.05, 3), mt.grey, 0, 1.5, 0, g);
      [1, -1].forEach(function (s) { var b = add(box(1.5, 0.22, 0.04), mt.orange, 0, 3, 0, g); b.rotation.z = s * 0.6; }); }
    rambuX(-3.4, 3.6, 0.2); rambuX(3.4, -3.6, 0.2 + Math.PI);
    // lampu merah kedip dekat palang
    var lampMat = [M(0x330000, { emissive: 0xff0000, emissiveIntensity: 0 }), M(0x330000, { emissive: 0xff0000, emissiveIntensity: 0 })];
    add(new THREE.SphereGeometry(0.2, 16, 12), lampMat[0], -3.6, 2.2, -3.8); add(new THREE.SphereGeometry(0.2, 16, 12), lampMat[1], 3.6, 2.2, 3.8);
    // unit NEARZERO
    var UP = new THREE.Vector3(5.2, 0, -5.2);
    var unit = new THREE.Group(); unit.position.copy(UP); unit.rotation.y = Math.atan2(-UP.x, -UP.z); scene.add(unit);
    add(cyl(0.12, 0.15, 5.2), mt.white, 0, 2.6, 0, unit); add(box(0.7, 0.9, 0.34), mt.dark, 0, 1.6, 0.3, unit);
    var sol = new THREE.Group(); sol.position.set(0, 5.5, -0.25); sol.rotation.x = -0.45; unit.add(sol); add(box(1.9, 0.06, 1.2), mt.grey, 0, 0, 0, sol); add(box(1.82, 0.02, 1.12), mt.blue, 0, 0.04, 0, sol);
    add(box(0.12, 0.12, 0.7), mt.white, 0, 5.0, 0.35, unit);
    var uc = new THREE.Group(); uc.position.set(0, 5.06, 0.85); uc.rotation.x = 0.32; uc.scale.setScalar(1.5); unit.add(uc);
    add(box(0.34, 0.3, 0.95), mt.white, 0, 0, 0, uc); add(box(0.28, 0.24, 0.02), mt.black, 0, 0, 0.485, uc);
    add(cyl(0.085, 0.085, 0.04, 28), M(0x0a1230, { metalness: 0.9, roughness: 0.05 }), 0, 0, 0.5, uc).rotation.x = Math.PI / 2;
    var horn = new THREE.Group(); horn.position.set(0, 4.1, 0.2); horn.rotation.x = Math.PI / 2 - 0.15; unit.add(horn); add(cyl(0.28, 0.07, 0.38, 32), mt.grey, 0, 0.19, 0, horn);
    var strobeMat = M(0xff7a00, { emissive: 0xff5500, emissiveIntensity: 0 }); add(new THREE.SphereGeometry(0.17, 24, 16), strobeMat, 0, 3.6, 0.17, unit);
    var strobeL = new THREE.PointLight(0xff7a00, 0, 7); strobeL.position.set(0, 3.8, 0.5); unit.add(strobeL);
    // motor: skuter kartun (rider kurir berhelm oranye, kotak pengantar)
    var moto = new THREE.Group(); scene.add(moto); var bike = new THREE.Group(); bike.scale.setScalar(1.3); moto.add(bike);
    var OL = new THREE.MeshBasicMaterial({ color: 0x4A3028, side: THREE.BackSide });
    function cart(geo, mat, x, y, z, o) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; bike.add(m);
      if (!o || !o.noOL) { var l = new THREE.Mesh(geo, OL); l.position.copy(m.position); l.scale.setScalar(1.07); m.userData.ol = l; bike.add(l); m.userData.l = l; } return m; }
    function limb(a, b, r, mat) { var d = new THREE.Vector3().subVectors(b, a), len = d.length(); var g = new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 6, 12);
      var m = cart(g, mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); var q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.quaternion.copy(q); m.userData.l.quaternion.copy(q); return m; }
    var cOr = M(0xFF6A1F, { roughness: 0.45, emissive: 0x3a1200 }), cGr = M(0x3fa34d, { roughness: 0.7 }), cSk = M(0xffd2a8, { roughness: 0.7 }), cBr = M(0x6b3f2a, { roughness: 0.8 }), cDk = M(0x2b2b30, { roughness: 0.6 }), cWh = M(0xf4f4f2);
    [-0.62, 0.62].forEach(function (x) { var w = cart(cyl(0.32, 0.32, 0.14, 24), cDk, x, 0.32, 0); w.rotation.x = Math.PI / 2; w.userData.l.rotation.x = Math.PI / 2;
      var h = cart(cyl(0.15, 0.15, 0.17, 16), cWh, x, 0.32, 0, { noOL: 1 }); h.rotation.x = Math.PI / 2; });
    cart(box(0.85, 0.1, 0.46), cOr, 0.05, 0.36, 0);
    var rb = cart(new THREE.CapsuleGeometry(0.26, 0.5, 6, 14), cOr, -0.4, 0.62, 0); rb.rotation.z = Math.PI / 2; rb.userData.l.rotation.z = Math.PI / 2; rb.scale.set(1, 1, 1.15); rb.userData.l.scale.set(1.07, 1.07, 1.22);
    var fs = cart(new THREE.CapsuleGeometry(0.14, 0.55, 6, 12), cOr, 0.55, 0.78, 0); fs.rotation.z = -0.25; fs.userData.l.rotation.z = -0.25;
    var fd = cart(new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), cOr, 0.62, 0.34, 0); fd.scale.set(1, 0.9, 0.55); fd.userData.l.scale.set(1.07, 0.97, 0.6);
    cart(box(0.5, 0.1, 0.36), cBr, -0.3, 0.9, 0);
    cart(cyl(0.04, 0.04, 0.6, 10), cDk, 0.55, 1.12, 0).rotation.x = Math.PI / 2;
    var hl = cart(new THREE.SphereGeometry(0.15, 16, 12), M(0xffd84a, { emissive: 0xffb800, emissiveIntensity: 0.6 }), 0.68, 1.0, 0);
    var bx = cart(box(0.62, 0.52, 0.66), cOr, -0.82, 1.2, 0); cart(box(0.66, 0.08, 0.7), M(0xff7a3a), -0.82, 1.48, 0);
    var n0 = bike.children.length;
    // rider
    var torso = cart(new THREE.CapsuleGeometry(0.2, 0.28, 6, 14), cGr, -0.12, 1.28, 0); torso.rotation.z = -0.15; torso.userData.l.rotation.z = -0.15;
    cart(new THREE.SphereGeometry(0.27, 20, 16), cSk, -0.02, 1.82, 0);
    var hm = cart(new THREE.SphereGeometry(0.34, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), cOr, -0.05, 1.86, 0);
    cart(box(0.16, 0.05, 0.4), cOr, 0.28, 1.95, 0, { noOL: 1 });
    [-0.1, 0.1].forEach(function (z) { var e = cart(new THREE.SphereGeometry(0.035, 8, 8), cDk, 0.24, 1.83, z, { noOL: 1 }); e.scale.set(0.6, 1.5, 1); });
    cart(new THREE.SphereGeometry(0.05, 10, 8), M(0xc0392b), 0.26, 1.72, 0, { noOL: 1 }).scale.set(0.6, 0.8, 1.6);
    [-1, 1].forEach(function (k) {
      limb(new THREE.Vector3(-0.1, 1.42, 0.2 * k), new THREE.Vector3(0.5, 1.13, 0.27 * k), 0.07, cGr);
      cart(new THREE.SphereGeometry(0.075, 10, 8), cSk, 0.55, 1.12, 0.27 * k);
      limb(new THREE.Vector3(-0.2, 0.98, 0.13 * k), new THREE.Vector3(0.2, 0.7, 0.16 * k), 0.09, cBr);
      limb(new THREE.Vector3(0.2, 0.7, 0.16 * k), new THREE.Vector3(0.28, 0.42, 0.16 * k), 0.08, cBr);
      cart(box(0.22, 0.08, 0.12), cDk, 0.34, 0.4, 0.16 * k);
    });
    var rg = new THREE.Group(); rg.position.set(-0.1, 1.3, 0);
    bike.children.slice(n0).forEach(function (ch) { ch.position.sub(rg.position); rg.add(ch); }); bike.add(rg);
    var plateTexC = document.createElement("canvas"); plateTexC.width = 256; plateTexC.height = 128; var plateTex = new THREE.CanvasTexture(plateTexC);
    function newPlate() { var L = "ABDEGHKLMNPRSTUZ"; st.plateTxt = ["DK", "L", "N", "B", "AG"][Math.floor(Math.random() * 5)] + " " + (1000 + Math.floor(Math.random() * 8999)) + " " + L[Math.floor(Math.random() * L.length)] + L[Math.floor(Math.random() * L.length)];
      var g = plateTexC.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#111"; g.lineWidth = 8; g.strokeRect(4, 4, 248, 120); g.fillStyle = "#111"; g.font = "bold 46px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(st.plateTxt, 128, 66); plateTex.needsUpdate = true; }
    var plate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), new THREE.MeshBasicMaterial({ map: plateTex })); plate.position.set(-1.68, 1.45, 0); plate.rotation.y = -Math.PI / 2; plate.scale.setScalar(1.4); moto.add(plate);
    var plate2 = plate.clone(); plate2.rotation.y = Math.PI / 2; plate2.position.set(0.9, 0.75, 0); plate2.scale.setScalar(1.2); moto.add(plate2);
    // kereta (lokomotif biru + 4 gerbong, jendela, lampu depan, bogie)
    var train = new THREE.Group(); scene.add(train); train.visible = false;
    var tBlue = M(0x1d3f8a, { roughness: 0.4, metalness: 0.3 }), tWhite = M(0xe9eef5, { roughness: 0.5 }), tWin = M(0x16202e, { roughness: 0.2, metalness: 0.6 }), tRed = M(0xd62828), tGrey = M(0x555a62), tYel = M(0xf5c518);
    var lamp = M(0xffffff, { emissive: 0xfff2b0, emissiveIntensity: 2 });
    function tbox(w, h, d, m, x, y, z) { return add(box(w, h, d), m, x, y, z, train); }
    function bogie(z) { [-0.55, 0.55].forEach(function (dz) { [-0.62, 0.62].forEach(function (x) { var w = add(cyl(0.3, 0.3, 0.1, 16), mt.dark, x, 0.3, z + dz, train); w.rotation.z = Math.PI / 2; }); }); tbox(1.3, 0.25, 1.6, mt.dark, 0, 0.5, z); }
    tbox(1.7, 1.9, 4, tBlue, 0, 1.45, 0); tbox(1.75, 0.2, 4.05, tYel, 0, 0.78, 0); tbox(1.72, 0.12, 4.02, tRed, 0, 1.15, 0);
    tbox(1.4, 0.7, 0.06, tWin, 0, 1.9, 2.02); tbox(1.5, 0.12, 3.9, tGrey, 0, 2.45, 0); tbox(0.9, 0.3, 1.2, tGrey, 0, 2.62, -0.8);
    [-0.5, 0.5].forEach(function (x) { add(new THREE.SphereGeometry(0.16, 12, 10), lamp, x, 1.1, 2.05, train); });
    [-1, 1].forEach(function (sx) { tbox(0.04, 0.6, 1.0, tWin, 0.86 * sx, 1.95, 0.8); }); bogie(1.2); bogie(-1.2);
    for (var k = 1; k <= 4; k++) { var cz = -k * 4.9; tbox(1.7, 1.95, 4.6, tWhite, 0, 1.47, cz); tbox(1.72, 0.14, 4.62, tRed, 0, 1.05, cz); tbox(1.5, 0.12, 4.5, tGrey, 0, 2.5, cz);
      [-1, 1].forEach(function (sx) { for (var j = -1.6; j <= 1.7; j += 0.8) tbox(0.04, 0.6, 0.55, tWin, 0.86 * sx, 1.85, cz + j); });
      bogie(cz + 1.5); bogie(cz - 1.5); tbox(0.2, 0.2, 0.4, mt.dark, 0, 0.9, cz + 2.45); }
    var trainLen = 18;

    function resetMoto() { if (st.crash) endCrash(); st.auto = false; moto.rotation.set(0, 0, 0); moto.position.set(-16, 0.06, -1.3); st.heading = 0; st.speed = 0; st.faceDir = 1; st.vz = 0; moto.rotation.y = 0; st.inZone = false; st.dwell = 0; st.gone = 0; st.logged = false; st.wasIn = false; newPlate(); }
    resetMoto(); st.moto = moto; NZ.gameState = st;

    // ----- elemen DOM -----
    var hud = document.getElementById("gm-hud"), msg = document.getElementById("gm-msg"), boxEl = document.getElementById("gm-box"), statsEl = document.getElementById("gm-stats");
    var sirenBtn = document.getElementById("gm-siren");
    function flash(text, cls, ms) { msg.textContent = text; msg.className = "gm-msg show " + (cls || ""); clearTimeout(st.fl); st.fl = setTimeout(function () { msg.className = "gm-msg"; }, ms || 2200); }
    function paintStats() { statsEl.innerHTML = [["st_v", st.stats.v], ["st_n", st.stats.n], ["st_c", st.stats.c], ["st_ok", st.stats.ok]].map(function (a) { return "<div><b>" + a[1] + "</b><span>" + esc(G(a[0])) + "</span></div>"; }).join(""); }
    function paintSiren() { sirenBtn.textContent = st.siren ? G("sirenOff") : G("siren"); sirenBtn.classList.toggle("on", !st.siren); }
    paintStats(); paintSiren();

    function setSiren(on) {
      if (on) { st.siren = performance.now(); st.train = null; st.trainDone = false; st.trainOk = true; st.logged = false; st.dwell = 0; st.lastLevelLogged = 0; st.lastSir = 0; }
      else { st.auto = false; st.siren = null; st.train = null; train.visible = false; st.level = 0; st.active = false; st.dwell = 0; st.logged = false; }
      paintSiren(); mtPaint(true);
    }
    function audio() { try { if (E.ensureAudio) E.ensureAudio(); } catch (x) {} }
    sirenBtn.onclick = function () { audio(); setSiren(!st.siren); stage.focus(); };
    document.getElementById("gm-fast").checked = st.fast;
    document.getElementById("gm-fast").onchange = function (e) { st.fast = e.target.checked; E.fast = st.fast; setSiren(false); };
    document.getElementById("gm-snd").onchange = function (e) { st.sound = e.target.checked; E.sound = st.sound; };
    document.getElementById("gm-reset").onclick = function () { resetMoto(); stage.focus(); };
    document.querySelectorAll("[data-cam]").forEach(function (b) { b.onclick = function () { st.cam = b.dataset.cam; document.querySelectorAll("[data-cam]").forEach(function (x) { x.classList.toggle("on", x === b); }); stage.focus(); }; });

    // ----- input -----
    var KM = { ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down", ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", " ": "brake" };
    function kd(e) { var k = KM[e.key]; if (!k) return; st.keys[k] = true; e.preventDefault(); }
    function ku(e) { var k = KM[e.key]; if (!k) return; st.keys[k] = false; e.preventDefault(); }
    stage.addEventListener("keydown", kd); stage.addEventListener("keyup", ku); stage.addEventListener("blur", function () { st.keys = {}; });
    stage.addEventListener("pointerdown", function () { audio(); stage.focus(); });
    stage.querySelectorAll(".gm-pad button").forEach(function (b) {
      var k = b.dataset.k;
      b.addEventListener("pointerdown", function (e) { st.keys[k] = true; b.setPointerCapture(e.pointerId); e.preventDefault(); });
      ["pointerup", "pointercancel"].forEach(function (ev) { b.addEventListener(ev, function () { st.keys[k] = false; }); });
    });

    // ----- panel MATLAB -----
    var mtMode = "web", lastPaint = -1;
    function mtPaint(force) {
      var lv = st.outLv || 0;
      lastPaint = lv; st.mtShown = mtMode;
      document.querySelectorAll(".mt-st").forEach(function (el) { var i = +el.dataset.i; el.classList.toggle("on", i === lv); el.querySelector("small").textContent = i === 0 ? "—" : [G("sp"), G("sp") + " + " + G("sb"), G("sp") + " + " + G("sb") + " + " + G("bz")][i - 1]; });
      document.getElementById("mt-n").textContent = lv;
      document.getElementById("mt-sp").classList.toggle("on", lv >= 1); document.getElementById("mt-sb").classList.toggle("on", lv >= 2); document.getElementById("mt-bz").classList.toggle("on", lv >= 3);
      var note = document.getElementById("mt-note");
      note.innerHTML = mtMode === "web" ? "<p>" + esc(G("n1")) + "</p>" : "<ol>" + G("n2").map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>";
      var pre = document.getElementById("mt-csv"); var rows = csvText(st).split("\n").filter(Boolean); pre.textContent = [rows[0]].concat(rows.slice(1).slice(-6)).join("\n");
      ["mt-dl", "mt-dlm", "mt-pick"].forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = mtMode === "real" || id === "mt-dl" ? "" : "none"; });
      var pk = document.getElementById("mt-pick"); if (pk && !window.showSaveFilePicker) pk.style.display = "none";
    }
    document.querySelectorAll("[data-mt]").forEach(function (b) { b.onclick = function () { mtMode = b.dataset.mt; document.querySelectorAll("[data-mt]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); mtPaint(true); }; });
    document.getElementById("mt-dl").onclick = function () { download("nearzero_log.csv", csvText(st), "text/csv;charset=utf-8"); };
    document.getElementById("mt-dlm").onclick = function () { Object.keys(MFILES).forEach(function (n, i) { setTimeout(function () { download(n, MFILES[n]); }, i * 250); }); };
    document.getElementById("mt-clr").onclick = function () { st.rows = []; flushFile(st); mtPaint(true); };
    document.getElementById("mt-pick").onclick = async function () {
      try { st.fh = await window.showSaveFilePicker({ suggestedName: "nearzero_log.csv", types: [{ description: "CSV", accept: { "text/csv": [".csv"] } }] }); document.getElementById("mt-file").textContent = G("picked") + st.fh.name; await flushFile(st); } catch (e) {}
    };
    function addRow(level, kelas) { st.rows.push([(Date.now() / 1000).toFixed(3), st.tid, kelas, [0, 50, 70, 90][level], level, st.plateTxt.replace(/,/g, " "), "-"]); if (st.rows.length > 200) st.rows.shift(); flushFile(st); mtPaint(true); }

    async function violation(level) {
      st.stats.v++; paintStats(); flash(G("f_v") + " · " + st.plateTxt, "bad", 2600); addRow(level, "pelanggaran");
      try { var c = document.createElement("canvas"); c.width = 240; c.height = 150; c.getContext("2d").drawImage(renderer.domElement, 0, 0, 240, 150); await NZ.ev.add({ track_id: st.tid, kelas: "pelanggaran", level: level, plat: st.plateTxt, foto: c.toDataURL("image/jpeg", 0.6) }); } catch (e) {}
    }

    // ----- loop -----
    function inZone(p) { return Math.abs(p.x) < ZX && Math.abs(p.z) < ZZ; }
    var fwd = new THREE.Vector3(), cp = new THREE.Vector3(), cl = new THREE.Vector3(), tmp = new THREE.Vector3();
    var unitCamPos = new THREE.Vector3(); uc.getWorldPosition(unitCamPos);
    var V3 = THREE.Vector3, parts = [];
    function startCrash() {
      st.trainOk = false; st.stats.c++; paintStats(); flash(G("f_c"), "crash", 3800); try { if (st.sound) E.tone(90, 0.5, 0.15); } catch (x) {}
      st.crash = { t: 0, z0: moto.position.z };
      scene.attach(rg); bike.position.y = -0.55; moto.position.y = 0.61;
      var R = function (a) { return (Math.random() - 0.5) * a; };
      st.bk = { p: moto.position, o: moto, g: 0.6, v: new V3(R(5), 6, 17), w: new V3(R(10), R(6), R(12)) };
      st.rd = { p: rg.position, o: rg, g: 0.45, v: new V3(R(6), 9, 22), w: new V3(R(12), R(8), R(14)) };
      for (var i = 0; i < 18; i++) { var m = new THREE.Mesh(new THREE.SphereGeometry(0.1 + Math.random() * 0.1, 8, 6), new THREE.MeshBasicMaterial({ color: [0xffffff, 0xffc233, 0xF28C28][i % 3], transparent: true })); m.position.set(moto.position.x, 0.9, moto.position.z); scene.add(m); parts.push({ m: m, v: new V3(R(8), 2 + Math.random() * 5, R(8) + 4) }); }
    }
    function bodyStep(b, dt) {
      b.v.y -= 24 * dt; b.p.addScaledVector(b.v, dt); var o = b.o; o.rotation.x += b.w.x * dt; o.rotation.y += b.w.y * dt; o.rotation.z += b.w.z * dt;
      if (b.p.y < b.g) { b.p.y = b.g; if (b.v.y < -1.5) b.v.y *= -0.35; else b.v.y = 0; b.v.x *= 0.9; b.v.z *= 0.9; b.w.multiplyScalar(0.85); }
    }
    function crashStep(dt) {
      var cr = st.crash; cr.t += dt; bodyStep(st.bk, dt); bodyStep(st.rd, dt);
      parts = parts.filter(function (q) { q.v.y -= 15 * dt; q.m.position.addScaledVector(q.v, dt); q.m.material.opacity = Math.max(0, 1 - cr.t / 1.2); if (cr.t > 1.2) { scene.remove(q.m); return false; } return true; });
      if (cr.t > 3.8) resetMoto();
    }
    function endCrash() {
      st.crash = null; bike.position.y = 0; bike.add(rg); rg.position.set(-0.1, 1.3, 0); rg.rotation.set(0, 0, 0); rg.scale.set(1, 1, 1);
      parts.forEach(function (q) { scene.remove(q.m); }); parts = [];
    }
    document.getElementById("gm-scn").onclick = function () { resetMoto(); setSiren(true); st.auto = true; moto.position.set(0.15, 0.06, 0.5); moto.rotation.y = 0.35; st.faceDir = 1; flash(G("scn"), "warn", 2400); stage.focus(); };
    function step(dt, dtR) {
      var c = cfg(), e = elapsed(), k = (st.auto || st.crash) ? {} : st.keys;
      // gerak motor
      if (st.crash) crashStep(dt); else {
      var acc = (k.up ? 6 : 0) - (k.down ? 5 : 0); st.speed += acc * dt; if (!k.up && !k.down) st.speed *= Math.pow(0.5, dt); if (k.brake) st.speed *= Math.pow(0.02, dt);
      st.speed = Math.max(-4, Math.min(10, st.speed));
      var tv = ((k.left ? -1 : 0) + (k.right ? 1 : 0)) * 3; st.vz += (tv - st.vz) * Math.min(1, dt * 6);
      if (Math.abs(st.speed) > 0.3) st.faceDir = st.speed >= 0 ? 1 : -1;
      moto.position.x += st.speed * dt; moto.position.z = Math.max(-2.7, Math.min(2.7, moto.position.z + st.vz * dt * (Math.abs(st.speed) > 0.5 ? 1 : 0.3)));
      moto.position.x = Math.max(-40, Math.min(40, moto.position.x));
      var targetRy = (st.faceDir > 0 ? 0 : Math.PI) + st.vz * 0.05; var d = targetRy - moto.rotation.y; moto.rotation.y += d * Math.min(1, dt * 8); moto.rotation.z = -st.vz * 0.04 * st.faceDir;
      }
      // palang naik/turun, sirine, kereta
      var down = st.siren && e > 2.5; var tgt = down ? 0 : Math.PI / 2; var delta = tgt - arms[0].rotation.z; var mv = Math.sign(delta) * Math.min(Math.abs(delta), dt * 0.9); arms.forEach(function (a) { a.rotation.z += mv; });
      st.barrier = arms[0].rotation.z; var barDown = st.barrier < 0.35;
      var now = performance.now();
      if (st.siren) { var blink = Math.sin(now / 180) > 0; lampMat[0].emissiveIntensity = blink ? 2 : 0; lampMat[1].emissiveIntensity = blink ? 0 : 2;
        if (now - st.lastSir > 1500 && st.sound) { st.sirTog = !st.sirTog; try { E.tone(st.sirTog ? 520 : 440, 0.12, 0.025); } catch (x) {} st.lastSir = now; } }
      else { lampMat[0].emissiveIntensity = lampMat[1].emissiveIntensity = 0; }
      // kereta
      if (st.siren && !st.train && !st.trainDone && e >= c.l3 + 4) { st.train = { z: -50 }; train.visible = true; flash(G("train"), "warn", 2000); if (st.sound) { try { E.tone(392, 0.5, 0.08); setTimeout(function () { E.tone(311, 0.7, 0.08); }, 550); } catch (x) {} } }
      if (st.train) {
        st.train.z += 20 * dt; train.position.set(0, 0.15, st.train.z);
        var front = st.train.z + 2.1, back = st.train.z - 4.9 * 4 - 2.4, mz = moto.position.z, mx = moto.position.x;
        if (!st.crash && st.trainOk && Math.abs(mx) < 1.3 && Math.abs(mz) < 3.4 && front > mz - 0.5 && back < mz + 0.5) startCrash();
        if (st.train.z - 24 > 58) { st.train = null; train.visible = false; st.trainDone = true; if (st.trainOk) { st.stats.ok++; paintStats(); flash(G("f_ok"), "ok", 1800); } setSiren(false); }
      }
      // zona + pelacakan (aturan sama dengan Ruang Kontrol)
      var inz = inZone(moto.position);
      if (inz && !st.wasIn && barDown && st.siren) { st.stats.n++; paintStats(); flash(G("f_n"), "bad", 1600); }
      st.wasIn = inz;
      var level = 0, camOn = st.siren && e >= c.buffer;
      if (camOn) level = e < c.l2 ? 1 : e < c.l3 ? 2 : 3;
      if (camOn && inz) { st.dwell += dtR; st.gone = 0; } else { st.gone += dtR; if (st.gone > 1) st.dwell = 0; }
      var viol = camOn && st.dwell >= c.dwell;
      if (viol && !st.logged) { st.logged = true; st.lastLevelLogged = level; violation(level); }
      else if (viol && st.logged && level > st.lastLevelLogged) { st.lastLevelLogged = level; addRow(level, "eskalasi"); }
      if (!viol) { st.logged = st.logged && inz; if (!inz) st.logged = false; }
      if (st.siren && !camOn && inz && barDown && Math.sin(now / 90) > 0.95 && !st.bufMsg) { st.bufMsg = true; flash(G("f_buf"), "warn", 1500); setTimeout(function () { st.bufMsg = false; }, 2500); }
      var out = viol ? level : 0;
      if (out !== st.out_prev) { st.out_prev = out; st.outLv = out; mtPaint(true); if (out > 0 && st.sound) { try { E.say(out); } catch (x) {} } }
      st.level = out;
      var blinkS = out >= 2 && Math.sin(now / (out === 3 ? 90 : 200)) > 0; strobeMat.emissiveIntensity = blinkS ? 2.4 : 0; strobeL.intensity = blinkS ? 3 : 0;
      if (out > 0 && st.sound) { var per = out === 3 ? 450 : out === 2 ? 1000 : 2000; if (now - st.lastBeep > per) { try { E.tone(out === 3 ? 1100 : 600 + out * 150, 0.16, out === 3 ? 0.07 : 0.05); } catch (x) {} st.lastBeep = now; } }
      zoneMat.color.setHex(viol ? 0xff3b30 : inz && st.siren ? 0xffb020 : 0xF28C28); zoneMat.opacity = viol ? 0.5 : 0.3;
      // HUD
      var sTxt = e === null ? G("s_off") : camOn ? G("s_act") : G("s_buf");
      hud.innerHTML = "<b>" + esc(sTxt) + "</b><span>" + esc(G("t")) + ": " + (e === null ? "–" : e.toFixed(0) + " s") + "</span><span>" + esc(G("lv")) + ": " + out + "</span><span>" + esc(G("dw")) + ": " + st.dwell.toFixed(1) + " / " + c.dwell + " s</span>";
      st.viol = viol; st.inz = inz;
    }
    function updateCam(dt) {
      if (st.crash && st.cam === "chase") { cp.set(moto.position.x - 8, 4.5, st.crash.z0 - 5); camera.position.lerp(cp, Math.min(1, dt * 3)); st.look = st.look || moto.position.clone(); st.look.lerp(moto.position, Math.min(1, dt * 6)); camera.lookAt(st.look); camera.fov = 55; }
      else if (st.cam === "chase") {
        fwd.set(st.faceDir, 0, 0); cp.copy(moto.position).addScaledVector(fwd, -6).add(tmp.set(0, 3.2, 1.2)); cl.copy(moto.position).addScaledVector(fwd, 4).setY(0.8);
        camera.position.lerp(cp, Math.min(1, dt * 3)); st.look = st.look || cl.clone(); st.look.lerp(cl, Math.min(1, dt * 4)); camera.lookAt(st.look); camera.fov = 50;
      } else if (st.cam === "unit") { camera.position.copy(unitCamPos); camera.lookAt(0, 0.6, 0); camera.fov = 62; }
      else { camera.position.set(0.01, 26, 0.01); camera.lookAt(0, 0, 0); camera.fov = 45; }
      if (st.crash && st.crash.t < 0.5) { camera.position.x += (Math.random() - 0.5) * 0.25; camera.position.y += (Math.random() - 0.5) * 0.2; }
      camera.updateProjectionMatrix();
    }
    function overlay() {
      if (st.cam !== "unit") { boxEl.style.display = "none"; return; }
      var w = stage.clientWidth, h = stage.clientHeight; tmp.copy(plate.getWorldPosition(new THREE.Vector3())); tmp.project(camera);
      if (tmp.z > 1 || tmp.z < -1) { boxEl.style.display = "none"; return; }
      var dist = camera.position.distanceTo(plate.getWorldPosition(new THREE.Vector3())); var sc = Math.max(0.5, 18 / dist);
      var bw = 70 * sc, bh = 38 * sc, x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
      boxEl.style.display = "block"; boxEl.style.width = bw + "px"; boxEl.style.height = bh + "px"; boxEl.style.left = (x - bw / 2) + "px"; boxEl.style.top = (y - bh / 2) + "px";
      boxEl.className = "gm-box" + (st.viol ? " bad" : ""); boxEl.setAttribute("data-t", (st.viol ? "PELANGGARAN " : G("plate") + " ") + (st.inz ? st.dwell.toFixed(1) + " s" : ""));
    }
    function resize() { var w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    var ro = new ResizeObserver(resize); ro.observe(stage); resize();
    var clock = new THREE.Clock(); newPlate(); stage.classList.remove("loading"); mtPaint(true);
    renderer.setAnimationLoop(function () {
      var dtR = Math.min(clock.getDelta(), 0.5), dt = Math.min(dtR, 0.05); step(dt, dtR); updateCam(dt); renderer.render(scene, camera); overlay();
    });
    st.cleanup = function () { renderer.setAnimationLoop(null); ro.disconnect(); renderer.dispose(); try { if (st.siren && NZ.engine) { speechSynthesis.cancel(); } } catch (x) {} if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement); };
  };
})();
