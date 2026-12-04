// The small painter: paste this whole file into the chatgpt.com tab with Claude in Chrome's JavaScript tool (the page's
// CSP blocks loading it any other way), then `await window.__p.run('jobs.<name>.json')`. Jobs and reference pictures are
// files in the Mac art folder (jobs in `_driver/`), put there with device_commit_files; each job is
// { id, prompt, attachSaved: [ids of .png files in the folder] } and is saved as <id>.png. One new chat per job.
// Poll `window.__p.state` ('running' | 'idle' | 'halted') and `window.__p.log` in waits under 40 s. It halts at once if
// ChatGPT says the day's pictures are used up. Simpler than tools/art-worker.js (no shared chats, no retries): use that
// one for a run of hundreds.
const dir = await new Promise((res, rej) => { const r = indexedDB.open('bellfall-art'); r.onerror = () => rej(r.error); r.onsuccess = () => { const g = r.result.transaction('kv').objectStore('kv').get('dir'); g.onsuccess = () => res(g.result); g.onerror = () => rej(g.error); }; });
const perm = await dir.queryPermission({ mode: 'readwrite' });
const P = window.__p = { dir, log: [], q: [], done: [], state: 'idle', seen: new Set() };
const vis = e => e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true }) : e.getClientRects().length > 0;
const ed = () => [...document.querySelectorAll('div.ProseMirror[contenteditable="true"]')].find(vis);
const btn = re => [...document.querySelectorAll('button[aria-label]')].find(b => re.test(b.getAttribute('aria-label')) && vis(b));
const imgs = () => [...document.querySelectorAll('[data-testid="generated-image-gallery"] img')].filter(vis);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = () => /out of images|out of image creations/i.test(([...document.querySelectorAll('main')].at(-1)?.innerText || '').slice(-400));
const until = async (f, ms, what) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; if (out()) throw new Error('OUT OF IMAGES'); await sleep(700); } throw new Error('timed out: ' + what); };
P.one = async job => {
  if (/^\/c\//.test(location.pathname) || imgs().length) { const nb = [...document.querySelectorAll('button,a')].find(b => /^\s*new chat\s*$/i.test(b.innerText || '') && vis(b)); nb.click(); const t = Date.now(); while (Date.now() - t < 30000 && !(!/^\/c\//.test(location.pathname) && ed() && imgs().length === 0)) await sleep(500); await sleep(1200); }
  const files = []; for (const id of job.attachSaved || []) { const f = await (await dir.getFileHandle(id + '.png')).getFile(); files.push(new File([f], id + '.png', { type: 'image/png' })); }
  if (files.length) { let n = ed(); while (n && !n.querySelector('input[type=file]')) n = n.parentElement; const ins = [...(n || document).querySelectorAll('input[type=file]')], input = ins.find(i => i.multiple && !i.accept) || ins.find(i => i.multiple) || ins[0]; const dt = new DataTransfer(); files.forEach(f => dt.items.add(f)); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); const t = Date.now(); while (Date.now() - t < 60000 && [...document.querySelectorAll('button[aria-label^="Remove "]')].filter(vis).length < files.length) await sleep(500); await sleep(2500); }
  const e = ed(); e.focus(); document.execCommand('selectAll', false); document.execCommand('insertText', false, job.prompt); await sleep(900);
  { const t = Date.now(); while (Date.now() - t < 120000) { const s = btn(/^send/i); if (s && !s.disabled) break; await sleep(500); } } btn(/^send/i).click(); await sleep(3000);
  await until(() => { const im = imgs().at(-1); return im && im.complete && im.naturalWidth > 0 && !btn(/^stop/i); }, 420000, 'picture'); await sleep(3500);
  const img = imgs().at(-1), blob = await (await fetch(img.src)).blob(); if (P.seen.has(blob.size)) throw new Error('same picture twice'); P.seen.add(blob.size);
  const w = await (await dir.getFileHandle(job.id + '.png', { create: true })).createWritable(); await w.write(blob); await w.close();
  return job.id.replaceAll('.', '_') + ' ' + Math.round(blob.size / 1024) + 'KB ' + img.naturalWidth + 'x' + img.naturalHeight;
};
P.run = async name => { const drv = await dir.getDirectoryHandle('_driver'); const jobs = JSON.parse(await (await (await drv.getFileHandle(name)).getFile()).text()); P.q.push(...jobs); if (P.state === 'running') return; P.state = 'running'; (async () => { while (P.q.length) { const j = P.q[0]; try { P.log.push(new Date().toTimeString().slice(0, 8) + ' OK ' + await P.one(j)); P.done.push(j.id); } catch (err) { P.log.push('FAIL ' + j.id.replaceAll('.', '_') + ' ' + err.message); P.state = 'halted'; return; } P.q.shift(); } P.state = 'idle'; })(); };
try { const a = new RTCPeerConnection(), b = new RTCPeerConnection(); a.onicecandidate = e => e.candidate && b.addIceCandidate(e.candidate).catch(() => {}); b.onicecandidate = e => e.candidate && a.addIceCandidate(e.candidate).catch(() => {}); P.dc = a.createDataChannel('keep'); const o = await a.createOffer(); await a.setLocalDescription(o); await b.setRemoteDescription(o); const an = await b.createAnswer(); await b.setLocalDescription(an); await a.setRemoteDescription(an); P.rtc = [a, b]; } catch (e) { P.log.push('no data channel'); }
'painter ready, folder permission ' + perm
