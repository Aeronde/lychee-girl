import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import {
  T,
  clamp,
  sq,
  smooth,
  abs,
  max,
  min,
  gauss,
  group,
  pvc,
  paint,
  C,
  mesh,
  spline
} from './shape.js';

let handGeometry;
function sculptHand() {
  const n = 64,
    step = 0.692 / n,
    field = new MarchingCubes(n, pvc('#ffd4b6'), false, false, 43000);
  field.field.fill(-0.254);
  field.isolation = 0;
  // Union curved tapered volumes in a local distance field. A smaller blend
  // between adjacent fingers keeps four soft, distinct finger creases.
  function capsule(start, end, smoothing, width = 1, height = 1) {
    const [x, y, z, r] = start,
      X = end[0] - x,
      Y = end[1] - y,
      Z = end[2] - z,
      dr = end[3] - r;
    const length2 = sq(X) + sq(Y) + sq(Z);
    const margin = max(r, r + dr) * max(width, height, 1) + smoothing + 0.03;
    const from = start.map((a, i) => max(0, Math.floor((min(a, end[i]) - margin) / step + n / 2)));
    const to = start.map((a, i) => min(n - 1, Math.ceil((max(a, end[i]) + margin) / step + n / 2)));
    for (let k = from[2]; k <= to[2]; k++)
      for (let j = from[1]; j <= to[1]; j++)
        for (let i = from[0]; i <= to[0]; i++) {
          const a = (i - n / 2) * step - x,
            b = (j - n / 2) * step - y,
            c = (k - n / 2) * step - z;
          const q = clamp((X * a + Y * b + Z * c) / length2);
          let distance =
            r + dr * q - Math.sqrt(sq((a - X * q) / width) + sq((b - Y * q) / height) + sq(c - Z * q));
          const id = i + n * (j + n * k),
            prev = field.field[id];
          const h = clamp(1 - abs(distance - prev) / smoothing);
          field.field[id] = max(prev, distance) + 0.25 * smoothing * h * h;
        }
  }
  function sweep(points, k, sx = 1, sy = 1) {
    const count = points.length * 2;
    for (let i = 0; i < count; i++)
      capsule(spline(points, i / count), spline(points, (i + 1) / count), k, sx, sy);
  }
  sweep(
    [
      [0.11, -0.013, -0.187, 0.114],
      [0.09, -0.008, -0.106, 0.111],
      [0.046, -0.014, 0.005, 0.108],
      [0.016, -0.013, 0.071, 0.096]
    ],
    0.013,
    1.01,
    1.347
  );
  for (let i = 0; i < 4; i++) {
    const y = 0.08 - i * 0.061,
      r = 0.042 - 0.0018 * i,
      h = 0.013 * sq(i - 1.25),
      x = 0.047 - 0.0149 * i,
      z = 0.069 - 0.013 * i;
    sweep(
      [
        [x + 0.003, y, z - 0.043, r * 1.18],
        [x + 0.003, y - 0.009, z + 0.023, r * 1.14],
        [x - 0.041, y - 0.011, z + 0.077 - h * 0.18, r * 1.06],
        [x - 0.094 + h * 0.35, y - 0.004, z + 0.125 - h * 0.52, r],
        [x - 0.15 + h * 0.59, y + 0.013, z + 0.149 - h * 0.57, r * 0.916]
      ],
      0.013
    );
  }
  sweep(
    [
      [0.071, 0.035, -0.092, 0.065],
      [0.049, 0.096, -0.069, 0.059],
      [0.028, 0.141, -0.031, 0.056],
      [-0.019, 0.16, 0.01, 0.054],
      [-0.045, 0.16, 0.065, 0.051]
    ],
    0.021
  );
  field.update();
  const geo = new T.BufferGeometry(),
    pos = field.positionArray.slice(0, field.count * 3),
    nor = field.normalArray.slice(0, field.count * 3),
    colors = new Float32Array(pos.length);
  for (let j = 0; j < pos.length; j += 3) {
    const x = pos[j] * 0.346 + 0.521,
      y = pos[j + 1] * 0.346,
      z = pos[j + 2] * 0.346 + 0.144;
    pos[j] = x - 0.625;
    pos[j + 1] = y;
    pos[j + 2] = z + 0.067;
    const c = C('#ffd7b8').lerp(
      C('#f5ac90'),
      0.37 * smooth(0.155, 0.34, z) + 0.18 * gauss(y - 0.15, 0.055)
    );
    c.multiplyScalar(1 - 0.09 * gauss(z + 0.087, 0.073));
    colors[j] = c.r;
    colors[j + 1] = c.g;
    colors[j + 2] = c.b;
  }
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  geo.normalizeNormals();
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  field.material.dispose();
  field.geometry.dispose();
  return geo;
}
export function fingers(parent, s) {
  const pivot = group(parent, 'Hand');
  handGeometry ||= sculptHand();
  const hand = mesh(pivot, '握持', handGeometry, paint(0.729));
  hand.scale.x = s;
  return pivot;
}
