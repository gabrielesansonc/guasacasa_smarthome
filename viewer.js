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
let floor = 0,
  current,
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
  ["Overview", 0, 0, 0.7, 1, 19.8, 18.5, "9.15 × 13.30 m · Enclosed footprint"],
  ["Kitchen", 0, -2.62, 0.9, 6.25, 7.5, 7.5, "3.50 × 4.95 m · Main bay"],
  ["Dining", 0, -2.9, 0.7, 0, 7.4, 6.8, "Dining window · 3.71 × 1.95 m"],
  ["Living", 0, 2.72, 1.3, 1.38, 6.3, 7.1, "Living + dining · 8.85 × 7.75 m"],
  ["Terrace", 0, 0, 0.75, -6.34, 6.6, 11.7, "6.20 m clear between posts"],
  ["Stairs", 0, 3.65, 1.78, -0.55, 7.4, 7, "0.90 m wide · 3.50 m rise"],
  ["Lifebuoy", 1, 2.64, 4.3, 5.15, 7, 7, "Bedroom · 3.50 × 4.00 m"],
  ["Sailboat", 1, -2.65, 4.3, 5.15, 7, 7, "Bedroom · 3.50 × 4.00 m"],
  ["Bunk room", 0, 2.675, 1, 6.375, 7, 7, "Bedroom · 3.50 × 4.95 m"],
  [
    "Upper floor",
    1,
    -0.5,
    4.2,
    0,
    19.4,
    18,
    "Two bedrooms · Gallery · Open terrace",
  ],
  ["Both floors", 2, 0, 2.55, 1, 18, 20, "3.50 m between floors"],
];
const levels = ["Ground", "Upper", "Both"].map((s, i) =>
  btn("nav", s, () => go(views[[0, 9, 10][i]])),
);
const rooms = views
  .slice(0, 9)
  .map((v, i) => btn("#rooms", v[0], () => go(v), icons[Math.min(i, 6)]));
const mode = $("#walls");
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
  for (const label of curtain
    ? ["Open", "Stop", "Close"]
    : ["Power", "Speed", "Timer"]) {
    const button = btn("#actions", label, () => {});
    button.disabled = true;
  }
}
$("#dismiss").onclick = () => selectDevice(null);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") selectDevice(null);
});
mode.onchange = () => selectDevice(null);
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
  const hit = ray.intersectObjects(scene.children, true).find(({ object }) => {
    if (
      !object.isMesh ||
      (object.material.transparent && object.parent.userData.kind !== "curtain")
    )
      return false;
    for (let n = object; n; n = n.parent) if (!n.visible) return false;
    return true;
  });
  let node = hit?.object;
  while (node && !node.userData.deviceId) node = node.parent;
  selectDevice(node || null);
});

function go(v, instant = false, plan = false) {
  current = v;
  let [name, f, x, y, z, h, w, info] = v;
  floor = f;
  model.ground.visible = f !== 1;
  model.upper.visible = f !== 0;
  const item = v[8],
    opening =
      item?.userData.kind === "curtain"
        ? item.parent
        : item?.userData.opening
          ? item
          : null;
  if (opening) mode.value = "Full";
  if (!instant || !current) selectDevice(item?.userData.deviceId ? item : null);
  dirty = true;
  levels.forEach((b, i) => b.classList.toggle("on", i === f));
  rooms.forEach((b, i) => b.classList.toggle("on", v === views[i]));
  $("#caption").innerHTML =
    (item?.userData.kind === "curtain" ? item.parent.name : name) +
    "<span>" +
    info +
    "</span>";
  let direction = new T.Vector3(
    ...(plan
      ? [0, 1, -0.0001]
      : name === "Stairs"
        ? [-1.4, 0.88, -0.65]
        : name === "Living"
          ? [-1.25, 0.47, -0.64]
          : name === "Kitchen"
            ? [-0.36, 1.65, -1]
            : name === "Both floors"
              ? [0.48, 0.76, -1]
              : [0.48, 1.34, -1]),
  ).normalize();
  if (
    !plan &&
    ["Living TV", "Under-stair door", "Room door", "Window ship"].includes(name)
  ) {
    mode.value = "Auto";
    direction.set(-1, 0.24, -0.2).normalize();
    if (name === "Room door") {
      direction.set(-0.32, 0.32, -1).normalize();
      x = 1.41;
      z = 3.825;
      y = 1.14;
    }
    if (name === "Under-stair door") {
      z = 0.595;
      y = 1.03;
    }
    if (name === "Living TV") {
      direction.set(-1, 0.13, 0.26).normalize();
      y = 1.35;
      w = 3.5;
      h = 3;
    }
    if (name === "Window ship") {
      y = 2.81;
      w = 2.6;
      h = 2.1;
    }
  }
  if (name === "Upper terrace") {
    x = -1;
    y = 3.6;
    z = -2.9;
  }
  if (opening && !plan)
    direction
      .set(0, 0, -1)
      .applyQuaternion(opening.parent.quaternion)
      .setY(0.24)
      .normalize();
  let target = new T.Vector3(x, y, z),
    zoom =
      Math.min(
        (innerWidth * 0.9) / w,
        (innerHeight - (innerWidth < 890 ? 248 : 188)) / h,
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
resize();
function zoom(n) {
  anim = null;
  camera.zoom = T.MathUtils.clamp(camera.zoom * n, 0.35, 18);
  camera.updateProjectionMatrix();
  dirty = true;
}
btn("aside", "", () => zoom(1.3), "M4 12h16M12 4v16", "Zoom in");
btn("aside", "", () => zoom(1 / 1.3), "M4 12h16", "Zoom out");
$("aside").append(document.createElement("hr"));
btn(
  "aside",
  "",
  () => go(current, false, true),
  "M3 3h18v18H3ZM3 11h10v10M13 3v4",
  "Top view",
);
btn(
  "aside",
  "",
  () => go(views[[0, 9, 10][floor]]),
  "M3 4v6h6M3 10a9 9 0 1 1 1 7",
  "Reset view",
);
const input = $("input"),
  results = $("#results");
function itemSize(o) {
  const { width, sill, head } = o.userData;
  return width.toFixed(2) + " × " + (head - sill).toFixed(2) + " m";
}
function search() {
  results.replaceChildren();
  let options = [
    ...views,
    ...model.objects.map((o) => {
      let p = o.getWorldPosition(new T.Vector3());
      const curtain = o.userData.kind === "curtain";
      if (curtain) o.parent.getWorldPosition(p);
      return [
        o.name,
        o.userData.floor ?? 0,
        p.x,
        o.userData.opening || curtain
          ? new T.Box3().setFromObject(o).getCenter(new T.Vector3()).y
          : p.y + (o.userData.deviceId ? 0 : 0.65),
        p.z,
        o.name === "Upper terrace"
          ? 14
          : curtain
            ? 3.9
            : o.userData.opening
              ? 5
              : 4.9,
        o.name === "Upper terrace"
          ? 14
          : curtain
            ? Math.max(
                3,
                new T.Box3()
                  .setFromObject(o.parent)
                  .getSize(new T.Vector3())
                  .length(),
              )
            : o.userData.opening
              ? 7.2
              : 5,
        o.userData.opening
          ? itemSize(o)
          : o.userData.deviceId
            ? curtain
              ? "Curtain · Not connected"
              : "Fan · Not connected"
            : "Furniture view",
        o,
      ];
    }),
  ];
  let seen = new Set();
  for (let v of options) {
    let q = input.value
      .toLowerCase()
      .trim()
      .replace(/blinds?|curtains/g, "curtain")
      .replace(/fans/g, "fan");
    if (
      seen.has(v[0]) ||
      !(
        v[0] +
        " " +
        v[7] +
        ({
          Living: " sofa couch tv",
          "Window ship": " boat sailboat stairs",
          Kitchen: " cabinets stove",
          Refrigerator: " fridge",
          "Upper floor": " hallway",
        }[v[0]] || "")
      )
        .toLowerCase()
        .includes(q)
    )
      continue;
    seen.add(v[0]);
    btn("#results", v[0], () => {
      go(v);
      input.value = "";
      results.replaceChildren();
      input.blur();
    });
  }
  if (!results.children.length) results.textContent = "No matches";
}
input.onfocus = input.oninput = search;
input.onkeydown = (e) => {
  if (e.key === "Enter") results.querySelector("button")?.click();
  if (e.key === "Escape") {
    results.replaceChildren();
    input.blur();
  }
};
document.addEventListener("pointerdown", (e) => {
  if (!$("#search").contains(e.target)) results.replaceChildren();
});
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
  controls.update();
  if (dirty) {
    model.cut(camera, mode.value);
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
