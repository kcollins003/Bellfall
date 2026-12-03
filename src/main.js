// Boot: load assets, build the UI, run the loop.
import { Assets } from './engine/assets.js';
import { createRenderer } from './engine/render.js';
import { createInput } from './engine/input.js';
import { createGame } from './game/game.js';
import { createUI } from './ui/ui.js';
import { equip } from './game/state.js';
import { pendingChoices, canEquip } from './rules/rules.js';
import { ITEMS } from './data/items.js';
import { BUILD, VERSION } from './build.js';
import { AREAS } from './data/areas/index.js';
import { createAudio } from './engine/audio.js';

const canvas = document.getElementById('view'), root = document.getElementById('ui'), loading = document.getElementById('loading');
const renderer = createRenderer(canvas);
let game = null;
const ui = createUI(root, renderer, () => game);
game = createGame(ui);

// A phone has no console, so the last few errors are kept where the player can copy them (Menu > System > Report a problem).
const problems = [];
try { problems.push(...JSON.parse(localStorage.getItem('bellfall.problems') || '[]')); } catch (e) { /* unreadable: start clean */ }
function noteProblem(msg) {
  msg = String(msg).slice(0, 300);
  const first = !problems.some(p => p.msg === msg && Date.now() - p.t < 60000);
  problems.push({ t: Date.now(), build: BUILD, msg }); while (problems.length > 12) problems.shift();
  try { localStorage.setItem('bellfall.problems', JSON.stringify(problems)); } catch (e) { /* storage full or blocked */ }
  if (first && ui.hud) ui.toast('Something went wrong. Menu › System › Report a problem.', 'bad');
}
// Safari's stack has no message line and Chrome's starts with it, so build the line from both.
const where = e => { if (!e || typeof e !== 'object') return String(e); const head = `${e.name || 'Error'}: ${e.message}`; const frames = String(e.stack || '').split('\n').map(l => l.trim().replace(/https?:\/\/[^/]+\//g, '').replace(/^at /, '')).filter(l => l && !l.includes(e.message)).slice(0, 3); return [head, ...frames].join(' < '); };
window.addEventListener('error', e => noteProblem(e.error ? where(e.error) : `${e.message} @ ${String(e.filename || '').split('/').slice(-2).join('/')}:${e.lineno}`));
window.addEventListener('unhandledrejection', e => noteProblem('Promise: ' + where(e.reason)));
ui.problemReport = () => {
  const g = game, s = g.state, lines = [`Bellfall ${VERSION} build ${BUILD}`, navigator.userAgent,
    `screen ${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio || 1}x · installed: ${window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true ? 'yes' : 'no'}`];
  if (s && g.rt) {
    const h = g.rt.world.byId.hero;
    lines.push(`area ${s.areaId} at ${h ? Math.floor(h.x / 32) + ',' + Math.floor(h.y / 32) : '?'} · level ${s.chars.hero.level} ${s.chars.hero.classId} · party ${s.party.join(',')} · ${s.settings.difficulty}`,
      `in a fight: ${g.rt.world.inCombat ? 'yes' : 'no'} · paused: ${g.paused ? 'yes' : 'no'} · windows open: ${g.blocked} · talking: ${g.dialogueOpen ? 'yes' : 'no'}`,
      'quests: ' + Object.entries(s.quests).map(([id, q]) => `${id}:${q.done ? 'done' + (q.outcome ? '(' + q.outcome + ')' : '') : q.stage}`).join(' '),
      'flags: ' + Object.keys(s.flags).filter(k => s.flags[k]).join(' '));
  }
  lines.push(problems.length ? 'problems:' : 'problems: none recorded', ...problems.map(p => `  ${new Date(p.t).toISOString().slice(0, 19)} [${p.build || '?'}] ${p.msg}`));
  return lines.join('\n');
};
ui.build = { BUILD, VERSION };
// Sound: synthesized, starts on the first touch. Every button gets a click without each screen having to ask.
const audio = createAudio(); game.audio = audio; ui.audio = audio;
game.isPainted = def => def.chunks.every(c => (Assets.get(c.asset) || {}).status === 'final');   // smoke and window light are placed on the finished painting, not the placeholder
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) audio.play('tap'); }, true);

async function boot() {
  renderer.resize();
  try { await Assets.load(p => { loading.querySelector('i').style.width = Math.round(p * 100) + '%'; }); }
  catch (e) { loading.querySelector('span').textContent = 'Could not load the game files. Check your connection and reload.'; throw e; }
  ui.init();
  const input = createInput(canvas, (type, e) => game.onInput(type, e));
  const fit = () => { renderer.resize(); if (game.rt) game.zoomBy(1, 0, 0); };
  window.addEventListener('resize', fit); window.addEventListener('orientationchange', () => setTimeout(fit, 250));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  window.addEventListener('pageshow', fit); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(fit, 100); });
  const small = Math.min(window.innerWidth, window.innerHeight) < 520;
  game.cam.zoom = small ? 0.8 : 1.15;
  loading.remove();
  ui.toTitle();
  let last = performance.now(), bad = 0;
  function loop(now) {
    const dt = now - last; last = now;
    try {
      input.pollGamepad();
      if (game.rt) { const alpha = game.frame(dt); renderer.draw(game, Math.min(1, alpha), now); ui.hud.update(); }
      bad = 0;
    } catch (e) { // one bad frame must never freeze the game for good
      noteProblem(where(e));
      if (++bad === 30 && game.rt) game.paused = true; // failing every frame: stop the clock so the menus still work
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.rt) { game.autosave(); if (game.rt.world.inCombat) game.togglePause(true); } });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    // Updates: the worker precaches a new build in the background, then takes over. An installed iPhone app is rarely
    // closed, so also look for a new build whenever the app comes back to the front, and switch over on the title screen.
    let had = !!navigator.serviceWorker.controller, reg = null, checked = Date.now();
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!had) { had = true; return; }
      if (document.querySelector('#title:not(.hidden) .tbox') && !game.blocked) location.reload(); // sitting on the title screen: switch now
      else { ui.updateReady = true; if (game.rt) ui.toast('A new version of Bellfall is ready. It loads when you next reach the title screen.'); }
    });
    document.addEventListener('visibilitychange', () => { if (reg && !document.hidden && Date.now() - checked > 5 * 60000) { checked = Date.now(); reg.update().catch(() => {}); } });
  }
  // Debug / automation hook (used by tools/playthrough.mjs). Harmless in normal play.
  window.__bellfall = { game, ui, Assets, renderer, hasArea: id => !!AREAS[id], api: { equip, pendingChoices, canEquip, ITEMS } };
}
boot();
