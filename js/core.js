/* Inti: penyimpanan aman, tema, bahasa, login, API, penyimpanan catatan. */
(function () {
  var NZ = window.NZ;

  /* ---------- penyimpanan yang tidak error bila diblokir ---------- */
  var mem = {};
  function mk(store) {
    return {
      get: function (k, d) { try { var v = store.getItem(k); return v === null ? d : v; } catch (e) { return k in mem ? mem[k] : d; } },
      set: function (k, v) { try { store.setItem(k, v); } catch (e) { mem[k] = v; } },
      del: function (k) { try { store.removeItem(k); } catch (e) { delete mem[k]; } }
    };
  }
  NZ.ls = mk(window.localStorage || { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} });
  NZ.ss = mk(window.sessionStorage || { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} });

  /* ---------- util ---------- */
  NZ.$ = function (id) { return document.getElementById(id); };
  NZ.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  };
  NZ.ic = function (n, extra) { return '<svg class="ic ' + (extra || "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  NZ.toast = function (msg) {
    var el = NZ.$("toast"); el.textContent = msg; el.classList.add("on");
    clearTimeout(NZ._tt); NZ._tt = setTimeout(function () { el.classList.remove("on"); }, 3200);
  };
  NZ.isTouch = !!(window.matchMedia && matchMedia("(hover: none)").matches);
  NZ.fmtDate = function (iso) {
    var d = new Date(iso); if (isNaN(d)) return "-";
    var p = function (n) { return String(n).padStart(2, "0"); };
    return p(d.getDate()) + "/" + p(d.getMonth() + 1) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  };
  NZ.fmtTime = function (iso) {
    var d = new Date(iso); if (isNaN(d)) return "-";
    var p = function (n) { return String(n).padStart(2, "0"); };
    return p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  };
  NZ.loadScript = function (src) {
    NZ._scripts = NZ._scripts || {};
    if (NZ._scripts[src]) return NZ._scripts[src];
    NZ._scripts[src] = new Promise(function (ok, bad) {
      var s = document.createElement("script"); s.src = src; s.onload = ok;
      s.onerror = function () { delete NZ._scripts[src]; bad(new Error("gagal memuat " + src)); };
      document.head.appendChild(s);
    });
    return NZ._scripts[src];
  };

  /* ---------- tema & bahasa ---------- */
  NZ.theme = function () { return document.documentElement.getAttribute("data-theme") || "light"; };
  NZ.setTheme = function (t) {
    document.documentElement.setAttribute("data-theme", t);
    NZ.ls.set("nz_theme", t);
    [].forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (m) { m.setAttribute("content", t === "dark" ? "#0E1012" : "#EFECE4"); });
  };
  NZ.lang = NZ.ls.get("nz_lang", "id") === "en" ? "en" : "id";
  NZ.setLang = function (l) { NZ.lang = l; NZ.ls.set("nz_lang", l); document.documentElement.lang = l; };
  document.documentElement.lang = NZ.lang;

  /* ---------- login ---------- */
  NZ.auth = (function () {
    var raw = NZ.ss.get("nz_auth", ""), o = null;
    try { o = raw ? JSON.parse(raw) : null; } catch (e) { o = null; }
    if (o && o.exp && o.exp < Date.now()) o = null;
    return { user: o && o.user || null, token: o && o.token || null, local: !!(o && o.local), exp: o && o.exp || 0 };
  })();
  NZ.loggedIn = function () { return !!NZ.auth.user; };
  NZ.saveAuth = function () { NZ.ss.set("nz_auth", JSON.stringify(NZ.auth)); };

  /* hasil: {ok:true} | {ok:false, error:"salah"|"server"} */
  NZ.login = async function (u, p) {
    var res;
    try {
      res = await fetch("api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ u: u, p: p }) });
    } catch (e) { res = null; }
    if (res && res.ok) {
      var j = await res.json();
      NZ.auth = { user: j.user, token: j.token, local: false, exp: j.exp }; NZ.saveAuth(); NZ.sessionStart = Date.now(); NZ.ss.set("nz_start", String(NZ.sessionStart)); return { ok: true };
    }
    if (res && res.status === 401) return { ok: false, error: "salah" };
    if (res && res.status === 500) return { ok: false, error: "server" };
    /* tidak ada server (mis. dibuka lokal): pakai pemeriksaan di browser, mode lokal */
    if (u === "Demo" && p === "Testing1") {
      NZ.auth = { user: "Demo", token: null, local: true, exp: Date.now() + 12 * 3600e3 }; NZ.saveAuth(); NZ.sessionStart = Date.now(); NZ.ss.set("nz_start", String(NZ.sessionStart)); return { ok: true };
    }
    return { ok: false, error: "salah" };
  };
  NZ.logout = function () { NZ.auth = { user: null, token: null, local: false, exp: 0 }; NZ.ss.del("nz_auth"); NZ.ev.list = []; };

  /* ---------- API ---------- */
  NZ.api = async function (path, opt) {
    opt = opt || {}; opt.headers = Object.assign({ "content-type": "application/json" }, opt.headers || {});
    if (NZ.auth.token) opt.headers.authorization = "Bearer " + NZ.auth.token;
    var res = await fetch(path, opt);
    if (res.status === 401 && !NZ.auth.local) { NZ.logout(); location.hash = "#/login"; throw new Error("sesi habis"); }
    return res;
  };

  /* ---------- catatan kejadian ---------- */
  var LOCAL_KEY = "nz_local_events", QUEUE_KEY = "nz_queue";
  function readJSON(k) { try { var v = JSON.parse(NZ.ls.get(k, "[]")); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function writeJSON(k, arr) {
    try { NZ.ls.set(k, JSON.stringify(arr)); }
    catch (e) { arr.forEach(function (r, i) { if (i > 8) r.foto = null; }); NZ.ls.set(k, JSON.stringify(arr.slice(0, 40))); }
  }
  NZ.sessionStart = parseInt(NZ.ss.get("nz_start", ""), 10) || (function () { var n = Date.now(); NZ.ss.set("nz_start", String(n)); return n; })();
  NZ.ev = {
    list: [],      /* terbaru dulu */
    pending: [],   /* menunggu dikirim ke server */
    mode: "server",
    load: async function () {
      if (NZ.auth.local || !NZ.auth.token) {
        NZ.ev.mode = "local"; NZ.ev.list = readJSON(LOCAL_KEY); NZ.ev.pending = []; return NZ.ev.list.length;
      }
      try {
        var res = await NZ.api("api/log?limit=200");
        if (!res.ok) throw new Error("http " + res.status);
        var rows = await res.json();
        NZ.ev.mode = "server";
        NZ.ev.pending = readJSON(QUEUE_KEY);
        NZ.ev.list = NZ.ev.pending.concat(Array.isArray(rows) ? rows : []);
        return NZ.ev.list.length;
      } catch (e) {
        NZ.ev.mode = "local"; NZ.ev.pending = readJSON(QUEUE_KEY);
        NZ.ev.list = NZ.ev.pending.concat(readJSON(LOCAL_KEY)); return NZ.ev.list.length;
      }
    },
    add: async function (e) {
      e.waktu = e.waktu || new Date().toISOString();
      if (NZ.ev.mode === "local" || NZ.auth.local || !NZ.auth.token) {
        e.synced = false; e.local = true; NZ.ev.list.unshift(e);
        writeJSON(LOCAL_KEY, NZ.ev.list.filter(function (r) { return r.local; }).slice(0, 60)); return;
      }
      try {
        var res = await NZ.api("api/log", { method: "POST", body: JSON.stringify(e) });
        if (!res.ok) throw new Error("http " + res.status);
        e.synced = true; NZ.ev.list.unshift(e);
      } catch (err) {
        e.synced = false; NZ.ev.pending.unshift(e); NZ.ev.list.unshift(e); writeJSON(QUEUE_KEY, NZ.ev.pending.slice(0, 40));
      }
    },
    flush: async function () {
      if (!NZ.ev.pending.length || NZ.auth.local || !NZ.auth.token) return;
      var rest = [];
      for (var i = NZ.ev.pending.length - 1; i >= 0; i--) {
        var e = NZ.ev.pending[i];
        try {
          var res = await NZ.api("api/log", { method: "POST", body: JSON.stringify(e) });
          if (res.ok) e.synced = true; else rest.unshift(e);
        } catch (err) { rest.unshift(e); }
      }
      NZ.ev.pending = rest; writeJSON(QUEUE_KEY, rest);
    },
    clear: async function () {
      if (NZ.ev.mode === "server" && !NZ.auth.local) { await NZ.api("api/log", { method: "DELETE" }); }
      NZ.ev.list = []; NZ.ev.pending = []; NZ.ls.del(LOCAL_KEY); NZ.ls.del(QUEUE_KEY);
    },
    period: function (p) {
      var now = Date.now(), from = 0;
      if (p === "sesi") from = NZ.sessionStart;
      else if (p === "jam") from = now - 3600e3;
      else { var d = new Date(); d.setHours(0, 0, 0, 0); from = d.getTime(); }
      return NZ.ev.list.filter(function (r) { return new Date(r.waktu).getTime() >= from; });
    },
    /* level tertinggi dalam N detik terakhir dari catatan di memori (dipakai halaman Simulink mode lokal) */
    maxLevel: function (sec) {
      var from = Date.now() - sec * 1000, lv = 0, n = 0;
      NZ.ev.list.forEach(function (r) { if (new Date(r.waktu).getTime() >= from) { n++; lv = Math.max(lv, parseInt(r.level, 10) || 0); } });
      return { level: lv, events: n };
    },
    unsynced: function () { return NZ.ev.list.filter(function (r) { return r.synced === false && !r.local; }).length; }
  };

  /* ---------- jadwal demo (pemesanan) ---------- */
  var BK_KEY = "nz_bookings";
  NZ.book = {
    list: [], mode: "server",
    load: async function () {
      var loc = readJSON(BK_KEY);
      if (NZ.auth.local || !NZ.auth.token) { NZ.book.mode = "local"; NZ.book.list = loc; return loc.length; }
      try {
        var res = await NZ.api("api/booking"); if (!res.ok) throw new Error("http " + res.status);
        var rows = await res.json(); NZ.book.mode = "server"; NZ.book.list = Array.isArray(rows) ? rows : []; return NZ.book.list.length;
      } catch (e) { NZ.book.mode = "local"; NZ.book.list = loc; return loc.length; }
    },
    add: async function (b) {
      if (NZ.book.mode === "server" && !NZ.auth.local && NZ.auth.token) {
        try {
          var res = await NZ.api("api/booking", { method: "POST", body: JSON.stringify(b) });
          if (res.ok) { b.synced = true; NZ.book.list.unshift(b); return "server"; }
        } catch (e) {}
      }
      b.local = true; NZ.book.list.unshift(b);
      writeJSON(BK_KEY, NZ.book.list.filter(function (r) { return r.local; }).slice(0, 20)); return "local";
    }
  };
  setInterval(function () { NZ.ev.flush(); }, 10000);

  /* pilihan layar penyiapan */
  NZ.sel = (function () {
    var o = {}; try { o = JSON.parse(NZ.ls.get("nz_sel", "{}")) || {}; } catch (e) {}
    return { src: ["webcam", "video", "sim"].indexOf(o.src) >= 0 ? o.src : "sim", per: ["sesi", "jam", "hari"].indexOf(o.per) >= 0 ? o.per : "sesi" };
  })();
  NZ.saveSel = function () { NZ.ls.set("nz_sel", JSON.stringify(NZ.sel)); };
})();
