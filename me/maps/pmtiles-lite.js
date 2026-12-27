// Minimal PMTiles v3 reader for InneRISE adventure maps (same file on iPhone and Android).
// Reads one archive from the app's own local origin, never the network. PMTilesLite.open(url) reads only what the map
// needs: the first 16 KB (header and root directory), then each leaf directory and tile by HTTP Range request, so a big
// pack is never held in the page's memory whole (Route 66 v10, Dec 27: 1.6 GB of close-up files). When the app's side
// does not answer a Range request with 206, or a range read fails, the whole file is read once instead, exactly as before.
// new PMTilesLite(arrayBuffer) still reads an archive already in memory. Supports gzip or no internal compression and
// leaf directories.
// Format: https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md (BSD-3-Clause reference implementation).
const HEAD = 16384;               // the spec keeps the header and root directory within the first 16 KB
const KEPT_BYTES = 8 * 1024 * 1024;   // the last tiles read by range, shared by all open files (repeat reads skip the app)
const kept = new Map(); let keptBytes = 0, nextFile = 0;
export class PMTilesLite {
  // buf: the whole archive, or (with read) its first bytes; read(offset, length) -> Promise<Uint8Array> reads the rest.
  constructor(buf, read = null) {
    this.buf = read ? null : buf; this.head = buf; this.read = read; this.uid = nextFile++;
    const v = new DataView(buf);
    if (buf.byteLength < 127) throw new Error('not_pmtiles_v3');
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
  // Opens url by range (206) when the app's side supports it, else reads the whole file (200). Throws when it is not there.
  static async open(url, get = (u, o) => fetch(u, o)) {
    let r = null; try { r = await get(url, { headers: { Range: `bytes=0-${HEAD - 1}` } }); } catch { r = null; }
    if (r && r.status === 206) {
      const head = await r.arrayBuffer();
      const read = async (off, len) => {
        const q = await get(url, { headers: { Range: `bytes=${off}-${off + len - 1}` } });
        if (q.status !== 206) throw new Error('range_refused');
        const b = new Uint8Array(await q.arrayBuffer()); if (b.byteLength !== len) throw new Error('range_short'); return b;
      };
      const f = new PMTilesLite(head, read); f.whole = async () => { const w = await get(url); if (!w.ok) throw new Error('whole_unavailable'); return w.arrayBuffer(); };
      return f.init();
    }
    if (!r || !r.ok) { r = await get(url); if (!r.ok) throw new Error('pack_file_missing'); }   // 200: the whole file, as before
    return new PMTilesLite(await r.arrayBuffer()).init();
  }
  get ranged() { return !this.buf; }
  async init() { this.root = await this.dir(this.h.rootOffset, this.h.rootLength); this.meta = JSON.parse(new TextDecoder().decode(await this.inflate(this.h.metaOffset, this.h.metaLength)) || '{}'); return this; }
  // The archive's bytes off..off+len: from memory, the first 16 KB, or one range read (on a failed read: the whole file, once).
  async bytes(off, len) {
    if (this.buf) return new Uint8Array(this.buf, off, len);
    if (off + len <= this.head.byteLength) return new Uint8Array(this.head, off, len);
    try { return await this.read(off, len); } catch (e) {
      if (!this.whole) throw e;
      this.reading ??= this.whole().then((b) => { this.buf = b; }, (e2) => { this.reading = null; throw e2; });
      await this.reading; return new Uint8Array(this.buf, off, len);
    }
  }
  async inflate(off, len) {
    const raw = await this.bytes(off, len);
    if (this.h.internalCompression === 1 || this.h.internalCompression === 0) return raw;
    if (this.h.internalCompression !== 2) throw new Error('unsupported_compression');
    const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  dir(off, len) {
    const k = `${off}:${len}`; if (this.dirs.has(k)) return this.dirs.get(k);
    const p = this.inflate(off, len).then((b) => {
      let q = 0;
      const rv = () => { let r = 0, m = 1, c; do { c = b[q++]; r += (c & 0x7f) * m; m *= 128; } while (c & 0x80); return r; };
      const n = rv(), e = new Array(n); let last = 0;
      for (let i = 0; i < n; i++) { last += rv(); e[i] = { id: last, run: 0, len: 0, off: 0 }; }
      for (let i = 0; i < n; i++) e[i].run = rv();
      for (let i = 0; i < n; i++) e[i].len = rv();
      for (let i = 0; i < n; i++) { const o = rv(); e[i].off = o === 0 && i > 0 ? e[i - 1].off + e[i - 1].len : o - 1; }
      return e;
    });
    this.dirs.set(k, p); p.catch(() => this.dirs.delete(k));   // a failed read is tried again next time
    return p;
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
    const id = PMTilesLite.tileId(z, x, y); let d = await this.root;
    for (let depth = 0; depth < 4; depth++) {
      const en = PMTilesLite.find(d, id); if (!en) return null;
      if (en.run > 0) return this.data(this.h.dataOffset + en.off, en.len);
      d = await this.dir(this.h.leafOffset + en.off, en.len);
    }
    return null;
  }
  // One tile's bytes; read by range, the last few are kept (several tiles share one, and a tile is often asked for twice).
  async data(off, len) {
    if (this.buf) return new Uint8Array(this.buf, off, len);
    const k = `${this.uid}:${off}`, had = kept.get(k);
    if (had) { kept.delete(k); kept.set(k, had); return had.p; }
    const e = { p: this.bytes(off, len), len }; kept.set(k, e); keptBytes += len;
    e.p.catch(() => { if (kept.get(k) === e) { kept.delete(k); keptBytes -= len; } });
    for (const [k2, e2] of kept) { if (keptBytes <= KEPT_BYTES || k2 === k) break; kept.delete(k2); keptBytes -= e2.len; }
    return e.p;
  }
}
