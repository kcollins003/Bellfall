// Dialogue runner: pure logic over the dialogue data. The UI only renders what this returns.
import { DIALOGUES, SPEAKERS } from '../data/dialogue/index.js';
import { test, run, describeCheck } from './script.js';

export function startNode(state, dlgId) {
  const d = DIALOGUES[dlgId]; if (!d) throw new Error('unknown dialogue ' + dlgId);
  for (const [cond, node] of d.start) if (test(state, cond)) return node;
  return null;
}
/** Resolve if/else gates starting at nodeId. Returns the node id to show, or null to end. */
export function resolveNode(state, dlgId, nodeId) {
  const d = DIALOGUES[dlgId];
  let id = nodeId, guard = 0;
  while (id && guard++ < 20) {
    const n = d.nodes[id];
    if (!n.if || test(state, n.if)) return id;
    id = n.else || null;
  }
  return null;
}
/** What the UI needs to draw a node. Runs the node's enter effects. */
export function enterNode(state, dlgId, nodeId, host) {
  const d = DIALOGUES[dlgId], n = d.nodes[nodeId];
  if (n.fx) run(state, n.fx, host);
  const sp = SPEAKERS[n.s];
  const hero = state.chars.hero;
  const choices = (n.c || []).map((c, i) => ({ i, c })).filter(({ c }) => !c.if || test(state, c.if)).map(({ i, c }) => {
    const chk = c.check ? describeCheck(state, c.check) : null;
    return { i, text: c.t, check: chk, disabled: !!chk && !chk.ok, hidden: !!chk && !chk.ok && (chk.kind === 'class' || chk.kind === 'party') };
  }).filter(c => !c.hidden);
  return {
    id: nodeId, speaker: n.s === 'hero' ? hero.name : sp.name, port: n.s === 'hero' ? `port.${hero.look}` : sp.port, text: n.t,
    choices, next: n.c ? null : (n.to || null), end: !n.c && !n.to,
  };
}
/** Apply a choice. Returns the next node id (already gate-resolved) or null. */
export function choose(state, dlgId, nodeId, choiceIndex, host) {
  const c = DIALOGUES[dlgId].nodes[nodeId].c[choiceIndex];
  if (c.check && !test(state, c.check)) return nodeId;
  if (c.fx) run(state, c.fx, host);
  return c.to ? resolveNode(state, dlgId, c.to) : null;
}
