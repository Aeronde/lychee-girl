import { T, pi, sin, cos, max, min, mix, smooth, clamp, V, group } from './shape.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { studio, pedestal } from './studio.js';
import { character } from './rig.js';
import {
  POSTER_STYLES,
  isWeChat,
  copyText,
  isPublicHttpUrl,
  getInitialShareUrl,
  saveShareUrl,
  renderSharePoster
} from './share.js';

const $ = (s) => document.querySelector(s),
  canvas = $('#art');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = 18.36,
  H = 2.426,
  polar = pi / 2 - 0.087,
  SPIN_BASE = -1.315;

const HEAD_PARTS = new Set(['荔枝 · 发髻', '齐耳短发', '灰绿布发带', '布带卷边', '蝴蝶结']);
const LINES = {
  head: ['头顶这颗从化荔枝可宝贝啦～', '嘿嘿，摸摸头好舒服～', '别揉乱我的蝴蝶结啦～'],
  face: ['呀，脸蛋痒痒的～', '眨眨眼，你好呀！', '脸蛋可捏不得呀～'],
  basket: ['尝一颗新鲜从化荔枝吗？', '皮红肉脆，清甜多汁！', '刚摘下的荔枝，送你一颗～'],
  body: ['嘿咻！站得可稳啦～', '这件荔枝纹披肩好看吗？', '轻点戳，差点笑出声啦～'],
  combo: ['好痒好痒，别再戳啦～', '哈哈，给你挑最大的一颗！', '这么喜欢我嘛，再来摸摸～']
};

function start() {
  const { scene, camera, bg, size, draw } = studio(canvas);
  const root = group(scene, 'Root');
  const contacts = pedestal(root);
  const baseMesh = root.getObjectByName('Base');
  const { pose, trigger, head, torso } = character(root, contacts);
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
    hintEl = $('.hint'),
    bubbleEl = $('#bubble'),
    studioEl = $('#studio');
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
      const sideSpace = (parseFloat(cs.left) || 0) + viewsEl.offsetWidth + 12;
      const free = W - 2 * sideSpace;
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
    immerseBtn = $('#immerse'),
    exitImmerse = $('#exit-immerse'),
    sheetToggle = $('#sheet-toggle'),
    expand = $('#expand');
  let flight = null,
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

  // Touch / click character interaction (raycast + speech bubble + ripple).
  const raycaster = new T.Raycaster(),
    pointerNDC = new T.Vector2(),
    headAnchor = V(),
    hitLocal = V();
  const lastQuote = {};
  let bubbleTimer = 0,
    bubbleVisible = false,
    recentTaps = [],
    lastComboTime = -10;

  function hitCharacter(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointerNDC.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObject(torso, true);
    return hits.length ? hits[0] : null;
  }

  function classifyHit(obj) {
    let cur = obj,
      inHead = false;
    while (cur && cur !== torso) {
      if (cur.name === 'Basket') return 'basket';
      if (HEAD_PARTS.has(cur.name)) return 'head';
      if (cur.name === 'Head') inHead = true;
      cur = cur.parent;
    }
    return inHead ? 'face' : 'body';
  }

  function pickLine(zone) {
    const list = LINES[zone] || LINES.body;
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === lastQuote[zone]) idx = (idx + 1) % list.length;
    lastQuote[zone] = idx;
    return list[idx];
  }

  function updateBubblePosition() {
    if (!bubbleVisible) return;
    headAnchor.set(0, 5.56, -0.05);
    head.part.localToWorld(headAnchor);
    headAnchor.project(camera);
    const sx = (headAnchor.x * 0.5 + 0.5) * W;
    const sy = (-headAnchor.y * 0.5 + 0.5) * HH;
    const bw = bubbleEl.offsetWidth || 168;
    const bh = bubbleEl.offsetHeight || 38;
    const minTop = immersive
      ? max(14, (parseFloat(getComputedStyle(exitImmerse).top) || 14) + 2)
      : (parseFloat(getComputedStyle(headerEl).top) || 14) + headerEl.offsetHeight + 8;
    const x = clamp(sx, bw * 0.5 + 14, W - bw * 0.5 - 14);
    const y = clamp(sy - 10, minTop + bh, HH - 36);
    bubbleEl.style.left = x + 'px';
    bubbleEl.style.top = y + 'px';
  }

  function showBubble(text) {
    clearTimeout(bubbleTimer);
    bubbleEl.textContent = text;
    bubbleVisible = true;
    bubbleEl.classList.remove('pop');
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add('visible', 'pop');
    updateBubblePosition();
    bubbleTimer = setTimeout(() => {
      bubbleVisible = false;
      bubbleEl.classList.remove('visible', 'pop');
    }, 2200);
  }

  function spawnRipple(clientX, clientY, zone) {
    if (reduceMotion) return;
    const ring = document.createElement('span');
    ring.className = 'touch-ripple' + (zone === 'head' || zone === 'basket' ? ' green' : '');
    ring.style.left = clientX + 'px';
    ring.style.top = clientY + 'px';
    studioEl.append(ring);
    ring.addEventListener('animationend', () => ring.remove(), { once: true });
    setTimeout(() => ring.remove(), 600);
  }

  const activePointers = new Set();
  let tapInfo = null,
    lastHoverCheck = 0;

  canvas.addEventListener(
    'pointerdown',
    (e) => {
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        if (tapInfo) tapInfo.multi = true;
        return;
      }
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      tapInfo = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        at: performance.now(),
        moved: false,
        multi: false,
        wasAuto: controls.autoRotate
      };
    },
    true
  );

  canvas.addEventListener('pointermove', (e) => {
    if (tapInfo && e.pointerId === tapInfo.id) {
      if (Math.hypot(e.clientX - tapInfo.x, e.clientY - tapInfo.y) > 7) tapInfo.moved = true;
      return;
    }
    if (e.pointerType === 'mouse' && activePointers.size === 0) {
      const now = performance.now();
      if (now - lastHoverCheck > 65) {
        lastHoverCheck = now;
        canvas.classList.toggle('touchable', Boolean(hitCharacter(e.clientX, e.clientY)));
      }
    }
  });

  function clearPointer(e) {
    activePointers.delete(e.pointerId);
    if (tapInfo && e.pointerId === tapInfo.id) tapInfo = null;
  }

  canvas.addEventListener('pointerup', (e) => {
    activePointers.delete(e.pointerId);
    if (!tapInfo || e.pointerId !== tapInfo.id) return;
    const info = tapInfo;
    tapInfo = null;
    if (info.moved || info.multi || performance.now() - info.at > 360) return;
    const hit = hitCharacter(e.clientX, e.clientY);
    if (!hit) return;
    if (info.wasAuto && !controls.autoRotate) spin(true);
    let zone = classifyHit(hit.object);
    const nowSec = performance.now() * 0.001;
    recentTaps = recentTaps.filter((t) => nowSec - t < 1.6);
    recentTaps.push(nowSec);
    if (recentTaps.length >= 3 && nowSec - lastComboTime > 2.2) {
      zone = 'combo';
      recentTaps = [];
      lastComboTime = nowSec;
    }
    hitLocal.copy(hit.point);
    torso.worldToLocal(hitLocal);
    trigger(zone, hitLocal.x, time);
    spawnRipple(e.clientX, e.clientY, zone);
    showBubble(pickLine(zone));
  });

  canvas.addEventListener('pointercancel', clearPointer);
  canvas.addEventListener('pointerleave', () => canvas.classList.remove('touchable'));
  canvas.addEventListener('dblclick', (e) => {
    if (!hitCharacter(e.clientX, e.clientY)) aim(0, polar, D, HOME, buttons[0]);
  });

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
  const wechat = isWeChat();
  document.body.classList.toggle('wechat', wechat);
  if (isPublicHttpUrl(location.href)) {
    const absCover = new URL('./share-cover.jpg', location.href).href;
    for (const sel of ['meta[property="og:image"]', 'meta[itemprop="image"]']) {
      const m = $(sel);
      if (m) m.setAttribute('content', absCover);
    }
  }

  // Share poster modal (4 distinct IP character cards + WeChat long-press forward + QR code).
  const shareModal = $('#share-modal'),
    shareTitle = $('#share-title'),
    sharePreview = $('#share-preview'),
    shareMeta = $('#share-meta'),
    shareTip = $('#share-tip'),
    shareTipText = $('#share-tip-text'),
    shareLinkBox = $('#share-link-box'),
    shareUrlInput = $('#share-url'),
    shareApply = $('#share-apply'),
    shareNext = $('#share-next'),
    shareCopy = $('#share-copy'),
    shareSave = $('#share-save'),
    shareNative = $('#share-native'),
    shareClose = $('#share-close');
  let shareOpen = false,
    nextShareStyle = 0,
    currentShareStyle = 0,
    shareUrl = getInitialShareUrl(),
    shareBlob = null,
    shareBlobUrl = '',
    shareFileName = '从化荔枝-分享海报.png',
    shareIsSnapshot = false,
    shareStyleObj = POSTER_STYLES[0];

  function pulseLongPressHint() {
    shareTip.classList.remove('pulse');
    sharePreview.classList.remove('pulse');
    void shareTip.offsetWidth;
    shareTip.classList.add('pulse');
    sharePreview.classList.add('pulse');
  }

  $('#capture').onclick = () => {
    try {
      draw();
      if (wechat) {
        // WeChat WebView blocks <a download>; show data-URL preview for native long-press save/forward.
        const dataUrl = canvas.toDataURL('image/png');
        shareIsSnapshot = true;
        shareFileName =
          '从化荔枝-' +
          new Date()
            .toISOString()
            .slice(0, 19)
            .replace(/[^0-9]/g, '') +
          '.png';
        shareTitle.textContent = '当前 3D 画面';
        shareMeta.textContent = '高清截图 · 长按转发或保存';
        sharePreview.classList.add('snapshot');
        sharePreview.src = dataUrl;
        shareLinkBox.hidden = true;
        shareTipText.textContent = '长按下方图片，直接发送给微信好友或保存至相册';
        shareTip.classList.add('wx-tip');
        shareSave.hidden = false;
        shareNative.hidden = true;
        canvas.toBlob((blob) => {
          if (!blob) return;
          shareBlob = blob;
          if (shareBlobUrl) URL.revokeObjectURL(shareBlobUrl);
          shareBlobUrl = URL.createObjectURL(blob);
        }, 'image/png');
        shareOpen = true;
        shareModal.classList.add('open');
        shareModal.setAttribute('aria-hidden', 'false');
        return;
      }
      canvas.toBlob((blob) => {
        if (!blob) return notice('保存失败，请重试');
        const url = URL.createObjectURL(blob),
          link = document.createElement('a');
        link.href = url;
        link.download =
          '从化荔枝-' +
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

  function captureCutout(style, capW, capH, onReady) {
    const savedPos = camera.position.clone(),
      savedQuat = camera.quaternion.clone(),
      savedFov = camera.fov,
      savedAspect = camera.aspect,
      savedBg = bg.visible,
      savedBase = baseMesh ? baseMesh.visible : true,
      savedW = W * px,
      savedH = HH * px;
    try {
      bg.visible = false;
      if (baseMesh) baseMesh.visible = style.showBase;
      pose(0, 0, style.pose);
      size(capW, capH);
      camera.clearViewOffset();
      camera.fov = style.camera.fov;
      camera.aspect = capW / capH;
      const target = V(0, style.camera.targetY, 0);
      camera.position
        .setFromSphericalCoords(style.camera.distance, style.camera.polar, style.camera.yaw)
        .add(target);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      draw();
      onReady(canvas);
    } finally {
      bg.visible = savedBg;
      if (baseMesh) baseMesh.visible = savedBase;
      camera.position.copy(savedPos);
      camera.quaternion.copy(savedQuat);
      camera.fov = savedFov;
      camera.aspect = savedAspect;
      size(savedW, savedH);
      applyFraming();
      pose(time, 0);
      draw();
    }
  }

  function buildSharePoster(styleIndex) {
    try {
      currentShareStyle = styleIndex;
      const { canvas: poster, style } = renderSharePoster({
        styleIndex,
        url: shareUrl,
        captureCutout
      });
      shareStyleObj = style;
      shareIsSnapshot = false;
      shareFileName = `从化荔枝-分享海报-${style.name}.png`;
      shareTitle.textContent = '分享 IP 海报';
      shareMeta.textContent = `${style.code} / 0${POSTER_STYLES.length} · ${style.name}`;
      sharePreview.classList.remove('snapshot');
      // Use data URL on preview so native long-press ("发送给朋友 / 保存图片 / 识别二维码") works reliably in WeChat & mobile browsers.
      sharePreview.src = poster.toDataURL('image/png');
      const coarse = matchMedia('(pointer: coarse)').matches;
      if (wechat) {
        shareTipText.textContent = '长按下方海报，直接发送给微信好友或保存发朋友圈';
        shareTip.classList.add('wx-tip');
        shareNative.hidden = true;
      } else {
        shareTipText.textContent = coarse
          ? '长按下方海报直接转发或保存 · 右下角支持微信扫一扫'
          : '手机端长按海报直接转发微信 · 电脑端可点击保存图片';
        shareTip.classList.toggle('wx-tip', coarse);
      }
      shareSave.hidden = false;
      poster.toBlob((blob) => {
        if (!blob) return notice('海报生成失败，请重试');
        shareBlob = blob;
        if (shareBlobUrl) URL.revokeObjectURL(shareBlobUrl);
        shareBlobUrl = URL.createObjectURL(blob);
        let canNative = false;
        if (!wechat && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
          try {
            const testFile = new File([blob], shareFileName, { type: 'image/png' });
            canNative = navigator.canShare({ files: [testFile] });
          } catch {}
        }
        shareNative.hidden = !canNative;
      }, 'image/png');
    } catch (err) {
      console.error(err);
      notice('当前环境无法生成分享海报');
    }
  }

  function openShare() {
    const idx = nextShareStyle;
    nextShareStyle = (nextShareStyle + 1) % POSTER_STYLES.length;
    const deployed = isPublicHttpUrl(location.href);
    shareLinkBox.hidden = deployed;
    if (!deployed) {
      shareUrlInput.value = shareUrl === 'https://github.com/' ? '' : shareUrl;
    }
    buildSharePoster(idx);
    shareOpen = true;
    shareModal.classList.add('open');
    shareModal.setAttribute('aria-hidden', 'false');
  }

  function closeShare() {
    if (!shareOpen) return;
    shareOpen = false;
    shareModal.classList.remove('open');
    shareModal.setAttribute('aria-hidden', 'true');
  }

  function applyCustomShareUrl() {
    let raw = shareUrlInput.value.trim();
    if (!raw) {
      saveShareUrl('');
      shareUrl = getInitialShareUrl();
      buildSharePoster(currentShareStyle);
      notice('已恢复默认链接');
      return;
    }
    if (!/^https?:\/\//i.test(raw)) raw = 'https://' + raw;
    try {
      const parsed = new URL(raw);
      shareUrl = parsed.href;
      shareUrlInput.value = shareUrl;
      saveShareUrl(shareUrl);
      buildSharePoster(currentShareStyle);
      notice('二维码链接已更新');
    } catch {
      notice('请输入有效的网址（如 https://xxx.github.io/项目/）');
    }
  }

  $('#share').onclick = openShare;
  shareClose.onclick = closeShare;
  shareModal.addEventListener('click', (e) => {
    if (e.target === shareModal) closeShare();
  });
  shareNext.onclick = () => {
    const idx = nextShareStyle;
    nextShareStyle = (nextShareStyle + 1) % POSTER_STYLES.length;
    const deployed = isPublicHttpUrl(location.href);
    shareLinkBox.hidden = deployed;
    buildSharePoster(idx);
  };
  shareCopy.onclick = async () => {
    if (!isPublicHttpUrl(shareUrl) && shareUrl === 'https://github.com/') {
      notice('请先填入你的 GitHub Pages 网址');
      if (!shareLinkBox.hidden) shareUrlInput.focus();
      return;
    }
    const ok = await copyText(shareUrl);
    notice(ok ? '链接已复制，可直接粘贴到微信发送' : '复制失败，请手动复制地址栏链接');
  };
  shareApply.onclick = applyCustomShareUrl;
  shareUrlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyCustomShareUrl();
    }
  });
  shareSave.onclick = () => {
    const coarse = matchMedia('(pointer: coarse)').matches;
    if (wechat && coarse) {
      pulseLongPressHint();
      notice(
        shareIsSnapshot
          ? '微信内请长按上方图片，点击「保存图片」存入相册'
          : '微信内请长按上方海报，点击「保存图片」存入相册'
      );
      return;
    }
    const href = shareBlobUrl || sharePreview.src;
    if (!href) return notice('图片正在生成，请稍候');
    const link = document.createElement('a');
    link.href = href;
    link.download = shareFileName;
    document.body.append(link);
    link.click();
    link.remove();
    notice(
      wechat
        ? '已触发保存图片，若未下载请右键或长按图片保存'
        : shareIsSnapshot
          ? '已保存当前画面图片'
          : `已保存「${shareStyleObj.name}」图片，可发微信好友/朋友圈`
    );
  };
  shareNative.onclick = async () => {
    if (!shareBlob) return;
    try {
      const file = new File([shareBlob], shareFileName, {
        type: 'image/png'
      });
      const payload = { title: '从化荔枝 · 3D 互动手办', files: [file] };
      if (isPublicHttpUrl(shareUrl)) payload.url = shareUrl;
      await navigator.share(payload);
    } catch (err) {
      if (err && err.name !== 'AbortError') notice('未能调用系统分享，请点击保存图片');
    }
  };

  addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (shareOpen) {
        closeShare();
        event.preventDefault();
        return;
      }
      if (immersive) {
        setImmersive(false);
        event.preventDefault();
        return;
      }
    }
    if (shareOpen) return;
    if (event.altKey || event.metaKey || event.ctrlKey || event.target.closest('input,button')) return;
    const k = event.key,
      a = controls.getAzimuthalAngle(),
      p = controls.getPolarAngle(),
      d = controls.getDistance();
    if (k === 'Home') aim(0, polar, D, HOME, buttons[0]);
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
    if (time >= nextBlink) {
      blinkStart = time;
      nextBlink = time + 3.22 + Math.random() * 3.53;
    }
    const bt = time - blinkStart;
    const shut = bt < 0.245 ? smooth(0, 0.092, bt) * (1 - smooth(0.123, 0.245, bt)) : 0;
    pose(time, shut);
    draw();
    updateBubblePosition();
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
