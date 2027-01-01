// 快轉時的自動出牌（Steve 2026-12-09）：快轉時人點牌跟不上，打開後由系統照一般學生的節奏出牌。
// 只在 g.autoCast 為 true 時動作（畫面那邊：快轉中且開關打開）。瞄準沿用點一下施放的 castAuto。
import { castAuto, useUlt } from './cast.js?v=39da1df6';

export function autoCastStep(g, dt) {
  if (g.autoCast && g.ultReady && g.enemies.filter((e) => !e.dead).length > 10) useUlt(g);
  if (!g.autoCast || !g.hand.length) return;
  if ((g.autoCastT = (g.autoCastT ?? 0) - dt) > 0) return;
  g.autoCastT = g.cfg.AUTO_CAST_EVERY;
  if (!g.enemies.some((e) => !e.dead)) return;
  // 血少先放回春（木），其他從最高階的牌開始試，沒有目標的牌會留著
  const order = g.hand.map((c, i) => i).sort((a, b) => g.hand[b].lv - g.hand[a].lv);
  if (g.hero.hp < g.hero.max * 0.55) {
    const w = order.find((i) => g.hand[i].el === 'wood');
    if (w !== undefined && castAuto(g, w, true)) return;
  }
  for (const i of order) if (castAuto(g, i, true)) return;
}
