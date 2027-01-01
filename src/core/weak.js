// 圖案怪（2027-01-02 Muse 第 21 輪：每關只是怪變多變強，沒有一波要想一下）：第 2 關起，第 4 波的怪頭上有符咒圖案，
// 有殼很難打；點同樣圖案的符咒，殼就破掉、受重傷。看圖就懂，不用認字。畫面在 render/weakview.js
export const WEAK = { wave: 4, from: 2, cut: 0.15, crack: 0.75, order: ['ice', 'fire', 'bolt'], every: 2, cap: 14 };      // cut 有殼時別的傷害剩幾成、crack 破殼扣最大血量幾成、每 every 隻小怪一隻有殼、最多 cap 隻
export function weakWave(g) {
  g.weakEl = g.charms && g.plan && !g.bossWave && g.stage >= WEAK.from && g.wave === WEAK.wave ? WEAK.order[(g.stage - WEAK.from) % 3] : null;
  if (!g.weakEl) return;
  let n = 0, k = 0;
  for (const s of g.spawns) if (s.swarm && k++ % WEAK.every === 0 && n < WEAK.cap) { s.weak = g.weakEl; n++; }
  if (!n) g.weakEl = null;
}
export const weakOf = (g, id) => g.enemies.filter((e) => e.weak === id && !e.dead && e.x <= g.cfg.ENTER_X);
// 符咒放出來、還沒扣血之前叫：對到圖案的殼全部破掉，回傳破了哪些怪，扣血由符咒那邊做
export function crack(g, id) {
  if (g.weakEl && g.weakEl !== id) { const on = weakOf(g, g.weakEl); if (on.length) g.events.push({ type: 'shell_hold', need: g.weakEl, at: on.slice(0, 3).map((e) => [e.x, e.id]) }); }      // 點錯張：殼還在，畫面寫出來
  const hit = weakOf(g, id); for (const e of hit) e.weak = null;
  if (hit.length) { g.cracked = (g.cracked | 0) + hit.length; g.events.push({ type: 'crack', id, at: hit.map((e) => [e.x, e.id]) }); }
  return hit;
}
