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
let selected = null;
function selectDevice(item) {
  if (selected)
    selected.traverse((o) => {
      if (o.isMesh && o.userData.baseMaterial) {
        o.material.dispose();
        o.material = o.userData.baseMaterial;
        delete o.userData.baseMaterial;
      }
    });
  selected = item;
  dirty = true;
  $("#device").hidden = !item;
  $("#panels").replaceChildren();
  $("#actions").replaceChildren();
  if (!item) return;
  item.traverse((o) => {
    if (o.isMesh) {
      o.userData.baseMaterial = o.material;
      o.material = o.material.clone();
      o.material.emissive.setHex(0x075777);
      o.material.color.setHex(0x429cb3);
    }
  });
  $("#deviceTitle").textContent = item.name;
  const curtain = item.userData.kind === "curtain";
  if (curtain) {
    for (const panel of model.blinds.filter((b) => b.parent === item.parent)) {
      const b = btn("#panels", "Curtain " + (panel.userData.index + 1), () =>
        selectDevice(panel),
      );
      b.classList.toggle("on", panel === item);
      b.setAttribute("aria-pressed", String(panel === item));
    }
  }
  showStatus();
  if (curtain)
    for (const [label, open] of [
      ["Open", 1],
      ["Half", 0.5],
      ["Close", 0],
    ])
      btn("#actions", label, () => (item.userData.target = open));
  else
    for (const label of ["Power", "Speed", "Timer"])
      btn("#actions", label, () => {}).disabled = true;
}
function showStatus() {
  const { kind, open } = selected.userData;
  $(".status").textContent =
    (kind === "curtain" ? Math.round(open * 100) + "% open · " : "") +
    "Not connected";
}
$("#dismiss").onclick = () => selectDevice(null);
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  selectDevice(null);
  toggleSettings(false);
});
const ray = new T.Raycaster();
const canvas = renderer.domElement;
// Nearest fan or curtain under the pointer, unless something solid is in front.
function pick(e) {
  ray.setFromCamera(
    new T.Vector2(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    ),
    camera,
  );
  const hit = ray.intersectObjects(scene.children, true).find((hit) => {
    const { object } = hit;
    if (
      !object.isMesh ||
      (object.material.transparent && object.parent.userData.kind !== "curtain")
    )
      return false;
    for (let n = object; n; n = n.parent) if (!n.visible) return false;
    if (object.userData.grab) {
      // Allow a finger's width below the hem, whatever the zoom.
      const y = object.parent.worldToLocal(hit.point.clone()).y;
      return y > object.parent.userData.hem.position.y - 28 / (50 * camera.zoom);
    }
    return true;
  });
  let item = hit?.object;
  while (item && !item.userData.deviceId) item = item.parent;
  return item && { item, point: hit.point };
}
const screenY = (p) => ((1 - p.project(camera).y) / 2) * innerHeight;
let down = null,
  drag = null;
function endDrag() {
  drag = null;
  controls.enabled = true;
}
// Runs before OrbitControls, so a second finger can still pinch or pan.
canvas.addEventListener(
  "pointerdown",
  (e) => {
    if (!e.isPrimary) {
      down = null;
      endDrag();
    }
  },
  true,
);
canvas.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || e.button) return;
  const found = pick(e);
  down = { x: e.clientX, y: e.clientY, item: found?.item };
  if (found?.item.userData.kind !== "curtain") return;
  const { top, bottom } = found.item.userData,
    at = (y) => {
      const p = found.item.worldToLocal(found.point.clone()).setY(y);
      return screenY(found.item.localToWorld(p));
    };
  drag = { item: found.item, top: at(top), bottom: at(bottom), moved: false };
  controls.enabled = false;
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag) {
    if (e.pointerType === "mouse" && !e.buttons)
      canvas.style.cursor =
        { curtain: "ns-resize", fan: "pointer" }[pick(e)?.item.userData.kind] ||
        "";
    return;
  }
  if (!e.isPrimary) return;
  if (!drag.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 6)
    return;
  drag.moved = true;
  // The hem follows the finger and stays where it is released.
  drag.item.userData.target = T.MathUtils.clamp(
    (drag.bottom - e.clientY) / Math.max(1, drag.bottom - drag.top),
    0,
    1,
  );
});
canvas.addEventListener("pointerup", (e) => {
  if (!e.isPrimary) return;
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 6 && !drag?.moved)
    selectDevice(down.item || null);
  down = null;
  endDrag();
});
canvas.addEventListener("pointercancel", () => {
  down = null;
  endDrag();
});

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
    zoom = Math.min(
      zoom,
      (innerHeight * 0.77) / 16 / 50,
      (innerWidth * 0.89) / 17 / 50,
    );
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
controls.addEventListener("start", () => (anim = null));
controls.addEventListener("change", () => (dirty = true));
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
  for (const { userData: c } of model.blinds)
    if (c.open !== c.target) {
      const next = T.MathUtils.lerp(c.open, c.target, 0.3);
      c.setOpen(Math.abs(next - c.target) < 0.002 ? c.target : next);
      if (selected?.userData === c) showStatus();
      dirty = true;
    }
  controls.update();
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
