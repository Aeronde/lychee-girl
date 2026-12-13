import {
  T,
  pi,
  tau,
  sin,
  cos,
  sq,
  pow,
  abs,
  max,
  clamp,
  V,
  ball,
  loft,
  group,
  pivot,
  spline,
  profile,
  dynamicSurface
} from './shape.js';
import { makeFace } from './face.js';
import { makeHair } from './hair.js';
import { clothing, makeShoe, shortLeg, skin, ivory, hem } from './outfit.js';
import { makeBasket } from './basket.js';

import { fingers } from './hand.js';

function makeArm(parent, s) {
  const shoulderJoint = group(parent, s > 0 ? 'LeftArm' : 'RightArm', s * 0.552, 2.162, 0.014);
  const arm = group(shoulderJoint, 'Sleeve & hand', -s * 0.552, -2.162, -0.014);
  const palm = fingers(arm, s);
  const opening = ball(arm, '袖口阴影', '#ba8d62', 0, 0, 0, 0.189, 0.192, 0.047);
  const sections = [];
  function sleeve(n, mat, profile, steps) {
    const update = dynamicSurface(arm, n, mat, 38, steps, () => [0, 0, 0]);
    sections.push({ update, profile, steps });
  }
  sleeve(
    '短衫袖',
    ivory,
    [
      [0, 0.127],
      [0.109, 0.191],
      [0.263, 0.203],
      [0.365, 0.204],
      [0.47, 0.21],
      [0.61, 0.214],
      [0.712, 0.22],
      [0.815, 0.219],
      [0.908, 0.212],
      [0.935, 0.21],
      [0.98, 0.203]
    ],
    44
  );
  sleeve(
    '袖口滚边',
    hem,
    [
      [0.9, 0.201],
      [0.916, 0.217],
      [0.931, 0.22],
      [0.993, 0.214],
      [1, 0.198],
      [0.996, 0.183],
      [0.978, 0.169]
    ],
    20
  );
  sleeve(
    '袖口内里',
    '#e7c99c',
    [
      [0.978, 0.182],
      [0.958, 0.169],
      [0.933, 0.141],
      [0.903, 0.12]
    ],
    10
  );
  function pose(w, phase, basket, breathe) {
    const free = s > 0 ? w : 0,
      swing = -cos(phase);
    const shoulder = shoulderJoint.position.clone();
    const grip = V(s * 0.625, -0.012, -0.067)
      .applyQuaternion(basket.quaternion)
      .add(basket.position);
    const reach = V(1.048, 1.278 + 0.199 * sq(swing) + 0.049 * swing, 0.216 + 0.602 * swing);
    if (s < 0) {
      grip.y -= 0.099 * w;
      grip.x += 0.055 * w;
      grip.z += 0.049 * w;
    }
    const end = grip.clone().lerp(reach, free);
    end.x += 0.13 * sin(pi * free);
    const elbow = V(s * (0.711 + 0.014 * w), 1.591, 0.228);
    if (s === 1) elbow.lerp(V(0.741, 1.537 + 0.053 * sq(swing), 0.012 + 0.239 * swing), free);
    const start = shoulder.clone().lerp(elbow, 0.64);
    start.x -= s * 0.009;
    start.z -= 0.069;
    const mid = elbow.clone().lerp(end, 0.52);
    mid.y -= 0.026 * (1 - free);
    mid.x += s * 0.022;
    const path = new T.CatmullRomCurve3([shoulder, start, elbow, mid, end]);
    for (const section of sections) {
      const frames = [];
      for (let j = 0; j <= section.steps; j++) {
        const [t, r] = spline(section.profile, j / section.steps),
          a = clamp(t),
          q = path.getPoint(a),
          axis = path.getTangent(a);
        const Y = axis
            .clone()
            .cross(V(1, 0, 0))
            .normalize(),
          X = Y.clone().cross(axis);
        frames.push([q, X, Y, r]);
      }
      section.update((u, v, i, j) => {
        const [q, X, Y, r] = frames[j],
          a = tau * u,
          r0 = r * (1 + 0.014 * sin(4 * a + v));
        return q
          .clone()
          .addScaledVector(X, r0 * cos(a))
          .addScaledVector(Y, r0 * sin(a));
      });
    }
    opening.position.copy(path.getPoint(0.946));
    opening.quaternion.setFromUnitVectors(V(0, 0, 1), path.getTangent(0.946));
    palm.position.copy(end);
    palm.rotation.order = 'YXZ';
    palm.rotation.y = basket.rotation.y * (1 - free) + free * (0.412 * swing + 0.05);
    palm.rotation.z = basket.rotation.z * (1 - free) + free * 0.332 + (s < 0 ? 0.188 * w : 0);
    palm.rotation.x =
      basket.rotation.x * (1 - free) +
      free * (1.224 - 1.131 * swing + 0.142 * sq(swing)) +
      (s < 0 ? 0.13 * w : 0);
    palm.scale.set(1 + 0.094 * free, 1 + 0.054 * free, 1 - 0.173 * free);
  }
  return pose;
}

function makeLeg(parent, s) {
  const leg = group(parent, s > 0 ? 'LeftLeg' : 'RightLeg'),
    thigh = group(leg, 'Thigh'),
    calf = group(leg, 'Shin'),
    foot = group(leg, 'Foot');
  shortLeg(thigh);
  loft(calf, '小腿', skin, [
    [-0.038, 0.139, 0.146],
    [0.048, 0.153, 0.152],
    [0.184, 0.16, 0.165],
    [0.324, 0.181, 0.184],
    [0.485, 0.204, 0.21],
    [0.565, 0.203, 0.208],
    [0.608, 0.162, 0.163],
    [0.658, 0, 0]
  ]);
  makeShoe(foot);
  leg.position.set(s * 0.3, 1.155, 0);
  // Sample the lower sole once. Its rounded toe has off-axis contact points.
  const sole = foot.getObjectByName('浅色布鞋底').geometry.attributes.position;
  const arc = [];
  for (let i = 0; i < sole.count; i++) {
    arc.push([sole.getY(i), sole.getZ(i)]);
  }
  return (w, phase, torso, contact) => {
    const a = phase + (s < 0 ? pi : 0),
      reach = cos(a),
      swing = max(0, -sin(a)),
      stride = w * reach;
    const yaw = s * (0.117 + 0.019 * w);
    const roll =
      w * ((reach < 0 ? 0.493 : -0.343) * pow(abs(reach), 3.77) + 0.249 * swing * (1 - reach) * 0.65);
    // The heel and forefoot define the contact point as the foot rolls.
    const sa = sin(roll),
      ca = cos(roll);
    let soleY = -Infinity;
    for (let i = 0; i < arc.length; i++) soleY = max(soleY, arc[i][1] * sa - arc[i][0] * ca);
    const lift = w * 0.197 * pow(swing, 1.22);
    const center = V(s * (0.299 + w * 0.006), soleY + lift, 0.584 * stride - 0.028);
    foot.position.copy(center);
    foot.rotation.set(roll, yaw, 0, 'YXZ');
    contact.set(center.x, center.y, center.z, roll);
    const ankle = V(0, 0.153, 0).applyQuaternion(foot.quaternion).add(center);
    // Counter-rotate the hip frame to pin the support foot in platform space.
    leg.quaternion.copy(torso.quaternion).invert();
    const hip = leg.position.clone().applyQuaternion(torso.quaternion).add(torso.position);
    foot.position.sub(hip);
    const legvec = ankle.clone().sub(hip),
      dist = legvec.length(),
      axis = legvec.clone().normalize();
    const l = 0.451,
      h = 0.555;
    const t = clamp((dist * dist + l * l - h * h) / (2 * dist), 0.235, dist * 0.467);
    const bend = w * (0.038 + 0.116 * swing + 0.052 * max(0, -reach) + 0.018 * sin(a));
    const side = V(0, 0, 1).addScaledVector(axis, -axis.z).normalize();
    const knee = hip.clone().addScaledVector(axis, t).addScaledVector(side, bend);
    const upper = hip.clone().sub(knee),
      lower = knee.clone().sub(ankle);
    thigh.position.copy(knee).sub(hip);
    thigh.quaternion.setFromUnitVectors(V(0, 1, 0), upper.normalize());
    calf.position.copy(ankle).sub(hip);
    calf.scale.y = lower.length() / 0.555;
    calf.quaternion.setFromUnitVectors(V(0, 1, 0), lower.normalize());
    return (knee.z - hip.z) * 0.683;
  };
}

export function character(root, contacts) {
  const torso = group(root, 'Torso'),
    hipCenter = V(0, 1.173, 0);
  const head = pivot(torso, 'Head', 0, 2.646, 0);
  const blink = makeFace(head.part);
  makeHair(head.part);
  const hemMotion = clothing(group(torso, 'Garments'));
  const basket = makeBasket(torso);
  const arms = [makeArm(torso, -1), makeArm(torso, 1)];
  const legs = [makeLeg(torso, -1), makeLeg(torso, 1)];
  const pose = (w = 0, phase = 0, time = 0, shut = 0) => {
    const breath = sin(time * 1.796),
      pulse = cos(2 * phase),
      sway = sin(phase);
    torso.position.x = 0.048 * sway * w;
    torso.position.y = hipCenter.y + 0.012 * breath * (1 - w) - w * (0.052 + 0.041 * pulse);
    torso.position.z = 0.012 * w;
    torso.rotation.set(0.023 * w, 0.077 * cos(phase) * w, -0.036 * sway * w, 'YXZ');
    torso.position.sub(hipCenter.clone().applyQuaternion(torso.quaternion));
    head.rotation.set(
      0.009 * breath - 0.018 * w + 0.021 * pulse * w,
      -0.047 * cos(phase) * w,
      -0.006 * breath + 0.022 * sway * w
    );
    head.position.y = head.origin.y + 0.005 * breath + 0.008 * pulse * w;
    basket.position.set(-0.194 * w, 1.554 + 0.009 * breath - 0.011 * pulse * w, 1.002 - 0.073 * w);
    basket.rotation.set(0.01 * breath - 0.018 * pulse * w, -0.115 * w, 0.025 * w * sway);
    arms[0](w, phase, basket, breath);
    arms[1](w, phase, basket, breath);
    hemMotion(legs[0](w, phase, torso, contacts[0]), legs[1](w, phase, torso, contacts[1]));
    blink(shut);
  };
  pose();
  return { pose, head, torso, basket, blink };
}
