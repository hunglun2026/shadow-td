// 主角自動射箭：多射幾發、彈射、箭雨都由神通決定（core/arts.js）。
import { dealDamage, atkOf } from './damage.js?v=1d2d7d4a';
import { pctDmg, artsShot, artsVolley, multiOf, spdOf, atkUpOf } from './arts.js?v=1d2d7d4a';
import { orbEl, orbHit } from './heroes.js?v=1d2d7d4a';
import { HERO_OF } from '../data/heroes.js?v=1d2d7d4a';

// 簡單模式：一開始射很慢，三選一選「攻擊速度」才越射越快
export const shotGap = (g) => { const H = HERO_OF[g.who], S = g.cfg.SIMPLE_MODE; return (g.charms ? S.every * H.slow / spdOf(g) : g.cfg.HERO.shotEvery * H.every) / (1 + g.meta.spd); };

// 射一發到目標：弓箭手是箭，魔法師與召喚師是法球
function shoot(g, t, base) {
  if (g.who === 'archer') { g.events.push({ type: 'arrow', tx: t.x, tid: t.id }); dealDamage(g, t, base + pctDmg(g, t, g.charms ? g.cfg.SIMPLE_MODE.pct * atkUpOf(g) : 0.12)); }
  else orbHit(g, t, orbEl(g), base + (g.charms ? pctDmg(g, t, g.cfg.SIMPLE_MODE.pct * 0.6 * atkUpOf(g)) : 0));
  artsShot(g, t, base);                                                          // 神通：彈射箭
}

// 連珠箭圓滿：一支大箭射穿前面 5 隻怪各 120%；怪不到 5 隻，剩下的力道集中在第一隻（打 Boss 不吃虧）
const BIG_N = 5, BIG_PCT = 1.2;
function bigShot(g, alive, base) {
  const ts = alive.slice(0, BIG_N), spare = BIG_N - ts.length, last = ts[ts.length - 1];
  ts.forEach((t, i) => dealDamage(g, t, base * BIG_PCT * (i ? 1 : 1 + spare)));
  if (g.who !== 'archer') g.events.push({ type: 'orb', big: true, el: orbEl(g), tx: ts[0].x, tid: ts[0].id });
  else g.events.push({ type: 'arrow', big: true, tx: last.x, tid: last.id });   // 畫面只畫一支大箭
  artsShot(g, ts[0], base);
}

// 答題模式答對：立刻補一記強攻，射向最近的幾隻（不影響平常的射擊間隔）
export function bonusShot(g) {
  const alive = inRange(g);
  if (!alive.length) return;
  const src = g.src; g.src = 'arrow';
  bigShot(g, alive, atkOf(g) * g.cfg.HERO.shotPct * HERO_OF[g.who].shot * (g.charms ? g.cfg.SIMPLE_MODE.shot : 1) * g.cfg.QUIZ.shot);
  g.src = src;
}
// 寶藏怪在射程內就優先射牠，其餘由近到遠
const inRange = (g) => g.enemies.filter((e) => !e.dead && !e.cloaked && e.x - g.cfg.HERO_X <= g.cfg.HERO.range).sort((a, b) => (b.def.treasure ? 1 : 0) - (a.def.treasure ? 1 : 0) || a.x - b.x);

export function updateHero(g, dt) {
  const h = g.hero, n = multiOf(g);
  h.cd -= dt;
  if (h.cd > 0) return;
  const alive = inRange(g);
  if (!alive.length) return;
  const H = HERO_OF[g.who];
  h.cd = shotGap(g);
  h.volleys++;
  const base = atkOf(g) * g.cfg.HERO.shotPct * H.shot * (g.charms ? g.cfg.SIMPLE_MODE.shot : 1);
  if (n >= 4) bigShot(g, alive, base);
  else for (let k = 0; k <= n; k++) shoot(g, alive[k % alive.length], base);      // 多射的優先打不同的怪
  artsVolley(g, base);                                                           // 神通：萬箭齊發
}
