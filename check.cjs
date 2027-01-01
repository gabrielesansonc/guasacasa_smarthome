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
assert.equal(m.panes.length, 10);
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
          mode === "Low" ? 0.48 : mode === "Outline" ? 0.06 : 0.12,
        );
    }
  }
}
console.log(outlines.length, "boundaries checked from five angles per mode");
assert.equal(m.blinds.length, 27);
const devices = [...m.blinds, ...m.fans.map((f) => f.fixture)];
assert.equal(new Set(devices.map((d) => d.userData.deviceId)).size, 35);
for (const opening of m.panes) {
  const panels = m.blinds.filter((b) => b.parent === opening);
  if (opening.name === "Terrace doors") {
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
console.log("35 unique devices, 9 matching curtain sets");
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
