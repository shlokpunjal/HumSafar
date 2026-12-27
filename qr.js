/*!
 * qr.js — tiny QR code encoder (byte mode, error correction level M).
 *
 * Self-contained on purpose: no library, no network call, so the site keeps
 * working from file:// and offline. Follows the ISO/IEC 18004 structure:
 * GF(256) Reed-Solomon, block interleaving, all 8 masks scored with the
 * standard penalty rules, format/version information with BCH codes.
 */
(function (global) {
  'use strict';

  const MIN_VERSION = 1;
  const MAX_VERSION = 15; // 15-M holds ~456 bytes, far more than a trip link
  const ECC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24];
  const NUM_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10];

  // ---------- GF(256), reducing polynomial x^8 + x^4 + x^3 + x^2 + 1 ----------
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function () {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  const mul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

  function rsDivisor(degree) {
    const result = new Uint8Array(degree);
    result[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) {
        result[j] = mul(result[j], root);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      root = mul(root, 2);
    }
    return result;
  }

  function rsRemainder(data, divisor) {
    const result = new Uint8Array(divisor.length);
    for (const byte of data) {
      const factor = byte ^ result[0];
      result.copyWithin(0, 1);
      result[result.length - 1] = 0;
      for (let i = 0; i < result.length; i++) result[i] ^= mul(divisor[i], factor);
    }
    return result;
  }

  // ---------- capacity ----------
  function rawDataModules(ver) {
    let result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const align = Math.floor(ver / 7) + 2;
      result -= (25 * align - 10) * align - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }

  const dataCodewords = ver =>
    Math.floor(rawDataModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];

  function chooseVersion(byteLength) {
    for (let ver = MIN_VERSION; ver <= MAX_VERSION; ver++) {
      const countBits = ver <= 9 ? 8 : 16;
      if (4 + countBits + byteLength * 8 <= dataCodewords(ver) * 8) return ver;
    }
    return 0;
  }

  // ---------- data + error correction ----------
  function buildCodewords(bytes, ver) {
    const capacityBits = dataCodewords(ver) * 8;
    const bits = [];
    const put = (value, length) => {
      for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
    };

    put(0b0100, 4); // byte mode
    put(bytes.length, ver <= 9 ? 8 : 16);
    for (const byte of bytes) put(byte, 8);
    put(0, Math.min(4, capacityBits - bits.length)); // terminator
    while (bits.length % 8 !== 0) bits.push(0);

    const data = new Uint8Array(capacityBits / 8);
    for (let i = 0; i < bits.length; i++) if (bits[i]) data[i >>> 3] |= 0x80 >>> (i & 7);
    for (let i = bits.length / 8, pad = 0xEC; i < data.length; i++, pad ^= 0xFD) data[i] = pad;

    // split into blocks, append Reed-Solomon codewords, then interleave
    const numBlocks = NUM_BLOCKS[ver];
    const eccLength = ECC_PER_BLOCK[ver];
    const rawCodewords = Math.floor(rawDataModules(ver) / 8);
    const numShort = numBlocks - (rawCodewords % numBlocks);
    const shortLength = Math.floor(rawCodewords / numBlocks);
    const maxData = shortLength - eccLength;
    const divisor = rsDivisor(eccLength);
    const blocks = [];
    const dataLengths = [];
    for (let i = 0, offset = 0; i < numBlocks; i++) {
      const length = shortLength - eccLength + (i < numShort ? 0 : 1);
      const chunk = data.subarray(offset, offset + length);
      offset += length;
      const block = new Uint8Array(length + eccLength);
      block.set(chunk, 0);
      block.set(rsRemainder(chunk, divisor), length);
      blocks.push(block);
      dataLengths.push(length);
    }

    // data codewords column by column (short blocks skip the missing byte), then ECC the same way
    const out = new Uint8Array(rawCodewords);
    let k = 0;
    for (let i = 0; i <= maxData; i++) {
      for (let j = 0; j < numBlocks; j++) {
        if (i < dataLengths[j]) out[k++] = blocks[j][i];
      }
    }
    for (let i = 0; i < eccLength; i++) {
      for (let j = 0; j < numBlocks; j++) out[k++] = blocks[j][dataLengths[j] + i];
    }
    return out;
  }

  // ---------- matrix ----------
  function alignmentPositions(ver, size) {
    if (ver === 1) return [];
    const count = Math.floor(ver / 7) + 2;
    const step = Math.ceil((ver * 4 + 4) / (count * 2 - 2)) * 2;
    const result = [6];
    for (let pos = size - 7; result.length < count; pos -= step) result.splice(1, 0, pos);
    return result;
  }

  function baseMatrix(ver) {
    const size = ver * 4 + 17;
    const modules = [];
    const fixed = [];
    for (let i = 0; i < size; i++) {
      modules.push(new Uint8Array(size));
      fixed.push(new Uint8Array(size));
    }
    const set = (x, y, dark) => {
      modules[y][x] = dark ? 1 : 0;
      fixed[y][x] = 1;
    };

    for (let i = 0; i < size; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }

    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          const ring = Math.max(Math.abs(dx), Math.abs(dy));
          set(x, y, ring !== 2 && ring !== 4);
        }
      }
    };
    finder(3, 3);
    finder(size - 4, 3);
    finder(3, size - 4);

    const pos = alignmentPositions(ver, size);
    const n = pos.length;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            set(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }

    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      const bits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = ((bits >>> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        set(a, b, bit);
        set(b, a, bit);
      }
    }

    // reserve the format-information cells and the always-dark module before data is placed
    const formatCells = [];
    for (let i = 0; i <= 5; i++) formatCells.push([8, i]);
    formatCells.push([8, 7], [8, 8], [7, 8]);
    for (let i = 9; i < 15; i++) formatCells.push([14 - i, 8]);
    for (let i = 0; i < 8; i++) formatCells.push([size - 1 - i, 8]);
    for (let i = 8; i < 15; i++) formatCells.push([8, size - 15 + i]);
    formatCells.push([8, size - 8]);
    for (const [x, y] of formatCells) fixed[y][x] = 1;
    drawFormat(size, modules, 0); // placeholder, overwritten once the mask is chosen

    return { size, modules, fixed };
  }

  function drawFormat(size, modules, mask) {
    const data = (0b00 << 3) | mask; // level M = 0b00
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;
    const set = (x, y, i) => {
      modules[y][x] = (bits >>> i) & 1;
    };

    for (let i = 0; i <= 5; i++) set(8, i, i);
    set(8, 7, 6);
    set(8, 8, 7);
    set(7, 8, 8);
    for (let i = 9; i < 15; i++) set(14 - i, 8, i);
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, i);
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, i);
    modules[size - 8][8] = 1; // always-dark module
  }

  function drawCodewords(size, modules, fixed, data) {
    let bit = 0;
    const total = data.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!fixed[y][x] && bit < total) {
            modules[y][x] = (data[bit >>> 3] >>> (7 - (bit & 7))) & 1;
            bit++;
          }
        }
      }
    }
  }

  function maskBit(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    }
  }

  function applyMask(size, modules, fixed, mask) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!fixed[y][x] && maskBit(mask, x, y)) modules[y][x] ^= 1;
      }
    }
  }

  // ---------- mask scoring (standard penalty rules) ----------
  function addHistory(run, history, size) {
    if (history[0] === 0) run += size;
    history.copyWithin(1, 0, history.length - 1);
    history[0] = run;
  }

  function countPatterns(history) {
    const n = history[1];
    const core = n > 0 && history[2] === n && history[3] === n * 3 && history[4] === n && history[5] === n;
    if (!core) return 0;
    return (history[0] >= n * 4 && history[6] >= n ? 1 : 0) +
           (history[6] >= n * 4 && history[0] >= n ? 1 : 0);
  }

  function finishRun(color, run, history, size) {
    if (color) {
      addHistory(run, history, size);
      run = 0;
    }
    run += size;
    addHistory(run, history, size);
    return countPatterns(history);
  }

  function penalty(size, modules) {
    let score = 0;
    const history = new Int32Array(7);

    for (let y = 0; y < size; y++) {
      history.fill(0);
      let run = 0;
      let color = 0;
      for (let x = 0; x < size; x++) {
        if (modules[y][x] === color) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score++;
        } else {
          addHistory(run, history, size);
          if (!color) score += countPatterns(history) * 40;
          color = modules[y][x];
          run = 1;
        }
      }
      score += finishRun(color === 1, run, history, size) * 40;
    }

    for (let x = 0; x < size; x++) {
      history.fill(0);
      let run = 0;
      let color = 0;
      for (let y = 0; y < size; y++) {
        if (modules[y][x] === color) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score++;
        } else {
          addHistory(run, history, size);
          if (!color) score += countPatterns(history) * 40;
          color = modules[y][x];
          run = 1;
        }
      }
      score += finishRun(color === 1, run, history, size) * 40;
    }

    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const c = modules[y][x];
        if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) score += 3;
      }
    }

    let dark = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) dark += modules[y][x];
    const total = size * size;
    score += Math.max(0, Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
    return score;
  }

  function encode(text, forceMask) {
    const bytes = new TextEncoder().encode(text);
    const ver = chooseVersion(bytes.length);
    if (!ver) return null;

    const data = buildCodewords(bytes, ver);
    const base = baseMatrix(ver);
    const size = base.size;

    let best = null;
    let bestScore = Infinity;
    const masks = typeof forceMask === 'number' ? [forceMask] : [0, 1, 2, 3, 4, 5, 6, 7];
    for (const mask of masks) {
      const modules = base.modules.map(row => row.slice());
      drawCodewords(size, modules, base.fixed, data);
      applyMask(size, modules, base.fixed, mask);
      drawFormat(size, modules, mask);
      const score = penalty(size, modules);
      if (score < bestScore) {
        bestScore = score;
        best = modules;
      }
    }
    return { size, modules: best };
  }

  function render(canvas, text, targetPx) {
    const code = encode(text);
    if (!code) return false;

    const quiet = 4;
    const span = code.size + quiet * 2;
    const scale = Math.max(2, Math.floor(targetPx / span));
    const px = span * scale;

    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#1B1F4B';
    for (let y = 0; y < code.size; y++) {
      for (let x = 0; x < code.size; x++) {
        if (code.modules[y][x]) ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
      }
    }
    return true;
  }

  global.QR = { render, encode };
})(window);
