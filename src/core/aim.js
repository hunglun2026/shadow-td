// 點一下施放時的自動瞄準：找最划算的位置。
// 規則：範圍牌打怪最密的地方；單體牌挑「能觸發元素反應」或「能破 Boss 盾」的怪；回復牌不用瞄準；沒有怪就不放（牌不浪費）。
import { spellOf } from '../data/spells.js?v=323097a5';
import { enemiesNear } from './damage.js?v=323097a5';

// 這隻怪身上有什麼狀態，讓這張牌打下去能多賺一個反應？
function bonus(g, e, el, sp) {
  let b = 0;
  const frozen = e.freeze > g.t, wet = e.st.wet > g.t, burn = e.st.burn > g.t, poison = e.st.poison > g.t;
  if (el === 'fire' && (frozen || wet || poison)) b += 3;
  if (el === 'earth' && frozen) b += 3;
  if (el === 'thunder' && wet) b += 3;
  if (el === 'wind' && (burn || poison)) b += 3;
  if (e.def.shield && (sp.stun || sp.freeze) && !(e.stun > g.t || e.freeze > g.t)) b += 4;   // 先控住守衛將軍，之後才吃得到傷害
  return b;
}

// 回傳施放位置（沿路徑的距離），不該放就回傳 null
export function aimX(g, card) {
  const sp = spellOf(card.el, card.sp);
  const alive = g.enemies.filter((e) => !e.dead && (!g.band || (e.x <= g.cfg.ENTER_X && Math.abs(e.lx - g.band.x) <= g.band.w + e.def.size * 0.6)));
  if (sp.kind === 'heal') return g.cfg.HERO_X;
  if (!alive.length) return null;
  if (sp.kind === 'strike') return 600;
  const radius = sp.radius || 90;
  let best = null, bestScore = -Infinity;
  for (const e of alive) {
    const single = sp.freeze || sp.kind === 'chain';
    const n = single ? 1 : enemiesNear(g, e.x, radius).length;
    const score = n + bonus(g, e, card.el, sp) - e.x * 0.0005;            // 同分時偏向離主角近的
    if (score > bestScore) { bestScore = score; best = e; }
  }
  return best.x;
}
