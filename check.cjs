const assert = require("node:assert/strict"),
  esbuild = require("esbuild");
const stub = new Proxy({}, { get: () => () => stub });
global.document = { createElement: () => stub };
const bundle = esbuild.buildSync({
  entryPoints: ["house.js"],
  bundle: true,
  platform: "node",
  write: false,
  nodePaths: process.env.NODE_PATH ? [process.env.NODE_PATH] : [],
});
const mod = {};
new Function("module", bundle.outputFiles[0].text)(mod);
const m = mod.exports.createHouse();
assert.equal(new Set(m.fans.map((f) => f.fixture.userData.deviceId)).size, 8);
assert.equal(m.panes.length, 15);
let count = 0;
for (const g of [m.ground, m.upper])
  g.traverse((o) => {
    if (o.geometry) {
      count++;
      assert(o.geometry.attributes.position.array.every(Number.isFinite));
      assert(o.position.toArray().every(Number.isFinite));
    }
  });
for (const mode of ["Outline", "Low", "Auto", "Full"]) {
  m.cut({ getWorldDirection: (v) => v.set(0.4, -0.6, 0.5).normalize() }, mode);
  const visible = new Set();
  for (const g of [m.ground, m.upper]) g.traverseVisible((o) => visible.add(o));
  if (mode !== "Auto")
    for (const o of m.panes) assert.equal(visible.has(o), mode === "Full");
  for (const f of m.fans) assert(visible.has(f.rotor));
  console.log(mode, visible.size);
}
console.log(count, "meshes OK");
const outlines = [];
for (const g of [m.ground, m.upper])
  g.traverse((o) => {
    if (o.userData.wallOutline) outlines.push(o);
  });
assert(outlines.length > 10);
for (const mode of ["Auto", "Full", "Low", "Outline"]) {
  for (const [x, y, z] of [
    [0, -1, 0],
    [1, -0.5, 1],
    [-1, -0.5, -1],
    [1, -0.5, -1],
    [-1, -0.5, 1],
  ]) {
    m.cut({ getWorldDirection: (v) => v.set(x, y, z).normalize() }, mode);
    const visible = new Set();
    for (const g of [m.ground, m.upper])
      g.traverseVisible((o) => visible.add(o));
    for (const o of outlines) {
      const solid = o.parent.children[o.parent.children.indexOf(o) - 1];
      assert.notEqual(visible.has(o), visible.has(solid));
      if (mode === "Auto" && y === -1) assert(visible.has(o));
      if (visible.has(o))
        assert.equal(
          o.scale.y * 0.48,
          mode === "Low" ? 0.48 : mode === "Outline" ? 0.06 : 0.72,
        );
    }
  }
}
const terraceWall = m.ground.getObjectByName("Terrace doors").parent;
assert(
  terraceWall.children.some((o) => o.userData.wallOutline && o.children.length > 2),
  "Terrace glass needs a cut-down version",
);
m.upper.visible = false;
m.cut({ getWorldDirection: (v) => v.set(0, -1, 0) }, "Auto");
for (const o of outlines)
  if (o.userData.high) assert(!o.visible, "High wall floating over ground view");
m.upper.visible = true;
console.log(outlines.length, "boundaries checked from five angles per mode");
assert.equal(m.blinds.length, 27);
const windows = m.panes.filter((p) => p.userData.kind === "curtain");
assert.equal(windows.length, 9);
const devices = [...windows, ...m.fans.map((f) => f.fixture)];
assert.equal(new Set(devices.map((d) => d.userData.deviceId)).size, 17);
for (const opening of m.panes) {
  const panels = m.blinds.filter((b) => b.parent === opening);
  if (
    opening.name === "Terrace doors" ||
    opening.name.includes("bath ") ||
    opening.name === "Bunk window"
  ) {
    assert.equal(panels.length, 0);
    continue;
  }
  assert.deepEqual(
    panels.map((b) => b.userData.index),
    [0, 1, 2],
  );
  assert(
    panels[0].position.x > panels[1].position.x &&
      panels[1].position.x > panels[2].position.x,
  );
  assert.equal(new Set(panels.map((p) => p.children[1].geometry.uuid)).size, 1);
}
for (const w of windows) {
  assert.equal(w.userData.panels.length, 3);
  const hems = () => w.userData.panels.map((p) => p.children[2].position.y);
  const closed = hems()[0];
  w.userData.setOpen(1);
  const open = hems()[0];
  assert(open > closed + 0.5, w.name);
  w.userData.setOpen(0.5);
  for (const y of hems()) assert(Math.abs(y - (open + closed) / 2) < 1e-6);
  for (const p of w.userData.panels) {
    const f = p.children[1];
    const bottom =
      f.position.y - (f.geometry.parameters.height * f.scale.y) / 2;
    assert(Math.abs(bottom - p.children[2].position.y) < 1e-6);
  }
  w.userData.setOpen(0);
  assert(hems().every((y) => Math.abs(y - closed) < 1e-6));
}
console.log("17 unique devices, 9 curtain sets moving together");
const find = (name) => m.ground.getObjectByName(name);
for (const name of [
  "Room door",
  "Under-stair door",
  "Living TV",
  "Window ship",
  "Glass coffee table",
  "Indoor hammock",
])
  assert(find(name), name);
assert.equal(find("Under-stair door").rotation.y, 0);
assert(Math.abs(find("Room door").rotation.y) > 1);
for (const side of ["Dining", "Stair"]) {
  const rig = find(side + " terrace hammock");
  assert.equal(
    rig.children.filter((o) => o.geometry?.type === "TorusGeometry").length,
    2,
  );
  assert(!rig.children.some((o) => o.geometry?.type === "BoxGeometry"));
}
assert.equal(m.upper.position.y, 3.5);
const slab = m.ground.children[0];
assert.equal(slab.geometry.parameters.width, 9.15);
assert.equal(slab.geometry.parameters.depth, 13.3);
const treads = find("Stairs").children.filter((o) => o.isMesh);
assert.equal(treads.length, 19);
assert(Math.abs(treads[1].position.z - treads[0].position.z - 0.27) < 1e-6);
for (const [name, width, sill, head] of [
  ["Stair window", 2.25, 2.3, 5.81],
  ["Dining window", 3.71, 0.84, 2.79],
  ["Terrace doors", 6, 0, 3],
  ["Dining upper window", 4.7, 3.7, 6.6],
  ["Terrace upper window", 6, 3.7, 6.6],
]) {
  const o = find(name);
  assert.equal(o.userData.width, width);
  const y = o.getWorldPosition(o.position.clone()).y;
  assert(
    Math.abs(o.userData.sill + y - sill) < 0.001 &&
      Math.abs(o.userData.head + y - head) < 0.001,
  );
}
console.log("Shell, floor rise, treads and hall glazing OK");
m.ground.updateMatrixWorld(true);
const ship = find("Window ship"),
  stairWindow = find("Stair window");
assert.equal(ship.parent.parent, stairWindow.parent);
assert.equal(ship.parent.position.y, stairWindow.userData.sill);
assert.equal(ship.parent.position.x, stairWindow.position.x);
for (const obj of [ship, stairWindow]) {
  obj.traverse((o) => {
    if (!o.geometry) return;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    assert(b.min.x >= 4.425 - 1e-5, "Projection into stairwell");
    if (obj === ship)
      assert(b.max.x < 4.5 - stairWindow.position.z - 0.1, "Ship meets blind");
  });
}
