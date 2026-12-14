import { pi, V } from './shape.js';
import { drawQR } from './qr.js';

// 部署到 GitHub Pages 后会自动读取当前 https:// 网址；
// 若本地预览时想固定默认二维码网址，可在此填入你的 GitHub Pages 链接。
export const DEFAULT_SHARE_URL = '';

const STORAGE_KEY = 'conghua-lychee-share-url';
const POSTER_W = 1080;
const POSTER_H = 1440;

export const POSTER_STYLES = [
  {
    id: 'offer',
    code: '01',
    name: '元气献果',
    seal: ['初', '夏', '鲜', '果'],
    tagline: '尝一颗新鲜从化荔枝吧',
    subline: '皮红肉脆 · 清甜多汁 · 360° 互动手办',
    bgTop: '#fdf6e7',
    bgMid: '#f6e6c9',
    bgBottom: '#ecd2aa',
    glow: 'rgba(255, 250, 238, 0.92)',
    ring: 'rgba(196, 89, 70, 0.14)',
    accent: '#be4737',
    secondary: '#6b855e',
    ink: '#462e22',
    muted: '#7d614d',
    frame: 'rgba(182, 128, 86, 0.28)',
    footerBg: 'rgba(255, 252, 245, 0.88)',
    footerBorder: 'rgba(217, 185, 148, 0.65)',
    sealBg: '#be4737',
    sealFg: '#fff8ee',
    qrFg: '#241610',
    motif: 'orchard',
    camera: { yaw: 0.16, polar: pi / 2 - 0.11, distance: 16.8, targetY: 2.55, fov: 22.5 },
    showBase: true,
    pose: {
      torsoXRot: 0.04,
      headXRot: 0.08,
      headZRot: -0.05,
      basketY: 0.15,
      basketZ: 0.12,
      basketXRot: 0.16,
      fruitHop: 0.035,
      bunWobble: 0.04
    }
  },
  {
    id: 'wink',
    code: '02',
    name: '俏皮歪头',
    seal: ['绯', '红', '果', '韵'],
    tagline: '红壳缀露，清润回甘',
    subline: '灵动俏皮 · 轻触脸颊与发髻有惊喜回应',
    bgTop: '#cd5343',
    bgMid: '#b53f34',
    bgBottom: '#8d2b26',
    glow: 'rgba(255, 224, 198, 0.3)',
    ring: 'rgba(255, 234, 206, 0.22)',
    accent: '#ffe3b3',
    secondary: '#cfe0ba',
    ink: '#fff7ec',
    muted: '#f7d8c6',
    frame: 'rgba(255, 227, 179, 0.34)',
    footerBg: 'rgba(72, 21, 18, 0.56)',
    footerBorder: 'rgba(255, 224, 182, 0.32)',
    sealBg: '#f6d8a6',
    sealFg: '#8d2b26',
    qrFg: '#2c1310',
    motif: 'crimson',
    camera: { yaw: 0.56, polar: pi / 2 - 0.06, distance: 14.3, targetY: 2.94, fov: 22.2 },
    showBase: false,
    pose: {
      torsoYRot: -0.1,
      torsoZRot: 0.04,
      headYRot: -0.16,
      headZRot: 0.15,
      headXRot: -0.04,
      basketY: 0.04,
      bunWobble: -0.07,
      bowWobble: 0.14,
      blink: 0.18
    }
  },
  {
    id: 'smile',
    code: '03',
    name: '笑颜摸头',
    seal: ['青', '岚', '笑', '颜'],
    tagline: '清风拂叶，笑意盈盈',
    subline: '摸摸头会眯眼蹭手 · 沉浸式 3D 赏玩',
    bgTop: '#eef5e7',
    bgMid: '#dcead0',
    bgBottom: '#c2d7b4',
    glow: 'rgba(255, 255, 250, 0.88)',
    ring: 'rgba(104, 134, 89, 0.2)',
    accent: '#547148',
    secondary: '#be4b3b',
    ink: '#2d3f28',
    muted: '#596e52',
    frame: 'rgba(101, 132, 87, 0.3)',
    footerBg: 'rgba(252, 255, 249, 0.88)',
    footerBorder: 'rgba(154, 183, 139, 0.58)',
    sealBg: '#c04b3b',
    sealFg: '#fff8ef',
    qrFg: '#1b2917',
    motif: 'leaf',
    camera: { yaw: -0.46, polar: pi / 2 - 0.1, distance: 16.4, targetY: 2.6, fov: 22.0 },
    showBase: true,
    pose: {
      torsoY: -0.032,
      torsoZRot: -0.035,
      headXRot: 0.1,
      headZRot: -0.14,
      headYRot: 0.08,
      bunSquash: -0.05,
      bunWobble: 0.09,
      bowWobble: -0.14,
      blink: 0.98
    }
  },
  {
    id: 'hop',
    code: '04',
    name: '轻跃灵动',
    seal: ['雅', '集', '灵', '动'],
    tagline: '元气一跃，满篮鲜甜',
    subline: '从化荔枝数字藏品手办 · 扫码即刻把玩',
    bgTop: '#f8f1e5',
    bgMid: '#ecdfc9',
    bgBottom: '#dbc5a6',
    glow: 'rgba(255, 251, 244, 0.9)',
    ring: 'rgba(128, 97, 76, 0.18)',
    accent: '#b44334',
    secondary: '#6f8961',
    ink: '#3f2b20',
    muted: '#735b49',
    frame: 'rgba(138, 102, 74, 0.28)',
    footerBg: 'rgba(255, 252, 246, 0.9)',
    footerBorder: 'rgba(198, 169, 136, 0.62)',
    sealBg: '#b44334',
    sealFg: '#fff8ef',
    qrFg: '#231610',
    motif: 'moon',
    camera: { yaw: -0.22, polar: pi / 2 - 0.02, distance: 17.0, targetY: 2.7, fov: 23.0 },
    showBase: true,
    pose: {
      jump: 0.24,
      legTuck: 0.88,
      torsoY: 0.24,
      torsoYRot: 0.09,
      torsoZRot: 0.05,
      headZRot: -0.12,
      headXRot: -0.05,
      basketY: 0.11,
      basketZ: 0.07,
      basketXRot: 0.12,
      basketZRot: 0.05,
      fruitHop: 0.04,
      bunSquash: 0.05,
      bunWobble: -0.09,
      bowWobble: 0.16
    }
  }
];

export function isWeChat() {
  return typeof navigator !== 'undefined' && /MicroMessenger/i.test(navigator.userAgent);
}

export async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
  document.body.append(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {}
  ta.remove();
  return ok;
}

export function isPublicHttpUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    return !['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(u.hostname);
  } catch {
    return false;
  }
}

export function getInitialShareUrl() {
  if (typeof location !== 'undefined' && isPublicHttpUrl(location.href)) {
    return location.origin + location.pathname;
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {}
  if (DEFAULT_SHARE_URL) return DEFAULT_SHARE_URL;
  if (typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:')) {
    return location.origin + location.pathname;
  }
  return 'https://github.com/';
}

export function saveShareUrl(url) {
  try {
    if (url && url.trim()) localStorage.setItem(STORAGE_KEY, url.trim());
    else localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMotif(ctx, style) {
  const cx = POSTER_W * 0.5,
    cy = 675;
  // Soft central stage glow
  const radial = ctx.createRadialGradient(cx, cy - 20, 40, cx, cy, 470);
  radial.addColorStop(0, style.glow);
  radial.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 140, POSTER_W, 1080);

  ctx.save();
  if (style.motif === 'orchard') {
    ctx.strokeStyle = style.ring;
    ctx.lineWidth = 2;
    for (const r of [290, 365, 438]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(117, 142, 103, 0.1)';
    ctx.beginPath();
    ctx.ellipse(180, 320, 110, 44, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(905, 960, 130, 50, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.motif === 'crimson') {
    ctx.strokeStyle = style.ring;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 355, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 392, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 224, 185, 0.08)';
    for (const [bx, by, br] of [
      [175, 390, 56],
      [910, 360, 74],
      [150, 930, 44],
      [925, 890, 62]
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style.motif === 'leaf') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(cx, cy - 15, 345, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = style.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 15, 378, 0, Math.PI * 2);
    ctx.stroke();
    // Stylized leaf silhouettes in corners
    ctx.fillStyle = 'rgba(104, 137, 89, 0.14)';
    for (const [lx, ly, rx, ry, rot] of [
      [145, 355, 115, 38, -0.7],
      [210, 405, 85, 28, -0.35],
      [930, 935, 125, 40, -0.55],
      [865, 985, 90, 30, -0.95]
    ]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Minimalist full moon + subtle ink wave arcs
    ctx.fillStyle = 'rgba(255, 250, 240, 0.72)';
    ctx.beginPath();
    ctx.arc(cx, cy - 35, 320, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = style.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 35, 356, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(95, 1020);
    ctx.quadraticCurveTo(330, 965, 540, 1015);
    ctx.quadraticCurveTo(750, 1065, 985, 1000);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSeal(ctx, style, x, y, size) {
  ctx.save();
  roundRect(ctx, x, y, size, size, 12);
  ctx.fillStyle = style.sealBg;
  ctx.fill();
  ctx.strokeStyle = style.sealFg;
  ctx.lineWidth = 2.4;
  roundRect(ctx, x + 6, y + 6, size - 12, size - 12, 7);
  ctx.stroke();
  ctx.fillStyle = style.sealFg;
  ctx.font = '700 28px "STKaiti", "KaiTi", "Kaiti SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Traditional 2x2 vertical right-to-left seal reading
  const [c1, c2, c3, c4] = style.seal;
  ctx.fillText(c1, x + size * 0.67, y + size * 0.34);
  ctx.fillText(c2, x + size * 0.67, y + size * 0.68);
  ctx.fillText(c3, x + size * 0.33, y + size * 0.34);
  ctx.fillText(c4, x + size * 0.33, y + size * 0.68);
  ctx.restore();
}

function drawMiniLychee(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Leaf
  ctx.fillStyle = '#6b885b';
  ctx.beginPath();
  ctx.ellipse(10, -16, 13, 6, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Stem
  ctx.strokeStyle = '#734a31';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.quadraticCurveTo(2, -16, 0, -9);
  ctx.stroke();
  // Berry
  const g = ctx.createRadialGradient(-4, -2, 2, 0, 2, 16);
  g.addColorStop(0, '#ec7761');
  g.addColorStop(0.6, '#cf4d3c');
  g.addColorStop(1, '#9b2e26');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 4, 14, 0, Math.PI * 2);
  ctx.fill();
  // Subtle green stripe accent
  ctx.strokeStyle = '#c5cf93';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-2, -9);
  ctx.quadraticCurveTo(-11, 4, -2, 17);
  ctx.stroke();
  ctx.restore();
}

function formatDisplayHost(url) {
  try {
    const u = new URL(url);
    const clean = (u.host + u.pathname).replace(/\/+$/, '');
    return clean.length > 36 ? clean.slice(0, 35) + '…' : clean;
  } catch {
    return url.slice(0, 36);
  }
}

export function renderSharePoster({ styleIndex, url, captureCutout }) {
  const style = POSTER_STYLES[((styleIndex % POSTER_STYLES.length) + POSTER_STYLES.length) % POSTER_STYLES.length];
  const poster = document.createElement('canvas');
  poster.width = POSTER_W;
  poster.height = POSTER_H;
  const ctx = poster.getContext('2d');

  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, POSTER_H);
  grad.addColorStop(0, style.bgTop);
  grad.addColorStop(0.54, style.bgMid);
  grad.addColorStop(1, style.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, POSTER_W, POSTER_H);

  // 2. Motif & outer decorative border
  drawMotif(ctx, style);
  ctx.save();
  roundRect(ctx, 34, 34, POSTER_W - 68, POSTER_H - 68, 34);
  ctx.strokeStyle = style.frame;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  // 3. Top header (edition pill + title + seal)
  ctx.save();
  const pillText = `IP 形象 · ${style.code} / 0${POSTER_STYLES.length} · ${style.name}`;
  ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  const pillW = ctx.measureText(pillText).width + 40;
  roundRect(ctx, 74, 72, pillW, 42, 21);
  ctx.fillStyle = style.footerBg;
  ctx.fill();
  ctx.strokeStyle = style.footerBorder;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = style.accent;
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, 94, 94);

  ctx.fillStyle = style.ink;
  ctx.font = '700 76px "STKaiti", "KaiTi", "Kaiti SC", "STSong", "Songti SC", serif';
  ctx.textBaseline = 'top';
  ctx.fillText('从化荔枝', 70, 128);

  ctx.fillStyle = style.muted;
  ctx.font = '600 21px Georgia, "Times New Roman", serif';
  ctx.fillText('C O N G H U A   L Y C H E E', 76, 214);
  ctx.restore();

  drawSeal(ctx, style, POSTER_W - 74 - 92, 76, 92);

  // 4. Ground ambient shadow under character
  ctx.save();
  const shY = style.showBase ? 1082 : 1125;
  const shGrad = ctx.createRadialGradient(POSTER_W * 0.5, shY, 20, POSTER_W * 0.5, shY, 270);
  shGrad.addColorStop(0, style.motif === 'crimson' ? 'rgba(54, 12, 10, 0.34)' : 'rgba(92, 62, 38, 0.2)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(POSTER_W * 0.5, shY, 275, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Render 3D figurine transparent cutout & composite cleanly onto poster
  const cutoutW = 900,
    cutoutH = 1020;
  const drawX = (POSTER_W - cutoutW) * 0.5;
  const drawY = style.showBase ? 150 : 185;
  captureCutout(style, cutoutW, cutoutH, (webglCanvas) => {
    ctx.drawImage(webglCanvas, drawX, drawY, cutoutW, cutoutH);
  });

  // 6. Bottom footer card with tagline (left) + QR code (bottom-right)
  const cardX = 62,
    cardY = 1122,
    cardW = POSTER_W - 124,
    cardH = 254;
  ctx.save();
  roundRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = style.footerBg;
  ctx.fill();
  ctx.strokeStyle = style.footerBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Mini lychee badge + theme title + copy
  drawMiniLychee(ctx, cardX + 52, cardY + 62, 1.15);
  ctx.fillStyle = style.accent;
  ctx.font = '600 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`「${style.name}」限定分享卡`, cardX + 82, cardY + 62);

  const maxTextW = cardW - 220 - 84;
  ctx.fillStyle = style.ink;
  ctx.font = '700 36px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(style.tagline, cardX + 36, cardY + 102, maxTextW);

  ctx.fillStyle = style.muted;
  ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(style.subline, cardX + 36, cardY + 158, maxTextW);

  if (isPublicHttpUrl(url)) {
    ctx.font = '500 18px "Segoe UI", Arial, sans-serif';
    ctx.globalAlpha = 0.78;
    ctx.fillText(formatDisplayHost(url), cardX + 36, cardY + 202, maxTextW);
    ctx.globalAlpha = 1;
  }

  // Bottom-right QR code card (pure white + high contrast for instant WeChat long-press & scan)
  const qrCardW = 220,
    qrCardH = 224;
  const qrCardX = cardX + cardW - qrCardW - 20;
  const qrCardY = cardY + (cardH - qrCardH) * 0.5;
  roundRect(ctx, qrCardX, qrCardY, qrCardW, qrCardH, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 62, 38, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const qrDrawSize = 180;
  drawQR(ctx, url, qrCardX + (qrCardW - qrDrawSize) * 0.5, qrCardY + 9, qrDrawSize, {
    fg: style.qrFg,
    bg: '#ffffff',
    quiet: 2
  });

  ctx.fillStyle = '#4e392c';
  ctx.font = '600 16.5px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('微信扫码 · 体验 3D 互动', qrCardX + qrCardW * 0.5, qrCardY + qrCardH - 16);
  ctx.restore();

  return { canvas: poster, style };
}
