// Input abstraction. Touch, mouse, keyboard and gamepad are all translated into the same small set of
// semantic events, so game code never looks at a device:
//   tap{x,y}  inspect{x,y}  pan{dx,dy}  zoom{factor,x,y}  command{name}
// To add a new device, emit these events from here; nothing else changes.
export const KEYMAP = {
  ' ': 'pause', Spacebar: 'pause', p: 'pause', Tab: 'highlight', h: 'highlight', '1': 'select1', '2': 'select2', '3': 'select3', '4': 'select4', '`': 'selectAll', a: 'selectAll',
  q: 'ability1', w: 'ability2', e: 'ability3', r: 'ability4', t: 'ability5', y: 'ability6', j: 'journal', i: 'inventory', c: 'character', m: 'map', Escape: 'cancel', '=': 'zoomIn', '+': 'zoomIn', '-': 'zoomOut', f: 'speed', F5: 'quicksave',
};
// A controller drives a cursor: the left stick moves it, A presses whatever is under it (the ground, a person, a button, a
// line of dialogue), X looks at it (a long press), B backs out. The right stick moves the view (or scrolls a list), the
// triggers zoom. In a menu or a conversation the D-pad jumps the cursor from button to button; in the world it fires the
// first four abilities. The game is still built for a finger: the cursor only appears once a controller is touched and
// goes away at the next tap, and every target it presses is the same finger-sized one.
export const PADMAP = { 1: 'cancel', 3: 'selectAll', 4: 'selectPrev', 5: 'selectNext', 9: 'pause', 8: 'map', 10: 'highlight', 11: 'centre' };
const PAD_DPAD = { 12: [0, -1, 'ability1'], 13: [0, 1, 'ability3'], 14: [-1, 0, 'ability4'], 15: [1, 0, 'ability2'] };
const PAD_LAYERS = ['#modal:not(.hidden)', '#dlg:not(.hidden)', '#panel:not(.hidden)', '#title:not(.hidden) .create', '#title:not(.hidden)'];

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
  const padPrev = {}, cur = { x: 0, y: 0, on: false, el: null, t: 0, placed: false };
  const shown = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight; };
  const layer = () => { for (const sel of PAD_LAYERS) { const el = document.querySelector(sel); if (el && shown(el)) return el; } return null; };
  function showCursor(on) {
    if (on && !cur.el) { cur.el = document.createElement('div'); cur.el.id = 'padcursor'; document.body.append(cur.el); }
    if (on && !cur.placed) { cur.placed = true; cur.x = window.innerWidth / 2; cur.y = window.innerHeight / 2; }
    cur.on = on; if (cur.el) { cur.el.style.display = on ? 'block' : 'none'; cur.el.style.transform = `translate(${cur.x}px, ${cur.y}px)`; }
    document.documentElement.classList.toggle('pad', on);
  }
  window.addEventListener('pointerdown', e => { if (e.isTrusted && cur.on) showCursor(false); }, true);   // a finger or a mouse takes over at once
  /** Jump the cursor to the nearest button in a direction (menus, dialogue, panels). */
  function hop(root, dx, dy) {
    const els = [...root.querySelectorAll('button:not(:disabled), input, label.tog')].filter(shown);
    if (!els.length) return;
    let best = null, bs = Infinity;
    const under = document.elementFromPoint(cur.x, cur.y), on = under && els.find(e => e === under || e.contains(under));
    for (const e of els) {
      if (e === on) continue;
      const r = e.getBoundingClientRect(), ex = r.left + r.width / 2, ey = r.top + r.height / 2, along = (ex - cur.x) * dx + (ey - cur.y) * dy, across = Math.abs((ex - cur.x) * dy) + Math.abs((ey - cur.y) * dx);
      if (on ? along < 6 : false) continue;
      const sc = (on ? along : Math.hypot(ex - cur.x, ey - cur.y)) + across * 2.2;
      if (sc < bs) { bs = sc; best = e; }
    }
    if (!best) return;
    best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = best.getBoundingClientRect(); cur.x = r.left + Math.min(r.width / 2, 120); cur.y = r.top + r.height / 2;
  }
  function press() {
    const el = document.elementFromPoint(cur.x, cur.y);
    if (!el || el === canvas) { emit('tap', { x: cur.x, y: cur.y }); return; }
    const t = el.closest('button, input, label, a') || el;
    if (t.tagName === 'INPUT' && /text|search/.test(t.type)) t.focus(); else t.click();
  }
  const curve = v => { const a = Math.abs(v); return a < 0.18 ? 0 : Math.sign(v) * ((a - 0.18) / 0.82) ** 1.6; };
  function pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [], now = performance.now(), dt = Math.min(50, now - (cur.t || now)); cur.t = now;
    for (const pad of pads) {
      if (!pad) continue;
      const root = layer(), down = i => { const b = pad.buttons[i], k = pad.index + ':' + i, was = padPrev[k], is = !!(b && b.pressed); padPrev[k] = is; return is && !was; };
      const ax = curve(pad.axes[0] || 0), ay = curve(pad.axes[1] || 0), rx = curve(pad.axes[2] || 0), ry = curve(pad.axes[3] || 0);
      const any = ax || ay || rx || ry || pad.buttons.some(b => b && b.pressed);
      const wake = any && !cur.on; if (wake) showCursor(true);   // the first touch of the controller only brings the cursor up
      if (!cur.on || wake) { for (let i = 0; i < pad.buttons.length; i++) padPrev[pad.index + ':' + i] = !!(pad.buttons[i] && pad.buttons[i].pressed); break; }
      if (ax || ay) {
        const W = window.innerWidth, H = window.innerHeight, sp = 0.62 * dt, nx = cur.x + ax * sp, ny = cur.y + ay * sp, m = 26;
        if (!root) { const ox = nx < m ? nx - m : nx > W - m ? nx - (W - m) : 0, oy = ny < m ? ny - m : ny > H - m ? ny - (H - m) : 0; if (ox || oy) emit('pan', { dx: -ox, dy: -oy }); }   // push the edge and the view follows
        cur.x = Math.max(m > 8 ? 8 : m, Math.min(W - 8, nx)); cur.y = Math.max(8, Math.min(H - 8, ny));
      }
      if (rx || ry) {
        if (root) { let sc = document.elementFromPoint(cur.x, cur.y); while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement; if (sc && sc !== document.body) sc.scrollTop += ry * 0.9 * dt; }
        else emit('pan', { dx: -rx * 0.8 * dt, dy: -ry * 0.8 * dt });
      }
      const lt = pad.buttons[6] && pad.buttons[6].value || 0, rt = pad.buttons[7] && pad.buttons[7].value || 0;
      if (!root && (lt > 0.15 || rt > 0.15)) emit('zoom', { factor: 1 + (rt - lt) * 0.0012 * dt, x: cur.x, y: cur.y });
      if (down(0)) press();
      if (down(2) && !root) emit('inspect', { x: cur.x, y: cur.y });
      for (const [i, [dx, dy, cmd]] of Object.entries(PAD_DPAD)) if (down(+i)) { if (root) hop(root, dx, dy); else emit('command', { name: cmd, pad: true }); }
      for (const [i, cmd] of Object.entries(PADMAP)) if (down(+i)) emit('command', { name: cmd, pad: true });
      cur.el.style.transform = `translate(${cur.x}px, ${cur.y}px)`;
      cur.el.classList.toggle('menu', !!root);
      break;
    }
  }
  return { pollGamepad };
}
