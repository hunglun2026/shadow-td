// 神通裡「自己會放」的五種法術：龍捲風、落雷、冰柱、荊棘叢、巨岩（資料與文字在 data/arts.js，三階）。
// 2026-12-31 簡化：以前是另一套要撿書、升級、裝備的技能，還有分支、超載、組合技；現在跟其他神通一樣三選一拿、每關歸零。
// 傷害＝固定倍率（吃攻擊力與靈符）＋怪最大血量的一份（pctDmg），前期後期都有感。
import { dealDamage, enemiesNear, atkOf, inBand } from './damage.js?v=031ffcac';
import { hitWith } from './reactions.js?v=031ffcac';
import { artLv, pairOn, pctDmg, artPow, artCd } from './arts.js?v=031ffcac';

const LOOK = [0, 1, 3, 5];                                    // 三階各用多大的特效（畫面看事件的 lv）

export const SKILLS = {
  tornado: { every: 7, run(g, n) {                             // 在怪最多的地方生出龍捲風，在戰場來回掃，吸住怪並持續傷害
    const t = densest(g);
    if (!t) return;
    const fire = pairOn(g, '火焰龍捲'), storm = !fire && pairOn(g, '雷暴龍捲'), r = 150 * (n > 1 ? 1.35 : 1), dur = 3 + n * 0.7;      // 畫面只能有一種顏色：兩種相生都有時以火焰為準
    const lo = g.cfg.HERO_X + 70, hi = g.cfg.ENTER_X;
    const spawn = (x, dir) => {
      g.zones.push({ move: { v: 230 * dir, lo, hi }, x, r, until: g.t + dur, dps: (0.8 + 0.4 * n) * artPow(g) * (fire ? 1.5 : 1), pct: 0.1 + 0.03 * n, slow: 1, pull: 70, tick: 0.5, el: fire ? 'fire' : 'wind', dur, mul: 1,
        mark: fire ? { burn: 2 } : null, stun: 0, src: 'tornado', combo: fire ? 'fire_tornado' : storm ? 'storm_tornado' : null, boltTick: storm ? 2 * artPow(g) : 0 });
      g.events.push({ type: 'cast', el: 'wind', sp: 0, stage: 1, x, radius: r, kind: 'zone', arrowBlast: true, skill: 'tornado' });
    };
    const dir = t.x < (lo + hi) / 2 ? 1 : -1;                  // 往離怪群較遠的那端先走，掃過整片場地
    spawn(t.x, dir);
    if (n > 2) { const t2 = densest(g, (e) => Math.abs(e.x - t.x) > r); spawn(t2 ? t2.x : t.x + r, -dir); }      // 第二道反方向走，兩道交叉掃
  } },
  bolt: { every: 5, run(g, n) {                                // 從天上劈下幾道雷
    const alive = aliveIn(g);
    for (let i = 0; i < (n > 1 ? 6 : 3) && alive.length; i++) {
      const e = alive.splice(g.rng.int(alive.length), 1)[0];
      hitWith(g, e, 'thunder', 2 * atkOf(g) * artPow(g) + pctDmg(g, e, 0.45));
      g.events.push({ type: 'bolt', x1: e.x, i1: e.id, sky: true, x2: e.x, i2: e.id });
      if (n > 2) for (const o of enemiesNear(g, e.x, 260).filter((x) => x !== e && !x.dead).slice(0, 2)) {
        dealDamage(g, o, 1.4 * atkOf(g) * artPow(g) + pctDmg(g, o, 0.3));
        g.events.push({ type: 'bolt', x1: e.x, i1: e.id, x2: o.x, i2: o.id });
      }
    }
  } },
  ice: { every: 8, run(g, n) {                                 // 在怪群上砸下冰柱：傷害並凍住
    const t = densest(g);
    if (!t) return;
    const r = 120 * (n > 1 ? 1.5 : 1);
    for (const e of enemiesNear(g, t.x, r)) {
      hitWith(g, e, 'water', (1.6 + 0.6 * n) * atkOf(g) * artPow(g) + pctDmg(g, e, 0.4));
      if (e.dead) continue;
      if (!e.def.boss) e.freeze = Math.max(e.freeze, g.t + 1 + 0.4 * n);
      e.st.wet = Math.max(e.st.wet, g.t + 5);
    }
    g.events.push({ type: 'cast', el: 'water', sp: 0, stage: 1, x: t.x, radius: r, kind: 'blast', arrowBlast: true, skill: 'ice' });
    if (pairOn(g, '冰火兩重天')) for (const x of [t.x - 50, t.x + 50]) {      // 同一處馬上落兩顆火球：剛凍住的怪被火打會融化（兩倍）
      for (const e of enemiesNear(g, x, 90)) hitWith(g, e, 'fire', 2 * atkOf(g) * artPow(g) + pctDmg(g, e, 0.25));
      g.events.push({ type: 'cast', el: 'fire', sp: 0, stage: 1, x, radius: 90, kind: 'blast', arrowBlast: true, skill: 'meteor' });
    }
    if (n > 2) g.zones.push({ x: t.x, r, until: g.t + 5, dps: 1.2 * artPow(g), pct: 0.05, slow: 0.5, pull: 0, tick: 0.5, el: 'water', dur: 5, mul: 1, mark: { wet: 2 }, stun: 0, src: 'ice' });
  } },
  thorn: { every: 10, run(g, n) {                              // 在最靠近主角的怪腳下長出荊棘：減速、中毒、持續傷害
    const near = nearest(g);
    if (!near) return;
    const r = 140 * (n > 1 ? 1.5 : 1), dur = 4 + n, blaze = pairOn(g, '荊棘火海');
    g.zones.push({ x: near.x, r, until: g.t + dur, dps: (0.8 + 0.5 * n) * artPow(g) * (blaze ? 1.4 : 1), pct: 0.06 * (blaze ? 1.4 : 1), slow: 0.55, pull: 0, tick: 0.5, el: 'wood', dur, mul: 1,
      mark: blaze ? { poison: 3, burn: 2 } : { poison: 3 }, stun: 0, src: 'thorn', combo: blaze ? 'fire_thorn' : null });
    if (n > 2) g.hero.hp = Math.min(g.hero.max, g.hero.hp + g.hero.max * 0.06);
    g.events.push({ type: 'cast', el: 'wood', sp: 0, stage: 1, x: near.x, radius: r, kind: 'zone', arrowBlast: true, skill: 'thorn' });
  } },
  rock: { every: 11, run(g, n) {                               // 大石頭砸在怪最多的地方：高傷害、擊退、暈眩
    const t = densest(g);
    if (!t) return;
    const r = 130;
    for (const e of enemiesNear(g, t.x, r)) {
      hitWith(g, e, 'earth', (2 + n) * atkOf(g) * artPow(g) + pctDmg(g, e, 0.8));
      if (e.dead || e.def.boss) continue;
      e.x = Math.min(g.cfg.SPAWN_X, e.x + (n > 1 ? 180 : 70));
      e.stun = Math.max(e.stun, g.t + (n > 2 ? 2 : 0.6));
    }
    g.events.push({ type: 'cast', el: 'earth', sp: 0, stage: 1, x: t.x, radius: r, kind: 'blast', arrowBlast: true, skill: 'rock' });
    if (pairOn(g, '雷霆巨岩')) for (const o of enemiesNear(g, t.x, 320).filter((x) => !x.dead).slice(0, 5)) {
      hitWith(g, o, 'thunder', 2 * atkOf(g) * artPow(g) + pctDmg(g, o, 0.35));
      g.events.push({ type: 'bolt', x1: t.x, i1: t.id, x2: o.x, i2: o.id });
    }
  } },
};
const aliveIn = (g) => g.enemies.filter((e) => !e.dead && e.x <= g.cfg.ENTER_X);

const nearest = (g) => g.enemies.reduce((b, e) => (e.dead || (b && b.x <= e.x) ? b : e), null);
// 附近怪最多的那隻（技能會打在最擠的地方）
function densest(g, ok = () => true) {
  let best = null, bestN = -1;
  for (const e of g.enemies) {
    if (e.dead || e.x > g.cfg.ENTER_X || !ok(e) || (g.band && Math.abs(e.lx - g.band.x) > g.band.w)) continue;
    const n = g.band ? enemiesNear(g, e.x, 120).length : inBand(g, e.lx, 150, () => enemiesNear(g, e.x, 120)).length;
    if (n > bestN) { best = e; bestN = n; }
  }
  return best;
}

export function updateSkills(g, dt) {
  for (const id of Object.keys(SKILLS)) {
    const n = artLv(g, id);
    if (!n) continue;
    const s = SKILLS[id];
    g.skillT[id] = (g.skillT[id] ?? s.every * 0.35) - dt;
    if (g.skillT[id] > 0) continue;
    g.skillT[id] = s.every * artCd(g) * (id === 'rock' && n > 2 ? 0.7 : 1);
    g.src = id;
    const n0 = g.events.length;
    const aim = g.f && id !== 'tornado' && id !== 'bolt' ? (id === 'thorn' ? nearest(g) : densest(g)) : null, z0 = g.zones.length, w = n > 1 ? 210 : 150;      // 親手守牆：冰柱、荊棘、巨岩只蓋目標附近那一段
    if (aim) { inBand(g, aim.lx, w, () => s.run(g, n)); for (let i = z0; i < g.zones.length; i++) Object.assign(g.zones[i], { lx: aim.lx, lw: w }); for (let i = n0; i < g.events.length; i++) if (g.events[i].type === 'cast') g.events[i].lx = aim.lx; } else s.run(g, n);
    for (let i = n0; i < g.events.length; i++) { g.events[i].lv = LOOK[n]; g.events[i].sk = id; }   // 畫面依階級挑特效大小，不影響規則
  }
}
