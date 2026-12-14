import {
  T,
  pi,
  tau,
  sin,
  cos,
  exp,
  sq,
  max,
  clamp,
  mix,
  smooth,
  V,
  ball,
  loft,
  group,
  pivot,
  spline,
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
  function pose(basket) {
    const shoulder = shoulderJoint.position.clone();
    const end = V(s * 0.625, -0.012, -0.067)
      .applyQuaternion(basket.quaternion)
      .add(basket.position);
    const dy = basket.position.y - 1.554,
      dz = basket.position.z - 1.002;
    const elbow = V(s * (0.711 + 0.09 * max(0, dy)), 1.591 + 0.36 * dy, 0.228 + 0.42 * dz);
    const start = shoulder.clone().lerp(elbow, 0.64);
    start.x -= s * 0.009;
    start.z -= 0.069;
    const mid = elbow.clone().lerp(end, 0.52);
    mid.y -= 0.026;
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
    palm.rotation.set(basket.rotation.x, basket.rotation.y, basket.rotation.z);
    palm.scale.set(1, 1, 1);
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
  return (torso, contact, jump = 0, legTuck = 0) => {
    const yaw = s * 0.117;
    const roll = 0.26 * legTuck;
    const sa = sin(roll),
      ca = cos(roll);
    let soleY = -Infinity;
    for (let i = 0; i < arc.length; i++) soleY = max(soleY, arc[i][1] * sa - arc[i][0] * ca);
    const lift = max(0, jump * 0.92 + 0.042 * legTuck);
    const center = V(s * (0.299 + 0.012 * legTuck), soleY + lift, -0.028 - 0.048 * legTuck);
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
    const bend = clamp((1.002 - dist) * 1.1, 0, 0.13) + 0.075 * legTuck;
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

const CHANNELS = [
  'torsoY',
  'torsoXRot',
  'torsoYRot',
  'torsoZRot',
  'headXRot',
  'headYRot',
  'headZRot',
  'basketY',
  'basketZ',
  'basketXRot',
  'basketZRot',
  'jump',
  'legTuck',
  'bunWobble',
  'bunSquash',
  'bowWobble',
  'fruitHop',
  'blink'
];

function zeroChannels() {
  const out = {};
  for (const k of CHANNELS) out[k] = 0;
  return out;
}

function pulse(t, a, b, c, d) {
  return smooth(a, b, t) * (1 - smooth(c, d, t));
}

function evalReaction(type, t, side) {
  const r = zeroChannels();
  const dir = side >= 0 ? -1 : 1;
  if (type === 'head') {
    const dur = 1.2;
    if (t >= dur) return null;
    const env = pulse(t, 0, 0.14, 0.82, dur);
    const dip = pulse(t, 0, 0.13, 0.25, 0.48);
    const rebound = pulse(t, 0.34, 0.52, 0.65, 0.92);
    r.torsoY = -0.044 * dip + 0.018 * rebound;
    r.torsoZRot = dir * 0.028 * sin(t * pi * 2.1) * env;
    r.headXRot = 0.12 * dip - 0.03 * rebound;
    r.headZRot = dir * 0.15 * sin(t * pi * 2.2) * env;
    r.headYRot = dir * 0.06 * sin(t * pi * 1.6) * env;
    r.bunWobble = sin(t * 21) * exp(-t * 3.4) * 0.11;
    r.bunSquash = -0.075 * dip + 0.045 * sin(t * 16) * exp(-t * 3.8);
    r.bowWobble = sin(t * 24) * exp(-t * 3.1) * 0.18;
    r.blink = 0.97 * pulse(t, 0.04, 0.14, 0.56, 0.78);
    return r;
  }
  if (type === 'face') {
    const dur = 0.98;
    if (t >= dur) return null;
    const env = pulse(t, 0, 0.13, 0.52, dur);
    const dodge = pulse(t, 0, 0.12, 0.42, 0.85);
    r.torsoY = -0.024 * dodge;
    r.torsoYRot = dir * 0.115 * dodge;
    r.torsoZRot = -dir * 0.048 * dodge;
    r.headYRot = dir * 0.25 * dodge;
    r.headZRot = -dir * 0.14 * dodge;
    r.headXRot = -0.065 * dodge;
    r.basketY = 0.03 * env;
    r.basketZ = -0.028 * env;
    r.bunWobble = -dir * sin(t * 19) * exp(-t * 4.2) * 0.07;
    r.bowWobble = sin(t * 22) * exp(-t * 4) * 0.12;
    r.blink = max(pulse(t, 0.02, 0.1, 0.13, 0.23), pulse(t, 0.25, 0.33, 0.36, 0.47));
    return r;
  }
  if (type === 'basket') {
    const dur = 1.15;
    if (t >= dur) return null;
    const dip = pulse(t, 0, 0.1, 0.14, 0.24);
    const offer = pulse(t, 0.1, 0.28, 0.62, dur);
    const bounce = sin(clamp((t - 0.14) / 0.42) * pi);
    r.torsoY = -0.024 * dip + 0.022 * bounce * (t > 0.14 && t < 0.56 ? 1 : 0);
    r.torsoXRot = 0.048 * offer;
    r.headXRot = 0.11 * pulse(t, 0.14, 0.3, 0.5, 0.82);
    r.headZRot = dir * 0.055 * offer;
    r.basketY = -0.026 * dip + 0.16 * offer + 0.03 * bounce * (t > 0.14 && t < 0.56 ? 1 : 0);
    r.basketZ = 0.125 * offer;
    r.basketXRot = -0.05 * dip + 0.17 * offer;
    r.basketZRot = 0.04 * sin(t * 15) * exp(-t * 3.5);
    r.fruitHop = 0.042 * sq(bounce) * (t > 0.14 && t < 0.56 ? 1 : 0);
    r.bunWobble = sin(t * 17) * exp(-t * 3.6) * 0.06;
    r.blink = 0.96 * pulse(t, 0.18, 0.27, 0.45, 0.62);
    return r;
  }
  if (type === 'body') {
    const dur = 1.05;
    if (t >= dur) return null;
    const crouch = pulse(t, 0, 0.11, 0.14, 0.22);
    const air = t > 0.14 && t < 0.58 ? sin(((t - 0.14) / 0.44) * pi) : 0;
    const land = pulse(t, 0.54, 0.64, 0.72, 0.98);
    const sway = sin(t * 12) * exp(-t * 2.8) * pulse(t, 0.08, 0.2, 0.7, dur);
    r.jump = 0.23 * air;
    r.legTuck = air;
    r.torsoY = r.jump - 0.052 * crouch - 0.044 * land;
    r.torsoZRot = dir * 0.06 * sway;
    r.headZRot = -dir * 0.11 * sway;
    r.headXRot = -0.06 * air + 0.07 * land;
    r.basketY = 0.055 * air - 0.02 * land;
    r.basketZRot = dir * 0.05 * sway;
    r.fruitHop = 0.032 * sq(air);
    r.bunWobble = sin(t * 18) * exp(-t * 2.9) * 0.095;
    r.bunSquash = -0.05 * crouch + 0.05 * air - 0.05 * land;
    r.bowWobble = sin(t * 21) * exp(-t * 2.8) * 0.15;
    r.blink = 0.96 * pulse(t, 0.16, 0.24, 0.36, 0.5);
    return r;
  }
  if (type === 'combo') {
    const dur = 1.48;
    if (t >= dur) return null;
    const air1 = t > 0.08 && t < 0.46 ? sin(((t - 0.08) / 0.38) * pi) : 0;
    const air2 = t > 0.5 && t < 0.9 ? sin(((t - 0.5) / 0.4) * pi) : 0;
    const air = max(air1, air2);
    const land = pulse(t, 0.86, 0.96, 1.06, 1.36);
    const env = pulse(t, 0, 0.12, 1.05, dur);
    const wag = sin(t * pi * 4.2) * env;
    r.jump = 0.22 * air1 + 0.25 * air2;
    r.legTuck = air;
    r.torsoY = r.jump - 0.048 * land;
    r.torsoYRot = 0.13 * wag;
    r.torsoZRot = 0.065 * wag;
    r.headZRot = -0.16 * wag;
    r.headYRot = 0.14 * wag;
    r.headXRot = -0.05 * air + 0.08 * land;
    r.basketY = 0.13 * pulse(t, 0.1, 0.26, 0.85, 1.25) + 0.05 * air;
    r.basketZ = 0.1 * pulse(t, 0.1, 0.28, 0.85, 1.25);
    r.basketXRot = 0.14 * pulse(t, 0.1, 0.28, 0.85, 1.25);
    r.basketZRot = 0.07 * wag;
    r.fruitHop = 0.045 * sq(air);
    r.bunWobble = sin(t * 22) * exp(-t * 2.1) * 0.12;
    r.bunSquash = 0.06 * air - 0.055 * land;
    r.bowWobble = sin(t * 26) * exp(-t * 2.1) * 0.2;
    r.blink = 0.97 * pulse(t, 0.08, 0.18, 0.82, 1.08);
    return r;
  }
  return null;
}

export function character(root, contacts) {
  const torso = group(root, 'Torso'),
    hipCenter = V(0, 1.173, 0);
  const head = pivot(torso, 'Head', 0, 2.646, 0);
  const blink = makeFace(head.part);
  const { bun, bow } = makeHair(head.part);
  const hemMotion = clothing(group(torso, 'Garments'));
  const basket = makeBasket(torso);
  const fruits = [];
  basket.traverse((o) => {
    if (o.isMesh && o.name === '从化荔枝') fruits.push({ mesh: o, baseY: o.position.y });
  });
  const arms = [makeArm(torso, -1), makeArm(torso, 1)];
  const legs = [makeLeg(torso, -1), makeLeg(torso, 1)];

  let reaction = null,
    cur = zeroChannels();

  function trigger(zone, side = 0, nowTime = 0) {
    reaction = {
      type: zone,
      side,
      start: nowTime,
      from: { ...cur }
    };
  }

  function sampleReaction(time) {
    if (!reaction) {
      cur = zeroChannels();
      return cur;
    }
    const elapsed = max(0, time - reaction.start);
    const target = evalReaction(reaction.type, elapsed, reaction.side);
    if (!target) {
      reaction = null;
      cur = zeroChannels();
      return cur;
    }
    const blend = smooth(0, 0.11, elapsed);
    const out = {};
    for (const k of CHANNELS) out[k] = mix(reaction.from[k], target[k], blend);
    cur = out;
    return cur;
  }

  const pose = (time = 0, shut = 0, override = null) => {
    const breath = override ? 0 : sin(time * 1.796);
    const r = override ? { ...zeroChannels(), ...override } : sampleReaction(time);
    torso.position.x = 0;
    torso.position.y = hipCenter.y + 0.012 * breath + r.torsoY;
    torso.position.z = 0;
    torso.rotation.set(r.torsoXRot, r.torsoYRot, r.torsoZRot, 'YXZ');
    torso.position.sub(hipCenter.clone().applyQuaternion(torso.quaternion));

    head.rotation.set(0.009 * breath + r.headXRot, r.headYRot, -0.006 * breath + r.headZRot);
    head.position.y = head.origin.y + 0.005 * breath;

    const sx = 1 - r.bunSquash * 0.55,
      sy = 1 + r.bunSquash;
    bun.rotation.set(r.bunWobble * 0.55, 0, -0.147 + r.bunWobble);
    bun.scale.set(0.505 * sx, 0.505 * 0.94 * sy, 0.505 * 0.97 * sx);
    bow.rotation.set(r.bowWobble * 0.45, 0.873, 0.042 + r.bowWobble);

    basket.position.set(0, 1.554 + 0.009 * breath + r.basketY, 1.002 + r.basketZ);
    basket.rotation.set(0.01 * breath + r.basketXRot, 0, r.basketZRot);
    for (let i = 0; i < fruits.length; i++) {
      fruits[i].mesh.position.y = fruits[i].baseY + r.fruitHop * (0.78 + 0.32 * sin(i * 1.7 + 0.6));
    }

    arms[0](basket);
    arms[1](basket);
    hemMotion(
      legs[0](torso, contacts[0], r.jump, r.legTuck),
      legs[1](torso, contacts[1], r.jump, r.legTuck)
    );
    blink(max(shut, r.blink));
  };
  pose();
  return { pose, trigger, head, torso, basket, blink };
}
