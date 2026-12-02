// In-page worker for the art pass. Paste it into a signed-in chatgpt.com tab (Claude in Chrome's javascript tool does
// this). It keeps a queue of {id, prompt, chat?, attach?, attachSaved?} jobs, asks ChatGPT for one image at a time and
// writes each original PNG into a folder the user picked once with the File System Access API (window.__bf.dir).
// It is a state machine advanced by tick(): a timer calls it, and so can the driver, so it keeps working when Chrome
// throttles timers in a hidden tab. Nothing here talks to any server except through ChatGPT's own page.
(() => {
  const B = window.__bf = window.__bf || {};
  B.q = B.q || []; B.done = B.done || []; B.fail = B.fail || []; B.log = B.log || []; B.chats = B.chats || {};
  B.st = B.st || 'idle'; B.t = B.t || 0; B.paused = !!B.paused; B.why = B.why || ''; B.noimg = B.noimg || 0;   // pasting a newer copy mid-job keeps the job
  B.cfg = Object.assign({ minAge: 45000, quietMs: 75000, pendingMs: 240000 }, B.cfg);
  const now = () => Date.now();
  const safe = s => String(s).replaceAll('.', '_');                         // dotted names trip the driver's output filter
  // Page lookups live on B.fn so a changed ChatGPT layout can be patched from the driver without reloading the worker.
  // Visibility matters: ChatGPT keeps the previous conversation in the DOM, hidden, and offsetParent is null inside
  // position:fixed parents (the home-page composer), so ask the browser.
  const vis = e => e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true }) : e.getClientRects().length > 0;
  const F = B.fn = {
    ed: () => [...document.querySelectorAll('div.ProseMirror[contenteditable="true"]')].find(vis),
    btn: re => [...document.querySelectorAll('button[aria-label]')].find(b => re.test(b.getAttribute('aria-label')) && vis(b)),
    imgs: () => [...document.querySelectorAll('[data-testid="generated-image-gallery"] img')].filter(vis),
    busy: () => !!F.btn(/^stop/i),
    attached: () => [...document.querySelectorAll('button[aria-label^="Remove "]')].filter(vis).length - F.failedUploads().length,   // "Remove <file name>" on each composer attachment that did upload
    // An upload that failed (the network dropped for a moment) leaves a chip saying so, and Send stays off until it is gone.
    failedUploads: () => [...document.querySelectorAll('button[aria-label^="Remove "]')].filter(vis).filter(b => { let p = b; for (let i = 0; i < 6 && p.parentElement; i++) { p = p.parentElement; if (p.querySelectorAll('button[aria-label^="Remove "]').length > 1) return false; if (/upload failed/i.test(p.innerText || '')) return true; } return false; }),
    newChat: () => [...document.querySelectorAll('button,a')].find(b => /^\s*new chat\s*$/i.test(b.innerText || '') && vis(b)),
    pending: () => /\b\d{1,3}%|setting the scene|sketching it out|polishing details|creating image|getting started|adding details|finishing touches/i.test(F.mainText().slice(-260)),   // a picture is on its way
    mainText: () => ([...document.querySelectorAll('main')].filter(vis).at(-1)?.innerText || '').replace(/\s+/g, ' '),   // the open conversation, not a hidden earlier one
  };
  const ed = () => F.ed(), btn = re => F.btn(re), imgs = () => F.imgs(), busy = () => F.busy(), attached = () => F.attached();
  const persist = () => { try { for (const k of ['log', 'done', 'chats', 'fail']) localStorage.setItem('__bf_' + k, JSON.stringify(k === 'log' ? B.log.slice(-600) : B[k])); } catch (e) { /* storage full: the in-memory copy is enough */ } };
  const L = s => { B.log.push(new Date().toTimeString().slice(0, 8) + ' ' + s); persist(); };
  const halt = why => { L('HALT ' + why); B.paused = true; B.why = why; };

  B.save = async (id, index = -1) => {
    const img = imgs().at(index); if (!img) throw new Error('no image');
    const blob = await (await fetch(img.src)).blob();
    if (!B.seen) B.seen = new Set(); if (B.seen.has(blob.size)) throw new Error('same picture as one already saved'); // a re-mounted old picture gets a new blob address but not new bytes
    const ext = ({ 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' })[blob.type] || 'png';
    const fh = await B.dir.getFileHandle(`${id}.${ext}`, { create: true });
    const w = await fh.createWritable(); await w.write(blob); await w.close(); B.seen.add(blob.size);
    return `${safe(id)} ${ext} ${Math.round(blob.size / 1024)}KB ${img.naturalWidth}x${img.naturalHeight}`;
  };
  // Reference images: a URL is loaded through an <img> (the page's CSP blocks fetch to other hosts but not images),
  // a saved id is read back from the art folder.
  const fromUrl = url => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); c.toBlob(b => b ? res(new File([b], url.split('/').pop(), { type: 'image/png' })) : rej(new Error('toBlob failed')), 'image/png'); }; i.onerror = () => rej(new Error('could not load ' + safe(url.split('/').pop()))); i.src = url; });
  const fromFolder = async id => { const f = await (await B.dir.getFileHandle(id + '.png')).getFile(); return new File([f], id + '.png', { type: 'image/png' }); };
  B.attach = async job => {
    const files = []; for (const u of job.attach || []) files.push(await fromUrl(u)); for (const id of job.attachSaved || []) files.push(await fromFolder(id));
    let n = ed(); while (n && !n.querySelector('input[type=file]')) n = n.parentElement;
    const inputs = [...(n || document).querySelectorAll('input[type=file]')], input = inputs.find(i => i.multiple && !i.accept) || inputs.find(i => i.multiple) || inputs[0];
    if (!input) throw new Error('no file input');
    const dt = new DataTransfer(); for (const f of files) dt.items.add(f);
    input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }));
    return files.length;
  };

  B.tick = () => {
    if (B.paused) return 'paused';
    const job = B.q[0], age = now() - B.t;
    switch (B.st) {
      case 'idle': {
        if (!job) return 'empty';
        B.lastSrc = null; B.jobT = now();
        const path = job.chat && B.chats[job.chat];
        if (path && location.pathname === path) { B.st = 'attach'; B.t = now(); break; }
        if (path) { const a = document.querySelector(`a[href="${path}"]`); if (a) { a.click(); B.st = 'nav'; B.t = now(); break; } L('WARN no link for chat ' + job.chat + ', starting a new one'); }
        if (!/^\/c\//.test(location.pathname) && imgs().length === 0 && ed()) { B.st = 'attach'; B.t = now(); break; } // already on a fresh chat
        const nb = F.newChat();
        if (!nb) { halt('no New chat button'); break; }
        nb.click(); B.st = 'newchat'; B.t = now(); break;
      }
      case 'nav': if (location.pathname === B.chats[job.chat] && ed() && age > 2500) { B.st = 'attach'; B.t = now(); } else if (age > 30000) halt('could not open chat ' + job.chat); break;
      case 'newchat': if (imgs().length === 0 && ed() && !/^\/c\//.test(location.pathname) && age > 1200) { B.st = 'attach'; B.t = now(); } else if (age > 30000) halt('new chat did not open'); break;
      case 'attach': {
        const want = (job.attach || []).length + (job.attachSaved || []).length;
        if (!want) { B.st = 'type'; B.t = now(); break; }
        if (!ed() || busy()) { if (age > 60000) halt('composer not ready'); break; }
        if (attached() >= want) { B.st = 'attached'; B.t = now(); break; }   // already there (a retry after one of two uploads failed)
        B.st = 'attaching'; B.t = now();
        B.attach(job).then(() => { B.st = 'attached'; B.t = now(); }).catch(e => { B.st = 'idle'; halt('attach failed for ' + safe(job.id) + ': ' + e.message); });
        break;
      }
      case 'attaching': if (age > 60000) halt('attach stuck for ' + safe(job.id)); break;
      case 'attached': {
        const want = (job.attach || []).length + (job.attachSaved || []).length;
        const lost = F.failedUploads();
        if (lost.length && age > 1500) {                                    // take the failed chip away and attach again, a few times at most
          lost.forEach(b => b.click()); job._reup = (job._reup || 0) + 1;
          if (job._reup > 3) halt('uploads keep failing for ' + safe(job.id)); else { L('REUPLOAD ' + safe(job.id)); B.st = 'attach'; B.t = now(); }
          break;
        }
        if (attached() >= want && age > 2500) { B.st = 'type'; B.t = now(); } else if (age > 60000) halt('attachments did not appear for ' + safe(job.id) + ' (' + attached() + '/' + want + ')');
        break;
      }
      case 'type': {
        const e = ed(); if (!e || busy()) { if (age > 60000) halt('composer not ready'); break; }
        e.focus(); document.execCommand('selectAll', false); document.execCommand('insertText', false, job.prompt);
        B.before = imgs().length; B.beforeSrc = imgs().at(-1)?.src || ''; B.st = 'send'; B.t = now(); break;
      }
      case 'send': {
        if (age < 800) break;
        const s = btn(/^send/i);
        if (s && !s.disabled) { s.click(); B.st = 'wait'; B.t = now(); B.quietT = 0; }
        else if (age > 6000 && F.failedUploads().length && (job._reup || 0) < 3) { F.failedUploads().forEach(b => b.click()); job._reup = (job._reup || 0) + 1; L('REUPLOAD ' + safe(job.id)); B.st = 'attach'; B.t = now(); }   // an upload failed after the prompt was typed
        else if (age > 120000) halt('send button not available for ' + safe(job.id));
        break;
      }
      case 'wait': {
        if (busy()) { B.quietT = 0; break; }
        if (!B.quietT) B.quietT = now();
        const im = imgs();
        // A long conversation drops its older pictures from the page, so counting them misses new ones: a new picture
        // is also "the last one on the page is not the one that was last when the prompt went in".
        if (im.length > B.before || (im.length && im.at(-1).src !== B.beforeSrc)) {
          const last = im.at(-1);
          if (last.complete && last.naturalWidth > 0) {
            if (B.lastSrc !== last.src) { B.lastSrc = last.src; B.srcT = now(); }
            else if (now() - B.srcT > 3000) {
              B.st = 'saving'; B.t = now();
              B.save(job.id).then(r => {
                L('OK ' + r + ' in ' + Math.round((now() - B.jobT) / 1000) + 's'); B.done.push(job.id); B.noimg = 0;
                if (job.chat && !B.chats[job.chat] && /^\/c\//.test(location.pathname)) B.chats[job.chat] = location.pathname;
                B.q.shift(); B.st = 'idle'; B.t = now(); persist();
              }).catch(e => {
                if (/same picture/.test(e.message)) { L('DUP ' + safe(job.id) + ': an old picture came back under a new address, still waiting'); B.beforeSrc = last.src; B.lastSrc = null; B.st = 'wait'; B.quietT = now(); return; }
                B.st = 'idle'; halt('save failed for ' + safe(job.id) + ': ' + e.message);
              });
            }
          }
          break;
        }
        // ChatGPT often ends its turn and delivers the picture a minute later, so a finished reply with no picture is
        // not a failure yet. Give up only after a long quiet spell (B.cfg can be changed from the driver).
        if (age > B.cfg.minAge && now() - B.quietT > (F.pending() ? B.cfg.pendingMs : B.cfg.quietMs)) {
          const txt = safe(F.mainText().slice(-300));
          if (!job._retried) { job._retried = true; L('RETRY ' + safe(job.id) + ' :: ' + txt); B.st = 'attach'; B.t = now(); B.quietT = 0; break; }
          L('NOIMG ' + safe(job.id) + ' :: ' + txt); B.fail.push(job.id); B.q.shift(); B.noimg++; B.st = 'idle'; B.t = now();
          if (B.noimg >= 2) halt('two jobs in a row produced no image');
        }
        break;
      }
      case 'saving': if (age > 90000) halt('save stuck'); break;
    }
    return B.st;
  };
  // Plain words, no key=value pairs: the driver's output filter mistakes those for query strings.
  B.status = () => `${B.paused ? 'PAUSED [' + B.why + '] ' : ''}state ${B.st}, current ${B.q[0] ? safe(B.q[0].id) : 'none'}, queued ${B.q.length}, done ${B.done.length}, failed ${B.fail.length}, busy ${busy()} ## ` + B.log.slice(-2).join(' ## ');
  B.add = jobs => { B.q.push(...jobs); return B.q.length; };
  B.resume = () => { B.paused = false; B.why = ''; B.noimg = 0; B.st = 'idle'; return B.status(); };

  // A contact sheet over the page, for looking at what was saved: files are read back from the art folder.
  B.sheet = async (ids, cols = 4, under = null) => {
    document.getElementById('__bf_sheet')?.remove();
    const o = document.createElement('div'); o.id = '__bf_sheet';
    o.style.cssText = `position:fixed;inset:0;z-index:99998;background:#333;display:grid;grid-template-columns:repeat(${cols},1fr);grid-auto-rows:1fr;gap:4px;padding:4px;`;
    for (const id of ids) {
      let url = ''; try { url = URL.createObjectURL(await (await B.dir.getFileHandle(id + '.png')).getFile()); } catch (e) { /* not saved yet: shows an empty cell */ }
      const c = document.createElement('div'); c.style.cssText = 'position:relative;background:repeating-conic-gradient(#666 0% 25%, #999 0% 50%) 50%/24px 24px;min-height:0;min-width:0;overflow:hidden;display:flex;align-items:center;justify-content:center';
      if (under) { const u = document.createElement('img'); u.src = under.replace('{id}', id); u.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain'; c.append(u); }
      const im = document.createElement('img'); im.src = url; im.style.cssText = 'position:relative;max-width:100%;max-height:100%;object-fit:contain' + (under ? ';opacity:.55' : '');
      const t = document.createElement('div'); t.textContent = id; t.style.cssText = 'position:absolute;left:2px;top:2px;font:11px monospace;background:#000a;color:#fff;padding:1px 4px';
      c.append(im, t); o.append(c);
    }
    document.body.append(o); await new Promise(r => setTimeout(r, 900)); return ids.length;
  };
  B.unsheet = () => document.getElementById('__bf_sheet')?.remove();

  clearInterval(B.iv); B.iv = setInterval(() => { try { B.tick(); } catch (e) { halt('tick error ' + e.message); } }, 1500);
  // Keep the clock running when nobody is looking. Once the screen sleeps or the window is covered, Chrome wakes a
  // hidden page's timers only once a minute, and every picture then takes four minutes instead of one (it cost this
  // queue two hours before the saves were seen landing on the minute). Two things stop that: an open WebRTC data
  // channel, which exempts the page (a loopback pair inside the page, no server, nothing leaves the machine), and a
  // worker's clock, which is not throttled, ticking the queue as well.
  B.keepAwake = async () => {
    const out = [];
    try {
      if (!B.rtc) {
        const a = new RTCPeerConnection(), b = new RTCPeerConnection();
        a.onicecandidate = e => e.candidate && b.addIceCandidate(e.candidate).catch(() => {}); b.onicecandidate = e => e.candidate && a.addIceCandidate(e.candidate).catch(() => {});
        const dc = a.createDataChannel('keep'); b.ondatachannel = e => { B.rtcIn = e.channel; };
        const offer = await a.createOffer(); await a.setLocalDescription(offer); await b.setRemoteDescription(offer);
        const ans = await b.createAnswer(); await b.setLocalDescription(ans); await a.setRemoteDescription(ans);
        B.rtc = { a, b, dc }; await new Promise(r => { dc.onopen = r; setTimeout(r, 4000); });
      }
      out.push('data channel ' + B.rtc.dc.readyState);
    } catch (e) { out.push('data channel failed: ' + e.message); }
    try {
      if (!B.wk) { B.wk = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000)'], { type: 'text/javascript' }))); B.wk.onmessage = () => { try { B.tick(); } catch (e) { /* the page's own interval reports tick errors */ } }; }
      out.push('worker clock on');
    } catch (e) { out.push('worker clock failed: ' + e.message); }
    return out.join(', ');
  };
  B.keepAwake();
  return 'worker ready: q=' + B.q.length + ' done=' + B.done.length + ' dir=' + (B.dir ? B.dir.name : 'NOT SET');
})()
