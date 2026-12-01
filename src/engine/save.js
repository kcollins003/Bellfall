// Saves live in localStorage (small JSON). Because iOS can evict site storage, every save can be exported to a file
// and imported again.
import { serialize, deserialize } from '../game/state.js';
import { AREAS } from '../data/areas/index.js';
import { CLASSES } from '../data/classes.js';

const KEY = 'bellfall.save.';
export const SLOTS = ['auto', 'slot1', 'slot2', 'slot3'];
export const SLOT_NAMES = { auto: 'Autosave', slot1: 'Slot 1', slot2: 'Slot 2', slot3: 'Slot 3' };

export function writeSave(slot, state) {
  const h = state.chars.hero;
  const meta = { name: h.name, cls: CLASSES[h.classId].name, level: h.level, area: AREAS[state.areaId].name, ts: Date.now(), ticks: state.ticks };
  try { localStorage.setItem(KEY + slot, JSON.stringify({ meta, data: serialize(state) })); return true; }
  catch (e) { console.warn('save failed', e); return false; }
}
export function readMeta(slot) { try { const r = JSON.parse(localStorage.getItem(KEY + slot)); return r ? r.meta : null; } catch { return null; } }
export function readSave(slot) { const r = JSON.parse(localStorage.getItem(KEY + slot)); if (!r) throw new Error('Empty slot'); return deserialize(r.data); }
export function deleteSave(slot) { localStorage.removeItem(KEY + slot); }
export function latestSlot() { let best = null; for (const s of SLOTS) { const m = readMeta(s); if (m && (!best || m.ts > best.ts)) best = { slot: s, ...m }; } return best; }
export function requestPersistence() { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }

export async function exportSave(state) {
  const h = state.chars.hero;
  const name = `bellfall-${h.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'hero'}-L${h.level}.bellfall.json`;
  const text = serialize(state);
  const file = new File([text], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Bellfall save' }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
export function importSave() {
  return new Promise((resolve, reject) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json,text/plain';
    inp.style.cssText = 'position:fixed;left:-999px;top:0;opacity:0';
    document.body.appendChild(inp); // iOS Safari only reports a choice for inputs that are in the page
    const done = () => setTimeout(() => inp.remove(), 0);
    inp.onchange = async () => { try { const f = inp.files[0]; if (!f) return reject(new Error('No file chosen')); resolve(deserialize(await f.text())); } catch (e) { reject(new Error(e instanceof SyntaxError ? 'That file is not a Bellfall save.' : e.message)); } finally { done(); } };
    inp.addEventListener('cancel', () => { done(); reject(new Error('Import cancelled.')); });
    inp.click();
  });
}
