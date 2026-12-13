import {
  pi,
  tau,
  sin,
  cos,
  pow,
  sq,
  abs,
  prng,
  sqrt,
  clamp,
  mix,
  smooth,
  C,
  grid,
  paint
} from './shape.js';

// Jittered spherical Voronoi cells give the rind an unbroken relief at both poles.
const rindCache = [];
export function lychee(parent, x, y, z, R, index = 0) {
  const crown = index === 0,
    seed = (index % 4) + 1,
    rand = prng(index * 741 + 98),
    base = C(crown ? '#cb4e48' : ['#9c4236', '#983f2a', '#b04935', '#903931'][seed - 1]),
    seam = C(crown ? '#9b3735' : '#672823'),
    tip = C(crown ? '#ec7561' : '#ca7051'),
    green = C(crown ? '#aaba90' : '#b4b87c');
  const cells = [],
    count = crown ? 122 : 86;
  for (let i = 0; i < count; i++) {
    const y0 = clamp(1 - (2 * (i + 0.5 + rand() * 0.54 - 0.27)) / count, -0.999, 0.999),
      r = sqrt(1 - sq(y0)),
      t = i * 2.39996323 + (rand() - 0.5) * 0.17;
    cells.push([r * sin(t), y0, r * cos(t), rand(), rand()]);
  }
  const key = crown ? 0 : seed;
  let o;
  if (!rindCache[key]) {
    o = grid(
      parent,
      crown ? '荔枝 · 发髻' : '从化荔枝',
      paint(crown ? 0.71 : 0.61),
      crown ? 320 : 112,
      crown ? 192 : 68,
      (u, v) => {
        const a = u * tau,
          b = (v - 0.5) * pi,
          h = cos(b),
          y = sin(b),
          x = h * sin(a),
          z = h * cos(a);
        const X = x + 0.012 * sin(y * 34 + z * 27) + 0.009 * cos(z * 51 - y * 11),
          Y = y + 0.014 * cos(29 * x - 8 * z) + 0.007 * sin(43 * z + x * 31),
          Z = z + 0.015 * cos(y * 17 + x * 23);
        let d1 = -9,
          d2 = -9,
          s;
        for (let i = 0; i < cells.length; i++) {
          const c = cells[i],
            d = X * c[0] + Y * c[1] + Z * c[2];
          if (d > d1) {
            d2 = d1;
            d1 = d;
            s = c;
          } else if (d > d2) d2 = d;
        }
        let e = (d1 - d2) * count * 0.158,
          dist = clamp(sqrt(sq(X - s[0]) + sq(Y - s[1]) + sq(Z - s[2])) * sqrt(count) * 0.48);
        let peak = pow(1 - dist, 1.65),
          dome = (1 - pow(1 - clamp(e), 2)) * 0.74 + peak * 0.26,
          grain = sin(105 * x - 77 * y + 93 * z) * cos(87 * y - 71 * z);
        const stripeD = abs(
            0.855 * x + 0.519 * z + 0.026 * sin(6 * y - 2 * z) + 0.022 * y + 0.016 * cos(14 * z)
          ),
          stripe = 1 - smooth(crown ? 0.068 : 0.071, crown ? 0.112 : 0.146, stripeD);
        const color = seam
          .clone()
          .lerp(base, smooth(-0.1, 0.26, e) * 0.9 + 0.1)
          .lerp(tip, peak * 0.55)
          .multiplyScalar(0.92 + 0.16 * s[3] + 0.036 * grain)
          .lerp(green, stripe * 0.96);
        const bump = (dome - 0.52) * (0.052 + 0.022 * s[4]) + peak * 0.021 + 0.0021 * grain;
        const rad =
          1 + mix(bump, 0.008 + bump * 0.39, stripe) + 0.007 * sin(x * 7 + y * 3) * cos(z * 5);
        return [x * rad, y * rad, z * rad, color];
      }
    );
    rindCache[key] = o;
  } else {
    o = rindCache[key].clone();
    parent.add(o);
  }
  o.scale.set(R, R * (crown ? 0.94 : 0.99), R * (crown ? 0.97 : 1));
  o.position.set(x, y, z);
  return o;
}

export function capeCells() {
  const rand = prng(27432),
    cells = [];
  for (let j = -8; j <= 8; j++)
    for (let i = -8; i <= 8; i++) {
      const a = (i + (j % 2) * 0.5 + (rand() - 0.5) * 0.56) * 0.18,
        b = (j + (rand() - 0.5) * 0.43) * 0.165;
      cells.push([a, b, rand()]);
    }
  return (x, z) => {
    const X = x + 0.004 * cos(z * 42 - x * 37) + 0.002 * sin(z * 92 + x * 63),
      Z = z + 0.006 * sin(x * 27 - z * 12) + 0.002 * cos(x * 79);
    let d1 = 9,
      d2 = 9,
      k = 0;
    for (let i = 0; i < cells.length; i++) {
      const t = cells[i],
        d = sq(X - t[0]) + sq(Z - t[1]);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        k = t[2];
      } else if (d < d2) d2 = d;
    }
    return [smooth(-0.00025, 0.003, d2 - d1), k, clamp(1 - sqrt(d1) * 9)];
  };
}
