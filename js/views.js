/* Halaman-halaman. Setiap halaman: {html(), mount(), unmount()} */
(function () {
  var NZ = window.NZ, A = window.NZAlarm, t = NZ.t, ic = NZ.ic, esc = NZ.esc, $ = NZ.$;
  var V = NZ.views = {};
  var LAMPCOL = ["", "#F59E0B", "#EA580C", "#DC2626"];

  /* ---------- potongan bersama ---------- */
  function lampsDots(level) {
    return '<span class="lampsrow" aria-label="level ' + level + '">' + [1, 2, 3].map(function (i) {
      return '<span class="dotl' + (level >= i ? " on" : "") + '" style="--c:' + LAMPCOL[i] + '"></span>';
    }).join("") + "</span>";
  }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/csv;charset=utf-8" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function safePhoto(f) { return typeof f === "string" && f.indexOf("data:image/jpeg;base64,") === 0; }
  function rowHTML(r, withSync) {
    var kind = r.kelas === "pelanggaran" ? "pel" : "";
    var lvl = Math.max(0, Math.min(3, parseInt(r.level, 10) || 0));
    var sync = r.local ? t("sync_local") : r.synced === false ? "…" : t("sync_ok");
    return "<tr><td>" + (safePhoto(r.foto) ? '<img src="' + r.foto + '" alt="foto bukti">' : "-") + "</td>" +
      "<td>" + NZ.fmtTime(r.waktu) + "</td><td>" + esc(r.track_id) + "</td>" +
      '<td><span class="badge ' + kind + '">' + esc(NZ.D["k_" + r.kelas] ? t("k_" + r.kelas) : r.kelas) + "</span></td>" +
      '<td><span class="badge' + (lvl ? " l" + lvl : "") + '">L' + lvl + "</span></td>" +
      '<td class="plat">' + esc(r.plat || "-") + "</td>" + (withSync ? "<td>" + esc(sync) + "</td>" : "") + "</tr>";
  }
  function miniScene() {
    return '<svg viewBox="0 0 640 360" role="img" aria-label="ilustrasi kamera"><rect width="640" height="360" fill="#2b2220"/>' +
      '<rect x="170" width="300" height="360" fill="#403735"/><rect x="0" y="150" width="640" height="5" fill="#c4c4c4"/><rect x="0" y="215" width="640" height="5" fill="#c4c4c4"/>' +
      '<rect x="200" y="110" width="240" height="190" fill="none" stroke="#F28C28" stroke-width="3" stroke-dasharray="9 6"/>' +
      '<rect x="236" y="200" width="104" height="30" rx="6" fill="#f4f4f0" stroke="#111" stroke-width="2"/><text x="288" y="221" text-anchor="middle" font-family="monospace" font-weight="700" font-size="16" fill="#111">B 1234 NZ</text>' +
      '<rect x="255" y="132" width="150" height="20" fill="#B91C1C"/><text x="262" y="147" font-family="sans-serif" font-weight="700" font-size="12" fill="#fff">#1 PELANGGARAN 4,2 dtk</text></svg>';
  }
  V.setBanner = function () {
    var b = $("banner"); if (!b) return;
    b.innerHTML = NZ.loggedIn() && (NZ.auth.local || NZ.ev.mode === "local") ? ic("info") + " " + esc(t("local_banner")) : "";
  };
  V.refreshChrome = function (route) {
    var li = NZ.loggedIn();
    var items = [["/", "nav_home"]];
    if (li) items.push(["/dashboard", "nav_dash"], ["/tentang", "nav_about"], ["/demo", "nav_demo"], ["/ruang", "nav_room"], ["/log", "nav_log"], ["/simulink", "nav_sim"]);
    else items.push(["/demo", "nav_demo"], ["/simulink", "nav_sim"], ["/login", "nav_login"]);
    $("nav").innerHTML =
      '<a class="logo" href="#/"><svg><use href="#logo"/></svg><span>NearZeroMonitoring<small>' + esc(t("brand_sub")) + "</small></span></a>" +
      '<nav class="links" aria-label="Menu utama">' + items.map(function (x) {
        return '<a href="#' + x[0] + '"' + (x[0] === route ? ' class="on" aria-current="page"' : "") + ">" + esc(t(x[1])) + "</a>";
      }).join("") + "</nav><span class=\"sp\"></span>" +
      '<div class="tools">' +
      '<button class="chip" id="tgLang" aria-label="Bahasa / Language">' + ic("globe") + (NZ.lang === "id" ? "ID" : "EN") + "</button>" +
      '<button class="chip" id="tgTheme" aria-label="Tema">' + ic(NZ.theme() === "dark" ? "sun" : "moon") + esc(NZ.theme() === "dark" ? t("theme_light") : t("theme_dark")) + "</button>" +
      (li ? '<button class="chip" id="tgOut">' + ic("out") + esc(t("nav_logout")) + "</button>" : "") + "</div>";
    $("foot").innerHTML = "<span>" + esc(t("foot1")) + "</span><span>" + esc(t("foot2")) + "</span>";
    $("tgLang").onclick = function () { NZ.setLang(NZ.lang === "id" ? "en" : "id"); NZ.render(); };
    $("tgTheme").onclick = function () { NZ.setTheme(NZ.theme() === "dark" ? "light" : "dark"); V.refreshChrome(route); };
    if ($("tgOut")) $("tgOut").onclick = function () { NZ.logout(); location.hash = "#/"; NZ.render(); };
    V.setBanner();
  };

  /* ---------- landing ---------- */
  V.landing = {
    html: function () {
      var steps = [["camera", "hw1"], ["target", "hw2"], ["bell", "hw3"], ["db", "hw4"]];
      return '<section class="hero"><div class="wrap"><div>' +
        '<span class="eyebrow">' + esc(t("l_eyebrow")) + "</span>" +
        "<h1>" + esc(t("l_h1")) + '</h1><p class="lead">' + esc(t("l_lead")) + "</p>" +
        '<div class="cta"><a class="btn pri" href="#/demo">' + ic("play") + esc(t("l_cta_demo")) + "</a>" +
        '<a class="btn outl" href="#/login">' + esc(t("l_cta_login")) + "</a></div>" +
        '<p class="note">' + ic("lock") + esc(t("l_note")) + "</p></div>" +
        '<div class="pv"><h6>' + esc(t("pv_title")) + '</h6><div class="tiles">' +
        '<div class="tile"><b>L2</b><span>' + esc(t("pv_t1")) + '</span></div><div class="tile"><b>10 s</b><span>' + esc(t("pv_t2")) +
        '</span></div><div class="tile"><b>1</b><span>' + esc(t("pv_t3")) + '</span></div></div><div class="mini">' + miniScene() + "</div>" +
        '<div class="pop">' + ic("alert") + esc(t("pv_pop")) + "</div></div></div></section>" +
        '<div class="wrap"><section class="sec"><h2>' + esc(t("how_h")) + '</h2><p class="sub">' + esc(t("how_s")) + "</p>" +
        '<div class="flow">' + steps.map(function (s, i) {
          return '<div class="st"><span class="icb">' + ic(s[0]) + "</span><div><b>" + esc(t(s[1])) + "</b><span>" + esc(t(s[1] + "d")) + "</span></div></div>" +
            (i < 3 ? '<span class="ar">' + ic("arrow") + "</span>" : "");
        }).join("") + "</div></section>" +
        '<section class="sec" style="padding-top:0"><h2>' + esc(t("why_h")) + '</h2><div class="grid3">' +
        [["414", "why1", "why1s"], ["Ps. 124", "why2", "why2s"], ["0", "why3", "why3s"]].map(function (x) {
          return '<div class="card stat"><b>' + x[0] + "</b><small>" + esc(t(x[1])) + '</small><div class="src">' + esc(t(x[2])) + "</div></div>";
        }).join("") + '</div></section><div class="disc">' + ic("info") + "<span>" + esc(t("disc")) + "</span></div></div>";
    }
  };

  /* ---------- login ---------- */
  V.login = {
    html: function () {
      return '<section class="login"><form class="lcard" id="lf" novalidate>' +
        '<div style="display:grid;place-items:center;margin-bottom:12px"><svg width="52" height="52"><use href="#logo"/></svg></div>' +
        "<h1>" + esc(t("lg_title")) + '</h1><p class="s">' + esc(t("lg_sub")) + "</p>" +
        '<div class="fld"><label for="lu">' + esc(t("lg_user")) + '</label><input class="inp" id="lu" autocomplete="username" autocapitalize="none" spellcheck="false"></div>' +
        '<div class="fld"><label for="lp">' + esc(t("lg_pass")) + '</label><input class="inp" id="lp" type="password" autocomplete="current-password"></div>' +
        '<button class="btn pri" id="lb" style="width:100%" type="submit">' + esc(t("lg_btn")) + "</button>" +
        '<button class="btn outl" id="ld" style="width:100%;margin-top:10px" type="button">' + ic("user") + esc(t("lg_demo")) + "</button>" +
        '<div class="err" id="le" role="alert"></div>' +
        '<div class="hint">' + ic("info") + " Username: <code>Demo</code> &nbsp; Password: <code>Testing1</code><br>" + esc(t("lg_hint")) + "</div></form></section>";
    },
    mount: function () {
      var f = $("lf");
      async function go(u, p) {
        $("le").textContent = ""; $("lb").disabled = true; $("lb").textContent = t("lg_wait");
        var r = await NZ.login(u, p);
        $("lb").disabled = false; $("lb").textContent = t("lg_btn");
        if (r.ok) { var to = NZ.after || "/dashboard"; NZ.after = null; location.hash = "#" + to; NZ.render(); return; }
        $("le").textContent = r.error === "server" ? t("lg_srv") : t("lg_err");
      }
      f.onsubmit = function (e) { e.preventDefault(); go($("lu").value.trim(), $("lp").value); };
      $("ld").onclick = function () { $("lu").value = "Demo"; $("lp").value = "Testing1"; go("Demo", "Testing1"); };
      $("lu").focus();
    }
  };

  /* ---------- dashboard ---------- */
  /* ---------- dashboard ---------- */
  var DB = { sample: null };
  var LVC = ["#9A8F86", "#F28C28", "#E4572E", "#B3261E"];
  function sampleEvents() {
    var out = [], now = Date.now(), lv = [1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 3, 2, 1, 1], gap = [9, 21, 38, 52, 77, 95, 118, 150, 173, 205, 240, 290, 330, 410, 520, 640];
    var pl = ["B 4821 KT", "L 7710 AB", "N 3092 HR", "W 1156 PQ", "AG 902 TX", "L 2218 MN", "B 6670 ZA", "S 408 RD"];
    lv.forEach(function (l, i) { out.push({ waktu: new Date(now - gap[i] * 60000).toISOString(), level: l, plat: pl[i % pl.length], kelas: "pelanggaran", foto: null, sample: true }); });
    return out;
  }
  function spark(vals, w, h) {
    var mx = Math.max.apply(null, vals.concat([1])), n = vals.length, step = w / (n - 1);
    var pts = vals.map(function (v, i) { return (i * step).toFixed(1) + "," + (h - 3 - (v / mx) * (h - 8)).toFixed(1); });
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline class="area" points="0,' + h + " " + pts.join(" ") + " " + w + "," + h + '"/><polyline class="ln" points="' + pts.join(" ") + '"/></svg>';
  }
  function donut(c) {
    var tot = c[1] + c[2] + c[3], R = 54, C = 2 * Math.PI * R, off = 0, segs = "";
    [1, 2, 3].forEach(function (l) {
      var len = tot ? (c[l] / tot) * C : 0;
      segs += '<circle class="seg" r="' + R + '" cx="70" cy="70" fill="none" stroke="' + LVC[l] + '" stroke-width="20" stroke-dasharray="0 ' + C.toFixed(1) + '" data-len="' + len.toFixed(1) + '" data-c="' + C.toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '" transform="rotate(-90 70 70)"/>';
      off += len;
    });
    return '<svg viewBox="0 0 140 140" class="donut" role="img" aria-label="' + esc(t("d_pie")) + '"><circle r="54" cx="70" cy="70" fill="none" stroke="var(--surface2)" stroke-width="20"/>' + segs +
      '<text x="70" y="68" text-anchor="middle" class="dn">' + tot + '</text><text x="70" y="86" text-anchor="middle" class="dl">total</text></svg>';
  }
  function hourBars(rows) {
    var now = Date.now(), b = [], i;
    for (i = 0; i < 12; i++) b.push(0);
    rows.forEach(function (r) { var d = Math.floor((now - new Date(r.waktu).getTime()) / 3600e3); if (d >= 0 && d < 12) b[11 - d] += 1; });
    var mx = Math.max.apply(null, b.concat([1])), H = 120, bw = 20, gap = 8, svg = "";
    b.forEach(function (v, k) {
      var h = Math.max(v ? 6 : 3, (v / mx) * H), x = k * (bw + gap), hr = new Date(now - (11 - k) * 3600e3).getHours();
      svg += '<g><rect class="bar2" x="' + x + '" y="' + (H - h) + '" width="' + bw + '" height="' + h + '" rx="7" fill="' + (v ? "var(--accent)" : "var(--surface2)") + '" style="--i:' + k + '"/>' +
        (v ? '<text x="' + (x + bw / 2) + '" y="' + (H - h - 5) + '" text-anchor="middle" class="bv">' + v + "</text>" : "") +
        '<text x="' + (x + bw / 2) + '" y="' + (H + 15) + '" text-anchor="middle" class="bx">' + (k % 2 === 0 ? ("0" + hr).slice(-2) : "") + "</text></g>";
    });
    return '<svg viewBox="0 -16 ' + (12 * (bw + gap)) + " " + (H + 38) + '" class="hbars" role="img" aria-label="' + esc(t("d_hr")) + '">' + svg + "</svg>";
  }
  function flowViz() {
    var n = [["camera", "f1"], ["cpu", "f2"], ["bell", "f3"], ["db", "f4"]];
    return '<div class="pipe">' + n.map(function (x, i) {
      return '<div class="pn"><span class="pi">' + ic(x[0]) + "</span><small>" + esc(t(x[1])) + "</small></div>" + (i < 3 ? '<i class="pl"></i>' : "");
    }).join("") + "</div>";
  }
  function ladder() {
    return '<div class="ladder">' + [0, 1, 2, 3].map(function (i) {
      return '<div class="lad" style="--h:' + (34 + i * 22) + 'px"><span class="lamps">' +
        '<b class="' + (i >= 1 ? "on" : "") + '">' + ic("volume") + '</b><b class="' + (i >= 2 ? "on" : "") + '">' + ic("zap") + '</b><b class="' + (i >= 3 ? "on" : "") + '">' + ic("bell") + "</b></span>" +
        '<span class="step"><em>L' + i + "</em></span></div>";
    }).join("") + "</div>";
  }
  function fmtDate(d) {
    var m = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"], x = new Date(d + "T00:00:00");
    return isNaN(x) ? ["--", ""] : [("0" + x.getDate()).slice(-2), m[x.getMonth()]];
  }
  function bookList() {
    var L = NZ.book.list.slice(0, 4);
    if (!L.length) return '<div class="empty">' + ic("clock") + "<small>" + esc(t("bk_none")) + "</small></div>";
    return L.map(function (b) {
      var d = fmtDate(b.tanggal);
      return '<div class="bki"><span class="dd"><b>' + esc(d[0]) + "</b><small>" + esc(d[1]) + '</small></span><div><b>' + esc(b.nama) + "</b><small>" + esc(b.instansi || "-") + (b.area ? " · " + esc(b.area.slice(0, 42)) : "") + "</small></div>" + (b.local ? '<i class="tg">lokal</i>' : '<i class="tg ok">ok</i>') + "</div>";
    }).join("");
  }
  function dashBody() {
    var real = NZ.ev.list, useSample = DB.sample === null ? !real.length : DB.sample;
    var all = useSample ? sampleEvents() : real;
    var cnt = [0, 0, 0, 0]; all.forEach(function (r) { var l = Math.max(0, Math.min(3, parseInt(r.level, 10) || 0)); cnt[l] += 1; });
    var last = Date.now() - 3600e3, jam = all.filter(function (r) { return new Date(r.waktu).getTime() >= last; }).length;
    var peak = all.reduce(function (m, r) { return Math.max(m, parseInt(r.level, 10) || 0); }, 0);
    var fotos = all.filter(function (r) { return typeof r.foto === "string" && r.foto.indexOf("data:image/jpeg;base64,") === 0; });
    var trend = []; for (var i = 11; i >= 0; i--) { trend.push(all.filter(function (r) { var d = Math.floor((Date.now() - new Date(r.waktu).getTime()) / 3600e3); return d === i; }).length); }
    function kpi(icon, key, val, extra) { return '<div class="kpi"><span class="icb">' + ic(icon) + '</span><div><small>' + esc(t(key)) + '</small><b data-n="' + val + '">0</b></div>' + (extra || "") + "</div>"; }
    var gal = fotos.length ? fotos.slice(0, 6).map(function (r) { return '<figure><img src="' + r.foto + '" alt=""><figcaption>' + esc(r.plat || "") + "</figcaption></figure>"; }).join("")
      : (useSample ? sampleEvents().slice(0, 6).map(function (r) { return '<figure class="ph0"><span>' + ic("camera") + "</span><figcaption>" + esc(r.plat) + "</figcaption></figure>"; }).join("") : '<div class="empty wide">' + ic("camera") + "<small>" + esc(t("d_empty")) + "</small></div>");
    return '<div class="kpis">' + kpi("alert", "k_tot", all.length, spark(trend, 100, 34)) + kpi("zap", "k_jam", jam) + kpi("bell", "k_lvl", peak) + kpi("camera", "k_foto", fotos.length || (useSample ? 6 : 0)) + "</div>" +
      '<div class="dgrid"><div class="c28"><h2>' + esc(t("d_flow")) + "</h2>" + flowViz() + "<h2 style=\"margin-top:20px\">" + esc(t("d_lvls")) + "</h2>" + ladder() + "</div>" +
      '<div class="c28"><h2>' + esc(t("d_pie")) + '</h2><div class="pie">' + donut(cnt) + '<ul class="lgd">' + [1, 2, 3].map(function (l) { return '<li><i style="background:' + LVC[l] + '"></i>L' + l + "<b>" + cnt[l] + "</b></li>"; }).join("") + "</ul></div></div></div>" +
      '<div class="dgrid wide2"><div class="c28"><h2>' + esc(t("d_hr")) + "</h2>" + hourBars(all) + '</div><div class="c28"><h2>' + esc(t("d_gal")) + '</h2><div class="gal">' + gal + "</div></div></div>" +
      (useSample ? '<div class="disc" style="margin:14px 0 0">' + ic("info") + "<span>" + esc(t("d_sample_note")) + "</span></div>" : "");
  }
  function countUp() {
    var els = document.querySelectorAll("#dashBody [data-n]"), reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    [].forEach.call(els, function (e) {
      var to = parseInt(e.getAttribute("data-n"), 10) || 0; if (reduce || !to) { e.textContent = to; return; }
      var t0 = performance.now();
      (function f(now) { var p = Math.min(1, (now - t0) / 700); e.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
    });
    [].forEach.call(document.querySelectorAll("#dashBody .seg[data-len]"), function (c) { c.setAttribute("stroke-dasharray", c.getAttribute("data-len") + " " + c.getAttribute("data-c")); });
    var v = $("dashBody"); if (v) v.classList.add("go");
  }
  V.dashboard = {
    html: function () {
      var cards = [["alert", "c1"], ["camera", "c2"], ["bell", "c3"], ["db", "c4"], ["lock", "c5"], ["train", "c6"]];
      var today = new Date().toISOString().slice(0, 10);
      return '<div class="wrap page dash"><div class="ph"><div><h1>' + esc(t("db_h")) + '</h1></div><div class="seg" id="dSeg"><button type="button" data-s="0" aria-pressed="true">' + ic("db") + esc(t("d_real")) + '</button><button type="button" data-s="1" aria-pressed="false">' + ic("eye") + esc(t("d_sample")) + "</button></div></div>" +
        '<div class="chips6">' + cards.map(function (c) { return '<span class="ch6"><span class="icb soft">' + ic(c[0]) + "</span>" + esc(t(c[1])) + "</span>"; }).join("") + "</div>" +
        '<div id="dashBody"></div>' +
        '<div class="dgrid bk"><form class="c28" id="bkForm" novalidate><h2>' + esc(t("bk_h")) + '</h2><p class="bks">' + esc(t("bk_sub")) + "</p>" +
        '<label>' + esc(t("bk_name")) + '<input name="nama" maxlength="80" autocomplete="name"></label>' +
        '<label>' + esc(t("bk_org")) + '<input name="instansi" maxlength="80" autocomplete="organization"></label>' +
        '<div class="two"><label>' + esc(t("bk_mail")) + '<input name="email" type="email" maxlength="120" autocomplete="email"></label>' +
        '<label>' + esc(t("bk_date")) + '<input name="tanggal" type="date" min="' + today + '"></label></div>' +
        '<label>' + esc(t("bk_area")) + '<textarea name="area" rows="3" maxlength="200" placeholder="' + esc(t("bk_area_ph")) + '"></textarea></label>' +
        '<div class="actions" style="justify-content:flex-start"><button class="btn pri" type="submit">' + ic("check") + esc(t("bk_send")) + '</button><a class="btn outl" href="#/demo">' + ic("play") + esc(t("go_demo")) + "</a></div></form>" +
        '<div class="c28"><h2>' + esc(t("bk_list")) + '</h2><div id="bkList" class="bkl"></div></div></div></div>';
    },
    mount: async function () {
      await Promise.all([NZ.ev.load(), NZ.book.load()]); V.setBanner();
      var body = $("dashBody"); if (!body) return;
      function draw() {
        body.classList.remove("go"); body.innerHTML = dashBody();
        var useS = DB.sample === null ? !NZ.ev.list.length : DB.sample;
        [].forEach.call(document.querySelectorAll("#dSeg button"), function (b) { b.setAttribute("aria-pressed", String((b.getAttribute("data-s") === "1") === useS)); });
        requestAnimationFrame(function () { requestAnimationFrame(countUp); });
        var bl = $("bkList"); if (bl) bl.innerHTML = bookList();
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

  /* ---------- tentang ---------- */
  var TECH = [["Kamera web / video", "camera"], ["YOLO + ONNX Runtime Web", "cpu"], ["Tesseract.js (OCR plat)", "scan"], ["Web Audio + Speech Synthesis", "volume"], ["MATLAB Simulink (model alarm)", "sliders"], ["GitHub", "git"], ["Vercel", "tri"], ["Neon Postgres", "db"]];
  var RV = 0;
  function rv(cls) { RV += 1; return 'class="rv ' + (cls || "") + '" style="--d:' + ((RV % 4) * 70) + 'ms"'; }
  function secH(icon, key, sub) {
    return '<div ' + rv("sech") + '><span class="icb">' + ic(icon) + "</span><div><h2>" + esc(t(key)) + "</h2>" + (sub ? "<p>" + esc(t(sub)) + "</p>" : "") + "</div></div>";
  }
  function xcard(icon, title, body, cls, num) {
    return "<div " + rv("xcard " + (cls || "")) + '><span class="lic">' + ic(icon) + "</span><div><h3>" + (num ? '<i class="num">' + num + "</i>" : "") + esc(title) + "</h3><p>" + esc(body) + "</p></div></div>";
  }
  NZ.photoFallback = function (img) {
    if (!img.dataset.t) { img.dataset.t = "1"; img.src = "img/kayla.png"; return; }
    var box = img.parentNode; box.classList.add("nophoto");
    box.innerHTML = ic("user") + "<small>img/kayla.jpg</small>";
  };
  V.tentang = {
    html: function () {
      RV = 0;
      var h = '<div class="wrap page about"><div ' + rv() + '><div class="ph"><div><h1>' + esc(t("ab_h")) + "</h1><p>" + esc(t("ab_sub")) + "</p></div></div></div>";
      h += '<section class="asec">' + secH("target", "ab_bg_h") + '<div class="lstack">' +
        xcard("alert", t("bg1t"), t("bg1"), "", "1") + xcard("eye", t("bg2t"), t("bg2"), "", "2") + xcard("shield", t("bg3t"), t("bg3"), "", "3") + "</div></section>";
      h += '<section class="asec">' + secH("check", "ab_goal_h") + '<div class="lstack">' +
        xcard("bell", t("g1t"), t("ab_g1"), "soft", "") + xcard("camera", t("g2t"), t("ab_g2"), "soft", "") + xcard("sliders", t("g3t"), t("ab_g3"), "soft", "") + "</div></section>";
      h += '<section class="asec">' + secH("user", "ab_dev_h") + "<div " + rv("dev") + '><div class="photo"><img src="img/kayla.jpg" alt="' + esc(t("ab_dev_cap")) + '" onerror="NZ.photoFallback(this)"></div>' +
        '<div class="dtx"><span class="role">' + ic("star") + esc(t("ab_dev_role")) + '</span><h3>Kayla</h3><p>' + esc(t("ab_dev_aff")) + "</p>" +
        '<div class="dchips"><span class="chip">ITS Surabaya</span><span class="chip">Sistem Pengendalian Keselamatan Cerdas</span></div></div></div></section>';
      h += '<section class="asec">' + secH("zap", "ab_tech_h", "ab_dev_scroll") + '<div class="lstack tech">' +
        TECH.map(function (x, i) {
          return "<div " + rv("xcard tc " + (i % 2 ? "fromR" : "fromL")) + '><span class="tile"><b></b>' + ic(x[1]) + "</span><div><h3>" + esc(x[0]) + "</h3><p>" + esc(t("tc" + (i + 1))) + '</p></div><i class="num">' + (i + 1 < 10 ? "0" : "") + (i + 1) + "</i></div>";
        }).join("") + "</div></section>";
      h += '<section class="asec">' + secH("file", "ab_law_h") + '<div class="lstack">' +
        ["1", "2", "3", "4", "5", "6", "7", "8"].map(function (n, i) { return xcard("file", t("lw" + n), t((i < 4 ? "law" : "std") + (i < 4 ? n : i - 3)), "law"); }).join("") +
        "</div><div " + rv("disc") + ' style="margin:16px 0 0">' + ic("info") + "<span>" + esc(t("law_note")) + "</span></div></section>";
      h += '<section class="asec">' + secH("lock", "lim_h") + '<div class="lstack">' +
        ["lim1", "lim2", "lim3", "lim4"].map(function (k, i) { return xcard("lock", t("lim_h") + " " + (i + 1), t(k), "soft"); }).join("") + "</div></section></div>";
      return h;
    },
    mount: function () {
      var els = document.querySelectorAll("#view .rv");
      var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce || !("IntersectionObserver" in window)) { [].forEach.call(els, function (e) { e.classList.add("in"); }); return; }
      NZ.$("view").classList.add("rvon");
      this._io = new IntersectionObserver(function (en) {
        en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); this._io.unobserve(x.target); } }, this);
      }.bind(this), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      [].forEach.call(els, function (e) { this._io.observe(e); }, this);
    },
    unmount: function () { if (this._io) this._io.disconnect(); NZ.$("view").classList.remove("rvon"); }
  };

  /* ---------- demo: penjelasan + penyiapan ---------- */
  var OB = { step: -1 }, obTimer = null;
  function stepper(i) {
    var names = t("ob_s");
    return '<div class="stepper" aria-label="Langkah">' + names.map(function (n, k) {
      return '<span class="stp' + (k === i ? " on" : k < i ? " done" : "") + '"' + (k === i ? ' aria-current="step"' : "") + "><i>" + (k < i ? "✓" : k + 1) + "</i>" + esc(n) + "</span>";
    }).join("") + "</div>";
  }
  function seg(name, opts, cur) {
    return '<div class="seg" role="group">' + opts.map(function (o) {
      return '<button type="button" data-' + name + '="' + o[0] + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + (o[2] ? ic(o[2]) : "") + esc(o[1].indexOf("_") > 0 ? t(o[1]) : o[1]) + "</button>";
    }).join("") + "</div>";
  }
  var SRC = [["webcam", "src_webcam", "camera"], ["video", "src_video", "video"], ["sim", "src_sim", "sliders"]];
  var PER = [["sesi", "per_sesi"], ["jam", "per_jam"], ["hari", "per_hari"]];

  function model3d() {
    var vs = ["depan", "kanan", "kiri", "belakang", "miring", "atas", "lintasan"];
    var cb = [["zone", "m3_zone", 1], ["fov", "m3_fov", 1], ["anim", "m3_anim", 1], ["lbl", "m3_lbl", 1], ["spin", "m3_spin", 0]];
    return '<section class="nz3d-wrap"><h2>' + esc(t("m3_h")) + "</h2><p>" + esc(t("m3_sub")) + '</p><div class="nz3d"><div class="nz3d-stage" id="nz3d-stage"><div class="nz3d-tag" id="nz3d-tag">' + esc(t("m3_miring")) +
      '</div><div class="nz3d-hint">' + esc(t("m3_hint")) + '</div></div><div class="nz3d-bar">' + vs.map(function (k) {
        return '<button type="button" data-v="' + k + '"' + (k === "miring" ? ' class="on"' : "") + ">" + esc(t("m3_" + k)) + "</button>";
      }).join("") + cb.map(function (c) {
        return '<label><input type="checkbox" id="nz3d-' + c[0] + '"' + (c[2] ? " checked" : "") + "> " + esc(t(c[1])) + "</label>";
      }).join("") + "</div></div></section>";
  }
  function intro() {
    var li = NZ.loggedIn();
    return '<div class="wrap page"><div class="ph"><div><h1>' + esc(t("dm_h")) + "</h1><p>" + esc(t(li ? "dm_sub" : "dm_sub_pub")) + '</p></div><span class="sp"></span>' +
      (li ? '<button class="btn pri" id="obGo">' + ic("play") + esc(t("dm_start")) + '</button><a class="btn outl" href="#/ruang">' + esc(t("dm_skip")) + "</a>"
          : '<a class="btn pri" href="#/login">' + ic("user") + esc(t("dm_login")) + "</a>") + "</div>" +
      (NZ.game3dHtml ? NZ.game3dHtml() : "") + model3d() +
      '<section class="nz3d-wrap"><h2>' + esc(t("dm_flow")) + "</h2><p>" + esc(t("dm_flow_s")) + '</p><div class="steps6">' + [1, 2, 3, 4, 5, 6].map(function (i) {
        return '<div class="card"><span class="n">' + i + "</span><h3>" + esc(t("dm" + i)) + "</h3><p>" + esc(t("dm" + i + "d")) + "</p></div>";
      }).join("") + '</div><div class="disc" style="margin-top:22px">' + ic("zap") + "<span>" + esc(t("dm_tip")) + "</span></div></section></div>";
  }
  function paintOb() {
    var root = $("obRoot"); if (!root) return;
    clearTimeout(obTimer);
    if (OB.step < 0) { root.innerHTML = intro(); if ($("obGo")) $("obGo").onclick = function () { OB.step = 0; paintOb(); }; if (NZ.mount3d) NZ.mount3d(); if (NZ.mountGame) NZ.mountGame(); return; }
    if (NZ.unmount3d) NZ.unmount3d(); if (NZ.unmountGame) NZ.unmountGame();
    var h = '<div class="wrap page"><div class="ob">' + stepper(OB.step) + '<div class="c28">';
    if (OB.step === 0) {
      h += "<h1>" + esc(t("ob_load_h")) + '</h1><p class="sub">' + esc(t("ob_load_sub")) + '</p><ul class="ck" id="ckl">' +
        [1, 2, 3].map(function (i) {
          return '<li id="ck' + i + '" class="run"><span class="st">' + ic("refresh") + "</span><div><b>" + esc(t("ck" + i)) + '</b><span class="d" id="ckd' + i + '">…</span></div></li>';
        }).join("") + '</ul><div class="actions"><button class="btn pri" id="obNext" disabled>' + esc(t("ob_next")) + "</button></div>";
    } else if (OB.step === 1) {
      h += "<h1>" + esc(t("ar_h")) + '</h1><p class="sub">' + esc(t("ar_sub")) + '</p><div class="acards">' +
        '<button class="ac" aria-pressed="true">' + '<span class="icb soft">' + ic("pin") + "</span><b>" + esc(t("ar_demo")) + "</b><small><span class=\"sdot ok\"></span>" + esc(t("ar_sd")) + " · " + esc(t("ar_demod")) + "</small></button>" +
        [1, 2].map(function () {
          return '<button class="ac" disabled aria-disabled="true"><span class="icb soft">' + ic("pin") + "</span><b>" + esc(t("ar_ph")) + "</b><small><span class=\"sdot\"></span>" + esc(t("ar_phd")) + "</small></button>";
        }).join("") + '</div><div class="rowsel"><div><h6>' + esc(t("ar_src")) + "</h6>" + seg("src", SRC, NZ.sel.src) +
        "</div><div><h6>" + esc(t("ar_per")) + "</h6>" + seg("per", PER, NZ.sel.per) + '</div></div><div class="actions"><button class="btn pri" id="obNext">' + esc(t("ob_next")) +
        '</button><button class="btn outl" id="obLast">' + esc(t("ar_last")) + "</button></div>";
    } else if (OB.step === 2) {
      h += "<h1>" + esc(t("wl_h")) + '</h1><p class="sub">' + esc(t("wl_sub")) + '</p><ul class="tick">' +
        ["wl1", "wl2", "wl3"].map(function (k) { return "<li>" + ic("check") + "<span>" + esc(t(k)) + "</span></li>"; }).join("") +
        '</ul><div class="actions"><button class="btn pri" id="obNext">' + esc(t("ob_next")) + '</button><button class="btn outl" id="obSkip">' + esc(t("ob_skip")) + "</button></div>";
    } else {
      h += "<h1>" + esc(t("tour_h")) + '</h1><p class="sub">' + esc(t("tour_sub")) + '</p><div class="tour">' +
        [["camera", "t1"], ["bell", "t2"], ["list", "t3"], ["sliders", "t4"]].map(function (x) {
          return '<div class="slide"><span class="icb">' + ic(x[0]) + "</span><div><h3>" + esc(t(x[1])) + "</h3><p>" + esc(t(x[1] + "d")) + "</p></div></div>";
        }).join("") + '</div><div class="actions"><button class="btn pri" id="obNext">' + ic("arrow") + esc(t("tour_go")) + "</button></div>";
    }
    root.innerHTML = h + "</div></div></div>";
    var nx = $("obNext");
    if (OB.step === 0) runChecks();
    else if (nx) nx.onclick = function () { if (OB.step === 3) { OB.step = -1; location.hash = "#/ruang"; } else { OB.step++; paintOb(); } };
    if ($("obSkip")) $("obSkip").onclick = function () { OB.step = -1; location.hash = "#/ruang"; };
    if ($("obLast")) $("obLast").onclick = function () { OB.step = -1; location.hash = "#/ruang"; };
    root.querySelectorAll("[data-src]").forEach(function (b) { b.onclick = function () { NZ.sel.src = b.dataset.src; NZ.saveSel(); paintOb(); }; });
    root.querySelectorAll("[data-per]").forEach(function (b) { b.onclick = function () { NZ.sel.per = b.dataset.per; NZ.saveSel(); paintOb(); }; });
  }
  async function runChecks() {
    function mark(i, state, text) {
      var li = $("ck" + i); if (!li) return false;
      li.className = state; li.querySelector(".st").innerHTML = ic(state === "ok" ? "check" : "alert");
      $("ckd" + i).textContent = text; return true;
    }
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    await wait(450);
    var cam = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    if (!mark(1, cam ? "ok" : "warn", t(cam ? "ck1ok" : "ck1w"))) return;
    await wait(450);
    var mdl = false;
    try { var r = await fetch("models/my_model.onnx", { method: "HEAD" }); mdl = r.ok; } catch (e) {}
    if (!mark(2, mdl ? "ok" : "warn", t(mdl ? "ck2ok" : "ck2w"))) return;
    await wait(300);
    var n = 0; try { n = await NZ.ev.load(); } catch (e) {}
    V.setBanner();
    if (!mark(3, NZ.ev.mode === "server" ? "ok" : "warn", NZ.ev.mode === "server" ? t("ck3ok", { n: n }) : t("ck3w"))) return;
    var nx = $("obNext"); if (!nx) return;
    nx.disabled = false; nx.onclick = function () { OB.step = 1; paintOb(); };
    obTimer = setTimeout(function () { if (OB.step === 0 && $("obNext")) { OB.step = 1; paintOb(); } }, 1600);
  }
  V.demo = {
    html: function () { return '<div id="obRoot"></div>'; },
    mount: function () { OB.step = -1; paintOb(); },
    unmount: function () { clearTimeout(obTimer); if (NZ.unmount3d) NZ.unmount3d(); if (NZ.unmountGame) NZ.unmountGame(); }
  };

  /* ---------- ruang kontrol ---------- */
  var keyH = null;
  function srcLabel() { return t("src_" + NZ.sel.src); }
  V.ruang = {
    html: function () {
      var E = NZ.engine;
      return '<div class="wrap page"><div class="rh"><div><h1>' + esc(t("rm_h")) + '</h1><small id="sub"></small></div>' +
        '<span id="pill" class="pill"><i></i><span id="pillText"></span></span><span class="sp"></span>' +
        '<div class="seg" role="group" aria-label="' + esc(t("ar_src")) + '">' + SRC.map(function (o) {
          return '<button type="button" data-src="' + o[0] + '" aria-pressed="' + (NZ.sel.src === o[0]) + '">' + ic(o[2]) + esc(t(o[1])) + "</button>";
        }).join("") + "</div></div>" +
        '<div class="mgrid"><section class="panel"><h6>' + esc(t("p_cam")) + '</h6><div class="cam"><video id="v" playsinline muted></video>' +
        '<canvas id="c" width="640" height="480"></canvas><div class="none" id="camNone" hidden></div><div class="tag"><span class="dot"></span><span id="tagTxt"></span></div><div class="tag r" id="hudR"></div></div>' +
        '<p id="status" style="font-size:13px;margin-top:10px;font-weight:600"></p><p id="hint" style="font-size:12.5px;color:var(--muted);margin-top:4px"></p>' +
        '<p style="font-size:12px;color:var(--muted);margin-top:8px" id="rnote"></p></section>' +
        '<aside class="panel"><h6>' + esc(t("p_alarm")) + '</h6><div class="lvl"><div class="n" id="lvN">0</div><div class="t"><b id="lvT"></b><span id="lvS"></span></div></div>' +
        '<div class="lamps"><div class="lamp" id="lmSp"><i></i>' + esc(t("lamp_sp")) + '</div><div class="lamp" id="lmSt"><i></i>' + esc(t("lamp_st")) +
        '</div><div class="lamp" id="lmBz"><i></i>' + esc(t("lamp_bz")) + '</div></div><div class="bl"><span>' + esc(t("p_buf")) + '</span><span id="bufT"></span></div>' +
        '<div class="bar"><i id="bufB"></i></div><div class="voice">' + ic("volume") + '<span id="vtext"></span></div>' +
        '<div class="card pres" style="margin-top:14px;padding:14px"><h6 style="margin-bottom:6px">' + esc(t("pres_h")) + '</h6><div class="keys"><kbd>S</kbd> ' + esc(t("k_s")) +
        '<br><kbd>U</kbd> ' + esc(t("k_u")) + '<br><kbd>R</kbd> ' + esc(t("k_r")) + "</div></div></aside></div>" +
        '<div class="toolbar"><button class="btn pri" id="bSiren"></button><button class="btn dark" id="bTest">' + ic("zap") + esc(t("b_test")) + " <kbd>U</kbd></button>" +
        '<button class="btn outl" id="bReset">' + ic("refresh") + esc(t("b_reset")) + " <kbd>R</kbd></button>" +
        '<button class="btn outl" id="bAdd">' + ic("plus") + esc(t("b_add")) + '</button><button class="btn outl" id="bCam">' + ic("camera") + esc(t("b_cam")) +
        '</button><button class="btn outl" id="bFlip" hidden>' + ic("flip") + esc(t("b_flip")) + '</button><button class="btn outl" id="bVid">' + ic("video") + esc(t("b_vid")) + '</button><input type="file" id="fVid" accept="video/*" hidden>' +
        '<span class="sp"></span><button class="chip" id="bFast" aria-pressed="false">' + ic("zap") + esc(t("b_fast")) + '</button><button class="chip" id="bSnd" aria-pressed="true"></button></div>' +
        '<div class="stats4"><div class="stat4"><small>' + esc(t("s_pel")) + '</small><b id="sV">0</b></div><div class="stat4"><small>' + esc(t("s_lvl")) + '</small><b id="sL">0</b></div>' +
        '<div class="stat4"><small>' + esc(t("s_plat")) + '</small><b class="plat" id="sP" style="font-size:19px;padding-top:4px">-</b></div><div class="stat4"><small>' + esc(t("s_sync")) + '</small><b id="sS" style="font-size:17px;padding-top:4px"></b></div></div>' +
        '<div class="panel"><div style="display:flex;align-items:center"><h6 style="margin:0">' + esc(t("rm_recent")) + '</h6><span class="sp"></span><a class="btn sm outl" href="#/log">' + esc(t("rm_all")) + '</a></div>' +
        '<div class="table-wrap"><table><thead><tr><th>' + esc(t("th_pic")) + "</th><th>" + esc(t("th_time")) + "</th><th>" + esc(t("th_id")) + "</th><th>" + esc(t("th_kind")) + "</th><th>" + esc(t("th_lvl")) + "</th><th>" + esc(t("th_plate")) +
        '</th></tr></thead><tbody id="recent"></tbody></table></div><div class="empty" id="rEmpty">' + esc(t("lg_empty")) + "</div></div></div>";
    },
    mount: async function () {
      var E = NZ.engine;
      function ui() {
        if (!$("bSiren")) return;
        var s = E.src, live = E.live();
        $("bAdd").hidden = s !== "sim"; $("bCam").hidden = s !== "webcam"; $("bFlip").hidden = s !== "webcam" || !E.stream; $("bVid").hidden = s !== "video";
        document.querySelectorAll(".rh [data-src]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.src === s); });
        $("sub").textContent = t("ar_demo") + " · " + srcLabel() + " · " + t("per_" + NZ.sel.per);
        $("tagTxt").textContent = s === "sim" ? "SIMULASI" : s === "webcam" ? "WEBCAM" : "VIDEO";
        $("bSiren").innerHTML = (E.siren ? ic("stop") + esc(t("b_stop")) : ic("play") + esc(t("b_siren"))) + " <kbd>S</kbd>";
        $("bSiren").className = "btn " + (E.siren ? "danger" : "pri");
        $("bFast").setAttribute("aria-pressed", E.fast); $("bFast").style.background = E.fast ? "var(--accent)" : ""; $("bFast").style.color = E.fast ? "var(--on-accent)" : "";
        $("bSnd").setAttribute("aria-pressed", E.sound); $("bSnd").innerHTML = ic(E.sound ? "volume" : "mute") + esc(t("b_snd"));
        var c = E.cfg();
        $("rnote").textContent = t("rm_note", { d: c.dwell, b: c.buffer }) + (E.fast ? " " + t("rm_fast_on") : "");
        /* layar kamera kosong: tampilkan ajakan membuka kamera / memilih video */
        var none = $("camNone"), key = s !== "sim" && !live ? s : "";
        if (none.dataset.k !== key) {
          none.dataset.k = key; none.hidden = !key;
          none.innerHTML = !key ? "" : "<div>" + '<span class="icb">' + ic(s === "webcam" ? "camera" : "video") + "</span><p>" + esc(t(s === "webcam" ? "cam_idle" : "vid_idle")) + "</p>" +
            '<button class="btn pri sm" id="nGo" type="button">' + ic(s === "webcam" ? "camera" : "video") + esc(t(s === "webcam" ? "b_cam" : "b_vid")) + "</button>" +
            (s === "webcam" ? "<small>" + esc(t("cam_note")) + "</small>" : "") + "</div>";
          if ($("nGo")) $("nGo").onclick = function () { if (E.src === "webcam") E.openCamera().then(ui); else $("fVid").click(); };
        }
        fill(); E.paint();
      }
      function fill() {
        var rows = NZ.ev.period(NZ.sel.per), pel = rows.filter(function (r) { return r.kelas === "pelanggaran"; });
        $("sV").textContent = pel.length;
        $("sL").textContent = rows.reduce(function (m, r) { return Math.max(m, parseInt(r.level, 10) || 0); }, 0);
        $("sP").textContent = pel[0] ? pel[0].plat : "-";
        var un = NZ.ev.unsynced();
        $("sS").textContent = NZ.ev.mode === "local" || NZ.auth.local ? t("sync_local") : un ? t("sync_pend", { n: un }) : t("sync_ok");
        $("recent").innerHTML = rows.slice(0, 5).map(function (r) { return rowHTML(r, false); }).join("");
        $("rEmpty").style.display = rows.length ? "none" : "block";
      }
      await NZ.ev.load(); V.setBanner();
      if (!$("bSiren")) return;
      E.onChange = ui;
      E.mount(); ui();
      ["loadeddata", "playing", "emptied"].forEach(function (n) { $("v").addEventListener(n, ui); });
      $("bSiren").onclick = function () { E.toggleSiren(); ui(); };
      $("bTest").onclick = function () { E.test(); };
      $("bReset").onclick = function () { E.reset(); ui(); };
      $("bAdd").onclick = function () { E.ensureAudio(); E.addPlate(); };
      $("bCam").onclick = function () { E.openCamera().then(ui); };
      $("bFlip").onclick = function () { E.flipCamera().then(ui); };
      $("bVid").onclick = function () { $("fVid").click(); };
      $("fVid").onchange = function () { E.chooseVideo(this.files[0]); setTimeout(ui, 400); };
      $("bFast").onclick = function () { E.toggleFast(); };
      $("bSnd").onclick = function () { E.toggleSound(); };
      document.querySelectorAll(".rh [data-src]").forEach(function (b) { b.onclick = function () { E.setSource(b.dataset.src); ui(); }; });
      keyH = function (ev) {
        var tg = ev.target && ev.target.tagName; if (tg === "INPUT" || tg === "TEXTAREA" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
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


  /* ---------- Simulink: chart Stateflow, scope, uji (port dari nearzero_alarm.slx) ---------- */
  var SX = [20, 225, 430, 635], SY = 70, SW = 150, SHH = 96;
  function sfSVG() {
    var s = "", i;
    s += '<circle class="def" cx="' + (SX[0] + 24) + '" cy="26" r="5"/><path d="M' + (SX[0] + 24) + " 31V" + (SY - 2) + '" stroke="var(--text)" stroke-width="1.5"/><path class="def" d="M' + (SX[0] + 24) + " " + SY + "l-4-8h8z\"/>";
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

  var SCOPE = ["#FFF1D0", "#FCD34D", "#F28C28", "#F87171"];
  V.simulink = {
    html: function () {
      var lv = [[0, "0"], [1, "1"], [2, "2"], [3, "3"]];
      var files = [["matlab/nearzero_alarm.slx", "nearzero_alarm.slx"], ["matlab/baca_level_api.m", "baca_level_api.m"], ["matlab/pantau_level_live.m", "pantau_level_live.m"], ["matlab/README.md", "README.md"]];
      var outs = [["oSp", "Lamp_speaker"], ["oSt", "Lamp_strobo"], ["oBz", "Lamp_buzzer"], ["oSs", "Tampil_status"]];
      var leg = [["sc_level", 0], ["sc_speaker", 1], ["sc_strobo", 2], ["sc_buzzer", 3]];
      return '<div class="wrap page"><div class="ph"><div><h1>' + esc(t("sim_h")) + "</h1><p>" + esc(t("sim_sub")) + "</p></div></div>" +
        '<div class="simg"><section class="panel"><div class="phd"><h6>' + esc(t("sim_chart")) + '</h6><span class="sp"></span><span class="badge">Ts = 0,1 s</span></div>' +
        '<div class="hscroll">' + sfSVG() + '</div><p class="mut">' + esc(t("sim_fired")) + ': <b id="sfFired">-</b></p>' +
        '<h6 class="h6b">' + esc(t("sim_root")) + '</h6><div class="hscroll">' + rootSVG() + "</div></section>" +
        '<aside class="panel"><h6>' + esc(t("sim_in")) + '</h6><div class="opt"><span class="lbl">' + esc(t("sim_src")) + "</span>" + seg("ssrc", [["manual", "sim_manual"], ["server", "sim_server"]], SIM.src) + "</div>" +
        '<div class="opt"><span class="lbl">Level</span>' + seg("slv", lv, SIM.level) + '<p class="srv" id="srvMsg"></p></div>' +
        '<div class="toolbar" style="margin:4px 0 16px"><button class="btn sm outl" id="sRun"></button><button class="btn sm outl" id="sReset">' + ic("refresh") + esc(t("sim_reset")) + "</button></div>" +
        "<h6>" + esc(t("sim_out")) + '</h6><div class="blk">' + outs.map(function (o) { return '<div><span class="lbl">' + o[1] + '</span><b id="' + o[0] + '">0</b></div>'; }).join("") + "</div>" +
        '<p class="mut" style="margin-top:10px">' + esc(t("sim_t")) + ': <b id="oT">0,0 s</b></p></aside></div>' +
        '<section class="panel mt16"><div class="phd"><h6>' + esc(t("sim_scope")) + '</h6><span class="mut">' + esc(t("sim_scope_s")) + '</span></div><canvas class="scope" id="scope" aria-label="Scope"></canvas>' +
        '<div class="scope-leg">' + leg.map(function (l) { return '<span><i style="background:' + SCOPE[l[1]] + '"></i>' + esc(t(l[0])) + "</span>"; }).join("") + "</div></section>" +
        '<section class="panel mt16"><div class="phd"><h6>' + esc(t("sim_tests")) + '</h6><span class="badge ok" id="tSum"></span><span class="sp"></span><button class="btn sm outl" id="tRun">' + ic("refresh") + esc(t("sim_rerun")) +
        '</button><button class="btn sm outl" id="tCsv">' + ic("download") + 'CSV</button></div><p class="mut" style="margin-bottom:8px">' + esc(t("sim_tests_s")) + "</p>" +
        '<div class="table-wrap"><table class="ttest"><thead><tr><th>' + esc(t("th_test")) + "</th><th>" + esc(t("th_input")) + "</th><th>" + esc(t("th_expect")) + "</th><th>" + esc(t("th_actual")) + "</th><th>" + esc(t("th_res")) + '</th></tr></thead><tbody id="tRows"></tbody></table></div></section>' +
        '<div class="grid2"><section class="panel"><h6>' + esc(t("sim_files")) + '</h6><p class="mut">' + esc(t("sim_files_s")) + '</p><div class="dl">' +
        files.map(function (f) { return '<a class="btn sm outl" href="' + f[0] + '" download>' + ic("file") + esc(f[1]) + "</a>"; }).join("") + "</div></section>" +
        '<section class="panel"><h6>' + esc(t("sim_why")) + '</h6><p class="mut">' + esc(t("sim_why_p")) + "</p></section></div></div>";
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
        var lanes = [["Level", "level", 3, SCOPE[0]], ["speaker", "speaker", 1, SCOPE[1]], ["strobo", "lamp_strobo", 1, SCOPE[2]], ["buzzer", "buzzer_on", 1, SCOPE[3]]];
        var L = 74, AX = 20, lh = (h - AX) / 4, n = 100, dx = (w - L - 10) / (n - 1);
        g.font = "11px ui-monospace,Menlo,Consolas,monospace";
        lanes.forEach(function (ln, k) {
          var top = k * lh + 8, bot = (k + 1) * lh - 8;
          g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 1;
          g.beginPath(); g.moveTo(L, bot + .5); g.lineTo(w - 10, bot + .5); g.moveTo(L, top + .5); g.lineTo(w - 10, top + .5); g.stroke();
          g.fillStyle = "rgba(255,241,208,.75)"; g.fillText(ln[0], 10, top + (bot - top) / 2 + 4);
          g.fillStyle = "rgba(255,241,208,.4)"; g.fillText(String(ln[2]), L - 14, top + 9); g.fillText("0", L - 14, bot);
          g.strokeStyle = ln[3]; g.lineWidth = 2; g.beginPath();
          var start = n - SIM.hist.length;
          SIM.hist.forEach(function (o, i) {
            var x = L + (start + i) * dx, y = bot - (Number(o[ln[1]]) || 0) / ln[2] * (bot - top);
            if (i === 0) g.moveTo(x, y); else { g.lineTo(x, g._py); g.lineTo(x, y); }
            g._py = y;
          });
          g.stroke();
        });
        g.fillStyle = "rgba(255,241,208,.45)";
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
          return '<tr><td class="tn"><b>' + r.id + "</b> " + esc(r.name) + '</td><td class="t" data-l="' + esc(t("th_input")) + '">' + esc(r.input) + '</td><td class="t" data-l="' + esc(t("th_expect")) + '">' + esc(r.expect) + '</td><td class="t" data-l="' + esc(t("th_actual")) + '">' + esc(r.actual) + '</td><td><span class="badge ' + (r.pass ? "ok" : "bad") + '">' + esc(t(r.pass ? "t_pass" : "t_fail")) + "</span></td></tr>";
        }).join("");
        $("tSum").textContent = t("sim_pass", { p: p, n: rows.length }); $("tSum").className = "badge " + (p === rows.length ? "ok" : "bad");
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

  /* ---------- log & bukti ---------- */
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  V.log = {
    html: function () {
      return '<div class="wrap page"><div class="ph"><div><h1>' + esc(t("lg2_h")) + "</h1><p>" + esc(t("lg2_sub")) + '</p></div><span class="sp"></span>' +
        seg("per", PER, NZ.sel.per) + '<button class="btn outl sm" id="csv">' + ic("download") + esc(t("lg_csv")) + '</button><button class="btn danger sm" id="clr">' + ic("trash") + esc(t("lg_clear")) + "</button></div>" +
        '<div class="c28" style="margin-top:16px"><div class="table-wrap"><table><thead><tr><th>' + esc(t("th_pic")) + "</th><th>" + esc(t("th_time")) + "</th><th>" + esc(t("th_id")) + "</th><th>" +
        esc(t("th_kind")) + "</th><th>" + esc(t("th_lvl")) + "</th><th>" + esc(t("th_plate")) + "</th><th>" + esc(t("th_sync")) + '</th></tr></thead><tbody id="rows"></tbody></table></div>' +
        '<div class="empty" id="empty">' + esc(t("lg_empty")) + '</div><p style="font-size:12px;color:var(--muted);margin-top:8px">' + esc(t("lg_note")) + "</p></div></div>";
    },
    mount: async function () {
      function paint() {
        var rows = NZ.ev.period(NZ.sel.per);
        $("rows").innerHTML = rows.map(function (r) { return rowHTML(r, true); }).join("");
        $("empty").style.display = rows.length ? "none" : "block";
        document.querySelectorAll(".ph [data-per]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.per === NZ.sel.per); });
      }
      await NZ.ev.load(); V.setBanner(); paint();
      document.querySelectorAll(".ph [data-per]").forEach(function (b) { b.onclick = function () { NZ.sel.per = b.dataset.per; NZ.saveSel(); paint(); }; });
      $("csv").onclick = function () {
        var rows = NZ.ev.period(NZ.sel.per);
        var out = ["waktu,track_id,jenis,level,plat"].concat(rows.map(function (r) {
          return [r.waktu, r.track_id, r.kelas, r.level, r.plat].map(csvCell).join(",");
        })).join("\r\n");
        var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + out], { type: "text/csv;charset=utf-8" }));
        a.download = "nearzero-log.csv"; document.body.appendChild(a); a.click(); a.remove();
      };
      $("clr").onclick = async function () {
        if (!confirm(t("lg_confirm"))) return;
        try { await NZ.ev.clear(); NZ.toast(t("lg_cleared")); paint(); } catch (e) { NZ.toast("Gagal: " + e.message); }
      };
    }
  };
})();
