// 主角自動射箭：連珠、穿透、爆裂、元素附魔都由 buff 疊出來（整局永久）。
import { dealDamage, enemiesNear, atkOf } from './damage.js?v=221fb83f';
import { hitWith, mark } from './reactions.js?v=221fb83f';
import { artsShot, artsVolley } from './arts.js?v=221fb83f';
import { orbEl, orbHit } from './heroes.js?v=221fb83f';
import { HERO_OF } from '../data/heroes.js?v=221fb83f';

const ENCH_MARK = { fire: 'burn', water: 'wet', wood: 'poison' };

// 打一支箭到目標；有元素附魔就走元素反應（凍住被火打會融化等）
function hit(g, t, amount) {
  const ench = g.mods.ench;
  if (!ench.length) { dealDamage(g, t, amount); return; }
  const el = g.rng.pick(ench);
  if (ENCH_MARK[el]) mark(g, t, ENCH_MARK[el]);
  if (el === 'water' && g.rng.chance(0.12) && !t.def.boss) t.freeze = Math.max(t.freeze, g.t + 1);   // 寒冰箭偶爾凍住 1 秒
  hitWith(g, t, el, amount);
  if (el === 'thunder') {                                                      // 雷電箭：電到旁邊一隻
    const o = enemiesNear(g, t.x, 220).filter((x) => x !== t).sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0];
    if (o) { dealDamage(g, o, amount * 0.6); g.events.push({ type: 'bolt', x1: t.x, i1: t.id, x2: o.x, i2: o.id }); }
  }
}

// 魔法師與召喚師射的是法球：有元素附魔就用附魔的元素，沒有就用自己的
const m0 = (g) => (g.mods.ench.length && g.rng.chance(0.5) ? g.rng.pick(g.mods.ench) : orbEl(g));

function shoot(g, t, alive, base) {
  if (g.who === 'archer') { g.events.push({ type: 'arrow', tx: t.x, tid: t.id }); hit(g, t, base); }
  else orbHit(g, t, m0(g), base);
  artsShot(g, t, base);                                                          // 神通：彈射箭
  const m = g.mods;
  if (m.pierceArrow) {                                                          // 穿透：箭繼續射穿後面的怪
    for (const o of alive.filter((x) => x.x > t.x).slice(0, m.pierceArrow)) {
      hit(g, o, base * 0.6);
      g.events.push({ type: 'arrow', tx: o.x, tid: o.id, from: t.x, fromId: t.id });
    }
  }
}

// 破軍大箭（連珠箭疊滿 4 層的進化）：一支大箭射穿前面 5 隻怪各 120%；怪不到 5 隻，剩下的力道集中在第一隻（打 Boss 不吃虧）
const BIG_N = 5, BIG_PCT = 1.2;
function bigShot(g, alive, base) {
  const ts = alive.slice(0, BIG_N + g.mods.pierceArrow);
  const spare = Math.max(0, BIG_N - ts.length);
  ts.forEach((t, i) => hit(g, t, base * (i < BIG_N ? BIG_PCT : 0.6) + (i === 0 ? base * BIG_PCT * spare : 0)));
  if (g.who !== 'archer') { g.events.push({ type: 'orb', big: true, el: orbEl(g), tx: ts[0].x, tid: ts[0].id }); return; }
  const last = ts[ts.length - 1];
  g.events.push({ type: 'arrow', big: true, tx: last.x, tid: last.id, el: g.mods.ench[0] });   // 畫面只畫一支大箭
}

export function updateHero(g, dt) {
  const h = g.hero, m = g.mods;
  h.cd -= dt;
  if (h.cd > 0) return;
  const alive = g.enemies.filter((e) => !e.dead && !e.cloaked && e.x - g.cfg.HERO_X <= g.cfg.HERO.range).sort((a, b) => (b.def.treasure ? 1 : 0) - (a.def.treasure ? 1 : 0) || a.x - b.x);   // 寶藏怪在射程內就優先射牠
  if (!alive.length) return;
  const haste = (g.t < g.hasteUntil ? 1 + m.haste : 1) * (g.t < g.ovHasteUntil ? 1.5 : 1);                 // 超載「疾風連射」
  const H = HERO_OF[g.who];
  h.cd = g.cfg.HERO.shotEvery * H.every / (haste * (1 + g.meta.spd) * (1 + m.spd));
  h.volleys++;
  const base = atkOf(g) * g.cfg.HERO.shotPct * H.shot * m.arrow * (g.ovl.arrow_up && h.volleys % 5 === 0 ? 3 : 1);   // 超載「重箭」
  if (g.ovl.multi_shot && g.rng.chance(0.2)) for (let k = 0; k < 3; k++) shoot(g, alive[(k + 1) % alive.length], alive, base);   // 超載「箭雨」
  if (m.multi >= 4) bigShot(g, alive, base);
  else for (let k = 0; k <= m.multi; k++) shoot(g, alive[k % alive.length], alive, base);   // 連珠：每次多射 N 支，優先打不同的怪
  artsVolley(g, base);                                                           // 神通：萬箭齊發
  if (m.blast && h.volleys % (m.blast >= 2 ? 3 : 5) === 0) {                             // 爆裂：每幾次射擊，目標爆炸
    const t = alive[0];
    for (const o of enemiesNear(g, t.x, 110)) dealDamage(g, o, base * 1.2);
    g.events.push({ type: 'cast', el: 'fire', sp: 0, stage: 1, x: t.x, radius: 110, kind: 'blast', arrowBlast: true, skill: 'blastArrow' });   // skill 只給畫面挑特效用，不影響規則
  }
}
