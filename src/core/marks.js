// 挑戰印記（2027-01-01 v0.66.0）：每一關有三個不一樣的打法目標，過關時達成就拿到印記，給「再打一次同一關」一個理由。
// 印記不加能力：只給一次金幣，集滿 STYLE_AT 個之後，選打法時可以換一批。存檔 p.marks[關卡鍵] 是三個位元。
const near = (t) => (Number.isFinite(t) ? t : 0);
export const MARKS = [
  { id: 'perfect', name: '完美閃開 3 次', n: 3, v: (g) => near(g.f.perfect) },
  { id: 'ult', name: '放 6 次五行大招', n: 6, v: (g) => near(g.chain && g.chain.ults) },
  { id: 'nohit', name: '沒被落石砸中', keep: (g) => !g.f.hit },
  { id: 'clutch', name: '壓秒打斷 2 次', n: 2, v: (g) => near(g.clutch) },
  { id: 'low', name: '血量沒掉到一半以下', keep: (g) => (g.f.low ?? 1) >= 0.5 },
  { id: 'nocharge', name: '沒被 Boss 蓄力打中', keep: (g) => !g.hits },
];
export const STYLE_AT = 3;
export const MARK_GOLD = (stage) => 150 + 50 * stage;
// 這一關的三個：前後兩關不會一樣，每關至少一個「要做到幾次」、一個「不能失手」
export function marksOf(stage) {
  const k = (stage - 1) % 6, a = [[0, 1, 2], [3, 4, 1], [0, 5, 4], [1, 3, 2], [0, 3, 5], [1, 4, 2]][k];
  return a.map((i) => MARKS[i]);
}
export const markOn = (g) => !!(g.f && !g.cfg.STUDY && !g.cfg.TOWER && !g.cfg.DAILY);
export const markDone = (g, m) => (m.n ? m.v(g) >= m.n : m.keep(g));
export const markBits = (g) => (markOn(g) ? marksOf(g.stage).reduce((b, m, i) => b | (markDone(g, m) ? 1 << i : 0), 0) : 0);
export const markCount = (p) => Object.values(p.marks || {}).reduce((a, b) => a + (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1), 0);
// 過關結算：回傳新拿到的位元與金幣
export function takeMarks(p, stage, bits) {
  p.marks = p.marks || {};
  const had = p.marks[stage] | 0, fresh = bits & 7 & ~had, n = (fresh & 1) + ((fresh >> 1) & 1) + ((fresh >> 2) & 1), gold = n * MARK_GOLD(stage);
  if (fresh) { p.marks[stage] = had | fresh; p.ling += gold; }
  return { bits: bits & 7, had, fresh, gold };
}
export const normMarks = (m) => Object.fromEntries(Object.entries(m && typeof m === 'object' ? m : {}).map(([k, v]) => [k | 0, v & 7]).filter(([k, v]) => k > 0 && k <= 999 && v));
