import { details } from "./details.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
// Metres. +Y up, +Z towards entrance, +X towards stairs.
export const sizes = {
  hall: [10, 7],
  kitchen: [4.35, 4.1],
  terrace: [10, 3.3],
  bedrooms: [
    [4.9, 4.1],
    [4.9, 4.1],
  ],
  rise: 3.1,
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
  function put(o, x, y, z) {
    o.position.set(x, y, z);
    root.add(o);
    return o;
  }
  function mesh(g, col, x, y, z) {
    let m = put(new T.Mesh(g, mat(col)), x, y, z);
    m.castShadow = col !== glass;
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
        function solid(a, b, y, t) {
          if (b - a < 0.001 || t - y < 0.001) return;
          box((a + b) / 2, (t + y) / 2, 0, b - a, t - y, 0.17, white);
          if (y === 0 && !base) {
            group("", 0, 0, 0, () => {
              low.push(root);
              root.userData.wallOutline = true;
              box((a + b) / 2, 0.23, 0, b - a, 0.46, 0.17, white);
              box((a + b) / 2, 0.47, 0, b - a, 0.02, 0.18, 0x8c7560);
            });
          }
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
          solid(a, b, 0, sill);
          solid(a, b, head, height);
          cursor = b;
          let h = head - sill,
            m = (head + sill) / 2;
          const frame = 0xd7d9d5;
          if (id === "passage") continue;
          const slider = id === "Terrace doors";
          group(id, u, 0, 0, () => {
            root.userData = {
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
                    box(
                      0,
                      head - drop - 0.05,
                      0.086,
                      unit - 0.016,
                      0.023,
                      0.029,
                      0xb8ad97,
                    );
                  },
                );
              }
            }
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
    hall: [W, D],
    kitchen: [K, L],
    terrace: [tw, td],
    rise: H,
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
  slab(0, -0.5, W, D);
  slab(-5 + K / 2, 3 + L / 2, K, L);
  slab(0, -4 - td / 2, tw, td);
  slab(-1.85, 8.1, 2.45, 2);
  // Separate clerestories and lower openings. Local offsets estimated from photos.
  wall(-5, -0.5, R, 7, 2.95, () => {}, [
    ["Dining window", 0.94, 3.42, 0.73, 2.48, 3, 0, 0.96],
  ]);
  wall(
    5,
    -0.5,
    -R,
    7,
    5.9,
    () => {
      group("", -1.53, 0, 0, detail.ship, 1.94);
      group("", 0.54, 0, 0, () => detail.door(false));
    },
    [
      ["Stair window", -1.53, 1.82, 1.94, 4.96, 1, 3.43, 0.97],
      ["passage", 0.54, 0.83, 0, 2.02],
    ],
  );
  group("", 5, 1.45, -R, detail.tvWall);
  wall(
    2.18,
    3,
    pi,
    5.65,
    2.95,
    () => {
      ac(2.24);
      group("", 1.54, 0, 0, () => detail.door(true));
      detail.art();
    },
    [["passage", 1.54, 0.96, 0, 2.18]],
  );
  wall(0, -4, 0, 10, 2.95, () => {}, [
    ["Terrace doors", -0.96, 6.08, 0, 2.6, 5],
  ]);
  wall(-5, 5.05, R, L, 2.9, () => {}, [
    ["Kitchen window", 0.32, 2.26, 1, 2.64, 2, 0, 0.95],
  ]);
  wall(-0.65, 5.05, -R, L, 2.9);
  wall(-2.825, 7.1, pi, 4.35, 2.9, () => {}, [
    ["Entry window", -1.85, 0.48, 1.36, 1.81],
    ["passage", -1.025, 1, 0, 2.3],
  ]);
  fan("kitchen", "Kitchen fan", -2.75, 5.05, 2.79, 0.33, 0.69, 3, black);
  fan("dining", "Dining fan", -2.62, -0.92, 5.9, 1.91, 1.03, 8, black);
  fan("living", "Living fan", 2.26, -0.92, 5.9, 1.91, 1.03, 8, black);
  for (const [id, x] of [
    ["Dining side", -2.66],
    ["Center", 0],
    ["Stair side", 2.66],
  ])
    fan(
      "terrace_" + id.toLowerCase().replace(" ", "_"),
      "Terrace fan · " + id,
      x,
      -5.68,
      2.83,
      0.36,
      0.73,
      5,
      white,
    );
  group("Entry", -1.8, 7.1, 0, () => {
    division(() => {
      box(0, 1.15, 0, 1, 2.3, 0.065, wood);
      cyl(0.38, 1.12, 0.07, 0.022, 0.78, steel);
    });
    division(() => {
      for (let i of [-1, 1]) box(i * 1.12, 1.3, 1.55, 0.21, 2.6, 0.4, 0xb6ab98);
      box(0, 2.52, 1.55, 2.45, 0.28, 0.4, 0xb6ab98);
    });
  });
  group("Kitchen", -5, 3, 0, () => {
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
    cabinets(0.33, 2.05, R, 2.8, 5);
    cabinets(1.255, 3.77, pi, 1.25, 3, true);
    cabinets(1.51, 0.32, 0, 3, 5);
    box(1.51, 0.93, 0.25, 3, 0.06, 0.91, 0xb72232, 0.02);
    for (let x of [0.5, 1.5, 2.5]) {
      cyl(x, 0.37, -0.41, 0.036, 0.72, steel);
      cyl(x, 0.05, -0.41, 0.21, 0.05, white);
      cyl(x, 0.74, -0.41, 0.22, 0.08, white);
      cyl(x, 2.1, 0.22, 0.155, 0.21, red);
      cyl(x, 2.55, 0.22, 0.008, 0.7, red);
    }
    box(0.34, 0.94, 1.74, 0.44, 0.03, 0.8, steel);
    cyl(0.16, 1.09, 1.73, 0.022, 0.34, steel);
    box(0.25, 1.24, 1.73, 0.21, 0.03, 0.034, steel);
    box(2.29, 0.46, 3.76, 0.75, 0.92, 0.64, steel);
    box(2.29, 0.44, 3.43, 0.64, 0.56, 0.04, black);
    box(2.29, 0.93, 3.76, 0.74, 0.025, 0.61, black);
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        cyl(2.29 + 0.17 * i, 0.953, 3.76 + 0.14 * j, 0.1, 0.02, steel);
    box(2.29, 1.72, 3.77, 0.84, 0.09, 0.6, steel);
    box(2.29, 2.14, 3.9, 0.34, 0.8, 0.31, steel);
    box(1.58, 1.1, 3.8, 0.53, 0.32, 0.43, black, 0.02);
    box(4, 0.51, 2.85, 0.64, 1, 1.16, white, 0.03);
    box(4, 1.15, 0.43, 0.64, 2.3, 0.82, pale);
    group("Refrigerator", 3.94, 1.36, 0, () => {
      box(0, 0.92, 0, 0.74, 1.84, 0.97, steel, 0.025);
      for (let i of [-1, 1]) {
        box(-0.38, 1.2, i * 0.24, 0.06, 1.23, 0.47, steel, 0.012);
        cyl(-0.44, 1.22, i * 0.065, 0.016, 0.78, steel);
      }
      box(-0.41, 0.5, 0, 0.06, 0.03, 0.81, black);
      box(0.05, 2.1, 0, 0.63, 0.45, 0.97, pale);
    });
  });
  group("Dining table", -3.32, -0.31, 0, () => {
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
  group("Living room", 2.65, 1.28, 0, detail.living);
  hammock(0.28, -3.13, -0.08);
  group("Round table", 2.67, -1.78, 0, () => {
    shadow(0, 0, 1.4, 1.4);
    cyl(0, 0.73, 0, 0.64, 0.06, white);
    cyl(0, 0.38, 0, 0.078, 0.72, white);
    cyl(0, 0.04, 0, 0.33, 0.06, white);
    for (let a of [0, pi, -R, R])
      chair(-Math.sin(a) * 0.86, -Math.cos(a) * 0.86, a, blue);
  });
  group("Terrace", 0, -5.65, 0, () => {
    seat(-0.2, 0.97, pi, red, pale, 3);
    seat(-0.62, -0.87, 0, red, pale);
    seat(0.28, -0.87, 0, red, pale);
    seat(-1.99, 0, R, blue, pale);
    seat(1.56, 0, -R, pale, pale);
    box(-0.21, 0.36, 0, 1.25, 0.09, 0.67, wood);
    group("", -0.21, 0, 0, () => legs(1.08, 0.56, 0.34, wood));
    shadow(-0.21, 0, 1.3, 0.7);
    for (let x of [-4.25, 4.25]) {
      box(x, 1.4, -1.46, 0.35, 2.8, 0.37, pale);
      const hookX = x < 0 ? -4.48 : 2.31,
        dx = x - hookX;
      hammock((x + hookX) / 2, 0.14, Math.atan2(2.8, dx), Math.hypot(dx, 2.8));
      box(x + 0.2, 1.48, -1.46, 0.04, 0.83, 0.31, quilt);
    }
    for (let j of [-1, 0, 1])
      line(
        [2.67, 1.27, -0.49],
        [2.67 + 0.49 * Math.sin(j * 2.1), 0, -0.49 + 0.49 * Math.cos(j * 2.1)],
        0.023,
        black,
      );
    line([2.67, 1.05, -0.18], [2.67, 1.57, -0.89], 0.103, black);
  });
  group("Stairs", 4.39, -3.36, 0, () => {
    for (let i = 0; i < 17; i++) {
      let h = (H * (i + 1)) / 17;
      box(0, h - 0.057, i * 0.308, 1.18, 0.114, 0.31, oak);
    }
    division(() => {
      for (let i = 0; i <= 4; i++)
        cyl(-0.55, 0.64 + (H * i) / 4, (5.24 * i) / 4, 0.025, 1.04, steel);
      line([-0.55, 1.14, 0], [-0.55, H + 1.14, 5.24], 0.034, steel);
      box(-0.55, H / 2 + 0.63, 2.62, 0.016, 0.92, 6.09, glass).rotation.x =
        -Math.atan(H / 5.24);
    });
  });
  root = upper;
  upper.position.y = H;
  slab(0, 5.05, 10, 4.1);
  slab(0, 2.44, 10, 1.12);
  division(() => {
    box(-0.62, 0.55, 1.92, 8.66, 1.06, 0.025, glass);
    box(-0.62, 1.1, 1.92, 8.66, 0.05, 0.05, steel);
    for (let i = 0; i < 7; i++)
      cyl(-4.92 + 1.43 * i, 0.55, 1.92, 0.024, 1.1, steel);
    box(-2.83, 0.87, 1.92, 0.52, 0.53, 0.085, blue, 0.02);
  });
  wall(0, 7.1, pi, 10, 2.8);
  for (let s of [-1, 1]) {
    wall(
      5 * s,
      5.05,
      -s * R,
      4.1,
      2.8,
      () => {},
      s === 1
        ? [["Lifebuoy window", 0.12, 1.87, 0.8, 2.42, 1, 0, 0.95]]
        : [["Sailboat window", 0.02, 2.68, 0.12, 2.48, 2, 1.04]],
    );
    if (s === -1)
      wall(-5, 2.49, R, 1.02, 2.8, () => {}, [
        ["Gallery window", 0, 0.85, 0.14, 2.48],
      ]);
    fan(
      s === 1 ? "lifebuoy" : "sailboat",
      s === 1 ? "Lifebuoy fan" : "Sailboat fan",
      s * 2.56,
      4.98,
      2.8,
      0.4,
      0.72,
      5,
      wood,
    );
    wall(3.86 * s, 3, 0, 2.28, 2.8);
    group("", 3.86 * s, 3, 0, () => tv(1.22));
    wall(1.1 * s, 3, 0, 1.1, 2.8, () => ac(0));
    group(
      s === 1 ? "Lifebuoy bedroom" : "Sailboat bedroom",
      2.73 * s,
      5.86,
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
  wall(0, 5.05, R, 4.1, 2.8);
  for (let s of [-1, 1]) {
    division(() => {
      box(s * 1.7, 1.08, 3.46, 0.065, 2.16, 0.91, wood);
      cyl(s * 1.76, 1, 3.82, 0.032, 0.1, steel);
      box(s * 2.185, 2.48, 3, 1.07, 0.64, 0.15, white);
    });
  }
  wall(0, 3, 0, 1.1, 2.8, () => {
    mesh(new T.TorusGeometry(0.36, 0.043, 8, 32), wood, 0, 1.5, 2.88);
    for (let i = 0; i < 4; i++)
      box(0, 1.5, 2.88, 1, 0.04, 0.04, wood).rotation.z = (i * pi) / 4;
  });
  const highWindows = new T.Group();
  ground.add(highWindows);
  root = highWindows;
  highWindows.position.y = 2.95;
  wall(
    0,
    -4,
    0,
    10,
    2.95,
    () => {},
    [["Terrace upper window", -0.96, 6, 0.29, 2.86, 3, 0, 0.96]],
    0.001,
  );
  wall(
    -5,
    -1.05,
    R,
    5.9,
    2.95,
    () => {},
    [["Dining upper window", 0.53, 4.26, 0.29, 2.86, 3, 0, 0.96]],
    0.001,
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
          child.visible = outline ? !tall : tall;
          if (outline)
            child.scale.y =
              mode === "Low" ? 1 : mode === "Outline" ? 0.125 : 0.25;
        }
      }
      for (const d of partitions)
        d.visible = mode === "Full" || (mode === "Auto" && dir.y > -0.97);
    },
  };
}
