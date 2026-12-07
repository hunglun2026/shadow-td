// 主角自動技能（參考《Doodle Magic Wizard vs Slime》：技能自動施放、冷卻、可疊等級）。
// 玩家用三選一拿到技能後，整局永久自動施放，再拿一次就升一級。
import { dealDamage, enemiesNear, atkOf } from './damage.js?v=a9c5460d';
import { hitWith } from './reactions.js?v=a9c5460d';

export const SKILLS = {
  tornado: { name: '龍捲風', every: 7, run(g, lv) {          // 在怪最多的地方生出龍捲風，吸住並持續傷害
    const t = densest(g);
    if (!t) return;
    g.zones.push({ x: t.x, r: 150, until: g.t + 3 + lv * 0.5, dps: 0.9 + 0.35 * lv, slow: 1, pull: 70, tick: 0.5, el: 'wind', dur: 4, mul: 1, mark: null });
    g.events.push({ type: 'cast', el: 'wind', sp: 0, stage: 1, x: t.x, radius: 150, kind: 'zone', arrowBlast: true });
  } },
  bolt: { name: '落雷', every: 5, run(g, lv) {               // 從天上劈下幾道雷，隨機劈中場上的怪
    const alive = g.enemies.filter((e) => !e.dead);
    for (let i = 0; i < 2 + lv && alive.length; i++) {
      const e = alive.splice(g.rng.int(alive.length), 1)[0];
      hitWith(g, e, 'thunder', (1.4 + 0.3 * lv) * atkOf(g));
      g.events.push({ type: 'bolt', x1: e.x, i1: e.id, sky: true, x2: e.x, i2: e.id });
    }
  } },
  ice: { name: '冰柱', every: 8, run(g, lv) {                // 在怪群上砸下冰柱：傷害並凍住範圍內的怪
    const t = densest(g);
    if (!t) return;
    for (const e of enemiesNear(g, t.x, 120)) {
      hitWith(g, e, 'water', (1.6 + 0.4 * lv) * atkOf(g));
      if (!e.dead && !e.def.boss) e.freeze = Math.max(e.freeze, g.t + 1 + 0.25 * lv);
      if (!e.dead) e.st.wet = Math.max(e.st.wet, g.t + 5);
    }
    g.events.push({ type: 'cast', el: 'water', sp: 0, stage: 1, x: t.x, radius: 120, kind: 'blast', arrowBlast: true });
  } },
};

// 附近怪最多的那隻（技能會打在最擠的地方）
function densest(g) {
  let best = null, bestN = -1;
  for (const e of g.enemies) {
    if (e.dead) continue;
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
    g.skillT[id] = s.every * Math.max(0.55, 1 - 0.08 * (lv - 1));      // 等級越高冷卻越短
    s.run(g, lv);
  }
}
