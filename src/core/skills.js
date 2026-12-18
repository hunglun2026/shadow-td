// 主角自動技能（參考《甘道夫醒醒啦》：技能全自動、三選一學會與強化、局外技能書等級解鎖分支）。
import { dealDamage, enemiesNear, atkOf } from './damage.js?v=d7003aa8';
import { hitWith } from './reactions.js?v=d7003aa8';
import { skillDmgMul } from '../data/progression.js?v=d7003aa8';
import { combosOf, COMBO_BY_ID } from '../data/combos.js?v=d7003aa8';

// 組合技（data/combos.js）：開局算一次；測試或改技能後也可以再叫一次
export function refreshCombos(g) { g.combo = Object.fromEntries(combosOf(g.skills).map((c) => [c.id, true])); }
// 這次出招用到組合技：本局第一次觸發時跳大字（畫面看 'combo' 事件）
function comboOn(g, id) {
  if (!g.combo || !g.combo[id]) return false;
  if (!(g.comboShown || (g.comboShown = {}))[id]) { g.comboShown[id] = true; g.events.push({ type: 'combo', id, name: COMBO_BY_ID[id].name }); }
  return true;
}

// 技能書每級傷害 +6%，再乘上技能自己的等級
const bookMul = (g, id) => 1 + skillDmgMul(g.skillFull[id] || 0) + g.meta.skillDmg;

export const SKILLS = {
  tornado: { name: '龍捲風', every: 7, run(g, lv) {          // 在怪最多的地方生出龍捲風，吸住並持續傷害
    const t = densest(g);
    if (!t) return;
    const fire = comboOn(g, 'fire_tornado'), storm = comboOn(g, 'storm_tornado'), frost = comboOn(g, 'frost_tornado'), venom = comboOn(g, 'venom_tornado'), sand = comboOn(g, 'sand_tornado');
    const combo = fire ? 'fire_tornado' : storm ? 'storm_tornado' : frost ? 'frost_tornado' : venom ? 'venom_tornado' : sand ? 'sand_tornado' : null;   // 畫面只能有一種顏色：帶了兩種組合時依這個順序挑（效果全部都算）
    const r = 150 * (g.opts.t_wide ? 1.4 : 1) * (sand ? 1.3 : 1), dur = 3 + lv * 0.5;
    const lo = g.cfg.HERO_X + 70, hi = g.cfg.ENTER_X, v = 230;
    const dps = (0.9 + 0.35 * lv) * 0.8 * bookMul(g, 'tornado') * (g.opts.t_stun ? 1.5 : 1) * (fire ? 1.5 : 1) * (venom ? 1.3 : 1);
    const mark = fire || frost || venom ? { ...(fire ? { burn: 2 } : {}), ...(frost ? { wet: 2 } : {}), ...(venom ? { poison: 3 } : {}) } : null;
    const spawn = (x, dir) => {                                         // 2026-12-17 Steve：龍捲風要整個螢幕移動 → 它會在城牆與怪出現處之間來回掃過，一路吸怪
      g.zones.push({ move: { v: v * dir, lo, hi }, x, r, until: g.t + dur, dps, slow: 1, pull: 70, tick: 0.5, el: fire ? 'fire' : 'wind', dur, mul: 1, mark, stun: Math.max(g.opts.t_stun ? 0.6 : 0, sand ? 0.4 : 0), src: 'tornado',
        combo, boltTick: storm ? (1.4 + 0.3 * lv) * 0.8 * bookMul(g, 'tornado') : 0, freezeTick: frost ? 0.6 : 0 });
      g.events.push({ type: 'cast', el: 'wind', sp: 0, stage: 1, x, radius: r, kind: 'zone', arrowBlast: true, skill: 'tornado' });
    };
    const dir0 = t.x < (lo + hi) / 2 ? 1 : -1;                       // 往離怪群較遠的那端先走，掃過整片場地
    spawn(t.x, dir0);
    if (g.opts.t_long || g.ovl.tornado_skill) {            // 雙龍捲（分支，或本局超載「雙生龍捲」）：第二個放在離第一個夠遠、怪最多的地方
      const t2 = densest(g, (e) => Math.abs(e.x - t.x) > r);
      spawn(t2 ? t2.x : t.x + r, -dir0);                               // 第二個反方向走，兩個交叉掃
    }
  } },
  doom: { name: '天罰', every: 18, run(g, lv) {                 // 超級魔法書的技能：天雷降罪，場上所有怪同時挨一記重雷並暈眩（Boss 不暈但吃傷害）
    const alive = g.enemies.filter((e) => !e.dead && e.x <= g.cfg.ENTER_X);
    if (!alive.length) { g.skillT.doom = 1.5; return; }                 // 沒怪就晚一點再放，不浪費
    const dmg = (3.5 + 0.5 * lv) * atkOf(g) * bookMul(g, 'doom');
    for (const e of alive) {
      hitWith(g, e, 'thunder', dmg);
      if (!e.dead && !e.def.boss) e.stun = Math.max(e.stun, g.t + 2.5);
    }
    g.events.push({ type: 'cast', el: 'thunder', sp: 0, stage: 1, x: alive[0].x, radius: 400, kind: 'blast', arrowBlast: true, skill: 'doom' });
    for (const e of alive.slice(0, 12)) g.events.push({ type: 'bolt', x1: e.x, i1: e.id, sky: true, x2: e.x, i2: e.id });
  } },
  bolt: { name: '落雷', every: 5, run(g, lv) {               // 從天上劈下幾道雷，隨機劈中場上的怪
    const alive = g.enemies.filter((e) => !e.dead && e.x <= g.cfg.ENTER_X);
    const n = 2 + lv + (g.opts.b_more ? 3 : 0) + (g.ovl.bolt_skill ? 2 : 0);              // 超載「連環雷」+2 道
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
    const r = 120 * (g.opts.i_wide ? 1.5 : 1) * (g.ovl.ice_skill ? 1.5 : 1);                 // 超載「冰封大地」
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
    g.events.push({ type: 'cast', el: 'water', sp: 0, stage: 1, x: t.x, radius: r, kind: 'blast', arrowBlast: true, skill: 'ice' });
    if (comboOn(g, 'frost_fire')) {                        // 冰火兩重天：同一處馬上落兩顆火球，剛凍住的怪被火打會融化（兩倍）
      const mlv = g.skills.meteor || 1;
      for (let k = 0; k < 2; k++) {
        const x = t.x + (k ? 50 : -50);
        for (const e of enemiesNear(g, x, 90)) hitWith(g, e, 'fire', (1.1 + 0.25 * mlv) * atkOf(g) * bookMul(g, 'meteor'));
        g.events.push({ type: 'cast', el: 'fire', sp: 0, stage: 1, x, radius: 90, kind: 'blast', arrowBlast: true, skill: 'meteor', combo: 'frost_fire' });
      }
    }
    if (g.opts.i_long) {                                   // 冰原：落地處留下 5 秒冰面，裡面的怪變慢並持續受寒冰傷害
      g.zones.push({ x: t.x, r, until: g.t + 5, dps: (0.5 + 0.15 * lv) * bookMul(g, 'ice'), slow: 0.5, pull: 0, tick: 0.5, el: 'water', dur: 5, mul: 1, mark: { wet: 2 }, stun: 0, src: 'ice' });
    }
  } },
  meteor: { name: '流星火雨', every: 9, run(g, lv) {        // 幾顆火球砸在隨機怪身上，小範圍爆炸
    const n = 2 + Math.ceil(lv / 2) + (g.opts.m_more ? 2 : 0) + (g.ovl.meteor_skill ? 2 : 0);   // 超載「隕石雨」+2 顆
    for (let i = 0; i < n; i++) {
      const alive = g.enemies.filter((e) => !e.dead && e.x <= g.cfg.ENTER_X);
      if (!alive.length) break;
      const t = alive[g.rng.int(alive.length)];
      for (const e of enemiesNear(g, t.x, 90)) hitWith(g, e, 'fire', (1.1 + 0.25 * lv) * atkOf(g) * bookMul(g, 'meteor'));
      if (g.opts.m_burn) g.zones.push({ x: t.x, r: 90, until: g.t + 3, dps: 0.5 * bookMul(g, 'meteor'), slow: 1, pull: 0, tick: 0.5, el: 'fire', dur: 3, mul: 1, mark: { burn: 2 }, stun: 0, src: 'meteor' });
      g.events.push({ type: 'cast', el: 'fire', sp: 0, stage: 1, x: t.x, radius: 90, kind: 'blast', arrowBlast: true, skill: 'meteor' });
    }
  } },
  thorn: { name: '荊棘叢', every: 10, run(g, lv) {          // 在最靠近主角的怪腳下長出荊棘，減速、持續傷害、讓怪中毒
    let near = null;
    for (const e of g.enemies) if (!e.dead && (!near || e.x < near.x)) near = e;
    if (!near) return;
    const r = 140 * (g.opts.h_wide ? 1.5 : 1) * (g.ovl.thorn_skill ? 1.4 : 1), dur = (4 + lv * 0.5) * (g.ovl.thorn_skill ? 1.5 : 1);   // 超載「荊棘蔓延」
    const blaze = comboOn(g, 'fire_thorn');                // 荊棘火海：又毒又燒、傷害 x1.4
    g.zones.push({ x: near.x, r, until: g.t + dur, dps: (0.9 + 0.3 * lv) * bookMul(g, 'thorn') * (blaze ? 1.4 : 1), slow: 0.55, pull: 0, tick: 0.5, el: 'wood', dur, mul: 1, mark: blaze ? { poison: 3, burn: 2 } : { poison: 3 }, stun: 0, src: 'thorn', combo: blaze ? 'fire_thorn' : null });
    if (g.opts.h_heal) g.hero.hp = Math.min(g.hero.max, g.hero.hp + 6 + 2 * lv);
    g.events.push({ type: 'cast', el: 'wood', sp: 0, stage: 1, x: near.x, radius: r, kind: 'zone', arrowBlast: true, skill: 'thorn' });
  } },
  rock: { name: '巨岩', every: 11, run(g, lv) {             // 大石頭砸在怪最多的地方：高傷害、擊退、暈眩
    const t = densest(g);
    if (!t) return;
    const r = 130;
    for (const e of enemiesNear(g, t.x, r)) {
      hitWith(g, e, 'earth', (2.2 + 0.5 * lv) * atkOf(g) * bookMul(g, 'rock'));
      if (e.dead || e.def.boss) continue;
      e.x = Math.min(g.cfg.SPAWN_X, e.x + (g.opts.r_push ? 180 : 70));
      e.stun = Math.max(e.stun, g.t + (g.opts.r_stun ? 2 : 0.6));
    }
    g.events.push({ type: 'cast', el: 'earth', sp: 0, stage: 1, x: t.x, radius: r, kind: 'blast', arrowBlast: true, skill: 'rock' });
    if (comboOn(g, 'thunder_rock')) {                      // 雷霆巨岩：巨石落地放出連鎖閃電，電到周圍 5 隻
      const dmg = (2.2 + 0.5 * lv) * atkOf(g) * bookMul(g, 'rock') * 0.6;
      for (const o of enemiesNear(g, t.x, 320).filter((x) => !x.dead).slice(0, 5)) {
        hitWith(g, o, 'thunder', dmg);
        g.events.push({ type: 'bolt', x1: t.x, i1: t.id, x2: o.x, i2: o.id });
      }
    }
  } },
};

// 附近怪最多的那隻（技能會打在最擠的地方）
function densest(g, ok = () => true) {
  let best = null, bestN = -1;
  for (const e of g.enemies) {
    if (e.dead || e.x > g.cfg.ENTER_X || !ok(e)) continue;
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
    g.skillT[id] = s.every * Math.max(0.4, 1 - 0.08 * (lv - 1) - g.meta.cdr) * (id === 'rock' && g.ovl.rock_skill ? 0.6 : 1);   // 超載「連環巨岩」冷卻 -40%      // 等級與疾符讓冷卻變短
    g.src = id;
    const n0 = g.events.length;
    s.run(g, lv);
    for (let i = n0; i < g.events.length; i++) { g.events[i].lv = lv; g.events[i].sk = id; }   // 畫面依等級挑特效大小（進化），不影響規則
  }
}
