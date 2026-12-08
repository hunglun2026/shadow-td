// 主角自動技能（參考《甘道夫醒醒啦》：技能全自動、三選一學會與強化、局外技能書等級解鎖分支）。
import { dealDamage, enemiesNear, atkOf } from './damage.js?v=cd05fb3e';
import { hitWith } from './reactions.js?v=cd05fb3e';
import { BOOK } from '../data/progression.js?v=cd05fb3e';

// 技能書每級傷害 +6%，再乘上技能自己的等級
const bookMul = (g, id) => 1 + BOOK.dmgPer * (g.meta.book[id] || 0) + g.meta.skillDmg;

export const SKILLS = {
  tornado: { name: '龍捲風', every: 7, run(g, lv) {          // 在怪最多的地方生出龍捲風，吸住並持續傷害
    const t = densest(g);
    if (!t) return;
    const r = 150 * (g.opts.t_wide ? 1.4 : 1), dur = 3 + lv * 0.5;
    const spawn = (x) => {
      g.zones.push({ x, r, until: g.t + dur, dps: (0.9 + 0.35 * lv) * bookMul(g, 'tornado') * (g.opts.t_stun ? 1.5 : 1), slow: 1, pull: 70, tick: 0.5, el: 'wind', dur, mul: 1, mark: null, stun: g.opts.t_stun ? 0.6 : 0, src: 'tornado' });
      g.events.push({ type: 'cast', el: 'wind', sp: 0, stage: 1, x, radius: r, kind: 'zone', arrowBlast: true });
    };
    spawn(t.x);
    if (g.opts.t_long) {                                   // 雙龍捲：第二個放在離第一個夠遠、怪最多的地方
      const t2 = densest(g, (e) => Math.abs(e.x - t.x) > r);
      spawn(t2 ? t2.x : t.x + r);
    }
  } },
  bolt: { name: '落雷', every: 5, run(g, lv) {               // 從天上劈下幾道雷，隨機劈中場上的怪
    const alive = g.enemies.filter((e) => !e.dead);
    const n = 2 + lv + (g.opts.b_more ? 3 : 0);
    for (let i = 0; i < n && alive.length; i++) {
      const e = alive.splice(g.rng.int(alive.length), 1)[0];
      const dmg = (1.4 + 0.3 * lv) * atkOf(g) * bookMul(g, 'bolt') * (g.opts.b_para ? 1.25 : 1);
      hitWith(g, e, 'thunder', dmg);
      if (!e.dead && g.opts.b_para && !e.def.boss) e.stun = Math.max(e.stun, g.t + 1.5);
      g.events.push({ type: 'bolt', x1: e.x, i1: e.id, sky: true, x2: e.x, i2: e.id });
      if (g.opts.b_chain) {
        for (const o of enemiesNear(g, e.x, 260).filter((x) => x !== e && !x.dead).slice(0, 3)) {
          dealDamage(g, o, dmg * 0.8);
          g.events.push({ type: 'bolt', x1: e.x, i1: e.id, x2: o.x, i2: o.id });
        }
      }
    }
  } },
  ice: { name: '冰柱', every: 8, run(g, lv) {                // 在怪群上砸下冰柱：傷害並凍住範圍內的怪
    const t = densest(g);
    if (!t) return;
    const r = 120 * (g.opts.i_wide ? 1.5 : 1);
    for (const e of enemiesNear(g, t.x, r)) {
      const frozen = e.freeze > g.t;
      const dmg = (1.6 + 0.4 * lv) * atkOf(g) * bookMul(g, 'ice');
      hitWith(g, e, 'water', dmg * (frozen && g.opts.i_shatter ? 2.5 : 1));
      if (frozen && g.opts.i_shatter) {                    // 碎冰四濺：被打碎的冰會再傷害旁邊的怪
        for (const o of enemiesNear(g, e.x, 100).filter((x) => x !== e && !x.dead)) dealDamage(g, o, dmg * 0.5);
      }
      if (!e.dead && !e.def.boss) e.freeze = Math.max(e.freeze, g.t + 1 + 0.25 * lv);
      if (!e.dead) e.st.wet = Math.max(e.st.wet, g.t + 5);
    }
    g.events.push({ type: 'cast', el: 'water', sp: 0, stage: 1, x: t.x, radius: r, kind: 'blast', arrowBlast: true });
    if (g.opts.i_long) {                                   // 冰原：落地處留下 5 秒冰面，裡面的怪變慢並持續受寒冰傷害
      g.zones.push({ x: t.x, r, until: g.t + 5, dps: (0.5 + 0.15 * lv) * bookMul(g, 'ice'), slow: 0.5, pull: 0, tick: 0.5, el: 'water', dur: 5, mul: 1, mark: { wet: 2 }, stun: 0, src: 'ice' });
    }
  } },
};

// 附近怪最多的那隻（技能會打在最擠的地方）
function densest(g, ok = () => true) {
  let best = null, bestN = -1;
  for (const e of g.enemies) {
    if (e.dead || !ok(e)) continue;
    const n = enemiesNear(g, e.x, 120).length;
    if (n > bestN) { best = e; bestN = n; }
  }
  return best;
}

export function updateSkills(g, dt) {
  for (const [id, lv] of Object.entries(g.skills)) {
    if (!lv) continue;
    const s = SKILLS[id];
    g.skillT[id] = (g.skillT[id] ?? s.every * 0.4) - dt;
    if (g.skillT[id] > 0) continue;
    g.skillT[id] = s.every * Math.max(0.4, 1 - 0.08 * (lv - 1) - g.meta.cdr);      // 等級與疾符讓冷卻變短
    g.src = id;
    s.run(g, lv);
  }
}
