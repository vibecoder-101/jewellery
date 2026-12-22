import * as T from 'three';

const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos } = Math;
const gold = 'gold',
  pearl = 'pearl',
  white = 'polki',
  red = 'ruby',
  green = 'emerald';
const both = [-1, 1];

function group(parent, x = 0, y = 0, z = 0, angle = 0, size = 1) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(size);
  g.rotation.z = angle;
  parent.add(g);
  return g;
}

// Each setting has its own transform. Identical cuts share a draw call.
export function makePiece(id, paired = false) {
  const studs = [];
  const root = new T.Group(),
    motions = [],
    batches = new Map();
  const shapes = {
    bead: new T.SphereGeometry(1, 16, 10),
    wire: new T.TorusGeometry(1, 0.072, 7, 40),
    rim: new T.TorusGeometry(1, 0.15, 8, 28),
    cut: new T.IcosahedronGeometry(1, 1),
    coin: new T.CylinderGeometry(1, 1, 1, 32).rotateX(pi / 2),
    dome: new T.SphereGeometry(1, 32, 14, 0, tau, 0, pi / 2),
    drop: new T.LatheGeometry(
      [
        [0, -1],
        [0.57, -0.86],
        [0.95, -0.58],
        [1, -0.23],
        [0.79, 0.29],
        [0.23, 0.96],
        [0, 1],
      ].map((p) => new T.Vector2(...p)),
      12,
    ),
  };
  const palette = {
    gold: [0xe89c38, 0.92, 0.21],
    shadow: [0xa7581f, 0.89, 0.32],
    pearl: [0xffebcf, 0.22, 0.25],
    polki: [0xfff5e8, 0.85, 0.09],
    ruby: [0x93001e, 0.38, 0.13],
    emerald: [0x00693f, 0.42, 0.11],
    mint: [0x96dfba, 0.25, 0.14],
  };
  function put(parent, shape, material, x, y, z, w, h = w, d = w, angle = 0) {
    const node = group(parent, x, y, z, angle);
    node.scale.set(w, h, d);
    const key = shape + material;
    if (!batches.has(key)) batches.set(key, { shape, material, nodes: [] });
    batches.get(key).nodes.push(node);
    return node;
  }
  function bead(p, x, y, z, r, c = gold) {
    return put(p, 'bead', c, x, y, z, r);
  }
  function setting(p, x, y, z, w, h, c, angle = 0) {
    const s = group(p, x, y, z, angle);
    put(s, 'bead', 'shadow', 0, 0, 0, w * 1.13, h * 1.13, w * 0.65);
    put(s, 'rim', gold, 0, 0, w * 0.32, w, h, w);
    put(
      s,
      c === white ? 'cut' : 'bead',
      c,
      0,
      0,
      w * 0.4,
      w * 0.91,
      h * 0.91,
      w * 0.58,
    );
  }
  function border(p, r, z, n, size, c = gold) {
    for (let i = 0; i < n; i++)
      bead(p, sin((i * tau) / n) * r, cos((i * tau) / n) * r, z, size, c);
  }
  function flower(p, x, y, z, s, c = red, petals = white, count = 8) {
    const f = group(p, x, y, z, 0, s);
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count;
      setting(f, sin(a) * 0.66, cos(a) * 0.66, 0, 0.21, 0.32, petals, -a);
      bead(f, sin(a + pi / count) * 0.73, cos(a + pi / count) * 0.73, 0, 0.089);
    }
    setting(f, 0, 0, 0.09, 0.35, 0.35, c);
    border(f, 0.394, 0.22, 22, 0.052);
    return f;
  }
  function fringe(p, x, y, z, s, c, phase) {
    const f = group(p, x, y, z, 0, s);
    put(f, 'wire', gold, 0, -0.09, 0, 0.08, 0.13, 0.13);
    put(f, 'drop', c, 0, -0.48, 0, 0.175, 0.32, 0.175);
    bead(f, 0, -0.21, 0, 0.1);
    bead(f, 0, -0.81, 0, 0.04);
    motions.push((t, u, v) => {
      f.rotation.z =
        0.065 * sin(2.5 * t + phase) + u * 0.42 * sin(phase + u * 5) + v * 0.16;
    });
  }
  function necklace(temple) {
    const count = temple ? 25.5 : 10;
    for (let i = -count; i <= count; i++) {
      const n = i / count,
        a = n * 1.39;
      const x = sin(a) * 3,
        y = (1 - cos(a)) * (temple ? 5 : 2.45),
        z = 1.75 * (cos(a) - 1);
      const section = group(root, x, y, z);
      const angle = Math.atan2(sin(a) * (temple ? 5 : 2.45), cos(a) * 3);
      section.rotation.order = 'YXZ';
      section.rotation.y = 0.54 * a;
      section.rotation.z = angle;
      motions.push((t, u) => {
        const lag = u ** (1.6 - Math.abs(n));
        section.position.set(
          x * (1 + 0.27 * lag),
          y + lag * (1.65 * cos(n * 4) - 0.7),
          z - lag * 2,
        );
        section.rotation.y = 0.54 * a + lag * n * 1.9;
        section.rotation.z = angle + n * lag * 0.65;
      });
      if (temple) {
        const r = 0.205;
        put(section, 'coin', gold, 0, 0, 0, r, r, 0.08);
        put(section, 'wire', 'shadow', 0, 0, 0.046, 0.17);
        border(section, 0.18, 0.06, 18, 0.019);
        put(section, 'bead', gold, 0, -0.035, 0.04, 0.087, 0.09, 0.047);
        bead(section, 0, 0.066, 0.046, 0.06);
        for (const side of both)
          put(
            section,
            'bead',
            gold,
            side * 0.085,
            -0.053,
            0.054,
            0.032,
            0.087,
            0.029,
            -side * 0.7,
          );
        setting(section, 0, 0.265, 0, 0.09, 0.104, i % 3 ? red : green);
        bead(section, 0.1, 0.355, 0, 0.072);
        bead(section, 0, -0.208, 0, 0.04);
      } else {
        const taper = 1 - 0.22 * Math.abs(n);
        section.scale.setScalar(taper);
        setting(section, 0, 0, 0, 0.213, 0.27, white, i % 2 ? 0.09 : -0.09);
        setting(section, 0, 0.41, 0, 0.127, 0.123, white);
        setting(section, 0, -0.42, 0, 0.144, 0.113, i % 2 ? white : green);
        for (const side of both) {
          bead(section, side * 0.163, 0.31, 0, 0.079);
          bead(section, side * 0.162, -0.32, 0, 0.07);
          bead(section, side * 0.105, 0.567, 0, 0.062, pearl);
          bead(section, side * 0.123, -0.568, 0, 0.065, pearl);
        }
        if (Math.abs(i) < 10) {
          const drop = group(section, 0, -0.59, 0, -angle);
          fringe(drop, 0, 0, 0, i % 2 ? 0.47 : 1.08, i % 2 ? pearl : green, i);
        }
      }
    }
    if (temple) templeMedallion(root, 0, -0.53, 0.22, 1);
    else flower(root, 0, 0, 0.24, 0.58, green);
  }
  function templeMedallion(parent, x, y, z, s) {
    const f = group(parent, x, y, z, 0, s);
    put(f, 'coin', 'shadow', 0, 0, 0, 1, 1, 0.2);
    for (const r of [0.6, 0.68, 1, 1.08]) put(f, 'wire', gold, 0, 0, 0.14, r);
    for (let i = 0; i < 22; i++) {
      const a = (tau * i) / 22;
      setting(
        f,
        0.845 * sin(a),
        0.845 * cos(a),
        0.15,
        0.092,
        0.14,
        i % 3 ? red : green,
        -a,
      );
      bead(f, 1.1 * sin(a), 1.1 * cos(a), 0.16, 0.077);
    }
    flower(f, 0, 0, 0.21, 0.59, red, gold);
    for (let i = -5; i <= 5; i++)
      fringe(f, 1.1 * sin(i * 0.224), -1.1 * cos(i * 0.224), 0, 0.54, pearl, i);
  }
  function earrings(kind) {
    for (const side of both) {
      const stud = group(
        root,
        side * (kind === 10 && !paired ? 2.55 : 1.34),
        0,
        0,
      );
      studs.push(stud);
      flower(
        stud,
        0,
        0,
        0,
        kind === 5 ? 0.21 : 0.46,
        kind === 5 ? gold : red,
        kind === 9 ? gold : white,
      );
      put(stud, 'bead', gold, 0, 0, -0.25, 0.033, 0.033, 0.27);
      const body = group(stud, 0, kind === 5 ? -0.18 : -0.42, 0);
      put(body, 'rim', gold, 0, -0.081, 0, 0.102, 0.155, 0.1);
      motions.push((t, u, v) => {
        body.rotation.z =
          side * (u * 0.66 + 0.055 * sin(2 * t + side)) + 0.23 * v;
        body.rotation.y = side * 0.17 + 0.18 * sin(t + side);
        stud.position.y = side * u * 1.45;
      });
      if (kind === 9) {
        const bell = group(body, 0, -1.24, 0);
        put(bell, 'dome', gold, 0, 0, 0, 0.986, 1, 0.986);
        for (let j = 0; j < 3; j++) {
          const y = j * 0.27,
            r = Math.sqrt(1 - y * y);
          put(bell, 'wire', gold, 0, y, 0, r).rotation.x = pi / 2;
          for (let i = 0; i < 28; i++) {
            const a = (i * tau) / 28;
            const seat = group(bell, r * sin(a), y + 0.114, r * cos(a));
            seat.rotation.y = a;
            if (j === 1)
              setting(seat, 0, 0, 0, 0.084, 0.137, i % 2 ? green : red);
            else bead(seat, 0, 0, 0, 0.087);
            if (!j) fringe(seat, 0, -0.028, 0, 0.58, pearl, i);
          }
        }
        for (let j = 0; j < 14; j++) {
          const a = (j * tau) / 14;
          const leaf = group(bell, 0.55 * sin(a), 0.78, 0.55 * cos(a));
          leaf.rotation.set(-0.8, a, 0, 'YXZ');
          setting(leaf, 0, 0, 0, 0.108, 0.235, red);
        }
        bead(bell, 0, 1, 0, 0.155);
      } else if (kind === 10) {
        const crescent = group(body, 0, -1.24, 0);
        put(crescent, 'wire', gold, 0, 0, 0, 1);
        put(crescent, 'wire', gold, 0, 0.28, 0, 0.695);
        flower(crescent, 0, -0.18, 0.04, 0.28, red);
        for (let j = 0; j < 7; j++)
          bead(crescent, 0, 0.13 + j * 0.13, 0, 0.072, j % 2 ? gold : pearl);
        for (let i = -9; i <= 9; i++) {
          const a = i * 0.208,
            r = 0.75 + 0.103 * Math.abs(a);
          setting(
            crescent,
            r * sin(a),
            -r * cos(a),
            0,
            0.087,
            0.21 - 0.064 * Math.abs(a),
            white,
            a,
          );
          bead(crescent, sin(a), -cos(a), 0, 0.06);
          if (Math.abs(i) < 8)
            fringe(
              crescent,
              sin(a),
              -cos(a),
              0,
              i % 2 ? 0.4 : 0.91,
              i % 2 ? pearl : 'mint',
              i,
            );
        }
      } else {
        put(body, 'bead', gold, 0, -1.32, 0, 0.033, 1.31, 0.033);
        for (let i = 0; i < 6; i++) {
          const sign = i === 5 ? 0 : i % 2 ? 1 : -1;
          const leaf = group(
            body,
            0.32 * sign,
            -0.45 - i * 0.445,
            0,
            0.75 * sign,
          );
          put(leaf, 'bead', gold, 0, 0, 0, 0.204, 0.51, 0.073);
          put(leaf, 'bead', 'shadow', 0, 0, 0.07, 0.012, 0.46, 0.012);
          for (let j = 0; j < 5; j++)
            for (const d of both)
              put(
                leaf,
                'bead',
                gold,
                d * 0.078,
                -0.27 + j * 0.126,
                0.064,
                0.011,
                0.125,
                0.012,
                d * 0.73,
              );
          motions.push((t) => {
            leaf.rotation.y = 0.55 * sin(t * 1.8 + i);
          });
        }
      }
    }
  }

  function tikka() {
    const t = group(root, 0, -1.65, 0);
    flower(t, 0, 0, 0, 0.9, red);
    put(t, 'wire', gold, 0, 0, 0, 0.92);
    for (let j = 0; j < 15; j++) {
      put(
        t,
        'rim',
        gold,
        0,
        0.98 + 0.147 * j,
        0,
        0.075,
        0.103,
        0.077,
      ).rotation.y = j % 2 ? 1 : 0;
    }
    for (let j = -3; j <= 3; j++)
      fringe(
        t,
        0.92 * sin(j * 0.42),
        -0.92 * cos(j * 0.42),
        0,
        0.69,
        'mint',
        j,
      );
  }
  function kadas() {
    for (const side of both) {
      const band = group(root);
      for (const strand of both) {
        const points = [];
        for (let i = 0; i < 560; i++) {
          const a = (i * tau) / 560,
            b = 20 * a,
            r = 2 + 0.091 * strand * cos(b);
          points.push(
            new T.Vector3(r * cos(a), r * sin(a), 0.091 * strand * sin(b)),
          );
          if (i % 3 === 0)
            bead(band, 2.18 * cos(a), 2.18 * sin(a), 0.089 * strand, 0.032);
        }
        const key = 'coil' + strand;
        if (!shapes[key])
          shapes[key] = new T.TubeGeometry(
            new T.CatmullRomCurve3(points, true),
            560,
            0.145,
            12,
            true,
          );
        put(band, key, gold, 0, 0, 0, 1);
      }
      motions.push((t, u) => {
        band.position.set(side * (0.24 + u * 1.45), side * (0.47 + u * 0.3), 0);
        band.rotation.set(
          1.07 + side * (0.075 + u * 0.36),
          0.35 * sin(t * 0.58 + side),
          side * (0.27 + u * 1.2),
          'ZXY',
        );
      });
    }
  }
  function bracelet() {
    put(root, 'coin', 'shadow', 0, 0, 0, 1.86, 1.86, 0.69);
    put(root, 'coin', gold, 0, 0, 0, 1.985, 1.985, 0.69);
    // Hollow inner sleeve
    shapes.coin = new T.CylinderGeometry(1, 1, 1, 80, 1, true).rotateX(pi / 2);
    for (const d of both) {
      put(root, 'wire', gold, 0, 0, d * 0.34, 1.946, 1.946, 1.2);
      border(root, 2, d * 0.41, 128, 0.047);
    }
    for (let i = 0; i < 36; i++) {
      const a = (i * tau) / 36;
      const seat = group(root, 2 * sin(a), 2 * cos(a), 0, -a);
      seat.rotation.order = 'ZXY';
      seat.rotation.x = -pi / 2;
      setting(
        seat,
        0,
        0,
        0,
        0.131,
        i % 3 ? 0.15 : 0.274,
        i % 3 ? white : i % 2 ? green : red,
      );
      for (const d of both) bead(seat, 0.172, d * 0.231, 0, 0.065);
    }
    root.rotation.x = 1.08;
  }
  function ring() {
    for (const d of both)
      put(root, 'wire', gold, 0, 0, 0, 1.55, 1.54, 1.87).rotation.y = d * 0.11;
    const head = group(root, 0, 1.58, 0);
    head.rotation.x = -pi / 2;
    flower(head, 0, 0, 0.12, 1.15, green);
    put(head, 'bead', green, 0, 0, 0.52, 0.333, 0.412, 0.217);
    put(head, 'rim', gold, 0, 0, 0.48, 0.37, 0.46, 0.37);
    for (const side of both)
      for (let i = 0; i < 9; i++)
        bead(
          root,
          side * 1.58 * sin(0.45 + i * 0.083),
          1.58 * cos(0.45 + i * 0.083),
          0,
          0.091,
          white,
        );
    root.rotation.set(0.88, -0.48, -0.24);
  }
  switch (id) {
    case 2:
    case 3:
      necklace(id === 3);
      break;
    case 4:
      templeMedallion(root, 0, 0, 0, 1.5);
      for (const d of both)
        for (let i = 0; i < 13; i++) {
          const link = group(
            root,
            d * (1.16 + 0.075 * i),
            1.11 + 0.243 * i,
            -0.065 * i,
            d * -0.29,
          );
          setting(link, 0, 0, 0, 0.162, 0.139, i % 2 ? red : gold);
          bead(link, d * 0.213, 0, 0, 0.105);
          bead(link, -d * 0.187, 0, 0, 0.059, pearl);
        }
      break;
    case 5:
    case 9:
    case 10:
      earrings(id);
      if (id === 10 && !paired) tikka();
      break;
    case 6:
      kadas();
      break;
    case 7:
      ring();
      break;
    case 8:
      bracelet();
      break;
    default:
      throw new Error('Unknown jewellery model ' + id);
  }
  const object = new T.Group();
  const materials = {};
  for (const batch of batches.values()) {
    const { shape, material, nodes } = batch;
    const [color, metalness, roughness] = palette[material];
    const mat = (materials[material] ??= new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      flatShading: shape === 'cut',
      side: shape === 'coin' ? T.DoubleSide : T.FrontSide,
    }));
    const mesh = (batch.mesh = new T.InstancedMesh(
      shapes[shape],
      mat,
      nodes.length,
    ));
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    object.add(mesh);
  }
  function update(time, unfold, velocity) {
    for (const move of motions) move(time, unfold, velocity);
    root.updateMatrixWorld(true);
    for (const { mesh, nodes } of batches.values()) {
      nodes.forEach((node, i) => mesh.setMatrixAt(i, node.matrixWorld));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  update(0, 0, 0);
  const bounds = new T.Box3().setFromObject(object);
  const size = bounds.getSize(new T.Vector3());
  object.position.copy(bounds.getCenter(new T.Vector3())).negate();
  const pivot = new T.Group();
  pivot.add(object);
  return {
    pivot,
    size,
    spread(distance, angle = 0) {
      studs.forEach((stud, i) => {
        stud.position.x = both[i] * distance;
        stud.rotation.y = angle;
      });
    },
    update: motions.length ? update : () => {},
    dispose() {
      object.children.forEach((mesh) => mesh.dispose());
      Object.values(shapes).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    },
  };
}
