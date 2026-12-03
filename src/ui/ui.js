// Wires the UI pieces together and exposes the small interface the game controller talks to.
import { Assets } from '../engine/assets.js';
import { createHud } from './hud.js';
import { createPanels } from './panels.js';
import { createScreens } from './screens.js';

export function createUI(root, renderer, getGame) {
  const ui = { renderer };
  const g = new Proxy({}, { get: (_, k) => getGame()[k], set: (_, k, v) => { getGame()[k] = v; return true; } });
  ui.viewSize = () => renderer.size();
  ui.init = () => {
    // The interface's painted materials reach the stylesheet by asset id, as variables; a material that is not painted yet leaves the flat colours in charge.
    for (const k of ['oak', 'vellum', 'frame']) { const a = Assets.get('ui.' + k); if (a && a.status === 'final') { document.documentElement.style.setProperty('--tex-' + k, `url("${new URL(Assets.url('ui.' + k), document.baseURI).href}")`); document.documentElement.classList.add('has-' + k); } }
    ui.hud = createHud(root, g, ui);
    ui.panels = createPanels(root, g, ui);
    ui.screens = createScreens(root, g, ui);
    Object.assign(ui, {
      toast: (t, c) => ui.hud.toast(t, c), hudDirty: () => ui.hud.dirty(), onLog: () => ui.hud.logDirty(),
      inspect: p => ui.hud.showInspect(p), openPanel: (tab, who) => ui.panels.open(tab, who),
      openDialogue: id => ui.screens.openDialogue(id), openLoot: (c, f) => ui.screens.openLoot(c, f), openShop: id => ui.screens.openShop(id),
      openLevelUp: (id, after) => ui.screens.openLevelUp(id, after), openWorldMap: p => ui.screens.openWorldMap(p), showSlides: (k, f) => ui.screens.showSlides(k, f), openParty: () => ui.screens.openParty(),
      dismiss: () => ui.screens.dismiss() || ui.panels.close(), showReport: () => ui.screens.showReport(), showDefeat: () => ui.screens.showDefeat(), showInstall: () => ui.screens.showInstall(), confirm: (t, y, a, b) => ui.screens.confirm(t, y, a, b), toTitle: () => ui.screens.toTitle(),
      showGuide: (k, f) => ui.screens.showGuide(k, f), teach: (k, f) => ui.screens.teach(k, f),
    });
  };
  return ui;
}
