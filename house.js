import { details } from "./details.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
// Metres. +Y up, +Z towards entrance, +X towards stairs.
export const sizes = {
  shell: [9.15, 13.3],
  hall: [8.85, 7.75],
  kitchen: [3.5, 4.95],
  terrace: [9.15, 4.09],
  bedrooms: [
    [3.5, 4],
    [3.5, 4],
  ],
  rise: 3.5,
  stair: { treads: 19, going: 0.27, width: 0.9 },
  table: [1.12, 4.25],
  bed: [1.95, 2.05],
};
export function createHouse() {
  const ground = new T.Group(),
    upper = new T.Group(),
    walls = [],
    objects = [];
  let root = ground,
    seed = 938;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function texture(draw) {
    let c = document.createElement("canvas");
    c.width = c.height = 512;
    draw(c.getContext("2d"));
    let t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  const oak = texture((c) => {
    for (let j = 0; j < 16; j++) {
      let y = j * 32;
      for (let x = -rand() * 220; x < 512; x += 240) {
        c.fillStyle = "hsl(30 34% " + (63 + rand() * 10) + "%)";
        c.fillRect(x, y, 240, 32);
        for (let i = 0; i < 140; i++) {
          c.fillStyle = rand() < 0.5 ? "#45220c12" : "#fff5df20";
          c.fillRect(
            x + rand() * 180,
            y + rand() * 32,
            rand() * 60,
            rand() * 1.4,
          );
        }
        c.strokeStyle = "#58331259";
        c.strokeRect(x, y, 240, 32);
      }
    }
  });
  const quilt = texture((c) => {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        c.fillStyle = ["#264667", "#f7eee3", "#be4335", "#527597"][
          (i + j * 3 + Math.floor(i / 2)) % 4
        ];
        c.fillRect(i * 86, j * 86, 86, 86);
        c.font = "48px serif";
        c.fillStyle = c.fillStyle == "#f7eee3" ? "#234463" : "#fff4df";
        c.fillText((i + j) % 2 ? "✧" : "⚓︎", i * 86 + 18, j * 86 + 58);
      }
  });
  const ao = texture((c) => {
    let g = c.createRadialGradient(256, 256, 0, 256, 256, 255);
    g.addColorStop(0, "#28170999");
    g.addColorStop(0.6, "#28170955");
    g.addColorStop(1, "#28170900");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
  });
  const materials = new Map(),
    shapes = new Map();
  const white = 0xfff9ef,
    wood = 0xa66337,
    pale = 0xdec6a6,
    steel = 0xa5b1b5,
    black = 0x192330,
    red = 0xd53236,
    blue = 0x22557e;
  function mat(col) {
    if (col.isMaterial) return col;
    if (!materials.has(col))
      materials.set(
        col,
        new T.MeshStandardMaterial(
          col.isTexture
            ? { map: col }
            : {
                color: col,
                roughness: 0.78,
                metalness: col === steel ? 0.38 : 0,
              },
        ),
      );
    return materials.get(col);
  }
  const glass = new T.MeshStandardMaterial({
    color: 0x86c5d6,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: T.DoubleSide,
  });
  // Stronger tint so cut-down glass walls still read from above.
  const lowGlass = glass.clone();
  lowGlass.color.setHex(0x4fa3bd);
  lowGlass.opacity = 0.5;
  const grabArea = new T.MeshStandardMaterial({ visible: false });
  const wallCap = 0x46535c,
    glassCap = 0x3f93ad;
  function put(o, x, y, z) {
    o.position.set(x, y, z);
    root.add(o);
    return o;
  }
  function mesh(g, col, x, y, z) {
    let m = put(new T.Mesh(g, mat(col)), x, y, z);
    m.castShadow = col !== glass && col !== lowGlass;
    m.receiveShadow = true;
    return m;
  }
  function box(x, y, z, w, h, d, col, r = 0) {
    let k = [w, h, d, r].join();
    if (!shapes.has(k))
      shapes.set(
        k,
        r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      );
    return mesh(shapes.get(k), col, x, y, z);
  }
  function cyl(x, y, z, r, h, col) {
    return mesh(new T.CylinderGeometry(r, r, h, 32), col, x, y, z);
  }
  function line(a, b, r, col) {
    let p = new T.Vector3(...a),
      v = new T.Vector3(...b).sub(p),
      m = cyl(...p.addScaledVector(v, 0.5).toArray(), r, v.length(), col);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
    return m;
  }
  function shadow(x, z, w, d, y = 0.008) {
    let m = put(
      new T.Mesh(
        new T.PlaneGeometry(w * 1.65, d * 1.65),
        new T.MeshBasicMaterial({
          map: ao,
          transparent: true,
          depthWrite: false,
        }),
      ),
      x,
      y,
      z,
    );
    m.rotation.x = -Math.PI / 2;
  }
  function group(name, x, z, angle, build, y = 0) {
    let prev = root;
    root = put(new T.Group(), x, y, z);
    root.rotation.y = angle;
    root.name = name;
    if (name) objects.push(root);
    build();
    root = prev;
  }
  const low = [],
    partitions = [],
    fans = [],
    blinds = [],
    panes = [];
  // Local X is measured along the wall. Positive local Z points into the room.
  function wall(
    x,
    z,
    angle,
    width,
    height,
    extra = () => {},
    openings = [],
    base = 0,
  ) {
    group(
      "",
      x,
      z,
      angle,
      () => {
        walls.push(root);
        // Cut-down stand-in shown whenever the full-height part is hidden.
        function lowWall(build) {
          group("", 0, 0, 0, () => {
            low.push(root);
            root.userData.wallOutline = true;
            root.userData.high = base > 0;
            build();
          });
        }
        function solid(a, b, y, t, outline = y === 0) {
          if (b - a < 0.001 || t - y < 0.001) return;
          box((a + b) / 2, (t + y) / 2, 0, b - a, t - y, 0.15, white);
          if (outline)
            lowWall(() => {
              box((a + b) / 2, 0.23, 0, b - a, 0.46, 0.15, white);
              box((a + b) / 2, 0.47, 0, b - a, 0.02, 0.17, wallCap);
            });
        }
        let cursor = -width / 2;
        for (let [
          id,
          u,
          w,
          sill,
          head,
          n = 1,
          rail = 0,
          blind = 0.95,
        ] of openings) {
          let a = u - w / 2,
            b = u + w / 2;
          solid(cursor, a, 0, height);
          const glazed = id !== "passage" && sill <= 0.2;
          solid(a, b, 0, sill, !glazed);
          solid(a, b, head, height);
          cursor = b;
          let h = head - sill,
            m = (head + sill) / 2;
          const frame = 0xd7d9d5;
          if (id === "passage") continue;
          const slider = id === "Terrace doors";
          const recessed = id === "Stair window";
          // V-8 returns extend outwards. The inner sill is the top of the wall below.
          const setback = recessed ? 0.45 : 0;
          if (recessed) {
            const depth = setback - 0.075;
            const center = -0.075 - depth / 2;
            for (const side of [-1, 1]) {
              box(u + side * (w / 2 + 0.05), m, center, 0.1, h, depth, white);
              box(
                u,
                m + side * (h / 2 + 0.05),
                center,
                w + 0.2,
                0.1,
                depth,
                white,
              );
            }
            group("", u, -0.145, 0, detail.ship, sill);
          }
          group(id, u, -setback, 0, () => {
            root.userData = {
              width: w,
              sill,
              head,
              opening: true,
              floor: root.parent.parent === upper ? 1 : 0,
            };
            panes.push(root);
            for (let i = 0; i <= n; i++)
              box(w * (i / n - 0.5), m, 0, 0.052, h, 0.096, frame);
            for (let y of [sill + 0.025, head - 0.025, ...(rail ? [rail] : [])])
              box(0, y, 0, w, 0.05, 0.105, frame);
            const pane = box(0, m, -0.025, w - 0.04, h - 0.04, 0.025, glass);
            pane.castShadow = false;
            if (slider) {
              for (let i = 1; i < n; i++) {
                let p = w * (i / n - 0.5);
                box(p + 0.05, 1.06, 0.078, 0.025, 0.36, 0.036, steel);
              }
              box(0, head + 0.045, 0.108, w + 0.21, 0.09, 0.09, steel);
            } else {
              if (!blind) return;
              if (!recessed)
                box(0, sill - 0.024, 0.045, w + 0.08, 0.048, 0.25, white);
              // Curtain count is independent of the window frame divisions.
              const key = id
                .toLowerCase()
                .replace(/ window$/, "")
                .replaceAll(" ", "_");
              const unit = (w - 0.04) / 3,
                drop = Math.min(h * blind, h - 0.095);
              for (let i = 0; i < 3; i++) {
                const x = (1 - i) * unit;
                group(
                  id.replace(" window", "") + " curtain " + (i + 1),
                  x,
                  0,
                  0,
                  () => {
                    const panel = root;
                    panel.userData = {
                      kind: "curtain",
                      deviceId: "curtain." + key + "." + (i + 1),
                      floor: panel.parent.userData.floor,
                      index: i,
                    };
                    blinds.push(panel);
                    box(
                      0,
                      head - 0.04,
                      0.076,
                      unit - 0.009,
                      0.067,
                      0.078,
                      steel,
                    );
                    const fabric = box(
                      0,
                      head - drop / 2 - 0.05,
                      0.086,
                      unit - 0.022,
                      drop,
                      0.012,
                      new T.MeshStandardMaterial({
                        color: 0xe6dcc7,
                        transparent: true,
                        opacity: 0.76,
                        depthWrite: false,
                        emissive: 0x000000,
                      }),
                    );
                    fabric.castShadow = false;
                    const hem = box(
                      0,
                      head - drop - 0.05,
                      0.086,
                      unit - 0.016,
                      0.023,
                      0.029,
                      0xb8ad97,
                    );
                    // Invisible full-height target, so raised curtains can be pulled down.
                    const grab = box(0, m, 0.086, unit, h, 0.012, grabArea);
                    grab.castShadow = false;
                    grab.userData.grab = true;
                    const top = head - 0.05,
                      least = 0.05;
                    Object.assign(panel.userData, {
                      top,
                      bottom: top - drop,
                      // open: 0 is fully lowered, 1 is fully raised.
                      setOpen(open) {
                        const length = drop + (least - drop) * open;
                        panel.userData.open = open;
                        fabric.scale.y = length / drop;
                        fabric.position.y = top - length / 2;
                        hem.position.y = top - length;
                      },
                      hem,
                      target: 0,
                    });
                    panel.userData.setOpen(0);
                  },
                );
              }
            }
          });
          if (glazed)
            lowWall(() => {
              box(u, 0.23, 0, w, 0.46, 0.03, lowGlass);
              box(u, 0.01, 0, w, 0.02, 0.1, glassCap);
              box(u, 0.47, 0, w, 0.02, 0.13, glassCap);
              for (let i = 0; i <= n; i++)
                box(a + (w * i) / n, 0.23, 0, 0.05, 0.46, 0.1, frame);
            });
        }
        solid(cursor, width / 2, 0, height);
        extra();
      },
      base,
    );
  }
  function division(build) {
    group("", 0, 0, 0, () => {
      partitions.push(root);
      build();
    });
  }
  function fan(id, label, x, z, ceiling, drop, radius, count, color) {
    group(
      label,
      x,
      z,
      0,
      () => {
        const fixture = root;
        fixture.userData = {
          kind: "fan",
          deviceId: "fan." + id,
          floor: root.parent === upper ? 1 : 0,
        };
        const hub = color === wood ? steel : color;
        cyl(0, drop - 0.045, 0, 0.093, 0.09, hub);
        cyl(0, drop / 2, 0, 0.017, drop, hub);
        cyl(0, 0, 0, 0.123, 0.134, hub);
        cyl(0, -0.078, 0, 0.106, 0.045, 0xffe4a8);
        group("", 0, 0, 0.29, () => {
          for (let i = 0; i < count; i++)
            group("", 0, 0, (i * 2 * Math.PI) / count, () => {
              const blade = box(
                (radius + 0.08) / 2,
                0,
                0,
                radius - 0.08,
                0.026,
                count === 8 ? 0.108 : 0.135,
                color,
                0.012,
              );
              blade.rotation.x = 0.13;
            });
        });
        fans.push({ fixture, rotor: fixture.children.at(-1) });
      },
      ceiling - drop,
    );
  }
  const pi = Math.PI,
    R = pi / 2;
  function slab(x, z, w, d) {
    let t = oak.clone();
    t.repeat.set(w / 4, d / 4);
    box(x, -0.115, z, w, 0.23, d, t);
    box(x, -0.24, z, w + 0.025, 0.08, d + 0.025, white);
  }
  function legs(w, d, h, col) {
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        box((i * w) / 2, h / 2, (j * d) / 2, 0.055, h, 0.055, col);
  }
  function seat(x, z, a, color, frame = wood, n = 1, width = 0.76) {
    group("", x, z, a, () => {
      let w = n * width;
      shadow(0, 0, w + 0.15, 1);
      legs(w - 0.08, 0.66, 0.57, frame);
      box(0, 0.245, 0, w, 0.1, 0.8, frame);
      for (let s of [-1, 1])
        box(s * (w / 2 - 0.02), 0.59, 0, 0.075, 0.07, 0.82, frame, 0.02);
      for (let i = 0; i < w / 0.115; i++)
        box(-w / 2 + 0.055 + i * 0.115, 0.58, -0.39, 0.078, 0.67, 0.05, frame);
      box(0, 0.9, -0.39, w, 0.06, 0.08, frame);
      for (let j = 0; j < n; j++) {
        let u = (j - (n - 1) / 2) * (width - 0.04);
        box(u, 0.38, 0.03, width - 0.05, 0.18, 0.75, color, 0.065);
        box(u, 0.68, -0.29, width - 0.05, 0.55, 0.17, color, 0.065).rotation.x =
          -0.12;
      }
      if (n > 1) {
        box(0.22, 0.94, -0.37, 0.63, 0.03, 0.24, quilt);
        box(0.22, 0.7, -0.49, 0.63, 0.5, 0.025, quilt);
        box(-w * 0.32, 0.61, -0.08, 0.39, 0.39, 0.16, white, 0.07).rotation.z =
          0.24;
      }
    });
  }
  function chair(x, z, a, col = pale) {
    group("", x, z, a, () => {
      shadow(0, 0, 0.55, 0.56);
      legs(0.38, 0.37, 0.45, col);
      box(0, 0.46, 0, 0.46, 0.065, 0.45, col, 0.03);
      for (let i of [-1, 1]) {
        line([i * 0.19, 0.44, -0.18], [i * 0.22, 0.88, -0.24], 0.022, col);
        line([i * 0.18, 0.5, -0.19], [-i * 0.18, 0.83, -0.23], 0.014, col);
      }
      box(0, 0.87, -0.24, 0.49, 0.09, 0.05, col, 0.025);
    });
  }
  function hammock(x, z, a, span = 0) {
    group(
      span
        ? x < 0
          ? "Dining terrace hammock"
          : "Stair terrace hammock"
        : "Indoor hammock",
      x,
      z,
      a,
      () => {
        shadow(0, 0, span * 0.79 || 2.9, 0.8);
        if (span) {
          for (const side of [-1, 1]) {
            let anchor = [(side * span) / 2, 1.76, 0];
            mesh(new T.TorusGeometry(0.047, 0.011, 6, 16), steel, ...anchor);
            for (let j = -4; j <= 4; j++)
              line(anchor, [side * span * 0.39, 1.27, j * 0.017], 0.006, blue);
            for (let j = -10; j < 10; j++) {
              const curve = new T.CatmullRomCurve3(
                [0, 0.5, 1].map((t) => {
                  const u = (j + t) / 10;
                  return new T.Vector3(
                    span * 0.39 * u,
                    0.67 + 0.6 * u * u - (t === 0.5 ? 0.12 : 0),
                    side * 0.48 * (1 - 0.86 * u * u),
                  );
                }),
              );
              mesh(
                new T.TubeGeometry(curve, 6, 0.008, 5, false),
                blue,
                0,
                0,
                0,
              );
            }
          }
        } else {
          for (let s of [-1, 1]) {
            box(0.88 * s, 0.055, 0, 0.12, 0.11, 0.96, wood);
            line([0.78 * s, 0.08, 0], [1.6 * s, 1.26, 0], 0.05, wood);
          }
          box(0, 0.11, 0, 1.65, 0.12, 0.1, wood);
        }
        let pts = [];
        for (let i = 0; i <= 32; i++)
          for (let j = 0; j <= 12; j++) {
            let u = i / 16 - 1,
              v = j / 6 - 1;
            pts.push(
              (span * 0.39 || 1.58) * u,
              (span ? 0.43 : 0.38) + 0.84 * u * u + 0.24 * v * v * (1 - u * u),
              v * 0.48 * (1 - (span ? 0.86 : 1) * u * u),
            );
          }
        let geo = new T.PlaneGeometry(1, 1, 12, 32);
        geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
        geo.computeVertexNormals();
        mesh(
          geo,
          new T.MeshStandardMaterial({ color: blue, side: T.DoubleSide }),
          0,
          0,
          0,
        );
      },
    );
  }
  function tv(w) {
    box(0, 1.54, 0.13, w, w * 0.56, 0.078, black, 0.025);
    box(0, 0.62, 0.26, w * 1.19, 0.22, 0.38, wood, 0.015);
  }
  function ac(x) {
    box(x, 2.46, 0.19, 1.12, 0.31, 0.23, white, 0.05);
    box(x, 2.39, 0.308, 0.99, 0.04, 0.01, black);
  }
  const {
    rise: H,
    shell: [W, D],
    terrace: [tw, td],
  } = sizes;
  const detail = details({
    box,
    mesh,
    line,
    cyl,
    group,
    shadow,
    texture,
    seat,
    glass,
    wood,
    pale,
    white,
    steel,
    black,
    blue,
  });
  // A-04 rotated 180 degrees. Inner terrace face z=-4, rear face z=8.85.
  // Horizontal openings are given in local wall coordinates.
  slab(0, 2.35, W, D);
  slab(0, -4.3 - td / 2, tw, td);
  slab(-1.41, 10, 2.1, 2);
  const gap = (x, w = 0.97) => ["passage", x, w, 0, 2.13];
  const plain = (id, x, w, sill, h) => [id, x, w, sill, sill + h, 2, 0, 0];
  wall(-4.5, -0.125, R, 7.75, 3.5, () => {}, [
    ["Dining window", 1.32, 3.71, 0.84, 2.79, 3, 0, 0.96],
  ]);
  wall(
    4.5,
    -0.125,
    -R,
    7.75,
    6.6,
    () => {
      group("", 0.72, 0, 0, () => detail.door(false));
    },
    [
      ["Stair window", -1.51, 2.25, 2.3, 5.81, 1, 4.08, 0.97],
      ["passage", 0.72, 0.83, 0, 2.02],
    ],
  );
  group("", 4.5, 2.1, -R, detail.tvWall);
  wall(
    1.825,
    3.825,
    pi,
    5.5,
    3.2,
    () => {
      ac(1.9);
      group("", 0.415, 0, 0, () => detail.door(true));
      detail.art();
    },
    [gap(0.415)],
  );
  // V-1 fixed light plus three sliding leaves P-1.
  wall(
    0,
    -4.075,
    0,
    W,
    H,
    () => {
      for (const x of [-4.275, 3.3])
        box(x, H / 2, -0.15, x < 0 ? 0.6 : 2.55, H, 0.15, white);
    },
    [["Terrace doors", -0.975, 6, 0, 3, 4]],
  );

  wall(-4.5, 6.375, R, 5.25, 3.2, () => {}, [
    ["Kitchen window", 0.76, 2.25, 1.2, 3.2, 2, 0, 0.95],
  ]);
  wall(4.5, 6.375, -R, 5.25, 3.2);
  wall(0, 8.925, pi, W, 3.2, () => {}, [
    plain("Bunk window", -2.22, 1.44, 1, 1.3),
    ["Entry window", 0, 1.55, 1.6, 2.3, 2],
    gap(1.41),
  ]);
  wall(0.85, 6.375, R, 4.95, 3.2, () => {}, [gap(0.09, 0.77)]);
  wall(-0.85, 7.45, -R, 2.8, 3.2);
  wall(0, 5.975, 0, 1.7, 3.2);
  wall(0, 4.9, R, 2, 3.2);
  // A-07 paired concrete bunk platforms with a central ladder.
  group("Bunk room", 2.675, 6.375, 0, () => {
    for (const z of [-1.45, 1.45])
      for (const y of [0.36, 1.75]) {
        box(1, y - 0.055, z, 1.5, 0.11, 2, white);
        box(1, y + 0.095, z, 1.43, 0.19, 1.94, blue, 0.045);
        box(
          1,
          y + 0.223,
          z + Math.sign(z) * 0.7,
          0.92,
          0.12,
          0.425,
          white,
          0.05,
        );
      }
    for (let i = 0; i < 7; i++)
      box(1.55 - i * 0.12, 0.25 * (i + 1), 0, 0.26, 0.07, 0.75, wood);
  });
  function bathroom(name, x, z, width, depth, side) {
    group(name, x, z, 0, () => {
      const a = side * (width / 2 - 0.48),
        b = depth / 2;
      box(0, 0.006, 0, width, 0.012, depth, 0xdad9cd);
      box(a, 0.04, 0, 0.92, 0.065, depth, white);
      division(() =>
        box(a - side * 0.46, 1.02, 0.3, 0.02, 2, depth - 0.6, glass),
      );
      box(-side * 1.595, 0.45, b - 0.26, 1.16, 0.88, 0.51, pale);
      box(-side * 1.595, 0.91, b - 0.26, 0.57, 0.11, 0.39, white, 0.05);
      const t = side * 0.68;
      box(t, 0.48, b - 0.12, 0.41, 0.88, 0.215, white, 0.045);
      box(t, 0.23, b - 0.43, 0.42, 0.45, 0.58, white, 0.14);
    });
    root.children.at(-1).userData.floor = root === upper ? 1 : 0;
  }
  group("Ground bathroom", 0, 7.45, 0, () => {
    box(0, 0.04, 0.92, 1.55, 0.07, 0.95, white);
    division(() => box(-0.3, 1, 0.45, 0.94, 2, 0.02, glass));
    box(-0.5, 0.45, -0.95, 0.55, 0.88, 0.8, pale);
    box(-0.5, 0.91, -0.95, 0.39, 0.11, 0.55, white, 0.05);
    box(-0.47, 0.24, -0.04, 0.6, 0.48, 0.42, white, 0.12);
  });
  fan("kitchen", "Kitchen fan", -2.6, 6.2, 3.2, 0.33, 0.69, 3, black);
  fan("dining", "Dining fan", -2.4, -0.92, 6.6, 1.91, 1.03, 8, black);
  fan("living", "Living fan", 2.1, -0.92, 6.6, 1.91, 1.03, 8, black);
  for (const [id, x] of [
    ["Dining side", -2.66],
    ["Center", 0],
    ["Stair side", 2.66],
  ])
    fan(
      "terrace_" + id.toLowerCase().replace(" ", "_"),
      "Terrace fan · " + id,
      x,
      -6.34,
      3.05,
      0.36,
      0.73,
      5,
      white,
    );
  group("Entry", -1.41, 8.925, 0, () => {
    division(() => {
      box(0, 1.065, 0, 0.97, 2.13, 0.065, wood);
      cyl(0.38, 1.12, 0.07, 0.022, 0.78, steel);
    });
    division(() => {
      for (let i of [-1, 1]) box(i * 1.12, 1.3, 1.55, 0.21, 2.6, 0.4, 0xb6ab98);
      box(0, 2.52, 1.55, 2.45, 0.28, 0.4, 0xb6ab98);
    });
  });
  group("Kitchen", -4.425, 3.9, 0, () => {
    function cabinets(x, z, a, len, n, high = false) {
      group("", x, z, a, () => {
        for (let i = 0; i < n; i++) {
          let u = (len / n) * (i - (n - 1) / 2);
          box(u, 0.44, 0, len / n - 0.012, 0.86, 0.61, pale, 0.009);
          box(u, 0.74, 0.316, 0.24, 0.019, 0.025, steel);
          if (high) {
            box(u, 1.92, -0.12, len / n - 0.012, 0.76, 0.38, pale);
            box(u, 1.61, 0.08, 0.23, 0.022, 0.02, steel);
          }
        }
        box(0, 0.9, 0, len, 0.055, 0.64, 0xb72232, 0.012);
      });
    }
    cabinets(0.31, 2.475, R, 3.69, 6);
    cabinets(0.965, 4.63, pi, 0.69, 2, true);
    cabinets(2.285, 4.63, pi, 0.46, 1, true);
    cabinets(1.265, 0.31, 0, 2.53, 4);
    box(1.265, 0.93, 0.28, 2.53, 0.06, 0.73, 0xb72232, 0.02);
    for (let x of [0.47, 1.29, 2.12]) {
      cyl(x, 0.37, -0.41, 0.036, 0.72, steel);
      cyl(x, 0.05, -0.41, 0.21, 0.05, white);
      cyl(x, 0.74, -0.41, 0.22, 0.08, white);
      cyl(x, 2.1, 0.22, 0.155, 0.21, red);
      cyl(x, 2.7, 0.22, 0.008, 1.0, red);
    }
    box(0.34, 0.94, 1.715, 0.44, 0.03, 0.8, steel);
    cyl(0.16, 1.09, 1.73, 0.022, 0.34, steel);
    box(0.25, 1.24, 1.73, 0.21, 0.03, 0.034, steel);
    box(1.68, 0.46, 4.625, 0.75, 0.92, 0.64, steel);
    box(1.68, 0.44, 4.295, 0.64, 0.56, 0.04, black);
    box(1.68, 0.93, 4.625, 0.74, 0.025, 0.61, black);
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        cyl(1.68 + 0.17 * i, 0.953, 4.625 + 0.14 * j, 0.1, 0.02, steel);
    box(1.68, 1.72, 4.63, 0.84, 0.09, 0.6, steel);
    box(1.68, 2.14, 4.78, 0.34, 0.8, 0.31, steel);
    box(0.965, 1.1, 4.63, 0.53, 0.32, 0.43, black, 0.02);
    box(3.16, 0.51, 2.88, 0.64, 1, 1.16, white, 0.03);
    box(4.02, 1.15, 0.43, 0.64, 2.3, 0.82, pale);
    group("Refrigerator", 3.965, 1.36, 0, () => {
      box(0, 0.92, 0, 0.74, 1.84, 0.97, steel, 0.025);
      for (let i of [-1, 1]) {
        box(-0.38, 1.2, i * 0.24, 0.06, 1.23, 0.47, steel, 0.012);
        cyl(-0.44, 1.22, i * 0.065, 0.016, 0.78, steel);
      }
      box(-0.41, 0.5, 0, 0.06, 0.03, 0.81, black);
      box(0.05, 2.1, 0, 0.63, 0.45, 0.97, pale);
    });
  });
  group("Dining table", -2.96, 0.0, 0, () => {
    let [w, d] = sizes.table;
    shadow(0, 0, w, d);
    legs(w - 0.22, d - 0.3, 0.75, wood);
    box(0, 0.78, 0, w, 0.09, d, pale, 0.025);
    for (let s of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        chair(0.84 * s, 0.81 * i, -R * s);
        box(0.32 * s, 0.83, i * 0.81, 0.4, 0.009, 0.53, i % 2 ? blue : red);
        cyl(0.32 * s, 0.841, i * 0.81, 0.132, 0.012, white);
      }
      chair(0, s * (d / 2 + 0.28), s > 0 ? pi : 0);
    }
  });
  group("Living room", 2.22, 2.01, 0, detail.living);
  hammock(-0.14, -3.2, -0.08);
  group("Round table", 2.21, -1.59, 0, () => {
    shadow(0, 0, 1.4, 1.4);
    cyl(0, 0.73, 0, 0.64, 0.06, white);
    cyl(0, 0.38, 0, 0.078, 0.72, white);
    cyl(0, 0.04, 0, 0.33, 0.06, white);
    for (let a of [0, pi, -R, R])
      chair(-Math.sin(a) * 0.86, -Math.cos(a) * 0.86, a, blue);
  });
  group("Terrace", 0, -6.345, 0, () => {
    seat(-0.2, 0.97, pi, red, pale, 3);
    seat(-0.62, -0.87, 0, red, pale);
    seat(0.28, -0.87, 0, red, pale);
    seat(-1.99, 0, R, blue, pale);
    seat(1.56, 0, -R, pale, pale);
    box(-0.21, 0.36, 0, 1.25, 0.09, 0.67, wood);
    group("", -0.21, 0, 0, () => legs(1.08, 0.56, 0.34, wood));
    shadow(-0.21, 0, 1.3, 0.7);
    for (let x of [-4.325, 2.375]) {
      box(x, 1.525, -1.795, 0.5, 3.05, 0.5, pale);
      const hookX = x < 0 ? -4.06 : 2.27,
        postX = x < 0 ? x + 0.21 : x,
        dx = postX - hookX;
      hammock(
        (postX + hookX) / 2,
        0.3025,
        Math.atan2(3.655, dx),
        Math.hypot(dx, 3.655),
      );
      box(x + 0.26, 1.48, -1.795, 0.04, 0.83, 0.31, quilt);
    }
    for (let j of [-1, 0, 1])
      line(
        [3.48, 1.27, -0.49],
        [3.48 + 0.49 * Math.sin(j * 2.1), 0, -0.49 + 0.49 * Math.cos(j * 2.1)],
        0.023,
        black,
      );
    line([3.48, 1.05, -0.18], [3.48, 1.57, -0.89], 0.103, black);
  });
  const { treads, going, width } = sizes.stair,
    run = treads * going;
  group("Stairs", 3.975, 1.8 - run, 0, () => {
    for (let i = 0; i < treads; i++) {
      const y = (H * (i + 1)) / (treads + 1);
      box(0, y - 0.05, (i + 0.5) * going, width, 0.1, going + 0.04, oak);
      group("", 0, i * going - 0.013, 0, () =>
        box(0, y + 0.001, 0, width, 0.003, 0.014, 0x886548),
      );
    }
    division(() => {
      for (let i = 0; i <= 6; i++)
        cyl(-0.42, 0.5 + (H * i) / 6, (run * i) / 6, 0.021, 1, steel);
      line([-0.42, 1, 0], [-0.42, H + 1, run], 0.029, steel);
      box(
        -0.42,
        H / 2 + 0.54,
        run / 2,
        0.016,
        0.78,
        Math.hypot(run, H),
        glass,
      ).rotation.x = -Math.atan(H / run);
    });
  });
  root = upper;
  upper.position.y = H;
  slab(0, 5.4, W, 7.2);
  division(() => {
    box(-0.45, 0.45, 1.82, 7.95, 0.9, 0.025, glass);
    box(-0.45, 0.92, 1.82, 7.95, 0.045, 0.045, steel);
    for (let i = 0; i <= 7; i++)
      cyl(-4.425 + (7.95 * i) / 7, 0.46, 1.82, 0.022, 0.92, steel);
    box(-2.83, 0.7, 1.82, 0.52, 0.53, 0.085, blue, 0.02);
  });
  wall(0, 8.925, pi, W, 2.9, () => {}, [
    plain("Lifebuoy bath rear window", -2.93, 1, 1.35, 0.7),
    plain("Sailboat bath rear window", 2.93, 1, 1.35, 0.7),
  ]);
  wall(0, 8.075, R, 1.55, 2.9);
  wall(0, 3.575, R, 0.85, 2.9);
  wall(0, 5.575, 0, 1.55, 2.9);
  for (const s of [-1, 1]) {
    const label = s === 1 ? "Lifebuoy" : "Sailboat";
    wall(s * 4.5, 8.075, -s * R, 1.55, 2.9, () => {}, [
      plain(label + " bath side window", 0, 1.55, 1.35, s === 1 ? 0.96 : 1.16),
    ]);
    wall(s * 2.25, 7.225, 0, 4.5, 2.9, () => {}, [gap(-s * 1.79, 0.77)]);
    bathroom(label + " bathroom", s * 2.25, 8.075, 4.35, 1.55, s);
    wall(s * 0.85, 5.575, -s * R, 3.15, 2.9, () => {}, [gap(-0.89, 0.77)]);
    wall(s * 0.425, 4, 0, 0.85, 2.9);
    // Wardrobe shelves along the closed side of each walk-in.
    for (const y of [0.32, 1.86])
      box(-s * 0.53, y, 5.575 - 0.785 * s, 0.47, 0.055, 1.36, pale);
    wall(
      s * 4.5,
      5.15,
      -s * R,
      4.3,
      2.9,
      () => {},
      s === 1
        ? [["Lifebuoy window", 0.11, 1.8, 0.8, 2.31, 2, 0, 0.95]]
        : [["Sailboat window", -0.465, 2.25, 0.05, 2.51, 2, 1.01]],
    );
    if (s === -1)
      wall(-4.5, 2.4, R, 1.2, 2.9, () => {}, [
        ["Gallery window", -0.025, 0.97, 0, 2.13],
      ]);
    else wall(4.5, 2.4, -R, 1.2, 2.9);
    fan(
      s === 1 ? "lifebuoy" : "sailboat",
      label + " fan",
      s * 2.675,
      5.15,
      2.9,
      0.4,
      0.72,
      5,
      wood,
    );
    group("", s * 3.16, 3.075, 0, () => tv(1.22));
    group("", s * 0.85, s > 0 ? 6.34 : 4.85, s * R, () => ac(0));
    division(() => {
      box(s * 0.975, 1.065, 3.635, 0.06, 2.13, 0.97, wood);
      cyl(s * 1.045, 1, 4, 0.028, 0.1, steel);
    });
    group(
      s === 1 ? "Lifebuoy bedroom" : "Sailboat bedroom",
      2.675 * s,
      5.99,
      pi,
      () => {
        let [w, d] = sizes.bed;
        shadow(0, 0, w, d);
        box(0, 0.28, 0, w, 0.54, d, pale, 0.045);
        box(0, 0.66, 0, w, 0.28, d, white, 0.08);
        box(0, 0.63, -1.07, w + 0.12, 1.23, 0.12, pale, 0.04);
        box(0, 0.76, 0.23, w + 0.13, 0.23, d - 0.37, quilt, 0.09);
        for (let i of [-1, 1]) {
          box(i * 0.48, 0.89, -0.65, 0.82, 0.19, 0.47, white, 0.09);
          box(i * 1.34, 0.32, -0.77, 0.51, 0.58, 0.49, pale, 0.024);
          shadow(i * 1.34, -0.77, 0.6, 0.53);
          for (let y of [0.23, 0.46])
            box(i * 1.34, y, -0.5, 0.12, 0.025, 0.04, wood);
        }
        division(() => {
          if (s === 1) {
            mesh(
              new T.TorusGeometry(0.28, 0.06, 12, 40),
              white,
              0,
              1.85,
              -1.12,
            );
            for (let a = 0; a < 4; a++)
              box(
                0.28 * Math.cos(a * R),
                1.85 + 0.28 * Math.sin(a * R),
                -1.11,
                0.135,
                0.135,
                0.135,
                blue,
                0.025,
              );
          } else {
            box(0, 1.85, -1.12, 1.45, 0.84, 0.045, black);
            let sail = new T.Shape();
            sail.moveTo(-0.31, 0);
            sail.lineTo(0.08, 0.54);
            sail.lineTo(0.05, 0);
            mesh(new T.ShapeGeometry(sail), pale, 0, 1.67, -1.09);
            box(0, 1.62, -1.09, 0.61, 0.06, 0.01, wood);
          }
        });
      },
    );
  }
  wall(
    0,
    3.075,
    0,
    W,
    2.9,
    () => {
      mesh(new T.TorusGeometry(0.36, 0.043, 8, 32), wood, 0, 1.5, -0.12);
      for (let i = 0; i < 4; i++)
        box(0, 1.5, -0.12, 1, 0.04, 0.04, wood).rotation.z = (i * pi) / 4;
    },
    [gap(-1.41), gap(1.41)],
  );
  // Open terrace above the covered patio and return to the gallery door.
  group("Upper terrace", -1.275, -6.55, 0, () => {
    slab(0, 0, 8.6, 4.5);
    slab(-3.8, 5.9, 1, 7.3);
    division(() => {
      box(0, 0.55, -2.23, 8.6, 1.1, 0.025, glass);
      box(4.28, 0.55, 0, 0.025, 1.1, 4.5, glass);
      box(-4.28, 0.55, 5.9, 0.025, 1.1, 7.3, glass);
      box(-4.28, 0.55, 0, 0.025, 1.1, 4.5, glass);
      box(0, 1.11, -2.23, 8.6, 0.03, 0.06, glassCap);
      box(4.28, 1.11, 0, 0.06, 0.03, 4.5, glassCap);
      box(-4.28, 1.11, 3.65, 0.06, 0.03, 11.8, glassCap);
    });
  });
  root.children.at(-1).userData.floor = 1;
  const highWindows = new T.Group();
  ground.add(highWindows);
  root = highWindows;
  highWindows.position.y = 3.5;
  wall(
    0,
    -4.075,
    0,
    W,
    3.1,
    () => {},
    [["Terrace upper window", -0.975, 6, 0.2, 3.1, 3, 0, 0.96]],
    0.00001,
  );
  wall(
    -4.5,
    -1.1,
    R,
    5.8,
    3.1,
    () => {},
    [["Dining upper window", 0.25, 4.7, 0.2, 3.1, 3, 0, 0.96]],
    0.00001,
  );
  return {
    ground,
    upper,
    highWindows,
    objects,
    fans,
    blinds,
    panes,
    cut(camera, mode = "Auto") {
      const dir = camera.getWorldDirection(new T.Vector3());
      for (const w of walls) {
        const n = new T.Vector3(0, 0, 1).applyQuaternion(w.quaternion);
        // Keep the floor boundary for every wall, including in plan view.
        const tall =
          mode === "Full" ||
          (mode === "Auto" && n.dot(dir) < -0.07 && dir.y > -0.97);
        for (const child of w.children) {
          const outline = low.includes(child);
          // High hall walls stand on the upper floor, so they need it in view.
          child.visible = outline
            ? !tall && (upper.visible || !child.userData.high)
            : tall;
          if (outline)
            child.scale.y =
              mode === "Low" ? 1 : mode === "Outline" ? 0.125 : 1.5;
        }
      }
      for (const d of partitions)
        d.visible = mode === "Full" || mode === "Auto";
    },
  };
}
