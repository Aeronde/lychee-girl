import * as T from 'three';
export { T };
export const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, sqrt, abs, min, max, pow, exp, atan2 } = Math;
export const clamp = (v, l = 0, h = 1) => Math.max(l, Math.min(v, h)),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (l, h, v) => {
    const f = clamp((v - l) / (h - l));
    return f * f * (3 - 2 * f);
  },
  sq = (x) => x * x,
  gauss = (x, s) => exp(-sq(x / s)),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  C = (c) => new T.Color(c),
  norm = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
export function prng(seed = 237) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function group(p, name = '', x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  if (p) p.add(g);
  return g;
}
export function pivot(p, name, x = 0, y = 0, z = 0) {
  const g = group(p, name, x, y, z);
  g.origin = g.position.clone();
  g.part = group(g, name + ' · shape', -x, -y, -z);
  return g;
}
const materials = new Map();
export function pvc(color, roughness = 0.66, options = {}) {
  return new T.MeshStandardMaterial({ color, roughness, metalness: 0, ...options });
}
export function material(m) {
  if (m.isMaterial) return m;
  if (!materials.has(m)) materials.set(m, pvc(m));
  return materials.get(m);
}
export function mesh(parent, name, geo, m) {
  const o = new T.Mesh(geo, material(m));
  o.name = name;
  o.castShadow = o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
let spheres = {};
export function ball(p, n, m, x, y, z, rx, ry = rx, rz = rx, res = 36) {
  const geo = (spheres[res] ||= new T.SphereGeometry(1, res, Math.round(res * 0.7)));
  const o = mesh(p, n, geo, m);
  o.position.set(x, y, z);
  o.scale.set(rx, ry, rz);
  return o;
}
export function normals(g, n, m, closed, loop) {
  g.computeVertexNormals();
  const a = g.attributes.normal,
    tmp = V(),
    b = V();
  function stitch(i, j) {
    tmp.fromBufferAttribute(a, i).add(b.fromBufferAttribute(a, j)).normalize();
    a.setXYZ(i, tmp.x, tmp.y, tmp.z);
    a.setXYZ(j, tmp.x, tmp.y, tmp.z);
  }
  if (closed) for (let j = 0; j <= m; j++) stitch(j * (n + 1), j * (n + 1) + n);
  if (loop) for (let i = 0; i <= n; i++) stitch(i, i + m * (n + 1));
}
export function geometry(n, m, f, { flip = false, closed = true, loop = false } = {}) {
  const g = new T.BufferGeometry(),
    pos = [],
    col = [],
    uv = [],
    ind = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / m,
        p = f(u, v, i, j);
      if (p.isVector3) pos.push(p.x, p.y, p.z);
      else pos.push(p[0], p[1], p[2]);
      if (p[3]) col.push(p[3].r, p[3].g, p[3].b);
      uv.push(u, v);
      if (i < n && j < m) {
        const a = j * (n + 1) + i,
          b = a + 1,
          c = a + n + 1,
          d = c + 1;
        if (flip) ind.push(a, c, b, b, c, d);
        else ind.push(a, b, c, b, d, c);
      }
    }
  g.setIndex(ind);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (col.length) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  normals(g, n, m, closed, loop);
  return g;
}
export const grid = (p, name, mat, ...args) => mesh(p, name, geometry(...args), mat);
export function spline(points, t) {
  const n = points.length - 1,
    t0 = clamp(t) * n,
    i = min(n - 1, Math.floor(t0)),
    k = t0 - i,
    a = points[max(0, i - 1)],
    b = points[i],
    c = points[i + 1],
    d = points[min(i + 2, n)];
  return b.map(
    (v, j) =>
      v +
      0.5 *
        k *
        (c[j] - a[j] + k * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + k * (3 * v - a[j] - 3 * c[j] + d[j])))
  );
}
// Interpolate profiles by real height, preserving horizontal tangents at extrema.
export function profile(pts, t) {
  let k = 1;
  while (k < pts.length - 1 && t > pts[k][0]) k++;
  let a = pts[max(0, k - 2)],
    b = pts[k - 1],
    c = pts[k],
    d = pts[min(pts.length - 1, k + 1)];
  let h = c[0] - b[0],
    u = clamp((t - b[0]) / h);
  return b.slice(1).map((v, i) => {
    const j = i + 1,
      m0 = ((c[j] - a[j]) / (c[0] - a[0])) * h,
      m1 = ((d[j] - v) / (d[0] - b[0])) * h;
    return mix(v, c[j], u * u * (3 - 2 * u)) + u * (1 - u) * ((1 - u) * m0 - u * m1);
  });
}
// Rings specified by [height, half-width, half-depth, z, x].
export function loft(
  p,
  n,
  mat,
  pts,
  { sides = 64, steps = pts.length * 3, shape = null, power = 1 } = {}
) {
  return grid(p, n, mat, sides, steps, (u, v) => {
    const a = u * tau,
      [y, rx, rz = rx, z = 0, x = 0] = spline(pts, v),
      s = norm(sin(a), power),
      c = norm(cos(a), power);
    const pt = [rx * s + x, y, rz * c + z];
    return shape ? shape(pt, a, v) : pt;
  });
}
export function tube(
  p,
  name,
  mat,
  path,
  r,
  { steps = 32, sides = 12, closed = false, flat = 1, up = null } = {}
) {
  const fn = typeof path === 'function' ? path : (t) => spline(path, t),
    point = (t) => {
      let s = fn(closed ? t - Math.floor(t) : clamp(t));
      return s.isVector3 ? s : V(...s);
    };
  let lastY = up,
    frames = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      P = point(t),
      D = point(t + 0.0004)
        .sub(point(t - 0.0004))
        .normalize();
    let Y = lastY || (abs(D.y) < 0.92 ? V(0, 1, 0) : V(0, 0, 1)),
      X = Y.clone().cross(D).normalize();
    Y = D.clone().cross(X).normalize();
    lastY = Y;
    frames.push([P, X, Y, typeof r === 'function' ? r(t) : r]);
  }
  return grid(
    p,
    name,
    mat,
    sides,
    steps,
    (u, v, i, j) => {
      const [P, X, Y, R] = frames[j];
      return P.clone()
        .addScaledVector(X, cos(tau * u) * R)
        .addScaledVector(Y, sin(tau * u) * R * flat);
    },
    { loop: closed }
  );
}
export function ring(p, n, m, x, y, z, a, b, r, steps = 80) {
  return tube(p, n, m, (t) => [x + a * sin(t * tau), y, z + b * cos(t * tau)], r, {
    steps,
    closed: true
  });
}
export function dynamicSurface(p, n, m, nx, ny, fn) {
  const o = grid(p, n, m, nx, ny, fn),
    g = o.geometry,
    a = g.attributes.position;
  o.frustumCulled = false;
  return (f) => {
    for (let j = 0, k = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++, k++) {
        let q = f(i / nx, j / ny, i, j);
        a.setXYZ(k, q.x, q.y, q.z);
      }
    a.needsUpdate = true;
    normals(g, nx, ny, true, false);
  };
}
export const paint = (r = 0.68, opts = {}) => pvc(0xffffff, r, { vertexColors: true, ...opts });
