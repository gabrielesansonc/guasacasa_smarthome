import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createHouse, sizes } from "./house.js";
const $ = (q) => document.querySelector(q);
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 150);
const model = createHouse(),
  controls = new OrbitControls(camera, renderer.domElement);
controls.maxPolarAngle = 1.49;
controls.minZoom = 0.35;
controls.maxZoom = 18;
controls.enableDamping = true;
controls.dampingFactor = 0.14;
scene.add(
  model.ground,
  model.upper,
  new T.HemisphereLight(0xfffaf0, 0xffeada, 1.88),
);
let sun = new T.DirectionalLight(0xfff4df, 2.12);
sun.position.set(-6, 14, -7);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -13,
  right: 13,
  bottom: -13,
  top: 13,
  near: 0.1,
  far: 45,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.018;
sun.shadow.bias = -0.00025;
scene.add(sun);
let fill = new T.DirectionalLight(0xe3efff, 0.67);
fill.position.set(5, 4, 6);
scene.add(fill);
let current,
  anim,
  dirty = true;
const icons = [
  "M3 10 12 3l9 7v11h-7v-7h-4v7H3Z",
  "M4 3h16v18H4ZM4 11h16M8 6v2m0 6v3",
  "M5 3v6q3 4 6 0V3M8 3v18M18 21V3q-5 6-3 10h3",
  "M5 11V8q0-3 3-3h8q3 0 3 3v3M6 15h12v-3a2 2 0 0 1 4 0v6H2v-6a2 2 0 0 1 4 0ZM5 18v2m14-2v2",
  "M2 12 12 3l10 9H2M12 12v9M3 15v6m0-3h5v3m13-6v6m0-3h-5v3",
  "M2 20h5v-5h5v-5h5V5h5",
  "M3 19V6h18v13M3 12h18M3 17h18M6 12V9h4v3m4 0V9h4v3",
];
function btn(parent, label, fn, path, title = label) {
  let b = document.createElement("button");
  b.title = title;
  b.setAttribute("aria-label", title);
  b.innerHTML =
    (path ? '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>' : "") +
    label;
  b.onclick = fn;
  $(parent).append(b);
  return b;
}
const views = [
  // name, floor, target x, y, z, framed height, framed width
  ["Overview", 0, 0, 0.7, 1, 19.8, 18.5],
  ["Kitchen", 0, -2.62, 0.9, 6.25, 7.5, 7.5],
  ["Dining", 0, -2.9, 0.7, 0, 7.4, 6.8],
  ["Living", 0, 2.72, 1.3, 1.38, 6.3, 7.1],
  ["Terrace", 0, 0, 0.75, -6.34, 6.6, 11.7],
  ["Stairs", 0, 3.65, 1.78, -0.55, 7.4, 7],
  ["Lifebuoy", 1, 2.64, 4.3, 5.15, 7, 7],
  ["Sailboat", 1, -2.65, 4.3, 5.15, 7, 7],
  ["Bunk room", 0, 2.675, 1, 6.375, 7, 7],
  ["Upper floor", 1, -0.5, 4.2, 0, 19.4, 18],
  ["Both floors", 2, 0, 2.55, 1, 18, 20],
];
const levels = ["Ground", "Upper", "Both"].map((s, i) =>
  btn("#floors", s, () => go(views[[0, 9, 10][i]])),
);
const rooms = views
  .slice(0, 9)
  .map((v, i) => btn("#rooms", v[0], () => go(v), icons[Math.min(i, 6)]));
let wallMode = "Auto";
const walls = ["Auto", "Outline", "Low", "Full"].map((s) =>
  btn("#walls", s, () => setWalls(s)),
);
function setWalls(s) {
  wallMode = s;
  press(walls, (b) => b.title === s);
  selectDevice(null);
}
function press(buttons, active) {
  buttons.forEach((b, i) => {
    b.classList.toggle("on", active(b, i));
    b.setAttribute("aria-pressed", String(active(b, i)));
  });
}
function toggleSettings(open) {
  $("#settings").hidden = !open;
  $("#gear").setAttribute("aria-expanded", String(open));
}
$("#gear").onclick = () => toggleSettings($("#settings").hidden);
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#settings, #gear")) toggleSettings(false);
});
const curtainWindows = model.panes.filter((p) => p.userData.kind === "curtain");
let selected = null;
// Curtain windows highlight their curtains only, not the glass and frame.
const eachMesh = (item, fn) =>
  (item.userData.panels || [item]).forEach((part) =>
    part.traverse((o) => o.isMesh && fn(o)),
  );
function selectDevice(item) {
  if (selected)
    eachMesh(selected, (o) => {
      o.material.dispose();
      o.material = o.userData.baseMaterial;
    });
  selected = item;
  dirty = true;
  $("#device").hidden = !item;
  if (!item) return;
  eachMesh(item, (o) => {
    o.userData.baseMaterial = o.material;
    o.material = o.material.clone();
    o.material.emissive.setHex(0x075777);
    o.material.color.setHex(0x429cb3);
  });
  $("#deviceTitle").textContent = item.name;
  const curtain = item.userData.kind === "curtain";
  $("#curtains").hidden = !curtain;
  $("#actions").replaceChildren();
  if (curtain) {
    btn("#actions", "Open", () => setCurtains(1));
    btn("#actions", "Close", () => setCurtains(0));
    setCurtains(item.userData.target);
  } else
    for (const label of ["Power", "Speed", "Timer"])
      btn("#actions", label, () => {}).disabled = true;
}
const shade = $("#shade"),
  rolled = 0.06; // Height left showing when fully open.
function setCurtains(open) {
  open = Math.round(T.MathUtils.clamp(open, 0, 1) * 100) / 100;
  selected.userData.target = open;
  const percent = Math.round(open * 100);
  shade.style.setProperty(
    "--drop",
    (1 - open * (1 - rolled)) * 100 + "%",
  );
  shade.setAttribute("aria-valuenow", percent);
  shade.setAttribute("aria-valuetext", percent + "% open");
  $("#percent").textContent =
    percent === 0 ? "Closed" : percent === 100 ? "Open" : percent + "% open";
}
function dragShade(e) {
  const box = shade.getBoundingClientRect();
  setCurtains((1 - (e.clientY - box.top) / box.height) / (1 - rolled));
}
shade.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || e.button) return;
  shade.setPointerCapture(e.pointerId);
  dragShade(e);
});
shade.addEventListener("pointermove", (e) => {
  if (shade.hasPointerCapture(e.pointerId)) dragShade(e);
});
shade.addEventListener("keydown", (e) => {
  const now = selected.userData.target,
    next = {
      ArrowUp: now + 0.05,
      ArrowRight: now + 0.05,
      ArrowDown: now - 0.05,
      ArrowLeft: now - 0.05,
      Home: 0,
      End: 1,
    }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  setCurtains(next);
});
$("#dismiss").onclick = () => selectDevice(null);
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  selectDevice(null);
  toggleSettings(false);
});
const ray = new T.Raycaster();
let down = null;
renderer.domElement.addEventListener("pointerdown", (e) => {
  down = e.isPrimary ? [e.clientX, e.clientY] : null;
});
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  down = null;
  ray.setFromCamera(
    new T.Vector2(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    ),
    camera,
  );
  const deviceOf = (o) => {
    while (o && !o.userData.deviceId) o = o.parent;
    return o;
  };
  const hit = ray.intersectObjects(scene.children, true).find(({ object }) => {
    // Window glass counts, so a window can be tapped with its curtains open.
    if (!object.isMesh || (object.material.transparent && !deviceOf(object)))
      return false;
    for (let n = object; n; n = n.parent) if (!n.visible) return false;
    return true;
  });
  selectDevice(deviceOf(hit?.object) || null);
});

const wholeHouseZoom = () =>
  Math.min((innerHeight * 0.77) / 16, (innerWidth * 0.89) / 17) / 50;
function go(v, instant = false) {
  current = v;
  const [name, floor, x, y, z, h, w] = v;
  model.ground.visible = floor !== 1;
  model.upper.visible = floor !== 0;
  if (!instant) selectDevice(null);
  press(levels, (b, i) => i === floor);
  press(rooms, (b, i) => v === views[i]);
  const direction = new T.Vector3(
    ...({
      Stairs: [-1.4, 0.88, -0.65],
      Living: [-1.25, 0.47, -0.64],
      Kitchen: [-0.36, 1.65, -1],
      "Both floors": [0.48, 0.76, -1],
    }[name] || [0.48, 1.34, -1]),
  ).normalize();
  let target = new T.Vector3(x, y, z),
    zoom =
      Math.min(
        (innerWidth * 0.9) / w,
        (innerHeight - 160) / h,
      ) / 50;
  if (v === views[0] || v === views[9] || v === views[10])
    zoom = Math.min(zoom, wholeHouseZoom());
  anim = {
    start: performance.now(),
    from: controls.target.clone(),
    to: target,
    a: camera.position.clone(),
    b: target.clone().addScaledVector(direction, 39),
    z: camera.zoom,
    end: Math.max(0.36, zoom),
    instant,
  };
  dirty = true;
}
function resize() {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  Object.assign(camera, {
    left: -innerWidth / 100,
    right: innerWidth / 100,
    top: innerHeight / 100,
    bottom: -innerHeight / 100,
  });
  go(current || views[0], true);
}
window.onresize = resize;
setWalls(wallMode);
resize();

// Background glow for the viewer's local time: [hour, center, middle, edge].
const sky = [
  [0, 0x6f8fc4, 0x3d5688, 0x1d2b4f],
  [5, 0x7f97c8, 0x4a5f92, 0x263660],
  [6.5, 0xffdcb4, 0xf6b48f, 0x9fa9cf],
  [9, 0xfff0d8, 0xd3e6f3, 0xa3c8e4],
  [13, 0xf2fafd, 0xc3e0f2, 0x8fbfe2],
  [16.5, 0xffedcc, 0xf8d3a4, 0xa9c3dc],
  [18.5, 0xffdfb8, 0xf7b993, 0xb596b0],
  [20, 0xb29cc6, 0x66689f, 0x2f3d6c],
  [22, 0x6f8fc4, 0x3d5688, 0x1d2b4f],
  [24, 0x6f8fc4, 0x3d5688, 0x1d2b4f],
];
function paintSky() {
  const now = new Date(),
    hour = now.getHours() + now.getMinutes() / 60,
    i = sky.findIndex((s) => s[0] > hour),
    a = sky[i - 1],
    b = sky[i],
    k = (hour - a[0]) / (b[0] - a[0]);
  ["--glow", "--mid", "--edge"].forEach((name, n) =>
    document.body.style.setProperty(
      name,
      new T.Color(a[n + 1]).lerp(new T.Color(b[n + 1]), k).getStyle(),
    ),
  );
  document.body.classList.toggle("night", hour < 5.75 || hour >= 19.25);
}
paintSky();
setInterval(paintSky, 60000);
document.addEventListener("visibilitychange", paintSky);
// The title shows at rest with the whole house in view. It fades while the
// house is being moved and stays away while zoomed in.
let gesturing = false,
  playing = false,
  rest;
controls.addEventListener("start", () => {
  anim = null;
  gesturing = true;
  clearTimeout(rest);
});
controls.addEventListener("change", () => {
  dirty = true;
  if (gesturing) playing = true;
});
controls.addEventListener("end", () => {
  gesturing = false;
  clearTimeout(rest);
  rest = setTimeout(() => (playing = false), 1200);
});
function updateTitle() {
  $("h1").classList.toggle(
    "away",
    playing || camera.zoom > wholeHouseZoom() * 1.25,
  );
}
function frame(t) {
  requestAnimationFrame(frame);
  if (anim) {
    let a = anim,
      k = a.instant ? 1 : T.MathUtils.smoothstep(t - a.start, 0, 630);
    camera.position.lerpVectors(a.a, a.b, k);
    controls.target.lerpVectors(a.from, a.to, k);
    camera.zoom = T.MathUtils.lerp(a.z, a.end, k);
    camera.updateProjectionMatrix();
    dirty = true;
    if (k === 1) anim = null;
  }
  for (const { userData: c } of curtainWindows)
    if (c.open !== c.target) {
      const next = T.MathUtils.lerp(c.open, c.target, 0.2);
      c.setOpen(Math.abs(next - c.target) < 0.002 ? c.target : next);
      dirty = true;
    }
  controls.update();
  updateTitle();
  if (dirty) {
    model.cut(camera, wallMode);
    if (selected) {
      for (let o = selected; o; o = o.parent)
        if (!o.visible) {
          selectDevice(null);
          break;
        }
    }
    renderer.render(scene, camera);
    dirty = false;
  }
}
requestAnimationFrame(frame);
