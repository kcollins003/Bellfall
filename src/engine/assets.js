// Asset manifest loader. Game code asks for assets by id only; files, sizes and anchors come from assets/manifest.json,
// so swapping a placeholder for final art needs no code change.
export const Assets = {
  byId: {}, img: {}, flash: {}, ready: false,
  async load(onProgress) {
    const m = await (await fetch('assets/manifest.json')).json();
    for (const a of m.assets) this.byId[a.id] = a;
    const list = m.assets.filter(a => a.type !== 'app');
    let done = 0;
    await Promise.all(list.map(a => new Promise(res => {
      const im = new Image();
      im.onload = im.onerror = () => { done++; onProgress && onProgress(done / list.length); res(); };
      im.src = a.file; this.img[a.id] = im;
    })));
    this.ready = true;
  },
  get(id) { return this.byId[id] || null; },
  url(id) { const a = this.byId[id]; return a ? a.file : ''; },
  image(id) { return this.img[id]; },
  /** Resolve a party sprite for a look + gear variant, falling back to the nearest variant that exists. */
  pcSprite(look, weight, wtype) {
    look = (this.byId['port.' + look] || {}).face || look;   // some hero faces share another look's body (the manifest's `face`)
    const tryIds = [`pc.${look}.${weight}.${wtype}`, `pc.${look}.medium.${wtype}`, `pc.${look}.light.${wtype}`, `pc.${look}.${weight}.blade`];
    for (const id of tryIds) if (this.byId[id]) return id;
    return Object.keys(this.byId).find(k => k.startsWith(`pc.${look}.`)) || 'pc.hero_a.light.blade';
  },
  /** How many poses a sprite has. 1 = a single picture, moved about in code; 9 = a painted pose sheet (see POSE in render.js). */
  frames(id) { const a = this.byId[id]; return a ? a.frames || 1 : 1; },
  /** Where one pose sits inside its picture: [sx, sy, sw, sh] in the picture's own pixels (it may be stored at another size than the manifest's). */
  frameRect(id, frame = 0) {
    const a = this.byId[id], im = this.img[id], n = a.frames || 1;
    if (n <= 1) return [0, 0, im.naturalWidth, im.naturalHeight];
    const cols = a.cols || 3, rows = Math.ceil(n / cols), fw = im.naturalWidth / cols, fh = im.naturalHeight / rows, f = Math.max(0, Math.min(n - 1, frame | 0));
    return [(f % cols) * fw, Math.floor(f / cols) * fh, fw, fh];
  },
  /** White silhouette of a sprite (one pose of it), for hit flashes. Built lazily and cached. */
  flashOf(id, frame = 0) {
    const key = id + ':' + frame;
    if (this.flash[key]) return this.flash[key];
    const im = this.img[id], a = this.byId[id];
    if (!im || !im.naturalWidth) return null;
    const c = document.createElement('canvas'); c.width = a.w; c.height = a.h;
    const x = c.getContext('2d'), r = this.frameRect(id, frame);
    x.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, a.w, a.h); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, a.w, a.h);
    return (this.flash[key] = c);
  },
  /** A URL for one pose of a sprite, for the DOM (inventory, character creation). Single pictures just use their file. */
  frameUrl(id, frame = 0) {
    const a = this.byId[id], im = this.img[id];
    if (!a || (a.frames || 1) <= 1 || !im || !im.naturalWidth) return this.url(id);
    const key = id + ':' + frame;
    if (!this.stills) this.stills = {};
    if (this.stills[key]) return this.stills[key];
    const c = document.createElement('canvas'); c.width = a.w; c.height = a.h;
    const r = this.frameRect(id, frame);
    c.getContext('2d').drawImage(im, r[0], r[1], r[2], r[3], 0, 0, a.w, a.h);
    try { return (this.stills[key] = c.toDataURL('image/png')); } catch { return this.url(id); }
  },
};
