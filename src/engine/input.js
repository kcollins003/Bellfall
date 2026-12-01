// Input abstraction. Touch, mouse, keyboard and gamepad are all translated into the same small set of
// semantic events, so game code never looks at a device:
//   tap{x,y}  inspect{x,y}  pan{dx,dy}  zoom{factor,x,y}  command{name}
// To add a new device, emit these events from here; nothing else changes.
export const KEYMAP = {
  ' ': 'pause', Spacebar: 'pause', p: 'pause', Tab: 'highlight', h: 'highlight', '1': 'select1', '2': 'select2', '3': 'select3', '4': 'select4', '`': 'selectAll', a: 'selectAll',
  q: 'ability1', w: 'ability2', e: 'ability3', r: 'ability4', t: 'ability5', y: 'ability6', j: 'journal', i: 'inventory', c: 'character', m: 'map', Escape: 'cancel', '=': 'zoomIn', '+': 'zoomIn', '-': 'zoomOut', f: 'speed', F5: 'quicksave',
};
// Standard-mapping gamepad buttons -> commands. The left stick pans the camera. (A full virtual cursor is on the roadmap.)
export const PADMAP = { 0: 'confirm', 1: 'cancel', 2: 'highlight', 3: 'selectAll', 4: 'selectPrev', 5: 'selectNext', 9: 'pause', 8: 'map', 12: 'ability1', 13: 'ability3', 14: 'ability4', 15: 'ability2' };

export function createInput(canvas, emit) {
  const pts = new Map();
  let moved = false, startT = 0, sx = 0, sy = 0, lpTimer = null, lpFired = false, pinchD = 0, lastMid = null;
  const xy = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic or already-released pointer */ }
    if (e.isPrimary) reset(); // a first finger means any finger still on record is a lift the browser never reported
    const p = xy(e); pts.set(e.pointerId, p);
    if (pts.size === 1) {
      moved = false; lpFired = false; startT = performance.now(); sx = p.x; sy = p.y;
      if (e.button === 2) { lpFired = true; emit('inspect', p); return; }
      clearTimeout(lpTimer);
      lpTimer = setTimeout(() => { if (!moved && pts.size === 1) { lpFired = true; emit('inspect', { x: sx, y: sy }); } }, 450);
    } else if (pts.size === 2) {
      clearTimeout(lpTimer); moved = true;
      const [a, b] = [...pts.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId), p = xy(e); pts.set(e.pointerId, p);
    if (pts.size === 1) {
      if (!moved && Math.hypot(p.x - sx, p.y - sy) > 10) { moved = true; clearTimeout(lpTimer); }
      if (moved && !lpFired) emit('pan', { dx: p.x - prev.x, dy: p.y - prev.y });
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (pinchD > 0 && d > 0) emit('zoom', { factor: d / pinchD, x: mid.x, y: mid.y });
      if (lastMid) emit('pan', { dx: mid.x - lastMid.x, dy: mid.y - lastMid.y });
      pinchD = d; lastMid = mid;
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    const p = pts.get(e.pointerId); pts.delete(e.pointerId); clearTimeout(lpTimer);
    if (pts.size === 0 && !moved && !lpFired && performance.now() - startT < 450) emit('tap', p);
    if (pts.size < 2) { pinchD = 0; lastMid = null; }
  };
  const reset = () => { pts.clear(); clearTimeout(lpTimer); pinchD = 0; lastMid = null; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', e => { pts.delete(e.pointerId); clearTimeout(lpTimer); moved = true; if (pts.size < 2) { pinchD = 0; lastMid = null; } });
  window.addEventListener('blur', reset); document.addEventListener('visibilitychange', reset);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); emit('zoom', { factor: e.deltaY < 0 ? 1.1 : 1 / 1.1, ...xy(e) }); }, { passive: false });
  window.addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const held = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k];
    if (held) { emit('pan', { dx: held[0] * 48, dy: held[1] * 48 }); e.preventDefault(); return; }
    const cmd = KEYMAP[k];
    if (cmd) { if (e.repeat && cmd !== 'zoomIn' && cmd !== 'zoomOut') return; e.preventDefault(); emit('command', { name: cmd }); }
  });
  // gamepad: polled once per frame by the game loop
  const padPrev = {};
  function pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      pad.buttons.forEach((b, i) => { const was = padPrev[pad.index + ':' + i]; if (b.pressed && !was && PADMAP[i]) emit('command', { name: PADMAP[i], pad: true }); padPrev[pad.index + ':' + i] = b.pressed; });
      const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
      if (Math.abs(ax) > 0.2 || Math.abs(ay) > 0.2) emit('pan', { dx: -ax * 14, dy: -ay * 14 });
      const zy = pad.axes[3] || 0; if (Math.abs(zy) > 0.4) emit('zoom', { factor: 1 - zy * 0.02, x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 });
      break;
    }
  }
  return { pollGamepad };
}
