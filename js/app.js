/* Router berbasis hash + penjaga login. */
(function () {
  var NZ = window.NZ, V = NZ.views, cur = null;
  var ROUTES = {
    "/": { v: "landing", auth: false, title: "nav_home" },
    "/login": { v: "login", auth: false, title: "nav_login" },
    "/demo": { v: "demo", auth: false, title: "nav_demo" },
    "/simulink": { v: "simulink", auth: false, title: "nav_sim" },
    "/dashboard": { v: "dashboard", auth: true, title: "nav_dash" },
    "/tentang": { v: "tentang", auth: true, title: "nav_about" },
    "/ruang": { v: "ruang", auth: true, title: "nav_room" },
    "/log": { v: "log", auth: true, title: "nav_log" }
  };
  var ALIAS = { "/penyiapan": "/demo", "/game": "/demo" };

  NZ.render = function () {
    var path = (location.hash || "#/").slice(1).split("?")[0] || "/";
    if (ALIAS[path]) { location.replace("#" + ALIAS[path]); return; }
    if (!ROUTES[path]) path = "/";
    var r = ROUTES[path];
    if (r.auth && !NZ.loggedIn()) { NZ.after = path; NZ.toast(NZ.t("need_login")); location.replace("#/login"); return; }
    if (path === "/login" && NZ.loggedIn()) { location.replace("#/dashboard"); return; }
    if (cur && cur.unmount) { try { cur.unmount(); } catch (e) { console.error(e); } }
    cur = V[r.v];
    NZ.$("view").innerHTML = cur.html();
    V.refreshChrome(path);
    document.title = NZ.t(r.title) + " · NearZeroMonitoring";
    window.scrollTo(0, 0);
    if (cur.mount) { try { var p = cur.mount(); if (p && p.catch) p.catch(function (e) { console.error(e); }); } catch (e) { console.error(e); } }
  };
  window.addEventListener("hashchange", NZ.render);
  NZ.render();
})();
