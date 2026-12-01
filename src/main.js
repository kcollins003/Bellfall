// Boot: load assets, build the UI, run the loop.
import { Assets } from './engine/assets.js';
import { createRenderer } from './engine/render.js';
import { createInput } from './engine/input.js';
import { createGame } from './game/game.js';
import { createUI } from './ui/ui.js';
import { equip } from './game/state.js';
import { pendingChoices, canEquip } from './rules/rules.js';
import { ITEMS } from './data/items.js';

const canvas = document.getElementById('view'), root = document.getElementById('ui'), loading = document.getElementById('loading');
const renderer = createRenderer(canvas);
let game = null;
const ui = createUI(root, renderer, () => game);
game = createGame(ui);

async function boot() {
  renderer.resize();
  try { await Assets.load(p => { loading.querySelector('i').style.width = Math.round(p * 100) + '%'; }); }
  catch (e) { loading.querySelector('span').textContent = 'Could not load the game files. Check your connection and reload.'; throw e; }
  ui.init();
  const input = createInput(canvas, (type, e) => game.onInput(type, e));
  const fit = () => { renderer.resize(); if (game.rt) game.zoomBy(1, 0, 0); };
  window.addEventListener('resize', fit); window.addEventListener('orientationchange', () => setTimeout(fit, 250));
  const small = Math.min(window.innerWidth, window.innerHeight) < 520;
  game.cam.zoom = small ? 0.8 : 1.15;
  loading.remove();
  ui.toTitle();
  let last = performance.now();
  function loop(now) {
    const dt = now - last; last = now;
    input.pollGamepad();
    if (game.rt) { const alpha = game.frame(dt); renderer.draw(game, Math.min(1, alpha), now); ui.hud.update(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.rt) { game.autosave(); if (game.rt.world.inCombat) game.togglePause(true); } });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    let had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) ui.toast('Bellfall was updated. Close and reopen to use the new version.'); had = true; });
  }
  // Debug / automation hook (used by tools/playthrough.mjs). Harmless in normal play.
  window.__bellfall = { game, ui, Assets, api: { equip, pendingChoices, canEquip, ITEMS } };
}
boot();
