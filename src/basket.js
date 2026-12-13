import {
  pi,
  tau,
  sin,
  cos,
  smooth,
  prng,
  C,
  group,
  loft,
  ring,
  tube,
  grid,
  paint,
  pvc
} from './shape.js';
import { lychee } from './lychee.js';

export function makeBasket(p) {
  const basket = group(p, 'Basket', 0, 1.554, 1.009),
    rng = prng(920);
  const tan = C('#cf9154'),
    light = C('#efb66d'),
    dark = C('#92522c');
  // Rounded flared inner wall.
  loft(
    basket,
    '竹篮内壁',
    paint(0.7),
    [
      [-0.223, 0],
      [-0.223, 0.314],
      [-0.214, 0.39],
      [-0.204, 0.404],
      [-0.186, 0.414],
      [-0.131, 0.443],
      [0.03, 0.483],
      [0.172, 0.508],
      [0.208, 0.511],
      [0.195, 0.48],
      [0.056, 0.454],
      [-0.126, 0.417],
      [-0.188, 0.35],
      [-0.194, 0]
    ],
    {
      shape: ([x, y, z]) => [x, y, z * 0.923, dark.clone().lerp(tan, 0.54 * smooth(-0.16, 0.18, y))]
    }
  );
  const warp = 48,
    rows = 10;
  const radius = (t) => 0.423 + 0.106 * Math.pow(t, 0.79) + 0.005 * sin(pi * t);
  for (let j = 0; j < rows; j++) {
    let c = tan.clone().lerp(light, 0.23 + rng() * 0.27);
    grid(
      basket,
      '横向竹篾',
      paint(0.68),
      warp * 6,
      12,
      (u, v) => {
        const a = tau * u,
          b = v * tau,
          k = (j + 0.5 + 0.48 * sin(b)) / rows;
        const w = cos(a * warp * 0.5 + j * pi),
          r = radius(k) + 0.0085 * w + 0.009 * cos(b);
        const tint = c
          .clone()
          .multiplyScalar(0.855 + 0.136 * cos(b) + 0.103 * w + 0.044 * sin(13 * a + j));
        return [r * sin(a), -0.201 + k * 0.392, 0.923 * r * cos(a), tint];
      },
      { loop: true }
    );
  }
  // Vertical reeds alternate over and under each horizontal course.
  for (let i = 0; i < warp; i++) {
    const a = (tau * i) / warp,
      c = tan.clone().lerp(light, 0.17 + rng() * 0.45);
    grid(basket, '竖向竹篾', paint(0.72), 10, rows * 6, (u, v) => {
      const f = tau * u,
        w = -sin(pi * (v * rows + i)),
        r = radius(v) + 0.0058 * w + 0.006 * cos(f),
        t = a + 0.025 * sin(f);
      return [
        r * sin(t),
        -0.205 + v * 0.405,
        0.923 * r * cos(t),
        c.clone().multiplyScalar(0.924 + 0.218 * w + 0.096 * cos(f))
      ];
    });
  }
  const bamboo = pvc('#dfa35f', 0.62);
  ring(basket, '下箍', '#bb773c', 0, -0.205, 0, 0.417, 0.391, 0.022, 112);
  ring(basket, '底圈', bamboo, 0, -0.216, 0, 0.391, 0.366, 0.0145, 112);
  ring(basket, '箩口', bamboo, 0, 0.2, 0, 0.525, 0.485, 0.0335, 160);
  ring(basket, '篮沿', '#ca8b4b', 0, 0.166, 0, 0.526, 0.484, 0.01, 150);
  for (let a = 0; a < tau - 0.0001; a += tau / 30) {
    tube(
      basket,
      '箍结',
      '#efb975',
      (u) => {
        const b = tau * u,
          r = 0.525 + 0.033 * cos(b),
          t = a + 0.018 * sin(b);
        return [r * sin(t), 0.201 + 0.0335 * sin(b), (0.485 + 0.034 * cos(b)) * cos(t)];
      },
      0.006,
      { steps: 20, sides: 7, closed: true }
    );
  }
  // Seven individual fruits. Vary the size, tilt and rind instead of duplicating a cluster.
  const pos = [
    [0, 0.229, 0.292, 0.185, -0.36, -0.57],
    [-0.29, 0.249, 0.143, 0.174, 0.14, 0.42],
    [0.3, 0.234, 0.154, 0.175, 0.22, 0.66],
    [-0.293, 0.225, -0.188, 0.17, -0.79, -0.07],
    [0.292, 0.216, -0.182, 0.18, 0.62, -0.53],
    [0.008, 0.253, -0.306, 0.172, 0.3, 0.74],
    [-0.003, 0.347, -0.022, 0.194, 0.16, -0.54]
  ];
  pos.forEach(([x, y, z, R, spin, roll], i) => {
    const o = lychee(basket, x, y, z, R, i + 1);
    o.rotation.set(0.1 + rng() * 0.37, spin, roll, 'YXZ');
  });
  return basket;
}
