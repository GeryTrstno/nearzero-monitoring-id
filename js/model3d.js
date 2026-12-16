/* Model 3D NEARZERO (three.js dari vendor/three-0.160.0 lewat importmap) untuk halaman Demo. Dimuat saat dibutuhkan. */
(function () {
  var NZ = window.NZ;
  function T(k) { return NZ.t(k); }
  NZ.mount3d = async function () {
    if (!document.getElementById("nz3d-stage")) return;
    var stageEl = document.getElementById("nz3d-stage");
    stageEl.classList.add("loading");
    try {
      var THREE = await import("three");
      var mod = await import("three/addons/controls/OrbitControls.js");
      var OrbitControls = mod.OrbitControls;
      if (!document.getElementById("nz3d-stage")) return; // halaman sudah berganti
      var old = NZ.m3d; if (old) old.stop();


const stage = document.getElementById("nz3d-stage");
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe9f7);
scene.fog = new THREE.Fog(0xdbe9f7, 30, 70);
const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 1.5; controls.maxDistance = 40;

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a60, 0.9));
const sun = new THREE.DirectionalLight(0xfff0d0, 1.6);
sun.position.set(10, 16, 6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
scene.add(sun);

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.1, ...o });
const mat = { white: M(0xf4f4f2), grey: M(0x9aa0a6, { metalness: 0.5, roughness: 0.4 }), dark: M(0x1c1c1e), black: M(0x050505, { roughness: 0.2 }),
  orange: M(0xF28C28), cream: M(0xFFF1D0), cocoa: M(0x4A3028), red: M(0xd62828), asphalt: M(0x4b4b4f), ground: M(0x7d9a5a, { roughness: 1 }),
  gravel: M(0x8a8478, { roughness: 1 }), wood: M(0x5a3d2b), steel: M(0xb8bcc2, { metalness: 0.8, roughness: 0.35 }), blue: M(0x1e4fa8),
  glass: M(0x2a3b66, { metalness: 0.6, roughness: 0.15 }), lens: M(0x0a1230, { metalness: 0.9, roughness: 0.05 }) };
const add = (g, m, x, y, z, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (parent || scene).add(o); return o; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 32) => new THREE.CylinderGeometry(rt, rb, h, s);

/* ---------- lingkungan: jalan (sumbu X), rel (sumbu Z) ---------- */
add(box(80, 0.1, 80), mat.ground, 0, -0.06, 0);
add(box(80, 0.12, 6), mat.asphalt, 0, 0, 0);
for (let i = -18; i <= 18; i++) if (Math.abs(i * 2) > 4.5) add(box(1, 0.02, 0.12), mat.cream, i * 2, 0.07, 0);
add(box(4.5, 0.14, 80), mat.gravel, 0, 0.0, 0);            // balas rel
for (let z = -38; z <= 38; z += 0.9) add(box(3, 0.1, 0.35), mat.wood, 0, 0.12, z);
for (const x of [-0.72, 0.72]) add(box(0.12, 0.14, 80), mat.steel, x, 0.24, 0);

/* ---------- palang pintu & rambu silang (konteks perlintasan) ---------- */
function palang(x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
  add(box(0.5, 1.1, 0.5), mat.dark, 0, 0.55, 0, g);
  const arm = new THREE.Group(); arm.position.set(0, 1.1, 0); g.add(arm);
  for (let i = 0; i < 10; i++) add(box(0.7, 0.14, 0.1), i % 2 ? mat.white : mat.red, 0.35 + i * 0.7, 0, 0, arm);
  add(box(0.18, 0.3, 0.18), mat.red, 7.3, 0, 0, arm);
  return g;
}
palang(-3.6, 3.6, Math.PI / 2 * 0 + Math.PI * 0.5 * 0 + 0);        // sisi lain
{ const p = palang(3.6, -3.6, Math.PI); }
function rambuX(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  add(cyl(0.05, 0.05, 3), mat.grey, 0, 1.5, 0, g);
  for (const s of [1, -1]) { const b = add(box(1.5, 0.22, 0.04), mat.orange, 0, 3.0, 0, g); b.rotation.z = s * 0.6; }
  return g;
}
rambuX(-3.2, -3.2, 0.8); rambuX(3.2, 3.2, Math.PI + 0.8);

/* ---------- UNIT NEARZERO ---------- */
const UX = 4.2, UZ = 4.2;                                    // posisi tiang
const unit = new THREE.Group(); unit.position.set(UX, 0, UZ);
unit.rotation.y = Math.atan2(-UX, -UZ);                      // +Z lokal menghadap pusat perlintasan
scene.add(unit);
add(cyl(0.55, 0.7, 0.35), mat.grey, 0, 0.18, 0, unit);       // pondasi
add(cyl(0.11, 0.14, 5.2), mat.white, 0, 2.95, 0, unit);       // tiang
for (const y of [1.2, 2.4]) add(cyl(0.16, 0.16, 0.05), mat.grey, 0, y, 0, unit);
// boks elektronik (edge AI + baterai)
add(box(0.7, 0.9, 0.34), mat.dark, 0, 1.75, 0.3, unit);
add(box(0.64, 0.84, 0.02), mat.white, 0, 1.75, 0.48, unit);
add(box(0.18, 0.08, 0.02), mat.orange, 0, 2.05, 0.5, unit);
// panel surya
const solar = new THREE.Group(); solar.position.set(0, 5.75, -0.25); solar.rotation.x = -0.45; unit.add(solar);
add(box(1.9, 0.06, 1.2), mat.grey, 0, 0, 0, solar);
add(box(1.82, 0.02, 1.12), mat.blue, 0, 0.04, 0, solar);
for (let i = 1; i < 6; i++) add(box(0.01, 0.025, 1.12), mat.steel, -0.91 + i * 0.303, 0.05, 0, solar);
for (let j = 1; j < 4; j++) add(box(1.82, 0.025, 0.01), mat.steel, 0, 0.05, -0.56 + j * 0.28, solar);
// lengan + kamera bullet (menghadap +Z lokal, miring ke bawah)
add(box(0.12, 0.12, 0.7), mat.white, 0, 5.2, 0.35, unit);
const cam = new THREE.Group(); cam.position.set(0, 5.28, 0.85); cam.rotation.x = 0.32; cam.scale.setScalar(1.6); unit.add(cam);
add(box(0.34, 0.3, 0.95), mat.white, 0, 0, 0, cam);
add(box(0.36, 0.05, 1.05), mat.white, 0, 0.17, 0.04, cam);                 // pelindung hujan
add(box(0.28, 0.24, 0.02), mat.black, 0, 0, 0.485, cam);
add(cyl(0.085, 0.085, 0.04, 28), mat.lens, 0, 0, 0.5, cam).rotation.x = Math.PI / 2;
add(cyl(0.11, 0.11, 0.02, 28), mat.grey, 0, 0, 0.49, cam).rotation.x = Math.PI / 2;
for (const a of [0, 1, 2, 3, 4, 5]) add(cyl(0.012, 0.012, 0.02, 8), mat.red, 0.15 * Math.cos(a * 1.047) , 0.1 * Math.sin(a * 1.047), 0.495, cam).rotation.x = Math.PI / 2;
// speaker horn + strobo (peringatan lapis 1)
const horn = new THREE.Group(); horn.position.set(0, 4.35, 0.2); horn.rotation.x = Math.PI / 2 - 0.15; unit.add(horn);
add(cyl(0.28, 0.07, 0.38, 32), mat.grey, 0, 0.19, 0, horn);
add(cyl(0.07, 0.07, 0.22, 16), mat.dark, 0, -0.1, 0, horn);
add(cyl(0.2, 0.2, 0.1, 24), mat.white, 0, 3.7, 0.15, unit).position.set(0.0, 3.55, 0.17);
const strobe = add(new THREE.SphereGeometry(0.17, 24, 16), M(0xff7a00, { emissive: 0xff5500, emissiveIntensity: 1.2 }), 0, 3.8, 0.17, unit);
add(cyl(0.2, 0.2, 0.08, 24), mat.dark, 0, 3.62, 0.17, unit);
const strobeLight = new THREE.PointLight(0xff7a00, 0, 6); strobeLight.position.set(0, 3.8, 0.4); unit.add(strobeLight);
// pelat nama kecil
add(box(0.36, 0.14, 0.01), mat.orange, 0, 1.2, 0.2, unit).position.set(0, 1.2, 0.2);

/* ---------- label 3D ---------- */
function label(text, x, y, z, parent) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 96; const g = c.getContext("2d");
  g.fillStyle = "#4A3028"; g.beginPath(); g.roundRect(4, 4, 504, 88, 40); g.fill(); g.fillStyle = "#FFF1D0";
  g.font = "600 40px Poppins, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 50);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, fog: false }));
  s.scale.set(1.25, 0.235, 1); s.position.set(x, y, z); s.renderOrder = 10; (parent || scene).add(s); return s;
}
label(T("m3l1"), -1.4, 5.55, 1.1, unit); label(T("m3l2"), 0.9, 4.45, 0.9, unit); label(T("m3l3"), -1.0, 3.8, 0.6, unit);
label(T("m3l4"), 1.7, 6.3, -0.2, unit); label(T("m3l5"), 1.25, 1.75, 0.5, unit);

/* ---------- zona deteksi + kerucut pandang ---------- */
const zone = new THREE.Group(); scene.add(zone);
const zm = new THREE.Mesh(box(5.2, 0.05, 6), new THREE.MeshBasicMaterial({ color: 0xF28C28, transparent: true, opacity: 0.35 })); zm.position.set(0, 0.32, 0); zone.add(zm);
const zl = new THREE.LineSegments(new THREE.EdgesGeometry(box(5.2, 0.05, 6)), new THREE.LineBasicMaterial({ color: 0xF28C28 })); zl.position.copy(zm.position); zone.add(zl);
label(T("m3l6"), 0, 1.0, 0, zone);
const fov = new THREE.Group(); scene.add(fov);
{
  const camPos = new THREE.Vector3(); cam.getWorldPosition(camPos); const cp = camPos.clone();
  const pts = [[-2.9, 0, -3.2], [2.9, 0, -3.2], [2.9, 0, 3.2], [-2.9, 0, 3.2]].map(a => new THREE.Vector3(...a));
  const v = []; for (const p of pts) v.push(cp.x, cp.y, cp.z, p.x, 0.3, p.z);
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  fov.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xF28C28, transparent: true, opacity: 0.7 })));
}

/* ---------- kendaraan (motor & mobil sederhana) ---------- */
function motor() {
  const g = new THREE.Group();
  for (const x of [-0.5, 0.5]) add(cyl(0.3, 0.3, 0.12, 20), mat.dark, x, 0.3, 0, g).rotation.x = Math.PI / 2;
  add(box(1.1, 0.25, 0.3), mat.red, 0, 0.55, 0, g); add(box(0.35, 0.5, 0.3), mat.cocoa, -0.05, 0.9, 0, g);
  add(new THREE.SphereGeometry(0.16, 16, 12), M(0xffcc99), -0.05, 1.28, 0, g);
  add(box(0.12, 0.08, 0.24), mat.white, -0.62, 0.62, 0, g);                 // pelat (kertas)
  return g;
}
function mobil() {
  const g = new THREE.Group();
  add(box(2.2, 0.55, 1.0), M(0x2a6f97), 0, 0.55, 0, g); add(box(1.2, 0.45, 0.9), mat.glass, -0.1, 1.02, 0, g);
  for (const x of [-0.7, 0.7]) for (const z of [-0.5, 0.5]) add(cyl(0.28, 0.28, 0.16, 20), mat.dark, x, 0.28, z, g).rotation.x = Math.PI / 2;
  add(box(0.05, 0.14, 0.38), mat.white, -1.12, 0.5, 0, g);
  return g;
}
const mt = motor(); scene.add(mt); const mb = mobil(); scene.add(mb);
mt.position.set(-14, 0.06, 1.1); mb.position.set(14, 0.06, -1.1); mb.rotation.y = Math.PI;
const animBox = document.getElementById("nz3d-anim");
let tClock = 0;

/* ---------- sudut pandang ---------- */
const headWorld = new THREE.Vector3(); cam.getWorldPosition(headWorld);
const dirFront = new THREE.Vector3(0, 0, 1).applyQuaternion(unit.quaternion);        // arah lensa
const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dirFront).normalize(); // sisi kiri dari depan
function pose(az, el, dist, target) {                                                // az: derajat dari arah depan lensa
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  const d = dirFront.clone().multiplyScalar(Math.cos(a)).addScaledVector(right, Math.sin(a)).normalize();
  const t = target.clone();
  return { pos: new THREE.Vector3(t.x + d.x * dist * Math.cos(e), t.y + dist * Math.sin(e), t.z + d.z * dist * Math.cos(e)), target: t };
}
const unitMid = new THREE.Vector3(UX, 3.3, UZ);
const views = {
  depan:    pose(0,   8, 11, unitMid),
  kanan:    pose(-90, 8, 12, unitMid),
  kiri:     pose(90,  8, 12, unitMid),
  belakang: pose(180, 8, 12, unitMid),
  miring:   pose(-40, 22, 13, unitMid),
  atas:     { pos: new THREE.Vector3(UX + 0.01, 15, UZ + 0.01), target: new THREE.Vector3(UX * 0.4, 0, UZ * 0.4) },
  lintasan: { pos: new THREE.Vector3(13, 9, 17), target: new THREE.Vector3(0, 0.5, 0) }
};
let tween = null;
function go(name, instant) {
  const v = views[name]; if (!v) return;
  document.getElementById("nz3d-tag").textContent = (document.querySelector('.nz3d-bar button[data-v="'+name+'"]')||{}).textContent || name;
  document.querySelectorAll(".nz3d-bar button[data-v]").forEach(b => b.classList.toggle("on", b.dataset.v === name));
  if (instant) { camera.position.copy(v.pos); controls.target.copy(v.target); return; }
  tween = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), v };
}
document.querySelectorAll(".nz3d-bar button[data-v]").forEach(b => b.addEventListener("click", () => go(b.dataset.v)));
document.getElementById("nz3d-zone").onchange = e => zone.visible = e.target.checked;
document.getElementById("nz3d-fov").onchange = e => fov.visible = e.target.checked;
document.getElementById("nz3d-lbl").onchange = e => scene.traverse(o => { if (o.isSprite) o.visible = e.target.checked; });
document.getElementById("nz3d-spin").onchange = e => controls.autoRotate = e.target.checked;
controls.autoRotateSpeed = 2.2; controls.enableZoom = false; controls.autoRotate = true; document.getElementById("nz3d-spin").checked = true;
renderer.domElement.addEventListener("pointerdown", () => { controls.enableZoom = true; controls.autoRotate = false; document.getElementById("nz3d-spin").checked = false; });
stage.addEventListener("pointerleave", () => { controls.enableZoom = false; });
renderer.domElement.addEventListener("dblclick", () => go("miring"));
renderer.domElement.addEventListener("pointerdown", () => { tween = null; });
go("miring", true);

function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
const ro = new ResizeObserver(resize); ro.observe(stage); resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05); tClock += dt;
  if (tween) { tween.t = Math.min(1, tween.t + dt / 0.9); const k = 1 - Math.pow(1 - tween.t, 3);
    camera.position.lerpVectors(tween.p0, tween.v.pos, k); controls.target.lerpVectors(tween.t0, tween.v.target, k); if (tween.t >= 1) tween = null; }
  if (animBox.checked) {
    const p = (tClock * 0.07) % 1; mt.position.x = -14 + p * 28; mb.position.x = 14 - ((p + 0.5) % 1) * 28;
  }
  const on = Math.sin(tClock * 9) > 0; strobe.material.emissiveIntensity = on ? 2.2 : 0.15; strobeLight.intensity = on ? 3 : 0;
  controls.update(); renderer.render(scene, camera);
});
NZ.m3d = { go: go, stop: function () { renderer.setAnimationLoop(null); ro.disconnect(); controls.dispose(); renderer.dispose(); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement); NZ.m3d = null; } };

      stageEl.classList.remove("loading");
    } catch (e) {
      console.error("NZ3D", e); stageEl.classList.remove("loading"); stageEl.innerHTML = '<div class="nz3d-err">' + T("m3_err") + "</div>";
    }
  };
  NZ.unmount3d = function () { if (NZ.m3d) NZ.m3d.stop(); };
})();
