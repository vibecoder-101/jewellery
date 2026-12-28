// The coordinates below are in the 630px catalogue reference space.
// Trace the gold and build a closed, curved shell with a raised relief and
// bevelled edges. Earrings, pearls, jump rings and drops are modelled separately.
import * as T from 'three';
import { suites } from './pairings';

const metalwork = new Map();
export const ready = Promise.all(
  suites.map(async ({ main, photo }) => {
    const image = new Image();
    image.src = '/images/card-' + photo + '.webp';
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 630;
    canvas.height = 787;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, 630, 787);
    const texture = new T.Texture(image);
    texture.colorSpace = T.SRGBColorSpace;
    texture.needsUpdate = true;
    metalwork.set(main, {
      texture,
      pixels: ctx.getImageData(0, 0, 630, 787).data,
    });
  }),
).then(
  () => true,
  () => false,
);

function cast(source, outline, form, step) {
  const { pixels } = source;
  const left = Math.min(...outline.map((p) => p[0])) - step,
    top = Math.min(...outline.map((p) => p[1])) - step;
  const cols =
    Math.ceil((Math.max(...outline.map((p) => p[0])) - left) / step) + 2;
  const rows =
    Math.ceil((Math.max(...outline.map((p) => p[1])) - top) / step) + 2;
  function inside(x, y) {
    let inPath = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [a, b] = outline[i],
        [c, d] = outline[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
        inPath = !inPath;
    }
    return inPath;
  }
  const field = new Float32Array(cols * rows),
    tone = new Float32Array(cols * rows);
  for (let j = 1; j < rows - 1; j++)
    for (let i = 1; i < cols - 1; i++) {
      const x = left + i * step,
        y = top + j * step,
        k = i + j * cols;
      const idx = (Math.round(x) + Math.round(y) * 630) * 4;
      if (
        inside(x, y) &&
        (pixels[idx] > 52 ||
          Math.max(
            pixels[idx - 4],
            pixels[idx + 4],
            pixels[idx + 2520],
            pixels[idx - 2520],
          ) > 85)
      ) {
        field[k] = 32;
        tone[k] = (pixels[idx] * 0.55 + pixels[idx + 1] * 0.45) / 255;
      }
    }
  // Distance from a cut edge controls the rounded thickness of each link.
  for (const sign of [1, -1])
    for (let n = 0; n < field.length; n++) {
      const k = sign === 1 ? n : field.length - 1 - n;
      if (field[k])
        field[k] = Math.min(
          field[k],
          1 + Math.min(field[k - sign], field[k - cols * sign]),
          1.414 +
            Math.min(
              field[k - sign * (cols + 1)],
              field[k - sign * (cols - 1)],
            ),
        );
    }
  const xyz = [],
    uv = [],
    front = [],
    back = [],
    map = new Map();
  function vertex(i, j) {
    const k = i + j * cols;
    if (map.has(k)) return map.get(k);
    const x = left + i * step,
      y = top + j * step;
    const [X, Y, Z] = form(x, y);
    const l = tone[k],
      bevel = Math.min(1, (field[k] * step) / 9);
    const thick = 1.75 + 5.5 * Math.sqrt(bevel);
    const bump = l * 1.5 + bevel * l * 1.65;
    const index = xyz.length / 3;
    xyz.push(X, Y, Z + thick + bump, X, Y, Z - thick + 0.56 * bump);
    uv.push(x / 630, 1 - y / 787, x / 630, 1 - y / 787);
    map.set(k, index);
    return index;
  }
  function filled(k) {
    return (
      field[k] > 0 &&
      field[k + 1] > 0 &&
      field[k + cols] > 0 &&
      field[k + cols + 1] > 0
    );
  }
  for (let j = 1; j < rows - 1; j++)
    for (let i = 1; i < cols - 1; i++) {
      const k = j * cols + i;
      if (!filled(k)) continue;
      const a = vertex(i, j),
        b = vertex(i + 1, j),
        c = vertex(i + 1, j + 1),
        d = vertex(i, j + 1);
      front.push(a, d, b, b, d, c);
      back.push(a + 1, b + 1, d + 1, b + 1, c + 1, d + 1);
      function wall(v, w) {
        back.push(v, w, w + 1, v, w + 1, v + 1);
      }
      if (!filled(k - cols)) wall(a, b);
      if (!filled(k + 1)) wall(b, c);
      if (!filled(k + cols)) wall(c, d);
      if (!filled(k - 1)) wall(d, a);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(front.concat(back));
  geo.addGroup(0, front.length, 0);
  geo.addGroup(front.length, back.length, 1);
  geo.computeVertexNormals();
  return geo;
}
const templates = {
  'ac-nakshi': [
    {
      cx: 238,
      cy: 357,
      span: 207,
      outline: [
        [12, 121],
        [460, 121],
        [460, 352],
        [433, 403],
        [419, 426],
        [399, 465],
        [371, 501],
        [344, 501],
        [317, 498],
        [290, 520],
        [259, 537],
        [210, 537],
        [173, 519],
        [136, 508],
        [12, 504],
      ],
    },
  ],
  'ac-antique': [
    {
      cx: 306,
      cy: 421,
      span: 210,
      outline: [
        [67, 94],
        [132, 94],
        [144, 349],
        [213, 425],
        [405, 437],
        [474, 343],
        [490, 94],
        [561, 94],
        [558, 750],
        [60, 750],
      ],
    },
    {
      cx: 310,
      cy: 421,
      span: 140,
      outline: [
        [136, 113],
        [207, 114],
        [241, 157],
        [375, 157],
        [405, 113],
        [478, 108],
        [467, 303],
        [388, 382],
        [364, 438],
        [248, 438],
        [212, 363],
        [141, 297],
      ],
    },
  ],
  'ac-matt': [
    {
      cx: 304,
      cy: 304,
      span: 262,
      outline: [
        [31, 48],
        [580, 48],
        [580, 457],
        [370, 514],
        [328, 527],
        [275, 527],
        [207, 483],
        [29, 426],
      ],
    },
  ],
};
export function makePiece(id, paired = false) {
  const suite = suites.find((s) => s.main === id || s.pair === id);
  const source = metalwork.get(suite.main);
  const nakshi = suite.main === 'ac-nakshi',
    antique = suite.main === 'ac-antique';
  const pivot = new T.Group(),
    root = new T.Group();
  pivot.add(root);
  const shapes = {
    ring: new T.TorusGeometry(1, 0.16, 6, 18),
    globe: new T.SphereGeometry(1, 12, 9),
    bell: new T.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2),
  };
  const metal = (color, metalness = 0.88, roughness = 0.29) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const materials = {
    relief: new T.MeshStandardMaterial({
      map: source.texture,
      color: 0xffe6cb,
      metalness: 0.48,
      roughness: 0.49,
      emissive: 0xffeacf,
      emissiveMap: source.texture,
      emissiveIntensity: 0.27,
    }),
    base: metal(0xd59345, 0.82, 0.4),
    gold: metal(0xe7a542),
    pearl: metal(0xfff1d9, 0.14, 0.23),
    green: metal(0x006149, 0.28, 0.15),
    sage: metal(0x82a98f, 0.22, 0.18),
    ruby: metal(0x920729, 0.28, 0.16),
  };
  const parts = [],
    studs = [],
    pendulums = [];
  function panel(parent, outline, form, resolution) {
    const geo = cast(source, outline, form, resolution);
    const mesh = new T.Mesh(geo, [materials.relief, materials.base]);
    parent.add(mesh);
    parts.push(geo);
  }
  // Batch identical fittings so hundreds of granules cost one draw each.
  function fittings(parent) {
    const batches = new Map();
    function put(shape, material, x, y, z, w, h = w, d = w, angle = 0, rx = 0) {
      const key = shape + material;
      if (!batches.has(key))
        batches.set(key, { shape, material, matrices: [] });
      const m = new T.Matrix4().makeRotationFromEuler(
        new T.Euler(rx, 0, angle),
      );
      m.scale(new T.Vector3(w, h, d));
      m.setPosition(x, y, z);
      batches.get(key).matrices.push(m);
    }
    function finish() {
      for (const { shape, material, matrices } of batches.values()) {
        const mesh = new T.InstancedMesh(
          shapes[shape],
          materials[material],
          matrices.length,
        );
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
        parent.add(mesh);
        parts.push(mesh);
      }
    }
    return { put, finish };
  }
  function fringe(parent, points, stone, scale) {
    const group = new T.Group();
    parent.add(group);
    group.position.set(...points[Math.floor(points.length / 2)]);
    const { put, finish } = fittings(group);
    for (const pt of points) {
      const [x, y, z] = pt.map(
        (v, i) => (v - group.position.getComponent(i)) / scale,
      );
      put('ring', 'gold', x, y - 4, z, 3.1, 5, 3);
      for (const side of [-1, 1])
        put('globe', 'pearl', x + side * 4.1, y - 9, z, 3.6);
      put('globe', 'gold', x, y - 12, z, 3);
      put('globe', stone, x, y - 22, z, 6.9, 10.7, 6.9);
      put('globe', 'gold', x, y - 33, z, 1.9);
    }
    group.scale.setScalar(scale);
    finish();
    pendulums.push(group);
  }

  if (!paired) {
    for (const { cx, cy, span, outline } of templates[id]) {
      const form = (x, y) => {
        const u = (x - cx) / span;
        // Drape across a rounded neckline. The two harams hang at different depths.
        const neck = 1.42 * span * (Math.cos(u * 0.97) - 1);
        const boss = 17 * Math.exp(-(u * u * 15));
        return [
          x - cx,
          cy - y,
          neck + boss + (antique && span === 140 ? 22 : 0),
        ];
      };
      panel(root, outline, form, antique ? 2.3 : 1.9);
      const { put, finish } = fittings(root);

      // The chains are separate round links behind the raised settings.
      const rails = nakshi
        ? [
            [
              [83, 154],
              [74, 228],
              [110, 286],
              [149, 353],
              [201, 400],
            ],
            [
              [74, 232],
              [54, 289],
              [76, 363],
              [121, 418],
              [163, 451],
            ],
          ]
        : antique
          ? [
              span === 140
                ? [
                    [177, 133],
                    [176, 236],
                    [204, 273],
                    [254, 315],
                    [309, 340],
                  ]
                : [
                    [105, 110],
                    [125, 391],
                    [153, 532],
                    [198, 580],
                    [263, 641],
                    [306, 661],
                  ],
            ]
          : [
              [
                [149, 72],
                [92, 150],
                [93, 245],
                [166, 368],
                [238, 415],
                [304, 440],
              ],
            ];
      for (const rail of rails)
        for (const direction of [-1, 1]) {
          const path = new T.CatmullRomCurve3(
            rail.map(([x, y]) => {
              const [a, b, c] = form(cx + direction * (cx - x), y);
              return new T.Vector3(a, b, c - 4);
            }),
          );
          const count = Math.round(path.getLength() / 9);
          for (let j = 0; j <= count; j++) {
            const t = j / count;
            const { x, y, z } = path.getPointAt(t);
            const axis = path.getTangentAt(t);
            put(
              'ring',
              'gold',
              x,
              y,
              z,
              5.8,
              8.2,
              5,
              Math.atan2(-axis.x, axis.y),
              j % 2 ? 0.56 : -0.56,
            );
          }
        }
      // A hinged clasp and a short return of alternating chain links on either shoulder.
      const [tx, ty] = nakshi
        ? [155, 149]
        : antique
          ? span === 140
            ? [132, 140]
            : [208, 118]
          : [145, 72];
      for (const side of [-1, 1]) {
        const [x, y, z] = form(cx + side * tx, ty);
        for (let i = 0; i < 9; i++) {
          const a = i * 0.125;
          put(
            'ring',
            'gold',
            x - side * 32 * (1 - Math.cos(a)),
            y + Math.sin(a) * 17,
            z - i * 6,
            4.6,
            6,
            4.6,
            i % 2 ? 0.5 : -0.6,
            1.22,
          );
        }
      }
      finish();
      if (nakshi) {
        const points = Array.from({ length: 9 }, (_, i) => {
          const u = (i - 4) / 4;
          return form(cx + u * 87, 531 - u * u * 38);
        });
        fringe(root, points, 'green', 1.45);
      }
      if (!nakshi && !antique) {
        fringe(
          root,
          [-2, -1, 0, 1, 2].map((i) => form(cx + i * 26, 516 - 4.6 * i * i)),
          'sage',
          1.08,
        );
      }
    }
  } else {
    const ear = new T.Group();
    const { put, finish } = fittings(ear);
    const [cx, top, cy, span] = nakshi
      ? [446, 418, 505, 25]
      : antique
        ? [355, 28, 86, 26]
        : [418, 516, 582, 43];
    if (!nakshi && !antique) {
      panel(
        ear,
        [
          [372, 515],
          [464, 515],
          [464, 622],
          [372, 622],
        ],
        (x, y) => [x - cx, cy - y, 12 - (x - cx) ** 2 * 0.011],
        1.35,
      );
      fringe(
        ear,
        [-2, -1, 0, 1, 2].map((i) => [i * 15, -37 + Math.abs(i) * 3, 8]),
        'pearl',
        0.79,
      );
      put('globe', 'sage', 0, -60, 12, 8, 9, 8);
    } else {
      const radius = nakshi ? 39 : 30;
      const y0 = nakshi ? -33 : -24;
      const height = nakshi ? 61 : 41;

      panel(
        ear,
        [
          [cx - span, top],
          [cx + span, top],
          [cx + span, cy - y0 - height - 1],
          [cx - span, cy - y0 - height - 1],
        ],
        (x, y) => [x - cx, cy - y, 0],
        1.25,
      );
      put('ring', 'gold', 0, y0 + height + 2, 0, 4, 8, 4);
      put('bell', 'base', 0, y0, 0, radius, height, radius);
      for (let level = 0; level <= 4; level++) {
        const angle = 0.034 + level * 0.298,
          r = radius * Math.cos(angle),
          y = y0 + height * Math.sin(angle);
        put('ring', 'gold', 0, y, 0, r, r, 9, 0, Math.PI / 2);
        const count = Math.round(r * 0.85);
        for (let j = 0; j < count; j++) {
          const a = ((j + level * 0.5) * 2 * Math.PI) / count;
          const x = Math.sin(a) * r,
            z = Math.cos(a) * r;
          if (level === 2) {
            put('ring', 'gold', x, y + 2, z, 4.7, 7.8, 4, j % 2 ? 0.55 : -0.55);
            put(
              'globe',
              antique && j % 2 ? 'ruby' : 'gold',
              x,
              y + 2,
              z,
              2.8,
              5.8,
              2.8,
            );
          } else put('globe', 'gold', x, y + 2, z, 3.3, 4.1, 3.3);
          put('globe', 'gold', x, y + 7, z, 2.3);
        }
      }
      fringe(
        ear,
        Array.from({ length: 15 }, (_, i) => {
          const a = (i * Math.PI * 2) / 15;
          return [radius * Math.sin(a), y0, radius * Math.cos(a)];
        }),
        nakshi ? 'green' : 'gold',
        nakshi ? 1.09 : 0.73,
      );
    }
    finish();
    for (const side of [-1, 1]) {
      const stud = side === -1 ? ear : ear.clone();
      if (side === 1) {
        pendulums.push(stud.children.find((c) => c.isGroup));
        stud.traverse((c) => {
          if (c.isInstancedMesh) parts.push(c);
        });
      }
      studs.push(stud);
      root.add(stud);
    }
  }
  // Use one earring's true dimensions for framing and for the pre-rendered turns.
  const bounds = new T.Box3().setFromObject(root);
  const size = bounds.getSize(new T.Vector3());
  const centre = bounds.getCenter(new T.Vector3());
  root.position.copy(centre).negate();
  return {
    pivot,
    size,
    spread(distance, angle = 0) {
      studs.forEach((stud, i) => {
        stud.position.x = (i ? 1 : -1) * distance;
        stud.rotation.y = angle;
      });
    },
    update(time, unfold, velocity) {
      for (const g of pendulums) {
        g.rotation.x = Math.sin(time * 2.1) * 0.055 + velocity * 0.31;
        g.rotation.z = 0.022 * Math.sin(time * 1.7) + velocity * 0.05;
      }
    },
    dispose() {
      for (const part of parts) part.dispose();
      for (const shape of Object.values(shapes)) shape.dispose();
      for (const material of Object.values(materials)) material.dispose();
    },
  };
}
