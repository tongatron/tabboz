// Generatore QR code minimo (modalità byte, correzione L, versioni 1-25), senza dipendenze. GPL-3.0.
// Segue la specifica ISO/IEC 18004: Reed-Solomon su GF(256), interleaving dei blocchi, maschere 0-7.
(function (root) {
  // [blocchi gruppo 1, codewords totali per blocco, dati per blocco, blocchi gruppo 2 (con un dato in più)]
  const BLOCKS_L = [null,
    [1, 26, 19, 0], [1, 44, 34, 0], [1, 70, 55, 0], [1, 100, 80, 0], [1, 134, 108, 0],
    [2, 86, 68, 0], [2, 98, 78, 0], [2, 121, 97, 0], [2, 146, 116, 0], [2, 86, 68, 2],
    [4, 101, 81, 0], [2, 116, 92, 2], [4, 133, 107, 0], [3, 145, 115, 1], [5, 109, 87, 1],
    [5, 122, 98, 1], [1, 135, 107, 5], [5, 150, 120, 1], [3, 141, 113, 4], [3, 135, 107, 5],
    [4, 144, 116, 4], [2, 139, 111, 7], [4, 151, 121, 5], [6, 147, 117, 4], [8, 132, 106, 4]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
    [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82],
    [6, 30, 58, 86], [6, 34, 62, 90], [6, 28, 50, 72, 94], [6, 26, 50, 74, 98], [6, 30, 54, 78, 102], [6, 28, 54, 80, 106], [6, 32, 58, 84, 110]];

  const EXP = new Array(512), LOG = new Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;

  function rsRemainder(data, n) {
    let gen = [1];
    for (let i = 0; i < n; i++) {
      const next = new Array(gen.length + 1).fill(0);
      for (let j = 0; j < gen.length; j++) { next[j] ^= gen[j]; next[j + 1] ^= mul(gen[j], EXP[i]); }
      gen = next;
    }
    const res = new Array(n).fill(0);
    for (const b of data) {
      const f = b ^ res.shift(); res.push(0);
      for (let j = 0; j < n; j++) res[j] ^= mul(gen[j + 1], f);
    }
    return res;
  }

  function dataCapacity(v) { const [b1, , d1, b2] = BLOCKS_L[v]; return b1 * d1 + b2 * (d1 + 1); }

  function encode(text, forcedMask) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let v = 1;
    for (; v <= 25; v++) if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dataCapacity(v) * 8) break;
    if (v > 25) throw new Error('Dati troppo lunghi per il QR code');
    const bits = [];
    const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    const capBits = dataCapacity(v) * 8;
    put(0, Math.min(4, capBits - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; data.length < dataCapacity(v); p ^= 1) data.push(p ? 0x11 : 0xec);
    const [b1, tot, d1, b2] = BLOCKS_L[v], ecLen = tot - d1, blocks = [];
    let k = 0;
    for (let i = 0; i < b1 + b2; i++) {
      const len = d1 + (i >= b1 ? 1 : 0), d = data.slice(k, k + len); k += len;
      blocks.push({ d, e: rsRemainder(d, ecLen) });
    }
    const out = [];
    for (let i = 0; i <= d1; i++) for (const b of blocks) if (i < b.d.length) out.push(b.d[i]);
    for (let i = 0; i < ecLen; i++) for (const b of blocks) out.push(b.e[i]);
    return draw(v, out, forcedMask);
  }

  function draw(v, codewords, forcedMask) {
    const n = v * 4 + 17;
    const m = Array.from({ length: n }, () => new Array(n).fill(false));
    const fn = Array.from({ length: n }, () => new Array(n).fill(false));
    const set = (x, y, dark) => { m[y][x] = dark; fn[y][x] = true; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4);
      }
    };
    finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
    const al = ALIGN[v];
    for (let i = 0; i < al.length; i++) for (let j = 0; j < al.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const formatBits = mask => {
      const data = (1 << 3) | mask; let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      return ((data << 10) | rem) ^ 0x5412;
    };
    const drawFormat = mask => {
      const b = formatBits(mask), bit = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
      set(8, n - 8, true);
    };
    drawFormat(0);
    if (v >= 7) {
      let rem = v;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const b = (v << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const dark = ((b >>> i) & 1) === 1, a = n - 11 + (i % 3), c = Math.floor(i / 3);
        set(a, c, dark); set(c, a, dark);
      }
    }
    let i = 0;
    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - vert : vert;
        if (!fn[y][x] && i < codewords.length * 8) { m[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
    const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
      (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];
    const apply = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fn[y][x] && MASKS[k](x, y)) m[y][x] = !m[y][x]; };
    let best = forcedMask ?? 0;
    if (forcedMask == null) {
      let bestScore = Infinity;
      for (let k = 0; k < 8; k++) {
        apply(k); drawFormat(k);
        const s = penalty(m, n);
        if (s < bestScore) { bestScore = s; best = k; }
        apply(k);
      }
    }
    apply(best); drawFormat(best);
    return { size: n, version: v, mask: best, modules: m };
  }

  function penalty(m, n) {
    let s = 0, dark = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (m[y][x]) dark++;
      if (x < n - 1 && y < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) s += 3;
    }
    for (let a = 0; a < n; a++) {
      let runH = 1, runV = 1;
      for (let b = 1; b < n; b++) {
        if (m[a][b] === m[a][b - 1]) { runH++; if (runH === 5) s += 3; else if (runH > 5) s++; } else runH = 1;
        if (m[b][a] === m[b - 1][a]) { runV++; if (runV === 5) s += 3; else if (runV > 5) s++; } else runV = 1;
      }
    }
    s += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
    return s;
  }

  function toSVG(text, { margin = 4, dark = '#000', light = '#fff' } = {}) {
    const q = encode(text), size = q.size + margin * 2;
    let path = '';
    for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.modules[y][x]) path += `M${x + margin} ${y + margin}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="${light}"/><path d="${path}" fill="${dark}"/></svg>`;
  }

  const api = { encode, toSVG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.tamarroQR = api;
})(typeof window !== 'undefined' ? window : globalThis);
