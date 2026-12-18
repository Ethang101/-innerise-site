// Minimal PMTiles v3 reader for InneRISE adventure maps (same file on iPhone and Android).
// Reads one archive that is already in memory (an ArrayBuffer fetched from the app's own local origin), so it needs no
// HTTP range requests and no network. Supports gzip or no internal compression and leaf directories.
// Format: https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md (BSD-3-Clause reference implementation).
export class PMTilesLite {
  constructor(buf) {
    this.buf = buf; const v = new DataView(buf);
    const magic = new TextDecoder().decode(new Uint8Array(buf, 0, 7));
    if (magic !== 'PMTiles' || v.getUint8(7) !== 3) throw new Error('not_pmtiles_v3');
    const u64 = (o) => Number(v.getBigUint64(o, true));
    this.h = {
      rootOffset: u64(8), rootLength: u64(16), metaOffset: u64(24), metaLength: u64(32), leafOffset: u64(40), leafLength: u64(48),
      dataOffset: u64(56), dataLength: u64(64), internalCompression: v.getUint8(97), tileCompression: v.getUint8(98), tileType: v.getUint8(99),
      minZoom: v.getUint8(100), maxZoom: v.getUint8(101),
      bounds: [v.getInt32(102, true) / 1e7, v.getInt32(106, true) / 1e7, v.getInt32(110, true) / 1e7, v.getInt32(114, true) / 1e7],
      centerZoom: v.getUint8(118), center: [v.getInt32(119, true) / 1e7, v.getInt32(123, true) / 1e7],
    };
    this.dirs = new Map();
  }
  async init() { this.root = await this.dir(this.h.rootOffset, this.h.rootLength); this.meta = JSON.parse(new TextDecoder().decode(await this.inflate(this.h.metaOffset, this.h.metaLength)) || '{}'); return this; }
  async inflate(off, len) {
    const raw = new Uint8Array(this.buf, off, len);
    if (this.h.internalCompression === 1 || this.h.internalCompression === 0) return raw;
    if (this.h.internalCompression !== 2) throw new Error('unsupported_compression');
    const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async dir(off, len) {
    const k = `${off}:${len}`; if (this.dirs.has(k)) return this.dirs.get(k);
    const b = await this.inflate(off, len); let p = 0;
    const rv = () => { let r = 0, m = 1, c; do { c = b[p++]; r += (c & 0x7f) * m; m *= 128; } while (c & 0x80); return r; };
    const n = rv(), e = new Array(n); let last = 0;
    for (let i = 0; i < n; i++) { last += rv(); e[i] = { id: last, run: 0, len: 0, off: 0 }; }
    for (let i = 0; i < n; i++) e[i].run = rv();
    for (let i = 0; i < n; i++) e[i].len = rv();
    for (let i = 0; i < n; i++) { const o = rv(); e[i].off = o === 0 && i > 0 ? e[i - 1].off + e[i - 1].len : o - 1; }
    this.dirs.set(k, e); return e;
  }
  static tileId(z, x, y) {
    let acc = ((1 << z) * (1 << z) - 1) / 3, a = z - 1; const t = [x, y];
    for (let s = 1 << a; s > 0; s >>= 1) {
      const rx = t[0] & s, ry = t[1] & s;
      acc += ((3 * rx) ^ ry) * (1 << a);
      if (ry === 0) { if (rx !== 0) { t[0] = s - 1 - t[0]; t[1] = s - 1 - t[1]; } const q = t[0]; t[0] = t[1]; t[1] = q; }
      a--;
    }
    return acc;
  }
  static find(e, id) {
    let lo = 0, hi = e.length - 1;
    while (lo <= hi) { const m = (lo + hi) >> 1, c = id - e[m].id; if (c > 0) lo = m + 1; else if (c < 0) hi = m - 1; else return e[m]; }
    if (hi >= 0) { if (e[hi].run === 0) return e[hi]; if (id - e[hi].id < e[hi].run) return e[hi]; }
    return null;
  }
  async tile(z, x, y) {
    if (z < this.h.minZoom || z > this.h.maxZoom) return null;
    const id = PMTilesLite.tileId(z, x, y); let d = this.root;
    for (let depth = 0; depth < 4; depth++) {
      const en = PMTilesLite.find(d, id); if (!en) return null;
      if (en.run > 0) return new Uint8Array(this.buf, this.h.dataOffset + en.off, en.len);
      d = await this.dir(this.h.leafOffset + en.off, en.len);
    }
    return null;
  }
}
