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
    const tryIds = [`pc.${look}.${weight}.${wtype}`, `pc.${look}.medium.${wtype}`, `pc.${look}.light.${wtype}`, `pc.${look}.${weight}.blade`];
    for (const id of tryIds) if (this.byId[id]) return id;
    return Object.keys(this.byId).find(k => k.startsWith(`pc.${look}.`)) || 'pc.hero_a.light.blade';
  },
  /** White silhouette of a sprite, for hit flashes. Built lazily and cached. */
  flashOf(id) {
    if (this.flash[id]) return this.flash[id];
    const im = this.img[id], a = this.byId[id];
    if (!im || !im.naturalWidth) return null;
    const c = document.createElement('canvas'); c.width = a.w; c.height = a.h;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0, a.w, a.h); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, a.w, a.h);
    return (this.flash[id] = c);
  },
};
