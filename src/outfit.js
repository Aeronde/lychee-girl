import {
  T,
  pi,
  tau,
  max,
  sin,
  cos,
  abs,
  pow,
  sq,
  clamp,
  smooth,
  gauss,
  mix,
  C,
  profile,
  grid,
  pvc,
  paint,
  group,
  ball,
  loft,
  tube,
  spline
} from './shape.js';
import { capeCells } from './lychee.js';
export const ivory = '#fff1d5',
  hem = '#dcbe87',
  tan = '#c99d61',
  skin = '#ffd5b5';

export function clothing(parent) {
  const p = group(parent, 'Coat');
  loft(p, '颈部', skin, [
    [2.29, 0.174],
    [2.53, 0.19],
    [2.711, 0.219],
    [2.805, 0.2]
  ]);
  const shape = [
    [1.017, 0.732, 0.517],
    [1.078, 0.73, 0.521],
    [1.287, 0.682, 0.492],
    [1.58, 0.628, 0.454],
    [1.82, 0.61, 0.449],
    [2.07, 0.601, 0.441],
    [2.226, 0.571, 0.39],
    [2.359, 0.481, 0.335],
    [2.48, 0.258, 0.236],
    [2.53, 0.166, 0.147]
  ];
  function coat(a, y, l = 0) {
    let [x, z] = profile(shape, y);
    const k =
      0.004 * sin(9 * a + 2 * y) +
      0.011 * gauss(abs(a) - 1.198, 0.115) * sin(7 * y) +
      0.013 * smooth(1.85, 1.12, y) * cos(a * 7 - y);
    return [
      (x + k + l) * sin(a),
      y + 0.013 * cos(2 * a + 0.6) * smooth(1.34, 1, y),
      (z + k + l) * cos(a)
    ];
  }
  for (let b of [0, pi]) {
    let at = (u, y, l = 0) =>
      coat(b + (u * 2 - 1) * (pi * 0.5 - 0.128 * sq(1 - smooth(0.99, 1.38, y))), y, l);
    const mat = paint(0.76, { side: T.DoubleSide });
    grid(
      p,
      '中式短衫',
      mat,
      96,
      66,
      (u, v) => {
        const y = mix(1.032, 2.51, v);
        return [
          ...at(u, y),
          C(ivory).multiplyScalar(1 - 0.21 * smooth(1.783, 2.218, y) - 0.075 * gauss(y - 1.118, 0.022))
        ];
      },
      { closed: false }
    );
    grid(
      p,
      '衣摆滚边',
      pvc(hem, 0.62, { side: T.DoubleSide }),
      88,
      22,
      (u, v) => {
        const [y, r] = spline(
          [
            [1.059, -0.054],
            [1.029, -0.048],
            [1.018, -0.017],
            [1.03, 0.003],
            [1.074, 0.006],
            [1.094, 0.003],
            [1.102, -0.01]
          ],
          v
        );
        return at(u, y, r);
      },
      { closed: false }
    );
    for (let edge of [0, 1]) {
      tube(
        p,
        '开衩缘',
        hem,
        (t) => at(edge, mix(1.044, 1.31, t), -0.001),
        (t) => mix(0.015, 0.007, t),
        { steps: 21 }
      );
    }
  }
  // Angular overlap of the front panels, partly under the basket.
  tube(
    p,
    '襟边',
    '#d2b17a',
    (t) => {
      const y = mix(1.06, 2.438, t);
      return coat(-0.622 * (1 - smooth(1.723, 2.47, y)), y, 0.005);
    },
    0.022,
    { steps: 60, sides: 12 }
  );
  tube(p, '里襟', hem, (t) => coat(0.855 * t, 2.435 - 0.219 * t, 0.003), 0.016, { steps: 25 });
  // The torso liner stays behind the side vents during the step.
  loft(p, '内衬', '#ead3a9', [
    [1.1, 0.61, 0.414],
    [1.34, 0.62, 0.433],
    [1.8, 0.55, 0.38]
  ]);
  cape(parent);
  // The hem is driven by the local directions of the two thighs.
  const fabric = [];
  p.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position,
      weights = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      if (y > 1.56) continue;
      const w = smooth(1.523, 1.016, y) * smooth(0.02, 0.36, abs(z));
      weights.push([i, y, z, w * gauss(x + 0.316, 0.322), w * gauss(x - 0.316, 0.322)]);
    }
    if (weights.length) fabric.push({ pos, weights });
  });
  return (r, l) => {
    for (let { pos, weights } of fabric) {
      for (let [i, y, z, rw, lw] of weights) {
        const off = (z > 0 ? 1 : -1) * (rw * max(0, Math.sign(z) * r) + lw * max(0, Math.sign(z) * l));
        pos.setY(i, y + 0.16 * abs(off));
        pos.setZ(i, z + off);
      }
      pos.needsUpdate = true;
    }
  };
}

function cape(p) {
  const pattern = capeCells(),
    edge = '#ab3d38',
    red = C('#c24946'),
    light = C('#d96157'),
    deep = C('#963732');
  const capeProfile = [
    [0, 2.64, 0.245, 0.229],
    [0.134, 2.544, 0.349, 0.315],
    [0.277, 2.439, 0.557, 0.436],
    [0.425, 2.33, 0.704, 0.527],
    [0.61, 2.198, 0.839, 0.588],
    [0.784, 2.04, 0.937, 0.649],
    [1, 1.855, 1.006, 0.708]
  ];
  function fromAngle(a, t, offset) {
    const [Y, X, Z] = profile(capeProfile, t);
    let k = smooth(0.21, 1, t),
      c = cos(a),
      f = sin(a);
    const drop = 0.05 * k * c - 0.053 * sq(k) * sq(c) + 0.071 * sq(k) * smooth(0.0, 1, c);
    const ripple = k * (0.012 * cos(6 * a + 1.44 * t) + 0.006 * cos(11 * a));
    let radius = (offset + ripple) * 0.761;
    return [(X + radius) * f, Y + drop + offset * 0.749 + ripple, (Z + radius) * c];
  }
  const open = (t) => 0.004 * (1 - smooth(0.03, 0.186, t)) + 0.652 * pow(smooth(0.218, 1.059, t), 1.08);
  function at(u, t, d = 0) {
    let a = mix(open(t), tau - open(t), u);
    return fromAngle(a, t, d);
  }
  grid(
    p,
    '荔枝纹小披肩',
    paint(0.72),
    352,
    96,
    (u, v) => {
      const t = 1 - v,
        a = mix(open(t), tau - open(t), u);
      const [e, tint, peak] = pattern((t + 0.243) * sin(a), (t + 0.243) * cos(a));
      const c = red
        .clone()
        .lerp(light, 0.32 * tint + 0.215 * peak)
        .lerp(deep, 0.409 * (1 - e));
      c.multiplyScalar(0.83 + 0.21 * smooth(0.1, 0.53, t) - 0.103 * gauss(t - 1, 0.04));
      return [...fromAngle(a, t, (e - 0.51) * 0.0017 + 0.00155 * peak), c];
    },
    { closed: false }
  );
  grid(
    p,
    '披肩内侧',
    pvc('#933431', 0.79, { side: T.DoubleSide }),
    136,
    24,
    (u, v) => at(u, 1 - v, -0.061),
    { closed: false }
  );
  for (let i of [0, 1])
    tube(p, '披肩襟缘', '#c04a43', (t) => at(i, t, -0.03), 0.035, { steps: 64, sides: 16 });
  tube(p, '披肩下缘', '#c04840', (u) => at(u, 1, -0.03), 0.034, { steps: 180, sides: 18 });
  tube(p, '披肩领缘', '#bb403b', (u) => at(u, 0, -0.028), 0.035, { steps: 72 });
  for (let s of [-1, 1]) {
    // Pale arched inlay on either shoulder. Its edges are rolled into the shell.
    grid(
      p,
      '披肩弧形镶条',
      paint(0.75, { side: T.DoubleSide }),
      100,
      20,
      (u, v) => {
        const [a, t, dx, dy] = spline(
          [
            [0.603, 0.04, 0.085, 0.016],
            [0.672, 0.234, 0.078, 0.012],
            [0.811, 0.388, 0.06, 0.024],
            [1.048, 0.497, 0.03, 0.035],
            [1.401, 0.597, 0.017, 0.044],
            [1.638, 0.659, 0.012, 0.042],
            [1.832, 0.674, -0.007, 0.046],
            [2.085, 0.588, -0.026, 0.038],
            [2.253, 0.446, -0.041, 0.034],
            [2.397, 0.264, -0.068, 0.026],
            [2.518, 0.075, -0.076, 0.021]
          ],
          u
        );
        const d = 0.003 + 0.008 * pow(sin(pi * v), 0.46),
          w = (v - 0.5) * 2;
        return [
          ...fromAngle((a - w * dx) * s, clamp(t + w * dy), d),
          C('#a3b499').multiplyScalar(0.87 + 0.13 * sin(pi * v))
        ];
      },
      { closed: false, flip: s > 0 }
    );
  }
  for (const s of [-1, 1]) {
    let [x, y, z] = at((s + 1) / 2, 1, -0.029);
    ball(p, '圆边收口', '#be473f', x, y, z, 0.036);
  }
  const z = fromAngle(0, 0.21, 0)[2] - 0.019;
  const brass = pvc('#d49643', 0.51, { metalness: 0.21 });
  ball(p, '金扣镶座', brass, 0, 2.472, z + 0.022, 0.08, 0.081, 0.041);
  ball(
    p,
    '圆金扣',
    pvc('#ffd476', 0.39, { metalness: 0.24 }),
    0,
    2.477,
    z + 0.051,
    0.065,
    0.065,
    0.047
  );
}

export function makeShoe(p) {
  const cocoa = '#59382e',
    dark = '#40271f';
  loft(
    p,
    '浅色布鞋底',
    '#e0c8a4',
    [
      [0.001, 0.001, 0.001, 0.052],
      [0.001, 0.101, 0.182, 0.05],
      [0.002, 0.151, 0.26, 0.05],
      [0.008, 0.18, 0.294, 0.05],
      [0.025, 0.191, 0.315, 0.054],
      [0.041, 0.191, 0.315, 0.054],
      [0.055, 0.182, 0.305, 0.056]
    ],
    {
      power: 0.84,
      shape: ([x, y, z]) => [x * (1 + 0.255 * (z - 0.055)), y + 0.042 * sq(smooth(0.196, 0.38, z)), z]
    }
  );
  loft(
    p,
    '圆头布鞋',
    paint(0.77),
    [
      [0.042, 0.174, 0.299, 0.055],
      [0.053, 0.188, 0.308, 0.055],
      [0.073, 0.198, 0.316, 0.054],
      [0.114, 0.198, 0.321, 0.054],
      [0.156, 0.191, 0.307, 0.052],
      [0.18, 0.185, 0.282, 0.043],
      [0.199, 0.18, 0.247, 0.016],
      [0.209, 0.171, 0.196, -0.005],
      [0.21, 0.15, 0.154, -0.014],
      [0.174, 0.139, 0.143, -0.017]
    ],
    {
      power: 0.9,
      sides: 72,
      shape: ([x, y, z]) => {
        let t = 0.255 * (z - 0.055);
        return [
          x * (1 + t),
          y +
            0.038 * sq(smooth(0.19, 0.397, z)) -
            0.031 * smooth(0.074, 0.27, z) * smooth(0.112, 0.218, y),
          z,
          C(cocoa).lerp(C(dark), smooth(0.17, 0.018, y) * 0.8)
        ];
      }
    }
  );
  tube(
    p,
    '布鞋口',
    '#6b4335',
    (t) => [
      0.161 * sin(tau * t),
      0.209 - 0.02 * smooth(0.093, 0.162, 0.164 * cos(tau * t)),
      0.174 * cos(tau * t) - 0.014
    ],
    0.0125,
    { closed: true, steps: 58, sides: 10 }
  );
}

export function shortLeg(p) {
  loft(
    p,
    '米白短裤',
    paint(0.76),
    [
      [-0.032, 0.15, 0.171],
      [-0.019, 0.245, 0.25],
      [0.047, 0.286, 0.302],
      [0.124, 0.303, 0.313],
      [0.25, 0.305, 0.3],
      [0.366, 0.286, 0.275],
      [0.44, 0.222, 0.201],
      [0.467, 0.136, 0.142],
      [0.473, 0, 0]
    ],
    {
      shape: ([x, y, z], a) => [
        x * (1 + 0.012 * sin(a * 5 + y * 4)),
        y,
        z,
        C(ivory).multiplyScalar(1 - 0.208 * smooth(0.07, 0.394, y))
      ]
    }
  );
  loft(p, '裤脚滚边', hem, [
    [-0.026, 0.12, 0.112],
    [-0.033, 0.222, 0.229],
    [-0.034, 0.264, 0.28],
    [-0.023, 0.296, 0.309],
    [0.006, 0.301, 0.314],
    [0.034, 0.304, 0.319],
    [0.047, 0.299, 0.309],
    [0.046, 0.277, 0.283]
  ]);
}
