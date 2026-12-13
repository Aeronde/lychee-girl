import { pi, tau, sin, cos, max, min, mix, smooth, clamp, V, group } from './shape.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { studio, pedestal } from './studio.js';
import { character } from './rig.js';

const $ = (s) => document.querySelector(s),
  canvas = $('#art');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = 18.36,
  H = 2.426,
  polar = pi / 2 - 0.087,
  SPIN_BASE = -1.315;

function start() {
  const { scene, camera, size, draw } = studio(canvas);
  const root = group(scene, 'Root');
  const { pose } = character(root, pedestal(root));
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {
    minDistance: 5.72,
    maxDistance: 29,
    minPolarAngle: 0.154,
    maxPolarAngle: pi / 2 + 0.224,
    rotateSpeed: 0.647,
    zoomSpeed: 0.875,
    panSpeed: 0.664,
    autoRotateSpeed: SPIN_BASE,
    maxTargetRadius: 2.48,
    enableDamping: true,
    dampingFactor: 0.098,
    zoomToCursor: true
  });
  const HOME = V(0, H, 0);
  controls.target.copy(HOME);
  controls.cursor.copy(HOME);
  camera.position.setFromSphericalCoords(D, polar, 0).add(HOME);
  controls.update();

  const headerEl = $('header'),
    controlsEl = $('#controls'),
    viewsEl = $('#views'),
    motionEl = $('#motion'),
    hintEl = $('.hint');
  let W = 1,
    HH = 1,
    px = 1,
    adaptive = 1,
    immersive = false,
    sheetCollapsed = false,
    curSpan = 5.966,
    targetSpan = 5.966,
    curOffsetY = 0,
    targetOffsetY = 0,
    framingReady = false;
  function applyFraming() {
    camera.fov = (2 * Math.atan(curSpan / (2 * D)) * 180) / pi;
    camera.setViewOffset(W, HH, 0, curOffsetY, W, HH);
    camera.updateProjectionMatrix();
  }
  function computeFraming() {
    const stacked = getComputedStyle(controlsEl).display === 'block';
    const compact = getComputedStyle(hintEl).display === 'none';
    let top = HH * (compact ? 0.056 : 0.064),
      bottom = HH * (compact ? 0.938 : 0.91);
    if (immersive) {
      top = HH * 0.045;
      bottom = HH * 0.955;
    } else if (stacked) {
      const hs = getComputedStyle(headerEl),
        cs = getComputedStyle(controlsEl);
      const headerBottom = (parseFloat(hs.top) || 0) + headerEl.offsetHeight;
      const controlsTop = HH - (parseFloat(cs.bottom) || 0) - controlsEl.offsetHeight;
      top = headerBottom + min(20, HH * 0.022);
      bottom = controlsTop - min(18, HH * 0.022);
    } else {
      const cs = getComputedStyle(controlsEl);
      const controlsTop = HH - (parseFloat(cs.bottom) || 0) - controlsEl.offsetHeight;
      const free =
        W -
        (parseFloat(cs.left) || 0) -
        (parseFloat(cs.right) || 0) -
        viewsEl.offsetWidth -
        motionEl.offsetWidth -
        20;
      const available = max(1, min(bottom - top, free * 1.78));
      if (available < bottom - top) {
        const delta = bottom - top - available;
        if (delta < HH * 0.18) {
          top += delta * 0.46;
          bottom -= delta * 0.54;
        } else {
          bottom = min(bottom, controlsTop + HH * 0.016);
        }
      }
    }
    const h = max(HH * 0.22, bottom - top);
    targetSpan = max((5.966 * HH) / h, (3.926 * HH) / W);
    targetOffsetY = (HH - top - bottom) * 0.5;
  }
  function layout(instant = true) {
    const nextW = canvas.clientWidth || 1,
      nextH = canvas.clientHeight || 1;
    const resized = nextW !== W || nextH !== HH || !framingReady;
    W = nextW;
    HH = nextH;
    computeFraming();
    if (instant || reduceMotion || !framingReady) {
      curSpan = targetSpan;
      curOffsetY = targetOffsetY;
      framingReady = true;
    }
    const nextPx =
      min(max(window.devicePixelRatio || 1, 1.18), 2.25, Math.sqrt(2670000 / (W * HH))) * adaptive;
    if (resized || Math.abs(nextPx - px) > 1e-4) {
      px = nextPx;
      size(W * px, HH * px);
    }
    applyFraming();
  }
  layout(true);
  addEventListener('resize', () => layout(true));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => layout(true));
  addEventListener('orientationchange', () => setTimeout(() => layout(true), 120));
  const buttons = [...document.querySelectorAll('.view')],
    auto = $('#auto'),
    spinSlider = $('#spin-speed'),
    spinReadout = $('#spin-readout'),
    idle = $('#idle'),
    walk = $('#walk'),
    slider = $('#speed'),
    readout = $('#readout'),
    immerseBtn = $('#immerse'),
    exitImmerse = $('#exit-immerse'),
    sheetToggle = $('#sheet-toggle'),
    expand = $('#expand');
  let flight = null,
    walking = false,
    amount = 0,
    speed = 1,
    phase = 0,
    time = 0,
    nextBlink = 3.71,
    blinkStart = -1;
  let lastView = '';

  function highlight(which) {
    if (which === lastView) return;
    lastView = which;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === which));
  }
  function viewState() {
    if (flight) return;
    const yaw = controls.getAzimuthalAngle(),
      pitch = controls.getPolarAngle();
    highlight(
      !controls.autoRotate && Math.abs(pitch - polar) < 0.045
        ? buttons.find(
            (b) => Math.abs(Math.atan2(sin(yaw - b.dataset.yaw), cos(yaw - b.dataset.yaw))) < 0.052
          )
        : null
    );
  }
  function spin(on) {
    auto.setAttribute('aria-checked', String(on));
    controls.autoRotate = on;
    if (on) {
      flight = null;
      highlight(null);
    } else viewState();
  }
  function aim(yaw, phi = polar, radius = D, target = HOME, chosen = null) {
    spin(false);
    const a = controls.getAzimuthalAngle(),
      d = controls.getDistance(),
      p = controls.getPolarAngle(),
      at = controls.target.clone();
    controls.enableDamping = false;
    controls.update(0);
    controls.enableDamping = true;
    const delta = Math.atan2(sin(yaw - a), cos(yaw - a));
    flight = {
      elapsed: 0,
      duration: reduceMotion ? 0.01 : 0.49 + 0.207 * Math.abs(delta),
      frame(t) {
        const v = t * t * t * (t * (6 * t - 15) + 10);
        controls.target.lerpVectors(at, target, v);
        camera.position
          .setFromSphericalCoords(mix(d, radius, v), mix(p, phi, v), a + delta * v)
          .add(controls.target);
      }
    };
    flight.frame(0);
    highlight(chosen);
  }
  controls.addEventListener('start', () => {
    flight = null;
    if (controls.autoRotate) spin(false);
  });
  for (const b of buttons) b.addEventListener('click', () => aim(+b.dataset.yaw, polar, D, HOME, b));
  $('#reset').onclick = () => aim(0, polar, D, HOME, buttons[0]);
  canvas.addEventListener('dblclick', () => aim(0, polar, D, HOME, buttons[0]));
  auto.onclick = () => spin(!controls.autoRotate);
  function updateSpinSpeed() {
    const spinSpeed = +spinSlider.value;
    const minVal = +spinSlider.min,
      maxVal = +spinSlider.max;
    controls.autoRotateSpeed = SPIN_BASE * spinSpeed;
    spinReadout.textContent = spinSpeed.toFixed(1) + '×';
    spinSlider.setAttribute('aria-valuetext', spinSpeed.toFixed(1) + ' 倍');
    spinSlider.style.setProperty('--fill', (100 * (spinSpeed - minVal)) / (maxVal - minVal) + '%');
  }
  updateSpinSpeed();
  spinSlider.oninput = updateSpinSpeed;
  function mode(on) {
    if (on && !walking && amount < 0.01) phase = 0.162;
    walking = on;
    idle.setAttribute('aria-pressed', String(!on));
    walk.setAttribute('aria-pressed', String(on));
  }
  idle.onclick = () => mode(false);
  walk.onclick = () => mode(true);
  function updateSpeed() {
    speed = +slider.value;
    const value = speed.toFixed(1) + '×';
    readout.textContent = value;
    slider.setAttribute('aria-valuetext', speed.toFixed(1) + ' 倍');
    slider.style.setProperty('--fill', (100 * (speed - 0.5)) / 1.5 + '%');
  }
  updateSpeed();
  slider.oninput = updateSpeed;

  let toastTimer = 0;
  function notice(msg) {
    clearTimeout(toastTimer);
    const n = $('#notice');
    n.textContent = msg;
    n.classList.add('visible');
    toastTimer = setTimeout(() => n.classList.remove('visible'), 1900);
  }
  function setImmersive(on) {
    if (immersive === on) return;
    immersive = on;
    document.body.classList.toggle('immersive', on);
    headerEl.inert = on;
    controlsEl.inert = on;
    immerseBtn.setAttribute('aria-pressed', String(on));
    exitImmerse.setAttribute('aria-hidden', String(!on));
    exitImmerse.tabIndex = on ? 0 : -1;
    if (on) {
      const coarse = matchMedia('(pointer: coarse)').matches;
      notice(coarse ? '已进入沉浸模式' : '已进入沉浸模式，按 Esc 或点右上角退出');
    } else {
      exitImmerse.blur();
    }
    layout(false);
  }
  immerseBtn.onclick = () => setImmersive(true);
  exitImmerse.onclick = () => setImmersive(false);

  function setSheetCollapsed(on) {
    if (sheetCollapsed === on) return;
    sheetCollapsed = on;
    document.body.classList.toggle('sheet-collapsed', on);
    sheetToggle.setAttribute('aria-expanded', String(!on));
    sheetToggle.setAttribute('aria-label', on ? '展开控制面板' : '收起控制面板');
    layout(false);
  }
  let sheetTouchY = null,
    sheetSwiped = false;
  sheetToggle.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) {
        sheetTouchY = e.touches[0].clientY;
        sheetSwiped = false;
      }
    },
    { passive: true }
  );
  sheetToggle.addEventListener(
    'touchend',
    (e) => {
      if (sheetTouchY === null || !e.changedTouches.length) return;
      const dy = e.changedTouches[0].clientY - sheetTouchY;
      sheetTouchY = null;
      if (dy > 24 && !sheetCollapsed) {
        sheetSwiped = true;
        setSheetCollapsed(true);
      } else if (dy < -24 && sheetCollapsed) {
        sheetSwiped = true;
        setSheetCollapsed(false);
      }
    },
    { passive: true }
  );
  sheetToggle.onclick = () => {
    if (sheetSwiped) {
      sheetSwiped = false;
      return;
    }
    setSheetCollapsed(!sheetCollapsed);
  };

  function syncFullscreen() {
    const on = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    expand.setAttribute('aria-pressed', String(on));
    expand.setAttribute('aria-label', (expand.title = on ? '退出全屏' : '全屏展示'));
    layout(true);
  }
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('webkitfullscreenchange', syncFullscreen);
  expand.onclick = async () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement)
        await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else
        await (
          document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
        ).call(document.documentElement);
    } catch {
      notice('当前浏览器不支持全屏');
    }
  };
  if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen)
    expand.style.display = 'none';
  $('#capture').onclick = () => {
    try {
      draw();
      canvas.toBlob((blob) => {
        if (!blob) return notice('保存失败，请重试');
        const url = URL.createObjectURL(blob),
          link = document.createElement('a');
        link.href = url;
        link.download =
          '挂绿荔枝-' +
          (walking ? '走路' : '待机') +
          '-' +
          new Date()
            .toISOString()
            .slice(0, 19)
            .replace(/[^0-9]/g, '') +
          '.png';
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        notice('已生成 PNG 画面');
      }, 'image/png');
    } catch {
      notice('当前浏览器无法保存，请更换浏览器重试');
    }
  };
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && immersive) {
      setImmersive(false);
      event.preventDefault();
      return;
    }
    if (event.altKey || event.metaKey || event.ctrlKey || event.target.closest('input,button')) return;
    const k = event.key,
      a = controls.getAzimuthalAngle(),
      p = controls.getPolarAngle(),
      d = controls.getDistance();
    if (k === ' ') mode(!walking);
    else if (k === 'Home') aim(0, polar, D, HOME, buttons[0]);
    else if (k.startsWith('Arrow')) {
      const rot = (k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0) * 0.262,
        tilt = (k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0) * 0.173;
      aim(
        a + rot,
        clamp(p + tilt, controls.minPolarAngle, controls.maxPolarAngle),
        d,
        controls.target.clone()
      );
    } else if (['+', '=', '-'].includes(k))
      aim(
        a,
        p,
        clamp(d * (k === '-' ? 1.124 : 0.89), controls.minDistance, controls.maxDistance),
        controls.target.clone()
      );
    else return;
    event.preventDefault();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    notice('正在恢复 3D 画面');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    layout();
    notice('已恢复显示');
  });

  let last = 0,
    frames = 0,
    cost = 0,
    stopped = false;
  function render(now) {
    if (stopped) return;
    requestAnimationFrame(render);
    if (last && now - last < 1000 / 66) return;
    let delta = last ? (now - last) * 0.001 : 0.016;
    last = now;
    if (frames > 9 && frames < 64) cost += min(delta, 0.2);
    if (++frames === 64 && cost > 2.25 && adaptive > 0.76) {
      adaptive = 0.76;
      layout();
    }
    const dt = min(delta, 0.085);
    time += dt;
    if (flight) {
      flight.elapsed += dt;
      const progress = clamp(flight.elapsed / flight.duration);
      flight.frame(progress);
      if (progress === 1) flight = null;
    }
    if (Math.abs(curSpan - targetSpan) > 1e-4 || Math.abs(curOffsetY - targetOffsetY) > 0.05) {
      const k = 1 - Math.exp(-dt * 11);
      curSpan = mix(curSpan, targetSpan, k);
      curOffsetY = mix(curOffsetY, targetOffsetY, k);
      if (Math.abs(curSpan - targetSpan) <= 1e-4) curSpan = targetSpan;
      if (Math.abs(curOffsetY - targetOffsetY) <= 0.05) curOffsetY = targetOffsetY;
      applyFraming();
    }
    controls.dampingFactor = 1 - Math.pow(0.892, dt * 60);
    controls.update(dt);
    viewState();
    document.body.classList.toggle('inspection', controls.getDistance() < D * 0.821);
    amount = clamp(amount + ((walking ? 1 : -1) * dt) / 0.49);
    phase = (phase + dt * tau * 0.858 * speed * smooth(0, 0.4, amount)) % tau;
    if (time >= nextBlink) {
      blinkStart = time;
      nextBlink = time + 3.22 + Math.random() * 3.53;
    }
    const bt = time - blinkStart;
    const shut = bt < 0.245 ? smooth(0, 0.092, bt) * (1 - smooth(0.123, 0.245, bt)) : 0;
    pose(smooth(0, 1, amount), phase, time, shut);
    draw();
  }
  document.addEventListener('visibilitychange', () => {
    last = 0;
  });
  render(performance.now());
  $('#loading').remove();
}
try {
  start();
} catch (error) {
  console.error(error);
  const loading = $('#loading');
  if (loading) {
    loading.style.whiteSpace = 'normal';
    loading.textContent = '当前环境无法启动 3D 展示，请在开启硬件加速的 Chrome 或 Edge 中打开。';
  }
}
