// 主角自動射箭：多射幾發、彈射、箭雨都由神通決定（core/arts.js）。
import { dealDamage, atkOf } from './damage.js?v=950386b6';
import { pctDmg, artsShot, artsVolley, multiOf } from './arts.js?v=950386b6';
import { orbEl, orbHit } from './heroes.js?v=950386b6';
import { HERO_OF } from '../data/heroes.js?v=950386b6';

// 射一發到目標：弓箭手是箭，魔法師與召喚師是法球
function shoot(g, t, base) {
  if (g.who === 'archer') { g.events.push({ type: 'arrow', tx: t.x, tid: t.id }); dealDamage(g, t, base + pctDmg(g, t, 0.12)); }
  else orbHit(g, t, orbEl(g), base);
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

export function updateHero(g, dt) {
  const h = g.hero, n = multiOf(g);
  h.cd -= dt;
  if (h.cd > 0) return;
  const alive = g.enemies.filter((e) => !e.dead && !e.cloaked && e.x - g.cfg.HERO_X <= g.cfg.HERO.range).sort((a, b) => (b.def.treasure ? 1 : 0) - (a.def.treasure ? 1 : 0) || a.x - b.x);   // 寶藏怪在射程內就優先射牠
  if (!alive.length) return;
  const H = HERO_OF[g.who];
  h.cd = g.cfg.HERO.shotEvery * H.every / (1 + g.meta.spd);
  h.volleys++;
  const base = atkOf(g) * g.cfg.HERO.shotPct * H.shot;
  if (n >= 4) bigShot(g, alive, base);
  else for (let k = 0; k <= n; k++) shoot(g, alive[k % alive.length], base);      // 多射的優先打不同的怪
  artsVolley(g, base);                                                           // 神通：萬箭齊發
}
