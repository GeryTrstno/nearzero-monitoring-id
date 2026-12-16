/* Halaman-halaman. Setiap halaman: {html(), mount(), unmount()} */
(function () {
  var NZ = window.NZ, A = window.NZAlarm, t = NZ.t, ic = NZ.ic, esc = NZ.esc, $ = NZ.$;
  var V = NZ.views = {};

  /* ---------- potongan bersama ---------- */
  function lvTag(l) { l = Math.max(0, Math.min(3, parseInt(l, 10) || 0)); return '<span class="tag lv lv' + l + '">L' + l + "</span>"; }
  function kind(k) { return NZ.D["k_" + k] ? t("k_" + k) : String(k || ""); }
  function safePhoto(f) { return typeof f === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f); }
  function syncText(r) { return r.local ? t("sync_local_s") : r.synced === false ? t("sync_pend_s") : t("sync_ok_s"); }
  function rowHTML(r, full) {
    var pic = safePhoto(r.foto) ? '<img class="thumb" src="' + r.foto + '" alt="' + esc(r.plat || "") + '" loading="lazy">' : '<div class="thumb-none"></div>';
    var plate = r.plat ? '<span class="plate">' + esc(r.plat) + "</span>" : "-";
    var meta = NZ.fmtTime(r.waktu) + " · " + kind(r.kelas) + " · #" + esc(r.track_id) + (full ? " · " + syncText(r) : "");
    return "<tr><td class=\"c-pic\">" + pic + '</td><td class="t c-hide">' + NZ.fmtTime(r.waktu) + '</td><td class="t c-hide">#' + esc(r.track_id) +
      '</td><td class="c-hide"><span class="tag' + (r.kelas === "uji" ? "" : r.kelas === "pelanggaran" ? " bad" : "") + '">' + esc(kind(r.kelas)) + '</span></td><td class="c-lvl">' + lvTag(r.level) +
      '</td><td class="c-plate">' + plate + "</td>" + (full ? '<td class="t c-hide">' + esc(syncText(r)) + "</td>" : "") + '<td class="c-meta">' + meta + "</td></tr>";
  }
  function headRow(full) {
    return "<thead><tr><th>" + esc(t("th_pic")) + "</th><th>" + esc(t("th_time")) + "</th><th>" + esc(t("th_id")) + "</th><th>" + esc(t("th_kind")) +
      "</th><th>" + esc(t("th_lvl")) + "</th><th>" + esc(t("th_plate")) + "</th>" + (full ? "<th>" + esc(t("th_sync")) + "</th>" : "") + "<th class=\"c-meta\"></th></tr></thead>";
  }
  function seg(name, opts, cur) {
    return '<div class="seg" role="group">' + opts.map(function (o) {
      return '<button type="button" data-' + name + '="' + o[0] + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + (o[2] ? ic(o[2]) : "") + esc(o[1].indexOf("_") > 0 ? t(o[1]) : o[1]) + "</button>";
    }).join("") + "</div>";
  }
  function sh(n, key, sub) { return '<div class="sh"><span class="n">' + n + "</span><h2>" + esc(t(key)) + "</h2>" + (sub ? "<p>" + esc(t(sub)) + "</p>" : "") + "</div>"; }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/csv;charset=utf-8" }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  var SRC = [["sim", "src_sim", "sliders"], ["webcam", "src_webcam", "camera"], ["video", "src_video", "video"]];
  var PER = [["sesi", "per_sesi"], ["jam", "per_jam"], ["hari", "per_hari"]];

  /* ---------- bingkai: kepala, bilah tab, lembar menu, kaki ---------- */
  V.setBanner = function () {
    var b = $("banner"); if (!b) return;
    b.textContent = NZ.loggedIn() && (NZ.auth.local || NZ.ev.mode === "local") ? t("local_banner") : "";
  };
  V.refreshChrome = function (route) {
    var li = NZ.loggedIn(), dark = NZ.theme() === "dark";
    var items = li ? [["/dashboard", "nav_dash"], ["/ruang", "nav_room"], ["/log", "nav_log"], ["/simulink", "nav_sim"], ["/penyiapan", "nav_setup"], ["/tentang", "nav_about"]]
                   : [["/", "nav_home"], ["/simulink", "nav_sim"], ["/tentang", "nav_about"]];
    $("top").innerHTML =
      '<a class="brand" href="#/" aria-label="NearZero"><svg aria-hidden="true"><use href="#mark"/></svg><span><b>NearZero</b><small>' + esc(t("brand_sub")) + "</small></span></a>" +
      '<nav class="links" aria-label="Menu">' + items.map(function (x) {
        return '<a href="#' + x[0] + '"' + (x[0] === route ? ' class="on" aria-current="page"' : "") + ">" + esc(t(x[1])) + "</a>";
      }).join("") + '</nav><span class="sp"></span><div class="tools">' +
      '<button class="icbtn" id="tgLang" title="' + esc(t("lang_switch")) + '">' + ic("globe") + (NZ.lang === "id" ? "ID" : "EN") + "</button>" +
      '<button class="icbtn" id="tgTheme" title="' + esc(t(dark ? "theme_to_light" : "theme_to_dark")) + '" aria-label="' + esc(t(dark ? "theme_to_light" : "theme_to_dark")) + '">' + ic(dark ? "sun" : "moon") + "</button>" +
      (li ? '<button class="icbtn wide" id="tgOut">' + ic("out") + esc(t("nav_logout")) + "</button>"
          : (route !== "/login" ? '<a class="btn btn-ink btn-sm" href="#/login">' + esc(t("nav_login")) + "</a>" : "")) + "</div>";
    $("tgLang").onclick = function () { NZ.setLang(NZ.lang === "id" ? "en" : "id"); NZ.render(); };
    $("tgTheme").onclick = function () { NZ.setTheme(NZ.theme() === "dark" ? "light" : "dark"); V.refreshChrome(route); };
    if ($("tgOut")) $("tgOut").onclick = logout;

    var tb = $("tabbar");
    if (li) {
      var tabs = [["/dashboard", "tab_dash", "dash"], ["/ruang", "tab_room", "monitor"], ["/log", "tab_log", "list"], ["/simulink", "tab_sim", "wave"]];
      var inTabs = tabs.some(function (x) { return x[0] === route; });
      tb.innerHTML = tabs.map(function (x) {
        return '<a href="#' + x[0] + '"' + (x[0] === route ? ' class="on" aria-current="page"' : "") + ">" + ic(x[2]) + esc(t(x[1])) + "</a>";
      }).join("") + '<button type="button" id="tbMore"' + (inTabs ? "" : ' class="on"') + ">" + ic("menu") + esc(t("nav_more")) + "</button>";
      tb.classList.add("on"); document.body.classList.add("has-tab");
      $("tbMore").onclick = openSheet;
    } else { tb.innerHTML = ""; tb.classList.remove("on"); document.body.classList.remove("has-tab"); }
    $("foot").innerHTML = "<span>" + esc(t("foot1")) + "</span><span>" + esc(t("foot2")) + "</span>";
    closeSheet();
    V.setBanner();
  };
  function logout() { NZ.logout(); closeSheet(); location.hash = "#/"; NZ.render(); }
  function openSheet() {
    var dark = NZ.theme() === "dark", s = $("sheet");
    s.innerHTML = '<div class="pane" role="dialog" aria-modal="true" aria-label="' + esc(t("nav_more")) + '"><div class="grab"></div>' +
      '<a href="#/penyiapan">' + ic("sliders") + esc(t("nav_setup")) + "</a>" +
      '<a href="#/tentang">' + ic("info") + esc(t("nav_about")) + "</a>" +
      '<a href="#/">' + ic("arrow") + esc(t("nav_home")) + "</a>" +
      '<button class="row" type="button" id="shTheme">' + ic(dark ? "sun" : "moon") + esc(t(dark ? "theme_to_light" : "theme_to_dark")) + "</button>" +
      '<button class="row" type="button" id="shLang">' + ic("globe") + esc(t("lang_switch")) + "<em>" + (NZ.lang === "id" ? "ID → EN" : "EN → ID") + "</em></button>" +
      '<button class="row" type="button" id="shOut">' + ic("out") + esc(t("nav_logout")) + "</button></div>";
    s.hidden = false;
    s.onclick = function (e) { if (e.target === s || e.target.closest("a")) closeSheet(); };
    $("shTheme").onclick = function () { NZ.setTheme(NZ.theme() === "dark" ? "light" : "dark"); closeSheet(); NZ.render(); };
    $("shLang").onclick = function () { NZ.setLang(NZ.lang === "id" ? "en" : "id"); closeSheet(); NZ.render(); };
    $("shOut").onclick = logout;
    document.addEventListener("keydown", escSheet);
  }
  function escSheet(e) { if (e.key === "Escape") closeSheet(); }
  function closeSheet() { var s = $("sheet"); if (s) { s.hidden = true; s.innerHTML = ""; } document.removeEventListener("keydown", escSheet); }

  /* ---------- beranda ---------- */
  var TL = { span: 30, buf: 10, l2: 15, l3: 25 };
  V.landing = {
    html: function () {
      var lamps = [["lamp_sp", "lamp_sp_s", 1], ["lamp_st", "lamp_st_s", 2], ["lamp_bz", "lamp_bz_s", 3]];
      var pipe = [["01", "p1", "getUserMedia"], ["02", "p2", "onnxruntime-web"], ["03", "p3", "engine.js"], ["04", "p4", "alarm.js ← .slx"], ["05", "p5", "tesseract.js"], ["06", "p6", "/api/log · /api/level"]];
      var status = [["ps1", "ok"], ["ps2", "ok"], ["ps3", "warn"], ["ps4", "ok"], ["ps5", ""], ["ps6", ""]];
      return '<section class="hero"><div class="wrap"><div>' +
        "<h1>" + esc(t("l_h1a")) + " <em>" + esc(t("l_h1b")) + "</em></h1>" +
        '<p class="lead">' + esc(t("l_lead")) + "</p>" +
        '<div class="cta"><a class="btn btn-ink btn-lg" href="#/ruang">' + ic("monitor") + esc(t("l_cta_room")) + '</a><a class="btn btn-line btn-lg" href="#/simulink">' + esc(t("l_cta_sim")) + "</a></div>" +
        '<p class="cred">' + esc(t("l_cred")) + ": <b>Demo</b> / <b>Testing1</b></p></div>" +
        '<div class="tl" aria-label="' + esc(t("tl_title")) + '"><div class="tl-h"><b>' + esc(t("tl_title")) + '</b><span class="tl-clock" id="tlClock">0 s</span></div>' +
        '<div class="tl-track"><div class="tl-seg buf" style="flex:' + TL.buf + '">' + esc(t("tl_buf")) + '</div><div class="tl-seg s1" style="flex:' + (TL.l2 - TL.buf) + '">L1</div>' +
        '<div class="tl-seg s2" style="flex:' + (TL.l3 - TL.l2) + '">L2</div><div class="tl-seg s3" style="flex:' + (TL.span - TL.l3) + '">L3</div><i class="tl-head" id="tlHead"></i></div>' +
        '<div class="tl-ticks">' + [0, TL.buf, TL.l2, TL.l3, TL.span].map(function (s) { return '<span style="left:' + (s / TL.span * 100) + '%">' + s + " s</span>"; }).join("") + "</div>" +
        '<div class="tl-out">' + lamps.map(function (l) {
          return '<div class="lampc" id="tlL' + l[2] + '" style="--c:var(--l' + l[2] + ')"><i></i><span>' + esc(t(l[0])) + "<small>" + esc(t(l[1])) + "</small></span></div>";
        }).join("") + '</div><p class="tl-cap" id="tlCap"></p></div></div></section>' +
        '<div class="wrap land">' +
        '<section class="sec">' + sh("01", "sec1_h", "sec1_p") + '<div class="pipe">' + pipe.map(function (p) {
          return '<div><span class="k">' + p[0] + "</span><b>" + esc(t(p[1])) + "</b><p>" + esc(t(p[1] + "d")) + "</p><code>" + esc(p[2]) + "</code></div>";
        }).join("") + "</div></section>" +
        '<section class="sec">' + sh("02", "sec2_h", "sec2_p") + '<div class="facts">' +
        '<div><b>88%</b><p>' + esc(t("f1")) + '</p><small><a href="https://oto.detik.com/berita/d-8549555/miris-88-kecelakaan-kereta-di-perlintasan-dipicu-pengendara-nerobos" target="_blank" rel="noopener">' + esc(t("f1s")) + "</a></small></div>" +
        '<div><b>46%</b><p>' + esc(t("f2")) + '</p><small><a href="https://rri.co.id/bisnis/2520896/kai-catat-134-kecelakaan-di-perlintasan-sebidang-kereta" target="_blank" rel="noopener">' + esc(t("f2s")) + "</a></small></div>" +
        '<div><b>47–87%</b><p>' + esc(t("f3")) + '</p><small><a href="https://gradecrossingtoolkit.fra.dot.gov/Elib/Document/305" target="_blank" rel="noopener">' + esc(t("f3s")) + "</a></small></div></div></section>" +
        '<section class="sec">' + sh("03", "sec3_h") + '<div class="split">' +
        '<div class="does yes"><h3>' + ic("check") + esc(t("does_h")) + "</h3><ul>" + ["does1", "does2", "does3"].map(function (k) { return "<li>" + ic("check") + "<span>" + esc(t(k)) + "</span></li>"; }).join("") + "</ul></div>" +
        '<div class="does no"><h3>' + ic("x") + esc(t("dont_h")) + "</h3><ul>" + ["dont1", "dont2", "dont3"].map(function (k) { return "<li>" + ic("x") + "<span>" + esc(t(k)) + "</span></li>"; }).join("") + "</ul></div></div></section>" +
        '<section class="sec">' + sh("04", "sec4_h", "sec4_p") + '<div class="box"><div class="tbl-wrap"><table class="tbl pstat"><thead><tr><th>' + esc(t("th_comp")) + "</th><th>" + esc(t("th_status")) + "</th><th>" + esc(t("th_ev")) + "</th></tr></thead><tbody>" +
        status.map(function (s) { return "<tr><td><b>" + esc(t(s[0])) + '</b></td><td><span class="tag ' + s[1] + '">' + esc(t(s[0] + "s")) + "</span></td><td>" + esc(t(s[0] + "e")) + "</td></tr>"; }).join("") +
        '</tbody></table></div></div><p class="note" style="margin-top:20px">' + ic("info") + "<span>" + esc(t("disc")) + "</span></p></section></div>";
    },
    mount: function () {
      var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      var t0 = performance.now(), SPEED = 2.5, LOOP = TL.span + 4;
      function draw(s) {
        var x = Math.min(s, TL.span);
        $("tlHead").style.left = (x / TL.span * 100) + "%";
        $("tlClock").textContent = Math.floor(x) + " s";
        var ph = x < TL.buf ? 0 : x < TL.l2 ? 1 : x < TL.l3 ? 2 : 3;
        $("tlL1").classList.toggle("on", ph >= 1);
        $("tlL2").classList.toggle("on", ph >= 2 && (Math.floor(x * 2) % 2 === 0));
        $("tlL3").classList.toggle("on", ph >= 3);
        var cap = t("tl_c" + ph); if ($("tlCap").textContent !== cap) $("tlCap").textContent = cap;
      }
      if (reduce) { draw(18); return; }
      this._tm = setInterval(function () { if (!$("tlHead")) return; draw(((performance.now() - t0) / 1000 * SPEED) % LOOP); }, 100);
    },
    unmount: function () { clearInterval(this._tm); }
  };

  /* ---------- masuk ---------- */
  V.login = {
    html: function () {
      return '<section class="login"><form class="lcard" id="lf" novalidate><svg class="mk" aria-hidden="true"><use href="#mark"/></svg>' +
        "<h1>" + esc(t("lg_title")) + "</h1><p>" + esc(t("lg_sub")) + "</p>" +
        '<label class="field"><span class="lbl">' + esc(t("lg_user")) + '</span><input class="inp" id="lu" autocomplete="username" autocapitalize="none" spellcheck="false"></label>' +
        '<label class="field"><span class="lbl">' + esc(t("lg_pass")) + '</span><input class="inp" id="lp" type="password" autocomplete="current-password"></label>' +
        '<button class="btn btn-ink" id="lb" style="width:100%" type="submit">' + esc(t("lg_btn")) + "</button>" +
        '<button class="btn btn-line" id="ld" style="width:100%;margin-top:8px" type="button">' + ic("user") + esc(t("lg_demo")) + "</button>" +
        '<div class="err" id="le" role="alert"></div>' +
        '<div class="hint">Username <code>Demo</code> · Password <code>Testing1</code><br>' + esc(t("lg_hint")) + "</div></form></section>";
    },
    mount: function () {
      async function go(u, p) {
        $("le").textContent = ""; $("lb").disabled = true; $("lb").textContent = t("lg_wait");
        var r = await NZ.login(u, p);
        if (!$("lb")) return;
        $("lb").disabled = false; $("lb").textContent = t("lg_btn");
        if (r.ok) { var to = NZ.after || "/ruang"; NZ.after = null; location.hash = "#" + to; return; }
        $("le").textContent = r.error === "server" ? t("lg_srv") : t("lg_err");
      }
      $("lf").onsubmit = function (e) { e.preventDefault(); go($("lu").value.trim(), $("lp").value); };
      $("ld").onclick = function () { $("lu").value = "Demo"; $("lp").value = "Testing1"; go("Demo", "Testing1"); };
      if (!NZ.isTouch) $("lu").focus();
    }
  };

  /* ---------- dasbor ---------- */
  var DB = { sample: null };
  function sampleEvents() {
    var out = [], now = Date.now(), lv = [1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 3, 2, 1, 1, 2, 1], gap = [9, 21, 38, 52, 77, 95, 118, 150, 173, 205, 240, 290, 330, 410, 520, 600, 640, 700];
    var pl = ["B 4821 KT", "L 7710 AB", "N 3092 HR", "W 1156 PQ", "AG 902 TX", "L 2218 MN", "B 6670 ZA", "S 408 RD"];
    lv.forEach(function (l, i) { out.push({ waktu: new Date(now - gap[i] * 60000).toISOString(), level: l, plat: pl[i % pl.length], kelas: "pelanggaran", track_id: i + 1, foto: null, sample: true }); });
    return out;
  }
  function niceMax(m) { if (m <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(m))), f = m / p; return (f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function hourData(rows) {
    var now = Date.now(), b = [];
    for (var i = 0; i < 12; i++) b.push({ h: new Date(now - (11 - i) * 3600e3).getHours(), c: [0, 0, 0, 0] });
    rows.forEach(function (r) {
      var d = Math.floor((now - new Date(r.waktu).getTime()) / 3600e3);
      if (d >= 0 && d < 12) b[11 - d].c[Math.max(1, Math.min(3, parseInt(r.level, 10) || 1))] += 1;
    });
    return b;
  }
  function hourChart(b) {
    var W = 560, Hh = 200, L = 30, R = 6, T = 18, B = 26, pw = W - L - R, ph = Hh - T - B;
    var tot = b.map(function (x) { return x.c[1] + x.c[2] + x.c[3]; }), mx = niceMax(Math.max.apply(null, tot.concat([1])));
    var colW = pw / 12, bw = Math.min(26, colW - 8), svg = "", y = function (v) { return T + ph - v / mx * ph; };
    [0, mx / 2, mx].forEach(function (v) {
      svg += '<line class="grid-l" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="axis" x="' + (L - 6) + '" y="' + (y(v) + 3.5) + '" text-anchor="end">' + v + "</text>";
    });
    var top = tot.indexOf(Math.max.apply(null, tot));
    b.forEach(function (x, i) {
      var cx = L + colW * i + colW / 2, base = T + ph, g = "";
      [1, 2, 3].forEach(function (l) {
        if (!x.c[l]) return;
        var h = x.c[l] / mx * ph, gap = base < T + ph ? 2 : 0;
        g += '<rect class="m" x="' + (cx - bw / 2) + '" y="' + (base - h + gap) + '" width="' + bw + '" height="' + Math.max(1, h - gap) + '" rx="' + (base === T + ph ? 0 : 0) + '" fill="var(--l' + l + ')"/>';
        base -= h;
      });
      var label = "0" + x.h; label = label.slice(-2) + ":00";
      var tip = label + " · " + tot[i] + " (L1 " + x.c[1] + ", L2 " + x.c[2] + ", L3 " + x.c[3] + ")";
      svg += '<g class="col" tabindex="0" data-tip="' + esc(tip) + '"><rect class="hit" x="' + (cx - colW / 2) + '" y="' + T + '" width="' + colW + '" height="' + ph + '"/>' + g + "</g>";
      if (i === top && tot[i]) svg += '<text class="vlab" x="' + cx + '" y="' + (base - 5) + '" text-anchor="middle">' + tot[i] + "</text>";
      if (i % 2 === 1 || i === 11) svg += '<text class="axis" x="' + cx + '" y="' + (Hh - 8) + '" text-anchor="middle">' + label.slice(0, 2) + "</text>";
    });
    svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (T + ph) + '" y2="' + (T + ph) + '" stroke="var(--ink)" stroke-width="1"/>';
    return '<svg class="chart" viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="' + esc(t("d_hr")) + '">' + svg + "</svg>";
  }
  function legend() { return '<div class="legend">' + [1, 2, 3].map(function (l) { return '<span><i style="background:var(--l' + l + ')"></i>L' + l + " · " + esc(t("lt" + l)) + "</span>"; }).join("") + "</div>"; }
  function dashBody() {
    var real = NZ.ev.list, useSample = DB.sample === null ? !real.length : DB.sample;
    var all = useSample ? sampleEvents() : real, pel = all.filter(function (r) { return r.kelas === "pelanggaran"; });
    var cnt = [0, 0, 0, 0]; pel.forEach(function (r) { cnt[Math.max(1, Math.min(3, parseInt(r.level, 10) || 1))] += 1; });
    var jam = pel.filter(function (r) { return new Date(r.waktu).getTime() >= Date.now() - 3600e3; }).length;
    var peak = pel.reduce(function (m, r) { return Math.max(m, parseInt(r.level, 10) || 0); }, 0);
    var fotos = all.filter(function (r) { return safePhoto(r.foto); });
    var hb = hourData(pel), tot = cnt[1] + cnt[2] + cnt[3];
    var k = '<div class="kpis">' +
      '<div class="kpi"><span class="lbl">' + esc(t("k_tot")) + "</span><b>" + pel.length + "</b><small>" + esc(t("k_tot_s", { n: all.length })) + "</small></div>" +
      '<div class="kpi"><span class="lbl">' + esc(t("k_jam")) + "</span><b>" + jam + "</b><small>" + esc(t("k_jam_s")) + "</small></div>" +
      '<div class="kpi"><span class="lbl">' + esc(t("k_lvl")) + "</span><b>" + (peak ? lvTag(peak) : "0") + "</b><small>" + esc(peak ? t("lt" + peak) : t("lt0")) + "</small></div>" +
      '<div class="kpi"><span class="lbl">' + esc(t("k_foto")) + "</span><b>" + fotos.length + "</b><small>" + esc(t("k_foto_s")) + "</small></div></div>";
    var split = tot ? '<div class="split-bar" role="img" aria-label="' + esc(t("d_split")) + '">' + [1, 2, 3].map(function (l) {
      return cnt[l] ? '<div style="flex:' + cnt[l] + ';background:var(--l' + l + ')" title="L' + l + ": " + cnt[l] + '"></div>' : "";
    }).join("") + '</div><div class="split-rows">' + [1, 2, 3].map(function (l) {
      return '<div><i style="background:var(--l' + l + ')"></i>L' + l + " · " + esc(t("lt" + l)) + "<b>" + cnt[l] + "</b><em>" + Math.round(cnt[l] / tot * 100) + "%</em></div>";
    }).join("") + "</div>" : '<div class="empty">' + esc(t("d_none")) + "</div>";
    var tbl = '<details style="margin-top:12px"><summary class="lbl" style="cursor:pointer">' + esc(t("d_tbl")) + '</summary><div class="tbl-wrap"><table class="tbl" style="margin-top:8px"><thead><tr><th>' + esc(t("d_hour")) +
      '</th><th class="n">L1</th><th class="n">L2</th><th class="n">L3</th><th class="n">' + esc(t("d_total")) + "</th></tr></thead><tbody>" +
      hb.map(function (x) { return '<tr><td class="t">' + ("0" + x.h).slice(-2) + ':00</td><td class="n">' + x.c[1] + '</td><td class="n">' + x.c[2] + '</td><td class="n">' + x.c[3] + '</td><td class="n">' + (x.c[1] + x.c[2] + x.c[3]) + "</td></tr>"; }).join("") +
      "</tbody></table></div></details>";
    var gal = fotos.length ? fotos.slice(0, 6).map(function (r) {
      return '<figure><img src="' + r.foto + '" alt="' + esc(r.plat || "") + '" loading="lazy"><figcaption><span class="plate">' + esc(r.plat || "-") + '</span><span class="t">' + NZ.fmtTime(r.waktu) + "</span></figcaption></figure>";
    }).join("") : useSample ? sampleEvents().slice(0, 6).map(function (r) {
      return '<figure><div class="ph">' + ic("camera") + '</div><figcaption><span class="plate">' + esc(r.plat) + '</span><span class="t">' + NZ.fmtTime(r.waktu) + "</span></figcaption></figure>";
    }).join("") : '<div class="empty" style="grid-column:1/-1">' + esc(t("d_empty")) + "</div>";
    return (useSample ? '<p class="note" style="margin-bottom:16px">' + ic("info") + "<span>" + esc(t("d_sample_note")) + "</span></p>" : "") + k +
      '<div class="dgrid"><div class="box"><div class="box-h"><h3>' + esc(t("d_hr")) + '</h3><span class="lbl" style="margin-left:auto">' + esc(t("d_hr_s")) + '</span></div><div class="box-b">' + hourChart(hb) + legend() + tbl + "</div></div>" +
      '<div class="box"><div class="box-h"><h3>' + esc(t("d_split")) + '</h3></div><div class="box-b"><span class="lbl">' + esc(t("d_split_s")) + "</span>" + split + "</div></div></div>" +
      '<div class="box" style="margin-bottom:20px"><div class="box-h"><h3>' + esc(t("d_gal")) + '</h3><span class="sp"></span><a class="btn btn-quiet btn-sm" href="#/log">' + esc(t("rm_all")) + ic("arrow") + '</a></div><div class="box-b"><div class="gal">' + gal + "</div></div></div>";
  }
  function fmtDay(d) {
    var m = NZ.lang === "en" ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] : ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    var x = new Date(d + "T00:00:00"); return isNaN(x) ? ["--", ""] : [("0" + x.getDate()).slice(-2), m[x.getMonth()]];
  }
  function bookList() {
    var L = NZ.book.list.slice(0, 5);
    if (!L.length) return '<div class="empty">' + esc(t("bk_none")) + "</div>";
    return L.map(function (b) {
      var d = fmtDay(b.tanggal);
      return '<div class="bki"><span class="d"><b>' + esc(d[0]) + "</b><small>" + esc(d[1]) + '</small></span><div class="who"><b>' + esc(b.nama) + "</b><small>" + esc(b.instansi || "-") + (b.area ? " · " + esc(String(b.area).slice(0, 48)) : "") +
        '</small></div><span class="tag' + (b.local ? "" : " ok") + '">' + esc(t(b.local ? "bk_local" : "bk_saved")) + "</span></div>";
    }).join("");
  }
  /* tooltip bersama untuk grafik */
  function bindTips(root) {
    var tip = $("tip"); if (!tip) { tip = document.createElement("div"); tip.id = "tip"; tip.className = "tip"; document.body.appendChild(tip); }
    function show(el, x, y) { tip.textContent = el.getAttribute("data-tip"); tip.style.left = x + "px"; tip.style.top = y + "px"; tip.classList.add("on"); }
    function hide() { tip.classList.remove("on"); }
    root.querySelectorAll("[data-tip]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) { show(el, e.clientX, e.clientY - 8); });
      el.addEventListener("pointerleave", hide);
      el.addEventListener("focus", function () { var r = el.getBoundingClientRect(); show(el, r.left + r.width / 2, r.top); });
      el.addEventListener("blur", hide);
    });
  }
  V.dashboard = {
    html: function () {
      var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
      return '<div class="wrap page"><div class="phead"><div><h1>' + esc(t("db_h")) + "</h1><p>" + esc(t("db_sub")) + '</p></div><div class="act">' +
        '<div class="seg" id="dSeg"><button type="button" data-s="0" aria-pressed="true">' + esc(t("d_real")) + '</button><button type="button" data-s="1" aria-pressed="false">' + esc(t("d_sample")) + "</button></div></div></div>" +
        '<div id="dashBody"></div>' +
        '<div class="bk"><form class="box" id="bkForm" novalidate><div class="box-h"><h3>' + esc(t("bk_h")) + '</h3></div><div class="box-b"><p class="muted" style="margin-bottom:14px;font-size:14px">' + esc(t("bk_sub")) + "</p>" +
        '<label class="field"><span class="lbl">' + esc(t("bk_name")) + '</span><input class="inp" name="nama" maxlength="80" autocomplete="name"></label>' +
        '<label class="field"><span class="lbl">' + esc(t("bk_org")) + '</span><input class="inp" name="instansi" maxlength="80" autocomplete="organization"></label>' +
        '<div class="two"><label class="field"><span class="lbl">' + esc(t("bk_mail")) + '</span><input class="inp" name="email" type="email" maxlength="120" autocomplete="email"></label>' +
        '<label class="field"><span class="lbl">' + esc(t("bk_date")) + '</span><input class="inp" name="tanggal" type="date" min="' + today.toISOString().slice(0, 10) + '"></label></div>' +
        '<label class="field"><span class="lbl">' + esc(t("bk_area")) + '</span><textarea class="inp" name="area" rows="3" maxlength="200" placeholder="' + esc(t("bk_area_ph")) + '"></textarea></label>' +
        '<button class="btn btn-ink" type="submit">' + ic("check") + esc(t("bk_send")) + "</button></div></form>" +
        '<div class="box"><div class="box-h"><h3>' + esc(t("bk_list")) + '</h3></div><div class="box-b" id="bkList"></div></div></div></div>';
    },
    mount: async function () {
      await Promise.all([NZ.ev.load(), NZ.book.load()]); V.setBanner();
      var body = $("dashBody"); if (!body) return;
      function draw() {
        body.innerHTML = dashBody(); bindTips(body);
        var useS = DB.sample === null ? !NZ.ev.list.length : DB.sample;
        document.querySelectorAll("#dSeg button").forEach(function (b) { b.setAttribute("aria-pressed", String((b.getAttribute("data-s") === "1") === useS)); });
        $("bkList").innerHTML = bookList();
      }
      DB.sample = null; draw();
      $("dSeg").addEventListener("click", function (e) { var b = e.target.closest("button[data-s]"); if (!b) return; DB.sample = b.getAttribute("data-s") === "1"; draw(); });
      $("bkForm").addEventListener("submit", async function (e) {
        e.preventDefault(); var f = e.target, v = {};
        ["nama", "instansi", "email", "tanggal", "area"].forEach(function (k) { v[k] = (f.elements[k].value || "").trim(); });
        if (!v.nama || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) || !/^\d{4}-\d{2}-\d{2}$/.test(v.tanggal)) { NZ.toast(t("bk_bad")); return; }
        var how = await NZ.book.add(v); f.reset(); $("bkList").innerHTML = bookList();
        NZ.toast(t(how === "server" ? "bk_ok" : "bk_ok_local"));
      });
    }
  };

  /* ---------- ruang kontrol ---------- */
  var keyH = null;
  V.ruang = {
    html: function () {
      var E = NZ.engine, c = E.cfg();
      return '<div class="wrap page"><div class="rbar"><div><h1>' + esc(t("rm_h")) + '</h1><div class="meta" id="sub"></div></div>' +
        '<span id="pill" class="state"><span class="dot"></span><span id="pillText"></span></span><span class="sp"></span>' +
        seg("src", SRC, NZ.sel.src).replace('class="seg"', 'class="seg" id="srcSeg" aria-label="' + esc(t("su_src")) + '"') + "</div>" +
        '<div class="room"><section>' +
        '<div class="cam"><video id="v" playsinline muted></video><canvas id="c" width="640" height="480" aria-label="' + esc(t("p1")) + '"></canvas>' +
        '<div class="hud"><span><i class="rec"></i><b id="hudSrc"></b></span><span class="r" id="hudR"></span></div>' +
        '<div class="idle" id="camIdle" hidden><span id="idleTxt"></span><button class="btn btn-signal" id="idleBtn"></button></div></div>' +
        '<div class="sbar"><div class="sbar-track" id="sbTrack"><div class="b" style="flex:' + c.buffer + '"></div><div class="s1" style="flex:' + (c.l2 - c.buffer) + '"></div><div class="s2" style="flex:' + (c.l3 - c.l2) + '"></div><div class="s3" style="flex:' + (c.span - c.l3) + '"></div><i class="sbar-head" id="sbHead"></i></div>' +
        '<div class="tl-ticks">' + [0, c.buffer, c.l2, c.l3, c.span].map(function (s) { return '<span style="left:' + (s / c.span * 100) + '%">' + s + " s</span>"; }).join("") + "</div></div>" +
        '<p class="status-line" id="status"></p><p class="hint-line" id="hint"></p></section>' +
        '<aside class="box alarm"><div class="lvl"><div class="n" id="lvN">0</div><div><b id="lvT"></b><div class="sf" id="lvS"></div></div></div>' +
        '<div class="lamps"><div class="lampc" id="lmSp"><i></i><span>' + esc(t("lamp_sp")) + '</span></div><div class="lampc" id="lmSt"><i></i><span>' + esc(t("lamp_st")) +
        '</span></div><div class="lampc" id="lmBz"><i></i><span>' + esc(t("lamp_bz")) + "</span></div></div>" +
        '<div class="voice">' + ic("volume") + '<span id="vtext"></span></div>' +
        '<div class="ctl"><button class="btn btn-signal btn-lg wide" id="bSiren"></button>' +
        '<button class="btn btn-line" id="bTest">' + ic("zap") + esc(t("b_test")) + " <kbd>U</kbd></button>" +
        '<button class="btn btn-line" id="bReset">' + ic("refresh") + esc(t("b_reset")) + " <kbd>R</kbd></button>" +
        '<button class="btn btn-ink wide" id="bAdd">' + ic("plus") + esc(t("b_add")) + "</button>" +
        '<button class="btn btn-ink" id="bCam">' + ic("camera") + esc(t("b_cam")) + '</button><button class="btn btn-line" id="bFlip">' + ic("flip") + esc(t("b_flip")) + "</button>" +
        '<button class="btn btn-ink wide" id="bVid">' + ic("video") + esc(t("b_vid")) + '</button><input type="file" id="fVid" accept="video/*" hidden></div>' +
        '<div class="toggles"><button class="btn btn-line btn-sm" id="bFast" aria-pressed="false">' + ic("zap") + esc(t("b_fast")) + '</button><button class="btn btn-line btn-sm" id="bSnd" aria-pressed="true"></button></div>' +
        '<p id="rnote" style="margin-top:12px;font-size:12.5px;color:var(--muted)"></p>' +
        '<div class="keys"><span><kbd>S</kbd>' + esc(t("k_s")) + "</span><span><kbd>U</kbd>" + esc(t("k_u")) + "</span><span><kbd>R</kbd>" + esc(t("k_r")) + "</span></div></aside></div>" +
        '<div class="rstats"><div><span class="lbl">' + esc(t("s_pel")) + '</span><b id="sV">0</b></div><div><span class="lbl">' + esc(t("s_lvl")) + '</span><b id="sL">0</b></div>' +
        '<div><span class="lbl">' + esc(t("s_plat")) + '</span><b class="small" id="sP">-</b></div><div><span class="lbl">' + esc(t("s_sync")) + '</span><b class="small" id="sS"></b></div></div>' +
        '<div class="box"><div class="box-h"><h3>' + esc(t("rm_recent")) + '</h3><span class="lbl" id="perLbl"></span><span class="sp"></span><a class="btn btn-quiet btn-sm" href="#/log">' + esc(t("rm_all")) + ic("arrow") + "</a></div>" +
        '<div class="box-b" style="padding-top:4px"><div class="tbl-wrap"><table class="tbl stack">' + headRow(false) + '<tbody id="recent"></tbody></table></div><div class="empty" id="rEmpty">' + esc(t("lg_empty")) + "</div></div></div></div>";
    },
    mount: async function () {
      var E = NZ.engine;
      function ui() {
        if (!$("bSiren")) return;
        var s = E.src, live = E.live();
        $("bAdd").hidden = s !== "sim"; $("bCam").hidden = s !== "webcam"; $("bFlip").hidden = s !== "webcam" || !E.stream; $("bVid").hidden = s !== "video";
        $("bCam").classList.toggle("wide", !E.stream);
        document.querySelectorAll("#srcSeg [data-src]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.src === s)); });
        $("sub").textContent = t("rm_loc") + " · " + t("src_" + s) + " · " + t("per_" + NZ.sel.per);
        $("hudSrc").textContent = s === "sim" ? "SIM" : s === "webcam" ? "CAM" : "VIDEO";
        $("bSiren").innerHTML = (E.siren ? ic("stop") + esc(t("b_stop")) : ic("play") + esc(t("b_siren"))) + " <kbd>S</kbd>";
        $("bSiren").className = "btn btn-lg wide " + (E.siren ? "btn-ink" : "btn-signal");
        $("bFast").setAttribute("aria-pressed", String(E.fast));
        $("bSnd").setAttribute("aria-pressed", String(E.sound)); $("bSnd").innerHTML = ic(E.sound ? "volume" : "mute") + esc(t("b_snd"));
        var c = E.cfg();
        $("rnote").textContent = t("rm_note", { d: c.dwell, b: c.buffer }) + (E.fast ? " " + t("rm_fast_on", { b: c.buffer, l2: c.l2, l3: c.l3 }) : "");
        var idle = s !== "sim" && !live;
        $("camIdle").hidden = !idle;
        if (idle) {
          $("idleTxt").textContent = s === "webcam" ? t("cam_idle") : t("vid_idle");
          $("idleBtn").innerHTML = s === "webcam" ? ic("camera") + esc(t("b_cam")) : ic("video") + esc(t("b_vid"));
        }
        fill(); E.paint();
      }
      function fill() {
        var rows = NZ.ev.period(NZ.sel.per), pel = rows.filter(function (r) { return r.kelas === "pelanggaran"; });
        $("sV").textContent = pel.length;
        var pk = rows.reduce(function (m, r) { return Math.max(m, parseInt(r.level, 10) || 0); }, 0);
        $("sL").innerHTML = pk ? lvTag(pk) : "0";
        $("sP").innerHTML = pel[0] && pel[0].plat ? '<span class="plate">' + esc(pel[0].plat) + "</span>" : "-";
        var un = NZ.ev.unsynced();
        $("sS").textContent = NZ.ev.mode === "local" || NZ.auth.local ? t("sync_local") : un ? t("sync_pend", { n: un }) : t("sync_ok");
        $("perLbl").textContent = " · " + t("per_" + NZ.sel.per);
        $("recent").innerHTML = rows.slice(0, 5).map(function (r) { return rowHTML(r, false); }).join("");
        $("rEmpty").style.display = rows.length ? "none" : "block";
      }
      await NZ.ev.load(); V.setBanner();
      if (!$("bSiren")) return;
      E.onChange = ui;
      E.mount(); ui();
      $("bSiren").onclick = function () { E.toggleSiren(); ui(); };
      $("bTest").onclick = function () { E.test(); };
      $("bReset").onclick = function () { E.reset(); ui(); };
      $("bAdd").onclick = function () { E.ensureAudio(); E.addPlate(); };
      $("bCam").onclick = function () { E.openCamera().then(ui); };
      $("bFlip").onclick = function () { E.flipCamera().then(ui); };
      $("bVid").onclick = function () { $("fVid").click(); };
      $("idleBtn").onclick = function () { if (E.src === "webcam") E.openCamera().then(ui); else $("fVid").click(); };
      $("fVid").onchange = function () { E.chooseVideo(this.files[0]); setTimeout(ui, 400); };
      $("bFast").onclick = function () { E.toggleFast(); NZ.render(); };
      $("bSnd").onclick = function () { E.toggleSound(); };
      document.querySelectorAll("#srcSeg [data-src]").forEach(function (b) { b.onclick = function () { E.setSource(b.dataset.src); ui(); }; });
      if ($("v")) $("v").addEventListener("loadeddata", ui);
      keyH = function (ev) {
        var tg = ev.target && ev.target.tagName; if (tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        var k = (ev.key || "").toLowerCase();
        if (k === "s") { E.toggleSiren(); ui(); } else if (k === "u") E.test(); else if (k === "r") { E.reset(); ui(); }
      };
      document.addEventListener("keydown", keyH);
    },
    unmount: function () {
      if (keyH) document.removeEventListener("keydown", keyH); keyH = null;
      NZ.engine.onChange = null; NZ.engine.unmount();
    }
  };

  /* ---------- log & bukti ---------- */
  V.log = {
    html: function () {
      return '<div class="wrap page"><div class="phead"><div><h1>' + esc(t("lg2_h")) + "</h1><p>" + esc(t("lg2_sub")) + '</p></div><div class="act">' +
        seg("per", PER, NZ.sel.per) + '<button class="btn btn-line btn-sm" id="csv">' + ic("download") + esc(t("lg_csv")) + '</button><button class="btn btn-quiet btn-sm" id="clr">' + ic("trash") + esc(t("lg_clear")) + "</button></div></div>" +
        '<div class="box"><div class="box-b" style="padding-top:4px"><div class="tbl-wrap"><table class="tbl stack">' + headRow(true) + '<tbody id="rows"></tbody></table></div>' +
        '<div class="empty" id="empty">' + esc(t("lg_empty")) + "</div></div></div></div>";
    },
    mount: async function () {
      function paint() {
        if (!$("rows")) return;
        var rows = NZ.ev.period(NZ.sel.per);
        $("rows").innerHTML = rows.map(function (r) { return rowHTML(r, true); }).join("");
        $("empty").style.display = rows.length ? "none" : "block";
        document.querySelectorAll(".phead [data-per]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.per === NZ.sel.per)); });
      }
      await NZ.ev.load(); V.setBanner(); paint();
      document.querySelectorAll(".phead [data-per]").forEach(function (b) { b.onclick = function () { NZ.sel.per = b.dataset.per; NZ.saveSel(); paint(); }; });
      $("csv").onclick = function () {
        var rows = NZ.ev.period(NZ.sel.per);
        var out = ["waktu,track_id,jenis,level,plat"].concat(rows.map(function (r) { return [r.waktu, r.track_id, r.kelas, r.level, r.plat].map(csvCell).join(","); })).join("\r\n");
        download("nearzero-log.csv", "﻿" + out);
      };
      $("clr").onclick = async function () {
        if (!confirm(t("lg_confirm"))) return;
        try { await NZ.ev.clear(); NZ.toast(t("lg_cleared")); paint(); } catch (e) { NZ.toast("Gagal: " + e.message); }
      };
    }
  };

  /* ---------- Simulink: chart Stateflow, scope, uji ---------- */
  var SX = [20, 225, 430, 635], SY = 70, SW = 150, SHH = 96;
  function sfSVG() {
    var s = "", i;
    s += '<circle class="def" cx="' + (SX[0] + 24) + '" cy="26" r="5"/><path d="M' + (SX[0] + 24) + " 31V" + (SY - 2) + '" stroke="var(--ink)" stroke-width="1.5"/><path class="def" d="M' + (SX[0] + 24) + " " + SY + "l-4-8h8z\"/>";
    for (i = 0; i < 4; i++) {
      var o = A.ENTRY[i];
      s += '<g class="st" id="sf' + i + '"><rect x="' + SX[i] + '" y="' + SY + '" width="' + SW + '" height="' + SHH + '" rx="12"/>' +
        '<text x="' + (SX[i] + 14) + '" y="' + (SY + 28) + '">' + A.STATES[i] + "</text>" +
        '<text class="en" x="' + (SX[i] + 14) + '" y="' + (SY + 52) + '">speaker=' + o[0] + " strobo=" + o[1] + "</text>" +
        '<text class="en" x="' + (SX[i] + 14) + '" y="' + (SY + 68) + '">buzzer=' + o[2] + " status=" + o[3] + "</text></g>";
    }
    for (i = 0; i < 3; i++) {
      var x1 = SX[i] + SW, x2 = SX[i + 1], y = SY + 40, mx = (x1 + x2) / 2;
      s += '<g class="tr" id="tr' + i + (i + 1) + '"><path d="M' + x1 + " " + y + "H" + (x2 - 2) + '"/><path class="ah" d="M' + x2 + " " + y + "l-9-4.5v9z\"/>" +
        '<text x="' + mx + '" y="' + (SY - 10) + '" text-anchor="middle">[level&gt;=' + (i + 1) + "]</text></g>";
      var bx1 = SX[i + 1] + 34, bx2 = SX[i] + SW - 34, by = SY + SHH;
      s += '<g class="tr" id="tr' + (i + 1) + i + '"><path d="M' + bx1 + " " + by + "C" + bx1 + " " + (by + 46) + " " + bx2 + " " + (by + 46) + " " + bx2 + " " + (by + 2) + '"/>' +
        '<path class="ah" d="M' + bx2 + " " + by + "l-4.5 9h9z\"/>" +
        '<text x="' + ((bx1 + bx2) / 2) + '" y="' + (by + 52) + '" text-anchor="middle">[level&lt;' + (i + 1) + "]</text></g>";
    }
    return '<svg class="sf" viewBox="0 0 805 230" role="img" aria-label="Stateflow Alarm_Logic">' + s + "</svg>";
  }
  var SIM = { level: 0, src: "manual", run: true, hist: [] };
  /* lapisan atas nearzero_alarm.slx: Constant Level -> Alarm_Logic -> Display; strobo_on AND Kedip -> Lamp_strobo */
  function rootSVG() {
    function box(x, y, w, h, a, b, cls) {
      return '<g class="' + (cls || "b") + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/>' +
        '<text x="' + (x + w / 2) + '" y="' + (y + (b ? h / 2 - 2 : h / 2 + 4)) + '" text-anchor="middle">' + a + "</text>" +
        (b ? '<text class="s" x="' + (x + w / 2) + '" y="' + (y + h / 2 + 11) + '" text-anchor="middle">' + b + "</text>" : "") + "</g>";
    }
    function wire(id, d, lab, lx, ly) {
      return '<g class="w" id="' + id + '"><path d="' + d + '"/>' + (lab ? '<text x="' + lx + '" y="' + ly + '">' + lab + "</text>" : "") + "</g>";
    }
    return '<svg class="rm" viewBox="0 0 640 168" role="img" aria-label="' + esc(t("sim_root")) + '">' +
      wire("rwL", "M96 72H130", "", 0, 0) +
      wire("rwSp", "M260 38H500", "speaker", 268, 33) +
      wire("rwBz", "M260 62H500", "buzzer_on", 268, 57) +
      wire("rwSs", "M260 86H500", "status", 268, 81) +
      wire("rwSo", "M260 110H380", "strobo_on", 268, 105) +
      wire("rwKd", "M360 147H370V128H380", "", 0, 0) +
      wire("rwLs", "M424 118H500", "", 0, 0) +
      box(4, 55, 92, 34, "Level", "Constant") +
      box(130, 20, 130, 106, "Alarm_Logic", "Stateflow", "b chart") +
      box(380, 100, 44, 36, "AND", "", "b op") +
      box(266, 134, 94, 26, "Kedip · 1 Hz", "", "b") +
      box(500, 26, 136, 24, "Lamp_speaker", "", "b d") +
      box(500, 50, 136, 24, "Lamp_buzzer", "", "b d") +
      box(500, 74, 136, 24, "Tampil_status", "", "b d") +
      box(500, 106, 136, 24, "Lamp_strobo", "", "b d") + "</svg>";
  }

  V.simulink = {
    html: function () {
      var lv = [[0, "0"], [1, "1"], [2, "2"], [3, "3"]];
      var files = [["matlab/nearzero_alarm.slx", "nearzero_alarm.slx"], ["matlab/baca_level_api.m", "baca_level_api.m"], ["matlab/pantau_level_live.m", "pantau_level_live.m"], ["matlab/README.md", "README.md"]];
      return '<div class="wrap page"><div class="phead"><div><h1>' + esc(t("sim_h")) + "</h1><p>" + esc(t("sim_sub")) + "</p></div></div>" +
        '<div class="simg"><div class="box"><div class="box-h"><h3>' + esc(t("sim_chart")) + '</h3><span class="lbl" style="margin-left:auto">Ts = 0,1 s</span></div><div class="box-b"><div class="hscroll">' + sfSVG() + "</div>" +
        '<p class="lbl" style="margin-top:10px">' + esc(t("sim_fired")) + ': <b id="sfFired" style="color:var(--ink)">-</b></p>' +
        '<div class="lbl" style="margin-top:22px">' + esc(t("sim_root")) + '</div><div class="hscroll">' + rootSVG() + "</div></div></div>" +
        '<div class="box"><div class="box-h"><h3>' + esc(t("sim_in")) + '</h3></div><div class="box-b">' +
        '<div class="opt"><span class="lbl">' + esc(t("sim_src")) + "</span>" + seg("ssrc", [["manual", "sim_manual"], ["server", "sim_server"]], SIM.src) + "</div>" +
        '<div class="opt"><span class="lbl">Level</span>' + seg("slv", lv, SIM.level) + '<p class="hint-line" id="srvMsg"></p></div>' +
        '<div style="display:flex;gap:8px"><button class="btn btn-line btn-sm" id="sRun"></button><button class="btn btn-quiet btn-sm" id="sReset">' + ic("refresh") + esc(t("sim_reset")) + "</button></div>" +
        '<div class="lbl" style="margin-top:18px">' + esc(t("sim_out")) + "</div>" +
        '<div class="blk"><div><span class="lbl">Lamp_speaker</span><b id="oSp">0</b></div><div><span class="lbl">Lamp_strobo</span><b id="oSt">0</b></div><div><span class="lbl">Lamp_buzzer</span><b id="oBz">0</b></div><div><span class="lbl">Tampil_status</span><b id="oSs">0</b></div></div>' +
        '<p class="lbl" style="margin-top:10px">' + esc(t("sim_t")) + ': <span id="oT" style="color:var(--ink)">0,0 s</span></p></div></div></div>' +
        '<div class="box" style="margin-bottom:20px"><div class="box-h"><h3>' + esc(t("sim_scope")) + '</h3><span class="lbl" style="margin-left:auto">' + esc(t("sim_scope_s")) + '</span></div><div class="box-b"><canvas class="scope" id="scope" aria-label="Scope"></canvas>' +
        '<div class="scope-leg"><span><i style="background:#ECE8DF"></i>' + esc(t("sc_level")) + '</span><span><i style="background:#F0A64A"></i>' + esc(t("sc_speaker")) + '</span><span><i style="background:#EB7A3B"></i>' + esc(t("sc_strobo")) + '</span><span><i style="background:#E3533F"></i>' + esc(t("sc_buzzer")) + "</span></div></div></div>" +
        '<div class="box" style="margin-bottom:20px"><div class="box-h"><h3>' + esc(t("sim_tests")) + '</h3><span class="tag ok" id="tSum"></span><span class="sp"></span><button class="btn btn-quiet btn-sm" id="tRun">' + ic("refresh") + esc(t("sim_rerun")) + '</button><button class="btn btn-line btn-sm" id="tCsv">' + ic("download") + "CSV</button></div>" +
        '<div class="box-b" style="padding-top:4px"><p class="muted" style="font-size:13.5px;margin:8px 0">' + esc(t("sim_tests_s")) + '</p><div class="tbl-wrap"><table class="tbl ttest"><thead><tr><th>' + esc(t("th_test")) + "</th><th>" + esc(t("th_input")) + "</th><th>" + esc(t("th_expect")) + "</th><th>" + esc(t("th_actual")) + "</th><th>" + esc(t("th_res")) + '</th></tr></thead><tbody id="tRows"></tbody></table></div></div></div>' +
        '<div class="split"><div class="box"><div class="box-h"><h3>' + esc(t("sim_files")) + '</h3></div><div class="box-b"><p class="muted" style="font-size:14px;margin-bottom:12px">' + esc(t("sim_files_s")) + '</p><div class="dl">' +
        files.map(function (f) { return '<a class="btn btn-line btn-sm" href="' + f[0] + '" download>' + ic("file") + esc(f[1]) + "</a>"; }).join("") + "</div></div></div>" +
        '<div class="box"><div class="box-h"><h3>' + esc(t("sim_why")) + '</h3></div><div class="box-b"><p style="font-size:14px;color:var(--ink-2)">' + esc(t("sim_why_p")) + "</p></div></div></div></div>";
    },
    mount: function () {
      var self = this, chart = new A.Chart(), cv = $("scope"), g = cv.getContext("2d");
      SIM.hist = []; self._fired = null;
      function setSeg(name, val) { document.querySelectorAll("[data-" + name + "]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-" + name) === String(val))); }); }
      function runBtn() { $("sRun").innerHTML = SIM.run ? ic("pause") + esc(t("sim_pause")) : ic("play") + esc(t("sim_run")); }
      function step() {
        if (!SIM.run || !$("scope")) return;
        var o = chart.step(SIM.level);
        SIM.hist.push(o); if (SIM.hist.length > 100) SIM.hist.shift();
        for (var i = 0; i < 4; i++) $("sf" + i).classList.toggle("on", o.state === i);
        if (o.fired && o.fired !== "default") {
          var p = o.fired.split("->"), id = "tr" + A.STATES.indexOf(p[0]) + A.STATES.indexOf(p[1]);
          document.querySelectorAll(".sf .tr").forEach(function (e) { e.classList.remove("fired"); });
          if ($(id)) $(id).classList.add("fired");
          $("sfFired").textContent = o.fired + "  @ t = " + o.t.toFixed(1) + " s";
          clearTimeout(self._fx); self._fx = setTimeout(function () { document.querySelectorAll(".sf .tr").forEach(function (e) { e.classList.remove("fired"); }); }, 900);
        }
        $("oSp").textContent = o.speaker; $("oSt").textContent = o.lamp_strobo; $("oBz").textContent = o.buzzer_on; $("oSs").textContent = o.status;
        $("oSp").className = o.speaker ? "on" : ""; $("oSt").className = o.lamp_strobo ? "on" : ""; $("oBz").className = o.buzzer_on ? "on" : "";
        [["rwL", o.level > 0], ["rwSp", o.speaker], ["rwBz", o.buzzer_on], ["rwSs", o.status > 0], ["rwSo", o.strobo_on], ["rwKd", o.kedip], ["rwLs", o.lamp_strobo]].forEach(function (w) { var e = $(w[0]); if (e) e.classList.toggle("on", !!w[1]); });
        $("oT").textContent = o.t.toFixed(1).replace(".", NZ.lang === "id" ? "," : ".") + " s";
        scope();
      }
      function scope() {
        var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
        if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
        var lanes = [["Level", "level", 3, "#ECE8DF"], ["speaker", "speaker", 1, "#F0A64A"], ["strobo", "lamp_strobo", 1, "#EB7A3B"], ["buzzer", "buzzer_on", 1, "#E3533F"]];
        var L = 74, AX = 20, lh = (h - AX) / 4, n = 100, dx = (w - L - 10) / (n - 1);
        g.font = "11px 'JetBrains Mono',monospace";
        lanes.forEach(function (ln, k) {
          var top = k * lh + 8, bot = (k + 1) * lh - 8;
          g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 1;
          g.beginPath(); g.moveTo(L, bot + .5); g.lineTo(w - 10, bot + .5); g.moveTo(L, top + .5); g.lineTo(w - 10, top + .5); g.stroke();
          g.fillStyle = "rgba(236,232,223,.75)"; g.fillText(ln[0], 10, top + (bot - top) / 2 + 4);
          g.fillStyle = "rgba(236,232,223,.4)"; g.fillText(String(ln[2]), L - 14, top + 9); g.fillText("0", L - 14, bot);
          g.strokeStyle = ln[3]; g.lineWidth = 2; g.beginPath();
          var start = n - SIM.hist.length;
          SIM.hist.forEach(function (o, i) {
            var x = L + (start + i) * dx, y = bot - (Number(o[ln[1]]) || 0) / ln[2] * (bot - top);
            if (i === 0) g.moveTo(x, y); else { g.lineTo(x, g._py); g.lineTo(x, y); }
            g._py = y;
          });
          g.stroke();
        });
        g.fillStyle = "rgba(236,232,223,.45)";
        for (var s = 0; s <= 10; s += (w < 560 ? 5 : 2)) {
          var x = L + (n - 1 - s * 10) * dx;
          g.textAlign = s === 10 ? "left" : s === 0 ? "right" : "center";
          g.fillText(s === 0 ? "0 s" : "−" + s + " s", x, h - 5);
        }
        g.textAlign = "left";
      }
      async function poll() {
        if (SIM.src !== "server") return;
        if (!NZ.loggedIn()) { $("srvMsg").textContent = t("sim_need_login"); return; }
        try {
          if (NZ.auth.local || !NZ.auth.token) {
            await NZ.ev.load(); var m = NZ.ev.maxLevel(5); SIM.level = m.level; setSeg("slv", SIM.level);
            $("srvMsg").textContent = t("sim_srv_local") + " " + t("sim_srv_ok", { l: m.level, n: m.events, w: 5 }); return;
          }
          var res = await NZ.api("api/level?window=5"); if (!res.ok) throw new Error("HTTP " + res.status);
          var j = await res.json(); if (!$("srvMsg")) return;
          SIM.level = j.level; setSeg("slv", SIM.level);
          $("srvMsg").textContent = t("sim_srv_ok", { l: j.level, n: j.events, w: j.window_s });
        } catch (e) { if ($("srvMsg")) $("srvMsg").textContent = t("sim_srv_err", { e: e.message }); }
      }
      function tests() {
        var rows = A.runTests(), p = rows.filter(function (r) { return r.pass; }).length;
        $("tRows").innerHTML = rows.map(function (r) {
          return '<tr><td class="tn"><b>' + r.id + "</b> " + esc(r.name) + '</td><td class="t" data-l="' + esc(t("th_input")) + '">' + esc(r.input) + '</td><td class="t" data-l="' + esc(t("th_expect")) + '">' + esc(r.expect) + '</td><td class="t" data-l="' + esc(t("th_actual")) + '">' + esc(r.actual) + '</td><td class="tr"><span class="' + (r.pass ? "pass" : "fail") + '">' + esc(t(r.pass ? "t_pass" : "t_fail")) + "</span></td></tr>";
        }).join("");
        $("tSum").textContent = t("sim_pass", { p: p, n: rows.length }); $("tSum").className = "tag " + (p === rows.length ? "ok" : "bad");
        return rows;
      }
      tests(); runBtn(); chart.step(SIM.level);
      self._tm = setInterval(step, A.TS * 1000);
      self._pm = setInterval(poll, 1000); poll();
      document.querySelectorAll("[data-slv]").forEach(function (b) { b.onclick = function () { if (SIM.src !== "manual") { SIM.src = "manual"; setSeg("ssrc", "manual"); $("srvMsg").textContent = ""; } SIM.level = +b.dataset.slv; setSeg("slv", SIM.level); }; });
      document.querySelectorAll("[data-ssrc]").forEach(function (b) { b.onclick = function () { SIM.src = b.dataset.ssrc; setSeg("ssrc", SIM.src); $("srvMsg").textContent = ""; poll(); }; });
      $("sRun").onclick = function () { SIM.run = !SIM.run; runBtn(); };
      $("sReset").onclick = function () { chart.reset(); SIM.hist = []; SIM.level = SIM.src === "manual" ? 0 : SIM.level; setSeg("slv", SIM.level); chart.step(SIM.level); scope(); };
      $("tRun").onclick = function () { tests(); NZ.toast(t("sim_pass", { p: A.runTests().filter(function (r) { return r.pass; }).length, n: A.TESTS.length })); };
      $("tCsv").onclick = function () {
        var rows = tests();
        download("nearzero-uji-stateflow.csv", "﻿" + ["id,uji,masukan,harapan,hasil,status"].concat(rows.map(function (r) { return [r.id, r.name, r.input, r.expect, r.actual, r.pass ? "LULUS" : "GAGAL"].map(csvCell).join(","); })).join("\r\n"));
      };
    },
    unmount: function () { clearInterval(this._tm); clearInterval(this._pm); clearTimeout(this._fx); }
  };

  /* ---------- penyiapan ---------- */
  V.penyiapan = {
    html: function () {
      var cks = [1, 2, 3, 4, 5];
      return '<div class="wrap page"><div class="phead"><div><h1>' + esc(t("su_h")) + "</h1><p>" + esc(t("su_sub")) + "</p></div></div>" +
        '<div class="setup"><div class="box"><div class="box-h"><h3>' + esc(t("su_checks")) + '</h3></div><ul class="checks">' + cks.map(function (i) {
          return '<li id="ck' + i + '" class="run"><span class="st">' + ic("refresh") + "</span><div><b>" + esc(t("ck" + i)) + '</b><span class="d" id="ckd' + i + '">…</span></div></li>';
        }).join("") + "</ul></div>" +
        '<div><div class="box" style="margin-bottom:20px"><div class="box-b"><div class="opt"><span class="lbl">' + esc(t("su_src")) + "</span>" + seg("src", SRC, NZ.sel.src) + "</div>" +
        '<div class="opt"><span class="lbl">' + esc(t("su_per")) + "</span>" + seg("per", PER, NZ.sel.per) + "</div>" +
        '<a class="btn btn-signal btn-lg" style="width:100%" href="#/ruang">' + ic("monitor") + esc(t("su_go")) + "</a></div></div>" +
        '<div class="box"><div class="box-h"><h3>' + esc(t("su_how")) + '</h3></div><div class="box-b"><ol class="steps">' + [1, 2, 3, 4].map(function (i) { return "<li>" + esc(t("su_how" + i)) + "</li>"; }).join("") + "</ol></div></div></div></div></div>";
    },
    mount: function () {
      var root = $("view");
      function mark(i, ok, text) { var li = $("ck" + i); if (!li) return; li.className = ok ? "ok" : "warn"; li.querySelector(".st").innerHTML = ic(ok ? "check" : "alert"); $("ckd" + i).textContent = text; }
      root.querySelectorAll("[data-src]").forEach(function (b) { b.onclick = function () { NZ.sel.src = b.dataset.src; NZ.saveSel(); root.querySelectorAll("[data-src]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }; });
      root.querySelectorAll("[data-per]").forEach(function (b) { b.onclick = function () { NZ.sel.per = b.dataset.per; NZ.saveSel(); root.querySelectorAll("[data-per]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }; });
      (async function () {
        var cam = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        mark(1, cam, t(cam ? "ck1ok" : "ck1w"));
        var mb = 0, ok = false;
        try { var r = await fetch("models/my_model.onnx", { method: "HEAD" }); ok = r.ok; mb = (+r.headers.get("content-length") || 0) / 1048576; } catch (e) {}
        mark(2, ok, ok ? t("ck2ok", { mb: mb ? mb.toFixed(1) : "?" }) : t("ck2w"));
        var n = 0; try { n = await NZ.ev.load(); } catch (e) {}
        V.setBanner();
        mark(3, NZ.ev.mode === "server" && !NZ.auth.local, NZ.ev.mode === "server" && !NZ.auth.local ? t("ck3ok", { n: n }) : t("ck3w"));
        var rows = A.runTests(), p = rows.filter(function (x) { return x.pass; }).length;
        mark(4, p === rows.length, p === rows.length ? t("ck4ok", { p: p, n: rows.length }) : t("ck4w"));
        var th = NZ.engine.threads();
        mark(5, th > 1, th > 1 ? t("ck5ok", { n: th }) : t("ck5w"));
      })();
    }
  };

  /* ---------- tentang ---------- */
  var TECH = [["Kamera web / video", "tc1"], ["YOLO11n + ONNX Runtime Web", "tc2"], ["Tesseract.js", "tc3"], ["Web Audio + Speech Synthesis", "tc4"], ["MATLAB Simulink / Stateflow", "tc5"], ["Vercel", "tc6"], ["Neon Postgres", "tc7"]];
  NZ.photoFallback = function (img) { var box = img.parentNode; box.innerHTML = '<div class="thumb-none" style="width:100%;height:100%"></div>'; };
  V.tentang = {
    html: function () {
      var secs = ["ab_s1", "ab_s2", "ab_s3", "ab_s4", "ab_s5", "ab_s6"];
      var laws = [["lw1", "law1"], ["lw2", "law2"], ["lw3", "law3"], ["lw4", "law4"], ["lw5", "std1"], ["lw6", "std2"], ["lw7", "std3"], ["lw8", "std4"]];
      function head(i) { return '<div class="sh"><span class="n">0' + (i + 1) + "</span><h2>" + esc(t(secs[i])) + "</h2></div>"; }
      return '<div class="wrap page"><div class="phead"><div><h1>' + esc(t("ab_h")) + "</h1><p>" + esc(t("ab_sub")) + '</p></div></div><div class="doc"><nav class="toc">' +
        secs.map(function (k, i) { return '<a href="#/tentang" data-go="s' + (i + 1) + '"><span>0' + (i + 1) + "</span>" + esc(t(k)) + "</a>"; }).join("") + "</nav><div>" +
        '<section id="s1">' + head(0) + "<p>" + esc(t("bg1")) + "</p><p>" + esc(t("bg2")) + "</p></section>" +
        '<section id="s2">' + head(1) + '<ol class="steps">' + ["g1", "g2", "g3"].map(function (k) { return "<li>" + esc(t(k)) + "</li>"; }).join("") + "</ol></section>" +
        '<section id="s3">' + head(2) + '<div class="dev"><div class="photo"><img src="img/kayla.jpg" alt="Kayla" onerror="NZ.photoFallback(this)"></div><div><span class="lbl">' + esc(t("ab_dev_role")) +
        "</span><h3>Kayla</h3><p>" + esc(t("ab_dev_aff")) + '</p><span class="tag">' + esc(t("ab_dev_course")) + "</span></div></div></section>" +
        '<section id="s4">' + head(3) + "<dl>" + TECH.map(function (x) { return "<dt>" + esc(x[0]) + "</dt><dd>" + esc(t(x[1])) + "</dd>"; }).join("") + "</dl></section>" +
        '<section id="s5">' + head(4) + "<dl>" + laws.map(function (x) { return "<dt>" + esc(t(x[0])) + "</dt><dd>" + esc(t(x[1])) + "</dd>"; }).join("") + '</dl><p class="note" style="margin-top:16px">' + ic("info") + "<span>" + esc(t("law_note")) + "</span></p></section>" +
        '<section id="s6">' + head(5) + '<ol class="steps">' + ["lim1", "lim2", "lim3", "lim4", "lim5"].map(function (k) { return "<li>" + esc(t(k)) + "</li>"; }).join("") + "</ol></section></div></div></div>";
    },
    mount: function () {
      document.querySelectorAll(".toc [data-go]").forEach(function (a) {
        a.onclick = function (e) { e.preventDefault(); var s = $(a.dataset.go); if (s) s.scrollIntoView({ behavior: "smooth", block: "start" }); };
      });
    }
  };
})();
