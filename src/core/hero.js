// 主角自動射箭：打離高台最近的怪
import { dealDamage, atkOf } from './damage.js?v=c0587c82';

export function updateHero(g, dt) {
  const h = g.hero;
  h.cd -= dt;
  if (h.cd > 0) return;
  let best = null;
  for (const e of g.enemies) {
    if (e.dead || e.x - g.cfg.HERO_X > g.cfg.HERO.range) continue;
    if (!best || e.x < best.x) best = e;
  }
  if (!best) return;
  const haste = g.t < g.hasteUntil ? 1 + g.mods.haste : 1;
  h.cd = g.cfg.HERO.shotEvery / (haste * (1 + g.meta.spd));
  g.events.push({ type: 'arrow', tx: best.x, ty: best.y });
  dealDamage(g, best, atkOf(g) * g.cfg.HERO.shotPct * g.mods.arrow);
}
