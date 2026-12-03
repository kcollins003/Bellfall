#!/usr/bin/env node
// Driver-side helper for the art pass. The pictures are made by ChatGPT in the user's own Chrome: tools/art-worker.js
// runs in that tab with a queue of jobs. This prints what to paste there (Claude in Chrome's javascript tool):
//   node tools/art-jobs.mjs --page                 the prompt builder (templates from tools/art-style.mjs), once per tab
//   node tools/art-jobs.mjs <id|prefix*> [...]     window.__bf.addSpecs([...]) for those assets, skipping finished ones
//   node tools/art-jobs.mjs --sheets               window.__bf.addSheets([...]) for every icon sheet (tools/art-icons.mjs)
//   node tools/art-jobs.mjs --poses2 [id|prefix*]  window.__bf.add([...]): second pose sheets (back views and more), each with its first sheet attached
import fs from 'node:fs';
import path from 'node:path';
import * as S from './art-style.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/manifest.json'), 'utf8')).assets;
const args = process.argv.slice(2);
if (args[0] === '--page') {
  const consts = ['BASE', 'CAM', 'END', 'ALPHA', 'SAME', 'SAME_GEAR'].map(k => `const ${k} = ${JSON.stringify(S[k])};`).join('\n  ');
  console.log(`(() => {
  const B = window.__bf;
  ${consts}
  const T = B.T = { ${Object.entries(S.T).map(([k, f]) => k + ': ' + f.toString()).join(',\n    ')} };
  const squash = s => s.replace(/\\s+/g, ' ').trim();
  // specs: [id, kind, description, w, h, chat, {seam, attach, attachSaved}]. A job joining a conversation that already
  // holds pictures of the same character asks for the same face; a pc.* job after the first asks for a change of gear only.
  B.addSpecs = specs => {
    const planned = new Set(Object.keys(B.chats)); for (const j of B.q) if (j.chat) planned.add(j.chat);
    for (const [id, kind, d, w, h, chat, x] of specs) {
      const job = { id, chat: chat || null, ...(x && x.attach ? { attach: x.attach } : {}), ...(x && x.attachSaved ? { attachSaved: x.attachSaved } : {}) };
      let p = T[kind](d, w, h, x && x.seam);
      if (chat && planned.has(chat)) p = (/^pc\\./.test(id) ? SAME_GEAR : SAME) + p;
      if (chat) planned.add(chat);
      job.prompt = 'Generate an image. ' + squash(p);
      let at = -1; if (chat) B.q.forEach((j, i) => { if (j.chat === chat) at = i; });       // keep one character's pictures together
      if (at >= 1) B.q.splice(at + 1, 0, job); else B.q.push(job);
    }
    return B.q.length;
  };
  B.addSheets = (list, FAM) => { for (const [id, fam, briefs] of list) B.q.push({ id, chat: null, prompt: 'Generate an image. ' + squash(T.sheet(briefs, FAM[fam])) }); return B.q.length; };
  return 'prompts ready';
})()`);
} else if (args[0] === '--poses2') {
  // One conversation each, with the first sheet attached from the art folder (it must already be there as poses.<id>.png).
  const pats = args.slice(1).length ? args.slice(1) : ['*'], hit = a => pats.some(pat => (pat.endsWith('*') ? a.id.startsWith(pat.slice(0, -1)) : a.id === pat));
  const jobs = manifest.filter(a => S.hasSecond(a) && hit(a) && (a.frames || 1) < 18).map(a => ({ id: 'poses2.' + a.id, chat: null, attachSaved: ['poses.' + a.id], prompt: S.poses2For(a) }));
  console.log('window.__bf.add(' + JSON.stringify(jobs) + ')');
  console.error(jobs.length + ' second sheets');
} else if (args[0] === '--rev') {
  // The art revisions: plates, class plates, wordmark, frame, textures. Optional id patterns after the flag.
  const pats = args.slice(1).length ? args.slice(1) : ['*'], hit = a => pats.some(pat => (pat.endsWith('*') ? a.id.startsWith(pat.slice(0, -1)) : a.id === pat));
  const jobs = manifest.filter(a => a.status !== 'final' && hit(a)).map(a => [a, S.revFor(a)]).filter(([, p]) => p).map(([a, p]) => ({ id: a.id, chat: null, prompt: 'Generate an image. ' + p.replace(/\s+/g, ' ').trim() }));
  console.log('window.__bf.add(' + JSON.stringify(jobs) + ')');
  console.error(jobs.length + ' revision paintings');
} else if (args[0] === '--sheets') {
  const { sheets, BRIEF, FAMILY } = await import('./art-icons.mjs');
  const done = id => manifest.find(a => a.id === id)?.status === 'final';
  console.log('window.__bf.addSheets(' + JSON.stringify(Object.entries(sheets()).filter(([, v]) => !v.ids.every(done)).map(([id, v]) => [id, v.fam, v.ids.map(i => BRIEF[i])])) + ', ' + JSON.stringify(FAMILY) + ')');
} else {
  const out = [];
  for (const pat of args) for (const a of manifest) {
    const hit = pat.endsWith('*') ? a.id.startsWith(pat.slice(0, -1)) : a.id === pat;
    if (!hit || a.status === 'final' || out.some(s => s[0] === a.id)) continue;
    const r = S.request(a); if (!r) { console.error('skipped', a.id); continue; }
    const x = r.seam || r.attach || r.attachSaved ? { seam: r.seam, attach: r.attach, attachSaved: r.attachSaved } : undefined;
    out.push([a.id, r.kind, r.d, a.w, a.h, r.chat, x].filter((v, i) => i < 6 || v !== undefined));
  }
  console.log('window.__bf.addSpecs(' + JSON.stringify(out) + ')');
  console.error(out.length + ' specs');
}
