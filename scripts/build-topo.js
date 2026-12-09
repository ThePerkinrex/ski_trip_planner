// Builds the faint contour-line backgrounds in src/img/: real elevation of the Pyrenees.
//
// Elevation comes from the AWS Terrain Tiles open dataset (Terrarium PNG tiles, from Mapzen;
// sources include SRTM and EU-DEM). Each pixel stores elevation as (R*256 + G + B/256) - 32768 metres.
// We decode the PNGs with zlib, average them onto a grid, trace contour lines with marching squares,
// simplify them, and write faint lines: white for dark surfaces, plus (where `ink` is set) a navy
// "-ink" copy for pale surfaces, so both themes carry contours in the same places.
//
// Usage: node scripts/build-topo.js   (tiles cached in scripts/.cache/terrarium)
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const CACHE = path.join(__dirname, ".cache", "terrarium");
const OUT = path.join(__dirname, "..", "src", "img");

const VIEWS = [
  // a wide strip along the whole range, for the masthead
  { file: "topo-range.svg", z: 9, west: -2.0, east: 3.4, south: 42.2, north: 43.2, step: 4, interval: 250, index: 1000, opacity: 0.07 },
  // tile: stack the map on its own mirror image so it repeats downwards with no seam
  // (each join meets the same row of the map, so every contour line continues across it).
  // a tall crop over Aneto, Posets and the Aran valley, for the settings rail and the ticket stub
  { file: "topo-aneto.svg", z: 10, west: 0.2, east: 0.9, south: 42.3, north: 42.95, step: 2, interval: 200, index: 1000, opacity: 0.05, ink: 0.06, tile: true },
];

const lon2x = (lon, z) => ((lon + 180) / 360) * 2 ** z;
const lat2y = (lat, z) => ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z;

async function tile(z, x, y) {
  const file = path.join(CACHE, `${z}-${x}-${y}.png`);
  if (!fs.existsSync(file)) {
    const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
    const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return decodePng(fs.readFileSync(file));
}

// Minimal PNG decoder: 8-bit RGB or RGBA, not interlaced (what Terrarium tiles use).
function decodePng(buf) {
  let pos = 8, width, height, colorType, idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      if (data[8] !== 8 || data[12] !== 0) throw new Error("unsupported PNG (bit depth or interlace)");
      colorType = data[9];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    pos += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (!bpp) throw new Error(`unsupported PNG colour type ${colorType}`);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp, px = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? px[dst + i - bpp] : 0, b = y ? px[dst - stride + i] : 0, c = y && i >= bpp ? px[dst - stride + i - bpp] : 0;
      let v = raw[src + i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[dst + i] = v & 255;
    }
  }
  const elev = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) elev[i] = px[i * bpp] * 256 + px[i * bpp + 1] + px[i * bpp + 2] / 256 - 32768;
  return { width, height, elev };
}

// Marching squares: line segments where the grid crosses `level`, joined into polylines.
function contours(grid, W, H, level) {
  const segs = [];
  const at = (x, y) => grid[y * W + x];
  const lerp = (a, b) => (level - a) / (b - a);
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1);
    const code = (a >= level ? 8 : 0) | (b >= level ? 4 : 0) | (c >= level ? 2 : 0) | (d >= level ? 1 : 0);
    if (code === 0 || code === 15) continue;
    const T = [x + lerp(a, b), y], R = [x + 1, y + lerp(b, c)], B = [x + lerp(d, c), y + 1], L = [x, y + lerp(a, d)];
    const table = { 1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[T, R]], 5: [[L, T], [B, R]], 6: [[T, B]], 7: [[L, T]],
      8: [[L, T]], 9: [[T, B]], 10: [[T, R], [L, B]], 11: [[T, R]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]] };
    segs.push(...table[code]);
  }
  // join segments end to end
  const key = p => `${p[0].toFixed(3)},${p[1].toFixed(3)}`;
  const ends = new Map();
  segs.forEach((s, i) => { for (const p of s) { const k = key(p); (ends.get(k) || ends.set(k, []).get(k)).push(i); } });
  const used = new Uint8Array(segs.length), lines = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const line = [segs[i][0], segs[i][1]];
    for (const forward of [true, false]) {
      for (;;) {
        const tip = forward ? line[line.length - 1] : line[0];
        const next = (ends.get(key(tip)) || []).find(j => !used[j]);
        if (next == null) break;
        used[next] = 1;
        const s = segs[next], other = key(s[0]) === key(tip) ? s[1] : s[0];
        forward ? line.push(other) : line.unshift(other);
      }
    }
    lines.push(line);
  }
  return lines;
}

// 3×3 box blur, in place
function blur(g, W, H) {
  const src = Float32Array.from(g);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const xx = x + i, yy = y + j;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H) { s += src[yy * W + xx]; n++; }
    }
    g[y * W + x] = s / n;
  }
}

// Catmull-Rom spline through the points, written as cubic Béziers
function smoothPath(pts, fmt) {
  const closed = pts.length > 3 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 0.01;
  const P = closed ? pts.slice(0, -1) : pts, n = P.length;
  const at = i => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  let d = `M${fmt(P[0][0])} ${fmt(P[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${fmt(c1[0])} ${fmt(c1[1])} ${fmt(c2[0])} ${fmt(c2[1])} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return closed ? d + "Z" : d;
}

// Ramer–Douglas–Peucker
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  let max = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > max) { max = d; idx = i; }
  }
  return max > tol ? [...simplify(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplify(pts.slice(idx), tol)] : [a, b];
}

async function build(v) {
  const x0 = lon2x(v.west, v.z), x1 = lon2x(v.east, v.z), y0 = lat2y(v.north, v.z), y1 = lat2y(v.south, v.z);
  const tx0 = Math.floor(x0), tx1 = Math.floor(x1), ty0 = Math.floor(y0), ty1 = Math.floor(y1);
  const TW = (tx1 - tx0 + 1) * 256, TH = (ty1 - ty0 + 1) * 256, all = new Float32Array(TW * TH);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const t = await tile(v.z, tx, ty);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) all[((ty - ty0) * 256 + y) * TW + (tx - tx0) * 256 + x] = t.elev[y * 256 + x];
  }
  // crop to the view and average step×step blocks
  const cx0 = Math.round((x0 - tx0) * 256), cy0 = Math.round((y0 - ty0) * 256);
  const W = Math.floor(Math.round((x1 - x0) * 256) / v.step), H = Math.floor(Math.round((y1 - y0) * 256) / v.step);
  const grid = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0;
    for (let j = 0; j < v.step; j++) for (let i = 0; i < v.step; i++) s += Math.max(0, all[(cy0 + y * v.step + j) * TW + cx0 + x * v.step + i]);
    grid[y * W + x] = s / v.step ** 2;
  }
  blur(grid, W, H); blur(grid, W, H); // rounder contours, no pixel steps
  let max = 0; for (const e of grid) max = Math.max(max, e);
  const fmt = n => (Math.round(n * 10) / 10).toString();
  let minor = "", major = "", count = 0;
  for (let level = v.interval; level < max; level += v.interval) {
    for (const line of contours(grid, W, H, level)) {
      const pts = simplify(line, 0.5);
      if (pts.length < 3 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 4) continue; // drop specks
      const d = smoothPath(pts, fmt);
      if (level % v.index === 0) major += d; else minor += d;
      count++;
    }
  }
  const sw = (v.step >= 4 ? 0.35 : 0.5);
  const write = (file, colour, opacity) => {
  const H2 = v.tile ? H * 2 : H;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H2}" preserveAspectRatio="xMidYMid slice">` +
    `<!-- Contours every ${v.interval} m, ${v.west}..${v.east}E ${v.south}..${v.north}N. Elevation: AWS Terrain Tiles (Mapzen, SRTM, EU-DEM). -->` +
    `<g id="c" fill="none" stroke="${colour}" stroke-linejoin="round" stroke-linecap="round">` +
    `<path stroke-opacity="${opacity}" stroke-width="${sw}" d="${minor}"/>` +
    `<path stroke-opacity="${(opacity * 1.8).toFixed(3)}" stroke-width="${sw * 1.6}" d="${major}"/></g>` +
    (v.tile ? `<use href="#c" xlink:href="#c" transform="translate(0 ${H2}) scale(1 -1)"/>` : "") + `</svg>`;
  fs.writeFileSync(path.join(OUT, file), svg);
  console.log(`${file}: ${W}x${H} grid, highest ${Math.round(max)} m, ${count} lines, ${(svg.length / 1024).toFixed(0)} KB`);
  };
  write(v.file, "#fff", v.opacity);
  if (v.ink) write(v.file.replace(".svg", "-ink.svg"), "#13233a", v.ink);
}

(async () => {
  fs.mkdirSync(CACHE, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const v of VIEWS) await build(v);
})().catch(e => { console.error(e); process.exit(1); });
