// Compact ISO/IEC 18004 QR Code encoder (Byte mode, ECC Level M, Versions 1–12).

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let v = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = v;
    LOG[v] = i;
    v <<= 1;
    if (v & 0x100) v ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
}

function gfMul(a, b) {
  return a && b ? EXP[LOG[a] + LOG[b]] : 0;
}

function rsRemainder(data, ecLen) {
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], EXP[i]);
    }
    gen = next;
  }
  const rem = new Uint8Array(data.length + ecLen);
  rem.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = rem[i];
    if (!factor) continue;
    for (let j = 1; j <= ecLen; j++) rem[i + j] ^= gfMul(gen[j], factor);
  }
  return rem.slice(data.length);
}

// ISO/IEC 18004 Table 9 — EC Level M: [totalCW, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
const VERSIONS = [
  null,
  [26, 10, 1, 16, 0, 0],
  [44, 16, 1, 28, 0, 0],
  [70, 26, 1, 44, 0, 0],
  [100, 18, 2, 32, 0, 0],
  [134, 24, 2, 43, 0, 0],
  [172, 16, 4, 27, 0, 0],
  [196, 18, 4, 31, 0, 0],
  [242, 22, 2, 38, 2, 39],
  [292, 22, 3, 36, 2, 37],
  [346, 26, 4, 43, 1, 44],
  [404, 30, 1, 50, 4, 51],
  [466, 22, 6, 36, 2, 37]
];

const ALIGN = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58]
];

const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (((r / 2) | 0) + ((c / 3) | 0)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
];

function bchFormat(mask) {
  // EC Level M indicator = 0b00
  const data = mask & 7;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function bchVersion(ver) {
  let rem = ver << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12);
  }
  return (ver << 12) | rem;
}

function placeFormat(mod, size, mask) {
  const bits = bchFormat(mask);
  const bit = (i) => (bits >> i) & 1;
  // Copy 1: around top-left finder
  for (let i = 0; i <= 5; i++) mod[8 * size + i] = bit(14 - i);
  mod[8 * size + 7] = bit(8);
  mod[8 * size + 8] = bit(7);
  mod[7 * size + 8] = bit(6);
  for (let i = 0; i <= 5; i++) mod[(5 - i) * size + 8] = bit(5 - i);
  // Copy 2: bottom-left & top-right
  for (let i = 0; i < 7; i++) mod[(size - 1 - i) * size + 8] = bit(14 - i);
  mod[(size - 8) * size + 8] = 1;
  for (let i = 0; i < 8; i++) mod[8 * size + (size - 8 + i)] = bit(7 - i);
}

function penalty(mod, size) {
  let score = 0;
  // Rule 1: 5+ same-color runs in rows & columns
  for (let r = 0; r < size; r++) {
    let run = 1,
      prev = mod[r * size];
    for (let c = 1; c < size; c++) {
      const v = mod[r * size + c];
      if (v === prev) {
        if (++run === 5) score += 3;
        else if (run > 5) score += 1;
      } else {
        prev = v;
        run = 1;
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let run = 1,
      prev = mod[c];
    for (let r = 1; r < size; r++) {
      const v = mod[r * size + c];
      if (v === prev) {
        if (++run === 5) score += 3;
        else if (run > 5) score += 1;
      } else {
        prev = v;
        run = 1;
      }
    }
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = mod[r * size + c];
      if (
        v === mod[r * size + c + 1] &&
        v === mod[(r + 1) * size + c] &&
        v === mod[(r + 1) * size + c + 1]
      )
        score += 3;
    }
  }
  // Rule 3: finder-like 1:1:3:1:1 patterns
  const matchPattern = (get) => {
    for (let i = 0; i <= size - 11; i++) {
      const p1 =
        get(i) &&
        !get(i + 1) &&
        get(i + 2) &&
        get(i + 3) &&
        get(i + 4) &&
        !get(i + 5) &&
        get(i + 6) &&
        !get(i + 7) &&
        !get(i + 8) &&
        !get(i + 9) &&
        !get(i + 10);
      const p2 =
        !get(i) &&
        !get(i + 1) &&
        !get(i + 2) &&
        !get(i + 3) &&
        get(i + 4) &&
        !get(i + 5) &&
        get(i + 6) &&
        get(i + 7) &&
        get(i + 8) &&
        !get(i + 9) &&
        get(i + 10);
      if (p1 || p2) score += 40;
    }
  };
  for (let r = 0; r < size; r++) matchPattern((i) => mod[r * size + i]);
  for (let c = 0; c < size; c++) matchPattern((i) => mod[i * size + c]);
  // Rule 4: dark ratio balance
  let dark = 0;
  for (let i = 0; i < mod.length; i++) dark += mod[i];
  const pct = (dark * 100) / mod.length;
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function encodeQR(text) {
  let bytes = new TextEncoder().encode(text);
  let version = 0;
  for (let v = 1; v < VERSIONS.length; v++) {
    const [, , g1, d1, g2, d2] = VERSIONS[v];
    const dataCW = g1 * d1 + g2 * d2;
    const headerBits = 4 + (v < 10 ? 8 : 16);
    if (headerBits + bytes.length * 8 <= dataCW * 8) {
      version = v;
      break;
    }
  }
  if (!version) {
    // Trim extreme URLs gracefully to max V12 capacity (287 bytes).
    bytes = bytes.slice(0, 287);
    version = 12;
  }

  const [, ecLen, g1, d1, g2, d2] = VERSIONS[version];
  const dataCW = g1 * d1 + g2 * d2;
  const size = 17 + 4 * version;

  // Build data bit stream (Byte mode 0100 + length + payload + terminator + pad bytes)
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, version < 10 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
  const maxBits = dataCW * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const dataBytes = new Uint8Array(dataCW);
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
    dataBytes[i >> 3] = b;
  }
  const pad = [0xec, 0x11];
  for (let i = bits.length >> 3, p = 0; i < dataCW; i++, p ^= 1) dataBytes[i] = pad[p];

  // Split into RS blocks and interleave
  const blocks = [];
  let off = 0;
  for (let i = 0; i < g1; i++) {
    const slice = dataBytes.slice(off, off + d1);
    off += d1;
    blocks.push({ data: slice, ec: rsRemainder(slice, ecLen) });
  }
  for (let i = 0; i < g2; i++) {
    const slice = dataBytes.slice(off, off + d2);
    off += d2;
    blocks.push({ data: slice, ec: rsRemainder(slice, ecLen) });
  }
  const codewords = [];
  const maxD = Math.max(d1, d2);
  for (let i = 0; i < maxD; i++) {
    for (const blk of blocks) if (i < blk.data.length) codewords.push(blk.data[i]);
  }
  for (let i = 0; i < ecLen; i++) {
    for (const blk of blocks) codewords.push(blk.ec[i]);
  }

  // Place function patterns
  const base = new Uint8Array(size * size);
  const func = new Uint8Array(size * size);
  const setFunc = (r, c, v) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    base[r * size + c] = v ? 1 : 0;
    func[r * size + c] = 1;
  };
  const finder = (tr, tc) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inside &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(tr + dr, tc + dc, dark);
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  const coords = ALIGN[version];
  const lastCoord = coords[coords.length - 1];
  for (const r of coords) {
    for (const c of coords) {
      if ((r === 6 && c === 6) || (r === 6 && c === lastCoord) || (r === lastCoord && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(r + dr, c + dc, dark);
        }
      }
    }
  }

  // Reserve format info & dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, 0);
      setFunc(i, 8, 0);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(size - 1 - i, 8, 0);
    setFunc(8, size - 1 - i, 0);
  }
  setFunc(size - 8, 8, 1);

  if (version >= 7) {
    const vb = bchVersion(version);
    for (let i = 0; i < 18; i++) {
      const v = (vb >> i) & 1;
      const a = size - 11 + (i % 3),
        b = (i / 3) | 0;
      setFunc(a, b, v);
      setFunc(b, a, v);
    }
  }

  // Place data bits in zig-zag order
  let bitIdx = 0;
  let upward = true;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = right - dc;
        if (func[r * size + c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        base[r * size + c] = bit;
      }
    }
    upward = !upward;
  }

  // Pick optimal mask
  let bestMod = null,
    bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const trial = base.slice();
    const fn = MASKS[m];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!func[r * size + c] && fn(r, c)) trial[r * size + c] ^= 1;
      }
    }
    placeFormat(trial, size, m);
    const sc = penalty(trial, size);
    if (sc < bestScore) {
      bestScore = sc;
      bestMod = trial;
    }
  }

  return { size, version, modules: bestMod };
}

export function drawQR(ctx, text, x, y, drawSize, { fg = '#2c1e16', bg = '#ffffff', quiet = 2 } = {}) {
  const { size, modules } = encodeQR(text);
  const total = size + quiet * 2;
  const cell = drawSize / total;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, drawSize, drawSize);
  ctx.fillStyle = fg;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!modules[r * size + c]) continue;
      const rx = Math.floor(x + (c + quiet) * cell);
      const ry = Math.floor(y + (r + quiet) * cell);
      const rw = Math.ceil(x + (c + quiet + 1) * cell) - rx;
      const rh = Math.ceil(y + (r + quiet + 1) * cell) - ry;
      ctx.fillRect(rx, ry, rw, rh);
    }
  }
  ctx.restore();
}
