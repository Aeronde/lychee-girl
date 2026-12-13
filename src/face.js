import {
  pi,
  tau,
  sin,
  cos,
  abs,
  pow,
  exp,
  sq,
  clamp,
  smooth,
  gauss,
  mix,
  C,
  norm,
  profile,
  grid,
  mesh,
  pvc,
  paint,
  group,
  pivot,
  ball,
  tube
} from './shape.js';

const faceProfile = [
  [2.665, 0.002, 0.002, 0.22],
  [2.686, 0.216, 0.225, 0.21],
  [2.734, 0.386, 0.418, 0.186],
  [2.808, 0.542, 0.563, 0.148],
  [2.92, 0.667, 0.664, 0.115],
  [3.053, 0.773, 0.744, 0.084],
  [3.18, 0.831, 0.786, 0.054],
  [3.32, 0.861, 0.811, 0.027],
  [3.49, 0.873, 0.826, 0.012],
  [3.72, 0.888, 0.842, 0],
  [3.94, 0.87, 0.825, -0.02],
  [4.2, 0.786, 0.754, -0.028],
  [4.43, 0.591, 0.586, -0.043],
  [4.56, 0.29, 0.287, -0.052],
  [4.6, 0.001, 0.001, -0.052]
];
function feature(x, y) {
  let a = abs(x);
  return (
    0.051 * exp(-sq(x / 0.076) - sq((y - 3.197) / 0.061)) +
    0.018 * exp(-sq(x / 0.077) - sq((y - 3.24) / 0.125)) +
    0.025 * exp(-sq((a - 0.481) / 0.235) - sq((y - 3.133) / 0.18)) -
    0.014 * exp(-sq((a - 0.385) / 0.203) - sq((y - 3.38) / 0.174)) -
    0.009 * exp(-sq((a - 0.157) / 0.033) - sq((y - 3.025) / 0.027))
  );
}
function chinPow(y) {
  return 2 + 0.23 * smooth(2.73, 3.16, y);
}
function faceZ(x, y) {
  const [w, d, z] = profile(faceProfile, y),
    p = chinPow(y);
  return z + d * pow(clamp(1 - pow(abs(x) / w, p)), 1 / p) + feature(x, y);
}
export function makeFace(parent) {
  const gold = C('#ffddc4'),
    skin = C('#ffdac3'),
    chin = C('#edaa8b'),
    blush = C('#fa8377'),
    shadow = C('#ea9c75');
  grid(parent, '脸颊与鼻尖', paint(0.74), 256, 160, (u, v) => {
    const y = 2.665 + (4.6 - 2.665) * (0.5 - 0.5 * cos(v * pi)),
      [w, d, z] = profile(faceProfile, y),
      a = (u - 0.5) * tau,
      p = 2 / chinPow(y),
      x = w * norm(sin(a), p),
      front = smooth(0.04, 0.56, cos(a));
    const c = skin
      .clone()
      .lerp(gold, 0.72 * front)
      .lerp(chin, (1 - smooth(2.61, 3.0, y)) * 0.65);
    const pink = gauss(abs(x) - 0.55, 0.191) * gauss(y - 3.126, 0.121);
    c.lerp(blush, 0.535 * front * pink * 1.13).lerp(
      blush,
      0.21 * gauss(x, 0.082) * gauss(y - 3.175, 0.056) * front
    );
    c.lerp(shadow, 0.37 * front * gauss(abs(x) - 0.39, 0.2) * gauss(y - 3.52, 0.085));
    c.lerp(shadow, 0.6 * smooth(3.78 - 0.19 * sq(x), 4.02 - 0.175 * sq(x), y));
    c.lerp(shadow, 0.34 * front * gauss(x, 0.167) * gauss(y - 2.986, 0.052));
    c.multiplyScalar(1 - 0.19 * smooth(0.685, 0.89, abs(x)));
    return [x, y, z + d * norm(cos(a), p) + front * feature(x, y), c];
  });
  let lids = [];
  for (const side of [-1, 1]) {
    lids.push(eye(parent, side));
    // Soft, hollow ear with a single sculpted rim.
    const ear = group(parent, '耳朵', side * 0.865, 3.276, 0.089);
    ear.rotation.y = side * 0.47;
    grid(
      ear,
      '耳廓',
      paint(0.75),
      56,
      32,
      (u, v) => {
        const t = tau * u,
          a = (v - 0.5) * pi,
          r = cos(a),
          f = smooth(-0.02, 0.43, sin(a));
        const z = 0.099 * sin(a) + f * (0.045 * gauss(r - 0.69, 0.224) - 0.047 * gauss(r, 0.512));
        let x = 0.168 * r * sin(t),
          y = 0.211 * r * cos(t);
        return [
          x + side * y * 0.131,
          y,
          z,
          C('#ffd2ae').lerp(C('#da795e'), f * (1 - smooth(0.13, 0.75, r)) * 0.79)
        ];
      },
      { flip: true }
    );

    tube(
      parent,
      '弯眉',
      '#5b3426',
      (t) => {
        const x = side * (0.253 + 0.292 * t),
          y = 3.653 + 0.036 * sin(t * pi) - 0.014 * t + 0.006 * sin(t * tau);
        return [x, y, faceZ(x, y) + 0.004];
      },
      (t) => 0.0015 + (0.0235 - 0.009 * t) * pow(sin(t * pi), 0.45),
      { sides: 12, steps: 36 }
    );
  }
  tube(
    parent,
    '微笑',
    '#944d3c',
    (t) => {
      const x = (t - 0.5) * 0.326,
        y = 2.978 + 0.052 * sq(2 * t - 1) + 0.002 * cos(t * tau);
      return [x, y, faceZ(x, y) + 0.001];
    },
    (t) => 0.004 + 0.006 * pow(sin(pi * t), 0.45),
    { steps: 48 }
  );
  for (let s of [-1, 1]) {
    let x = s * 0.155,
      y = 3.026;
    ball(parent, '笑窝', '#a55b43', x, y, faceZ(x, y), 0.012, 0.012, 0.008, 18);
  }
  return (blink) => lids.forEach((f) => f(blink));
}

function eye(parent, s) {
  const xc = s * 0.393,
    yc = 3.376,
    zc = faceZ(xc, yc),
    g = pivot(parent, s > 0 ? 'LeftEye' : 'RightEye', xc, yc, zc),
    p = g.part;
  const rx = 0.164,
    ry = 0.152;
  function surface(x, y) {
    const b = 1 - sq((x - xc) / rx) - sq((y - yc) / ry);
    return faceZ(x, y) + -0.001 + 0.043 * clamp(b + 0.044);
  }
  const irisMaterial = pvc(0xffffff, 0.398);
  irisMaterial.onBeforeCompile = (shader) => {
    // Shade in head coordinates so the iris stays circular as the lids move.
    shader.vertexShader =
      'varying vec2 xyEye;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        'xyEye=transformed.xy;\n#include <project_vertex>'
      );
    shader.fragmentShader =
      'varying vec2 xyEye;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
  vec2 center=vec2(sign(xyEye.x)*.39,3.38);
  vec2 iris=(xyEye-center)/vec2(.124,.148);
  float rad=length(iris);
  vec3 dark=vec3(.023,.009,.007);
  vec3 color=mix(dark,vec3(.196,.052,.021),1.-smoothstep(-.89,.19,iris.y));
  color=mix(vec3(.022,.0072,.0056),color,smoothstep(.517,.708,length(iris-vec2(.0,.16))));
  color=mix(color,dark,.9*smoothstep(.8,.963,rad));
  color=mix(color,vec3(1.,.94,.828),smoothstep(.975,1.014,rad));
  vec2 highlight=xyEye-center;
  float glint=max(1.-smoothstep(.025,.029,length(highlight+vec2(.042,-.055))),1.-smoothstep(.008,.011,length(highlight-vec2(.043,-.052))));
  diffuseColor.rgb=color*(1.-.41*smoothstep(.43,1.,iris.y));
  totalEmissiveRadiance=vec3(1.38,1.35,1.28)*glint;`
      );
  };
  const iris = grid(p, '琥珀色眼睛', irisMaterial, 96, 44, (u, v) => {
    const a = tau * u,
      r = sin(v * pi * 0.5),
      dx = sin(a) * r,
      dy = cos(a) * r;
    const x = xc + rx * dx,
      y = yc + ry * dy * (1 - 0.165 * sq(dx)) + 0.012 * dx * s;
    return [x, y, surface(x, y)];
  });
  iris.castShadow = false;
  const liner = tube(
    p,
    '上眼线',
    '#351e19',
    (t) => {
      let a = pi * (0.066 + 0.875 * t);
      const x = xc + s * (rx * -cos(a) + 0.038 * pow(t, 6)),
        y = yc + ry * sin(a) - 0.007 + 0.007 * t + 0.018 * pow(t, 9);
      return [x, y, surface(x, y) + 0.003];
    },
    (t) => 0.001 + 0.0185 * pow(sin(pi * t), 0.65) + 0.01 * gauss(t - 0.842, 0.119),
    { steps: 60 }
  );
  const corner = tube(
    p,
    '眼尾',
    '#351e19',
    (t) => {
      const x = xc + s * (0.132 + 0.085 * t),
        y = yc + 0.085 - 0.034 * t + 0.009 * sq(t);
      return [x, y, surface(x, y) + 0.002];
    },
    (t) => 0.019 * pow(1 - t, 0.7) + 0.0007,
    { steps: 18 }
  );
  const shut = tube(
    parent,
    '眼睑',
    '#40241b',
    (t) => {
      const x = xc + s * (t - 0.5) * 0.35,
        y = yc - 0.027 + 0.029 * sq(2 * t - 1) + 0.004 * (t - 0.5);
      return [x, y, faceZ(x, y) + 0.004];
    },
    (t) => 0.001 + 0.013 * pow(sin(pi * t), 0.47)
  );
  shut.visible = false;
  for (let mesh of [iris, liner, corner]) {
    const m = mesh.geometry.attributes.position.clone();
    for (let i = 0; i < m.count; i++) {
      const x = m.getX(i),
        u = ((x - xc) * s) / 0.175;
      let y = yc - 0.027 + 0.029 * u * u + 0.002 * u;
      let z = faceZ(x, y) + 0.002;
      if (mesh !== iris) {
        const a = mesh.geometry.attributes.position;
        const k = i - (i % 13);
        y += (a.getY(i) - 0.5 * (a.getY(k) + a.getY(k + 6))) * 0.83;
        z += (a.getZ(i) - 0.5 * (a.getZ(k) + a.getZ(k + 6))) * 0.77 + 0.005;
      }
      m.setXYZ(i, x, y, z);
    }
    mesh.geometry.morphAttributes.position = [m];
    mesh.updateMorphTargets();
  }
  return (t) => {
    iris.visible = liner.visible = t < 0.955;
    corner.visible = t < 0.862;
    shut.visible = t >= 0.955;
    for (let m of [iris, liner, corner]) m.morphTargetInfluences[0] = t;
  };
}
