import {
  pi,
  tau,
  sin,
  cos,
  abs,
  sq,
  clamp,
  smooth,
  gauss,
  mix,
  C,
  profile,
  grid,
  paint,
  group,
  ball,
  tube,
  spline
} from './shape.js';
import { lychee } from './lychee.js';

const hairProfile = [
  [2.614, 0.25, 0.22, -0.155],
  [2.645, 0.54, 0.475, -0.16],
  [2.729, 0.881, 0.741, -0.17],
  [2.834, 1.028, 0.856, -0.158],
  [2.988, 1.108, 0.925, -0.149],
  [3.179, 1.103, 0.962, -0.116],
  [3.424, 1.051, 0.967, -0.087],
  [3.69, 1.009, 0.957, -0.057],
  [3.87, 1.004, 0.956, -0.05],
  [4.046, 0.986, 0.928, -0.056],
  [4.232, 0.921, 0.863, -0.062],
  [4.398, 0.811, 0.757, -0.065],
  [4.545, 0.658, 0.611, -0.065],
  [4.663, 0.46, 0.425, -0.063],
  [4.736, 0.24, 0.218, -0.06],
  [4.758, 0.0001, 0.0001, -0.06]
];
const cocoa = C('#56342a'),
  light = C('#694435'),
  dark = C('#321b19');
const groove = (a, b) => gauss(sin(a * 0.5), b);
function line(a) {
  const t = abs(a);
  return profile(
    [
      [0, 3.975],
      [0.29, 3.99],
      [0.48, 3.965],
      [0.79, 3.762],
      [1.04, 3.508],
      [1.275, 3.43],
      [1.438, 3.462],
      [1.57, 3.15],
      [1.632, 2.934],
      [1.842, 2.709],
      [2.092, 2.657],
      [pi, 2.639]
    ],
    t
  )[0];
}
function underCap(a, v) {
  const h = line(a),
    front = 1 - smooth(1.42, 1.94, abs(a)),
    frac = sin(pi * 0.5 * v),
    y = mix(h, 4.758, frac);
  const [w, d, z] = profile(hairProfile, y);
  const k = 16 * a + 0.78 * sin(2.5 * y - 2 * a) + 0.232 * sin(5 * a + y) + 0.48 * sin(a * 4.0 - 7.9),
    seg = groove(k, 0.235),
    ripple = groove(k * 2 + 0.83, 0.4);
  const fade = smooth(4.768, 4.483, y),
    end = smooth(3.53, 2.71, y),
    thick = fade * (0.37 + end * 0.73);
  const shading = 0.5 + 0.35 * cos(k + pi) + 0.115 * cos(3 * k);
  let r = thick * (0.018 * shading - 0.032 * seg - 0.006 * ripple) + 0.005 * fade * sin(a * 7 + 2 * y);
  let cut = 0;
  if (v < 0.064 * front) cut = 0.137 * sq(1 - v / (0.064 * front));
  const col = cocoa
    .clone()
    .lerp(light, shading * 0.475 + 0.024 * sin(7 * k))
    .lerp(dark, clamp((seg * 0.6 + 0.07 * ripple) * thick + 0.4 * end));
  col.multiplyScalar(
    1 +
      0.08 * sin(4 * a + y) -
      0.12 * gauss(y - (3.88 + 0.25 * cos(a)), 0.17) -
      0.045 * sq(cos(k * 0.5))
  );
  return [
    (w + r - cut) * sin(a),
    y + end * (0.025 * seg - 0.024 * shading) * fade,
    z + (d + r - cut) * cos(a),
    col
  ];
}
// Each swept lock narrows to a rounded point and follows the skull in depth.
function lock(p, pts, s, variant = 0) {
  grid(
    p,
    '内扣与刘海',
    paint(0.615),
    64,
    52,
    (u, v) => {
      const [y, a, w, b, h] = spline(pts, 1 - v),
        phi = u * tau,
        t = a + s * w * sin(phi),
        f = cos(phi),
        [rx, rz, z] = profile(hairProfile, y);
      const A = sin(phi),
        k = A + 0.12 * sin(3.4 * v + variant),
        ridge = gauss(k - 0.52, 0.069) + 0.77 * gauss(k + 0.56, 0.073),
        roll = smooth(-0.239, -0.069, y - bandHeight(t)),
        r = mix(b + h * f - 0.0085 * ridge * smooth(0.03, 0.4, v), -0.094, roll);
      let c = cocoa
        .clone()
        .lerp(light, 0.28 + 0.18 * f + 0.09 * sin(k * 8 + variant))
        .lerp(dark, 0.11 * ridge + 0.24 * (1 - f) + 0.29 * (1 - smooth(0, 0.26, v)));
      c.multiplyScalar(1 - 0.36 * gauss(y - bandHeight(t) + 0.143, 0.059));
      return [(rx + r) * sin(t), y, z + (rz + r) * cos(t), c];
    },
    { flip: s < 0 }
  );
}

const cloth = C('#86ac8a'),
  litCloth = C('#acc8a2'),
  deepCloth = C('#66866c');
function bandHeight(a) {
  return 3.876 + 0.261 * cos(a) + 0.008 * cos(2 * a + 0.56);
}
function bandAt(a, F, ex = 0) {
  const y = bandHeight(a) + F * 0.133,
    [w, d, z] = profile(hairProfile, y),
    r = 0.061 + 0.012 * (1 - F * F) + ex + 0.007 * sin(2 * a - 0.807);
  return [(w + r) * sin(a), y, z + (d + r) * cos(a)];
}
function headband(p) {
  const pts = [
    [-0.78, -0.117],
    [-0.93, -0.066],
    [-0.998, -0.034],
    [-0.976, -0.012],
    [-0.837, -0.001],
    [-0.61, 0],
    [-0.15, 0.003],
    [0.32, -0.002],
    [0.69, 0.001],
    [0.884, -0.001],
    [0.99, -0.012],
    [1, -0.033],
    [0.925, -0.058],
    [0.725, -0.109]
  ];
  grid(p, '灰绿布发带', paint(0.78), 180, 42, (u, v) => {
    const a = (u - 0.5) * tau,
      [q, r] = spline(pts, v),
      pos = bandAt(a, q, r);
    const c = cloth
      .clone()
      .lerp(litCloth, 0.14 + 0.13 * q + 0.1 * gauss(abs(q) - 0.74, 0.2))
      .lerp(deepCloth, 0.23 * gauss(q + 0.53, 0.125) + 0.38 * gauss(q + 1, 0.11));
    return [...pos, c];
  });
  for (const side of [-1, 1]) {
    tube(p, '布带卷边', '#a9c19b', (t) => bandAt(t * tau, 0.802 * side, -0.002), 0.0062, {
      steps: 156,
      sides: 8,
      closed: true
    });
  }
}
function bow(p) {
  // The knot sits on the character's left, above and just behind the ear.
  const a = 1.235,
    loc = bandAt(a, 0, -0.009),
    k = group(p, '蝴蝶结', ...loc);
  k.rotation.y = 0.873;
  k.rotation.z = 0.042;
  for (const sign of [-1, 1]) {
    grid(
      k,
      '蝴蝶结折面',
      paint(0.72),
      72,
      52,
      (u, v) => {
        const t = spline(
          [
            [0, 0.036, 0.028],
            [0.14, 0.06, 0.036],
            [0.49, 0.098, 0.059],
            [0.83, 0.126, 0.074],
            [0.955, 0.121, 0.063],
            [1, 0.097, 0.039],
            [1.013, 0.001, 0.001]
          ],
          v
        );
        const [l, r, h] = t,
          f = cos(u * tau),
          z = sin(u * tau),
          d = 0.365 * l,
          x = d * 0.56 + z * r * 0.879,
          y = sign * (0.839 * d - 0.57 * r * z),
          Z =
            0.035 + 0.043 * sin(l * pi * 0.81) + h * f * (1 - 0.44 * gauss(z + 0.15, 0.28)) + 0.014 * z;
        const c = cloth
          .clone()
          .lerp(litCloth, 0.1 + 0.46 * l + 0.15 * z)
          .lerp(deepCloth, 0.7 * gauss(z + 0.15, 0.28) + 0.32 * (1 - l));
        return [x, y, Z, c];
      },
      { flip: sign < 0 }
    );
  }
  let knot = ball(k, '结心', '#92b394', 0, 0, 0.062, 0.101, 0.11, 0.082, 40);
  knot.rotation.z = 0.31;
  return k;
}

export function makeHair(p) {
  const h = group(p, '齐耳短发');
  // continuous outer bob, with a turned-under lower rim
  grid(h, '后发', paint(0.63), 288, 108, (u, v) => {
    const a = (u - 0.5) * tau;
    if (v > 0.125) return underCap(a, (v - 0.125) / 0.875);
    const [x, y, z, c] = underCap(a, 0),
      k = 1 - v / 0.125;
    return [
      x * (1 - 0.75 * k),
      y + 0.42 * sq(k),
      -0.068 + (z + 0.068) * (1 - 0.694 * k),
      c.multiplyScalar(1 - 0.62 * k)
    ];
  });
  // Face-framing pieces are shaped individually, including the offset part.
  lock(
    h,
    [
      [4.48, -0.18, 0.16, -0.049, 0.086],
      [4.2, -0.324, 0.299, 0.008, 0.133],
      [3.993, -0.544, 0.301, 0.018, 0.112],
      [3.804, -0.725, 0.194, 0.012, 0.093],
      [3.671, -0.877, 0.125, -0.02, 0.079],
      [3.535, -0.986, 0.082, -0.068, 0.052],
      [3.498, -1.035, 0.002, -0.11, 0.002]
    ],
    1,
    1
  );
  lock(
    h,
    [
      [4.527, 0.145, 0.125, -0.049, 0.084],
      [4.266, 0.031, 0.217, 0.008, 0.121],
      [4.054, -0.072, 0.223, 0.048, 0.119],
      [3.893, -0.203, 0.149, 0.038, 0.099],
      [3.787, -0.32, 0.093, 0.022, 0.07],
      [3.732, -0.407, 0.002, -0.031, 0.003]
    ],
    1,
    2
  );
  lock(
    h,
    [
      [4.45, 0.35, 0.132, -0.035, 0.083],
      [4.209, 0.257, 0.16, 0.021, 0.12],
      [4.03, 0.183, 0.164, 0.042, 0.113],
      [3.874, 0.072, 0.113, 0.034, 0.083],
      [3.794, -0.02, 0.069, 0.013, 0.056],
      [3.743, -0.095, 0.001, -0.012, 0.004]
    ],
    1,
    3
  );
  lock(
    h,
    [
      [4.52, 0.374, 0.115, -0.051, 0.084],
      [4.239, 0.468, 0.185, 0.001, 0.115],
      [4.008, 0.559, 0.235, 0.043, 0.107],
      [3.85, 0.659, 0.219, 0.027, 0.106],
      [3.714, 0.784, 0.189, 0.004, 0.087],
      [3.613, 0.912, 0.115, -0.031, 0.073],
      [3.518, 1.012, 0.005, -0.088, 0.01]
    ],
    1,
    4
  );
  for (let s of [-1, 1]) {
    lock(
      h,
      [
        [4.36, 0.817 * s, 0.129, -0.042, 0.091],
        [4.13, 0.98 * s, 0.223, 0.002, 0.085],
        [3.859, 1.078 * s, 0.209, -0.009, 0.077],
        [3.649, 1.119 * s, 0.174, -0.043, 0.072],
        [3.416, 1.134 * s, 0.146, -0.109, 0.061],
        [3.262, 1.11 * s, 0.095, -0.165, 0.046],
        [3.174, 1.138 * s, 0.007, -0.219, 0.006]
      ],
      1,
      5
    );
    lock(
      h,
      [
        [3.86, 1.814 * s, 0.154, -0.126, 0.042],
        [3.533, 1.79 * s, 0.167, -0.036, 0.06],
        [3.265, 1.829 * s, 0.189, 0.006, 0.064],
        [3.064, 1.822 * s, 0.212, 0.019, 0.074],
        [2.874, 1.791 * s, 0.181, 0.028, 0.082],
        [2.746, 1.884 * s, 0.134, 0.042, 0.067],
        [2.701, 1.927 * s, 0.081, 0.044, 0.053],
        [2.7, 1.969 * s, 0.04, 0.012, 0.036],
        [2.727, 1.994 * s, 0.001, -0.061, 0.003]
      ],
      1,
      6
    );
  }
  headband(p);
  const bowGroup = bow(p);
  const bun = lychee(p, 0, 4.889, -0.146, 0.505, 0);
  bun.rotation.z = -0.147;
  return { bun, bow: bowGroup };
}
