import * as T from "three";

// Dimensioned in metres. Furniture views use the same local axes as the wall.
export function details({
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
}) {
  const R = Math.PI / 2,
    walnut = 0x713823,
    dark = 0x422018,
    brass = 0xdca24f;
  function face(points, z, color) {
    const path = new T.Shape(points.map((p) => new T.Vector2(...p)));
    return mesh(
      new T.ShapeGeometry(path),
      new T.MeshStandardMaterial({ color, side: T.DoubleSide }),
      0,
      0,
      z,
    );
  }
  function oval(x, y, z, w, h, d, col) {
    const m = mesh(new T.SphereGeometry(1, 16, 10), col, x, y, z);
    m.scale.set(w / 2, h / 2, d / 2);
    return m;
  }
  function ship() {
    box(0, -0.022, 0.185, 1.82, 0.055, 0.43, white);
    group("Window ship", 0, 0.242, 0, () => {
      box(0, 0.022, 0, 0.58, 0.04, 0.15, dark, 0.01);
      for (const x of [-0.19, 0.19]) cyl(x, 0.08, 0, 0.014, 0.095, brass);
      oval(0.015, 0.148, 0, 1.02, 0.159, 0.192, white);
      box(0.035, 0.2, 0, 1.02, 0.09, 0.19, walnut, 0.04);
      for (const s of [-1, 1]) {
        for (const y of [0.18, 0.222]) {
          box(0.03, y, s * 0.094, 1, 0.032, 0.009, brass);
          for (let i = 0; i < 13; i++)
            box(-0.402 + i * 0.071, y, s * 0.1, 0.025, 0.019, 0.007, dark);
        }
      }
      box(0.014, 0.256, 0, 1.09, 0.025, 0.21, dark, 0.009);
      line([-0.43, 0.224, 0], [-0.8, 0.475, 0], 0.009, walnut);
      const rope = (a, b) =>
        line([...a, 0.023], [...b, 0.023], 0.0024, 0x43362d);
      let prev = [-0.79, 0.475];
      for (const [x, h] of [
        [-0.31, 0.913],
        [0.025, 0.997],
        [0.338, 0.868],
      ]) {
        const top = [x, h];
        rope(prev, top);
        prev = top;
        line([x, 0.25, 0], [x, h + 0.045, 0], 0.009, walnut);
        for (let j = -2; j <= 2; j++)
          rope([x + j * 0.064, 0.27], [x, h - 0.15]);
        for (let j = 0; j < 3; j++) {
          const y = h - 0.085 - (j * (h - 0.34)) / 3,
            w = 0.088 + j * 0.023;
          line(
            [x - w - 0.017, y, 0.035],
            [x + w + 0.017, y, 0.035],
            0.006,
            dark,
          );
          const bottom = y - (h - 0.41) / 3;
          face(
            [
              [x - w, y],
              [x + w, y],
              [x + w + 0.014, bottom],
              [x, bottom - 0.022],
              [x - w - 0.014, bottom],
            ],
            0.04,
            0xf3dc95,
          );
          cyl(x, y + 0.01, 0, 0.023, 0.018, dark);
        }
        face(
          [
            [x, h + 0.044],
            [x + 0.09, h + 0.02],
            [x, h - 0.004],
          ],
          0.009,
          0xb52a23,
        );
      }
      rope(prev, [0.555, 0.253]);
      rope([-0.782, 0.465], [-0.32, 0.895]);
      face(
        [
          [-0.727, 0.46],
          [-0.347, 0.851],
          [-0.417, 0.39],
        ],
        0.032,
        0xf3df9b,
      );
      face(
        [
          [0.375, 0.777],
          [0.566, 0.559],
          [0.414, 0.371],
        ],
        0.032,
        0xf3df9b,
      );
    });
  }
  function door(open) {
    const w = open ? 0.96 : 0.83,
      h = open ? 2.18 : 2.02;
    for (const s of [-1, 1])
      box(s * (w / 2 + 0.026), h / 2, 0.02, 0.075, h, 0.225, dark);
    box(0, h + 0.022, 0.02, w + 0.13, 0.075, 0.225, dark);
    if (open) {
      // Limit the model to the visible threshold.
      box(0, 1.09, -1.01, 1.08, 2.18, 0.04, 0x252329);
      for (const s of [-1, 1])
        box(s * 0.51, 1.09, -0.53, 0.05, 2.18, 0.95, 0x645750);
      box(0, 0.002, -0.5, 1, 0.014, 1, walnut);
      box(0, 2.18, -0.5, 1, 0.014, 1, dark);
    } else box(0, h / 2, -0.062, w, h, 0.042, dark);
    group(
      open ? "Room door" : "Under-stair door",
      open ? w / 2 : -w / 2,
      0,
      open ? -1.17 : 0,
      () => {
        const s = open ? -1 : 1;
        box((s * w) / 2, h / 2, 0, w - 0.016, h - 0.03, 0.055, dark);
        for (let j = 0; j < 10; j++)
          box(
            (s * w) / 2,
            0.065 + ((j + 0.5) * (h - 0.13)) / 10,
            0,
            w - 0.1,
            (h - 0.13) / 10 - 0.007,
            0.066,
            0x623123,
            0.003,
          );
        for (let f of [-1, 1]) {
          line(
            [s * (w - 0.105), 0.98, 0.034 * f],
            [s * (w - 0.105), 0.98, 0.1 * f],
            0.025,
            steel,
          );
          line(
            [s * (w - 0.105), 0.98, 0.1 * f],
            [s * (w - 0.23), 0.98, 0.1 * f],
            0.012,
            steel,
          );
        }
      },
    );
  }
  function tvWall() {
    const screen = texture((c) => {
      const g = c.createLinearGradient(0, 0, 0, 512);
      [
        [0, "#cee0eb"],
        [0.39, "#a3bbcf"],
        [0.4, "#63889a"],
        [1, "#112c45"],
      ].forEach(([p, v]) => g.addColorStop(p, v));
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 35; i++) {
        c.beginPath();
        for (let x = 0; x <= 512; x += 4)
          c.lineTo(
            x,
            228 +
              i * 7 +
              Math.sin(x / 47 + i * 0.37) * 12 +
              4 * Math.sin(x / 11 + i),
          );
        c.strokeStyle = i % 6 ? "#e3f4fa39" : "#ffffff99";
        c.lineWidth = i % 6 ? 1 : 4;
        c.stroke();
      }
      c.scale(1, 1.75);
      c.fillStyle = "#17344a";
      c.font = "17px sans-serif";
      c.fillText("Bienvenidos a", 26, 43);
      c.font = "bold 35px sans-serif";
      c.fillText("Guasacasa!", 25, 82);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = ["#ede9e1", "#dc4140", "#274963", "#499397"][i];
        c.fillRect(26 + 64 * i, 235, 55, 30);
      }
    });
    group("Living TV", 0, 0, 0, () => {
      box(0, 1.51, 0.127, 1.63, 0.936, 0.075, black, 0.015);
      mesh(
        new T.PlaneGeometry(1.59, 0.895),
        new T.MeshBasicMaterial({ map: screen }),
        0,
        1.51,
        0.168,
      );
      box(0, 0.704, 0.254, 2.05, 0.232, 0.345, dark, 0.012);
      for (let i = -1; i <= 1; i++)
        box(i * 0.68, 0.702, 0.43, 0.67, 0.22, 0.026, walnut, 0.006);
      box(0, 0.425, 0.237, 0.58, 0.042, 0.29, walnut);
      box(0, 0.503, 0.235, 0.18, 0.122, 0.164, black);
      for (let i = 0; i < 4; i++)
        oval(-0.86 + i * 0.138, 0.858, 0.27, 0.076, 0.073, 0.07, blue);
      box(-0.244, 0.877, 0.246, 0.235, 0.105, 0.116, white, 0.012);
      for (let i of [-1, 1])
        cyl(-0.244 + 0.095 * i, 0.996, 0.232, 0.009, 0.169, white);
      for (let i = 0; i < 3; i++) {
        let x = 0.592 + i * 0.13,
          y = 0.942 + i * 0.093;
        cyl(x, (0.82 + y) / 2, 0.249, 0.006, y - 0.82, steel);
        oval(x, y, 0.249, 0.199, 0.076, 0.042, [steel, brass, pale][i]);
      }
    });
    for (let i = 0; i < 5; i++) {
      const x = 1.034 + (i % 2) * 0.24,
        y = 1.218 + i * 0.195;
      if (i === 1 || i === 3) {
        oval(x, y, 0.122, 0.192, 0.104, 0.041, dark);
        face(
          [
            [x - 0.063, y],
            [x - 0.16, y + 0.057],
            [x - 0.16, y - 0.058],
          ],
          0.127,
          dark,
        );
      } else {
        mesh(new T.TorusGeometry(0.094, 0.017, 6, 24), brass, x, y, 0.125);
        cyl(x, y, 0.125, 0.076, 0.018, steel).rotation.x = R;
      }
    }
  }
  function rocker(x, z, a) {
    group("", x, z, a, () => {
      shadow(0, 0, 0.58, 0.77);
      const shell = new T.MeshStandardMaterial({
        color: 0xd52231,
        side: T.DoubleSide,
      });
      const surface = new T.PlaneGeometry(1, 1, 24, 14);
      const pos = surface.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let u = pos.getX(i) * 2,
          v = pos.getY(i) * 2;
        pos.setXYZ(
          i,
          0.296 * u,
          0.394 +
            0.384 * Math.pow(Math.max(0, v), 3) +
            0.18 * u ** 4 * (1 - 0.55 * v * v),
          -0.268 * v,
        );
      }
      surface.computeVertexNormals();
      mesh(surface, shell, 0, 0, 0);
      for (const s of [-1, 1]) {
        const run = new T.CatmullRomCurve3(
          [-0.4, -0.2, 0, 0.2, 0.4].map(
            (t) => new T.Vector3(0.197 * s, 0.021 + 0.519 * t * t, t),
          ),
        );
        mesh(new T.TubeGeometry(run, 18, 0.018, 7, false), wood, 0, 0, 0);
        for (const f of [-1, 1])
          for (const k of [-1, 1])
            line(
              [s * 0.197, 0.044, f * 0.219],
              [k * 0.147, 0.405, f * 0.127],
              0.008,
              steel,
            );
      }
    });
  }
  function living() {
    seat(-1.3, 0, R, blue, wood, 3);
    for (const s of [-1, 1]) {
      rocker(-0.302 + s * 0.359, -1.506, s * -0.16);
      rocker(0.23 + s * 0.432, 1.24, Math.PI + 0.19 + s * 0.12);
    }
    for (const x of [-1, 1])
      group("", 1.955, -2.339 + x * 0.238, -R, () => {
        shadow(0, 0, 0.45, 0.464);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            box(a * 0.189, 0.21, b * 0.189, 0.034, 0.413, 0.034, white);
        box(0, 0.43, 0, 0.45, 0.084, 0.444, white, 0.036);
        box(0, 0.676, -0.199, 0.448, 0.485, 0.089, white, 0.033);
      });
    group("Glass coffee table", 0.017, 0, 0, () => {
      shadow(0, 0, 1, 1.684);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          box(x * 0.353, 0.195, z * 0.685, 0.083, 0.39, 0.083, pale, 0.008);
      box(0, 0.357, 0, 0.839, 0.117, 1.51, pale, 0.014);
      for (let j = 0; j < 48; j++)
        oval(
          0.325 * Math.sin(j * 7),
          0.422,
          0.654 * Math.cos(j * 11),
          0.058,
          0.031,
          0.055,
          [white, pale, brass][j % 3],
        );
      const top = box(0, 0.464, 0, 0.96, 0.027, 1.638, glass);
      top.castShadow = false;
      for (const s of [-1, 1]) {
        box(0.48 * s, 0.464, 0, 0.008, 0.021, 1.64, steel);
        box(0, 0.464, 0.818 * s, 0.96, 0.021, 0.008, steel);
      }
      oval(0.07, 0.52, 0.37, 0.21, 0.102, 0.222, white);
      oval(0.02, 0.52, -0.39, 0.172, 0.094, 0.19, 0xc16a3f);
    });
  }
  function art() {
    for (const i of [0, 1]) {
      const canvas = texture((c) => {
        c.fillStyle = "#13577b";
        c.fillRect(0, 0, 512, 512);
        for (let j = 0; j < 48; j++) {
          c.fillStyle = [
            "#048fa9",
            "#062650",
            "#e74221",
            "#fdab29",
            "#1a707f",
            "#faf2ca",
          ][j % 6];
          const x = 255 + 224 * Math.sin(j * 5 + i),
            y = 240 + 210 * Math.cos(j * 3.8);
          c.beginPath();
          c.moveTo(x - 60, y);
          c.lineTo(x + 109, y - 60);
          c.lineTo(x + 32, y + 98);
          c.fill();
        }
      });
      box(-1.63 + i * 1.01, 1.56, 0.101, 0.8, 0.99, 0.028, walnut);
      mesh(
        new T.PlaneGeometry(0.78, 0.97),
        canvas,
        -1.63 + i * 1.01,
        1.56,
        0.118,
      );
    }
    group(
      "",
      1.54,
      0.115,
      0,
      () => {
        face(
          [
            [-0.23, 0],
            [0.23, 0.04],
            [0.15, -0.106],
            [-0.16, -0.106],
          ],
          0,
          dark,
        );
        for (const x of [-0.12, 0, 0.12]) {
          line([x, 0, 0], [x, 0.21 - Math.abs(x) * 0.42, 0], 0.009, dark);
          face(
            [
              [x + 0.012, 0.16],
              [x + 0.012, 0.05],
              [x + 0.105, 0.057],
            ],
            0,
            walnut,
          );
        }
      },
      2.46,
    );
  }
  return { ship, door, tvWall, living, art };
}
