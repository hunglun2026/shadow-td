// 施放符咒：瞬間範圍、持續區域、召喚。每個效果都只做一件事，資料在 data/spells.js。
// 局外 Lv（g.meta.spellLv）與局內 buff（g.mods）在這裡轉成傷害倍率、控場秒數、範圍。
import { spellOf } from '../data/spells.js?v=a4cc6e91';
import { SPELL_UP } from '../data/progression.js?v=a4cc6e91';
import { dealDamage, enemiesNear, gainEnergy, atkOf } from './damage.js?v=a4cc6e91';

// 這張牌現在的實際強度
function powerOf(g, el, r, spell) {
  const lv = g.meta.spellLv[el][r];
  return {
    lv,
    mul: (1 + SPELL_UP.mulPer * (lv - 1)) * g.mods.dmg[el],
    ctrl: SPELL_UP.ctrl[lv - 1],
    radius: (spell.radius || 90) * (lv >= SPELL_UP.radiusAt ? SPELL_UP.radiusMul : 1),
  };
}

function applyBlast(g, spell, x, pw) {
  const atk = atkOf(g);
  let targets = enemiesNear(g, x, pw.radius);
  if (spell.freeze) {                       // 冰錐只凍最近的一隻
    targets.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    targets = targets.slice(0, 1);
  }
  for (const e of targets) {
    if (spell.pct) dealDamage(g, e, spell.pct * atk * pw.mul);
    if (e.dead) continue;
    if (spell.freeze) e.freeze = Math.max(e.freeze, g.t + spell.freeze + pw.ctrl);
    if (spell.stun) e.stun = Math.max(e.stun, g.t + spell.stun + pw.ctrl);
    if (spell.knock && !e.def.noKnock) {
      let push = spell.knock;
      if (spell.launchChance && g.rng.chance(spell.launchChance)) {     // 吹飛：飛更遠還眩暈
        push += 70;
        e.stun = Math.max(e.stun, g.t + 1.5);
      }
      e.x = Math.min(g.cfg.SPAWN_X, e.x + push);
      e.stagger = g.t + 0.25;
    }
  }
}

export function castSpell(g, el, r, x) {
  const spell = spellOf(el, r);
  const pw = powerOf(g, el, r, spell);
  g.events.push({ type: 'cast', el, r, x, radius: pw.radius, kind: spell.kind });
  if (spell.kind === 'blast') {
    applyBlast(g, spell, x, pw);
  } else if (spell.kind === 'zone') {
    if (spell.pct) applyBlast(g, spell, x, pw);
    const z = spell.zone;
    g.zones.push({ x, r: pw.radius, until: g.t + z.dur, dps: z.dps || 0, slow: z.slow || 1, pull: z.pull || 0, tick: 0.5, el, dur: z.dur, mul: pw.mul });
  } else if (spell.kind === 'summon') {
    const s = spell.summon;
    g.summons.push({ x, until: g.t + s.dur, every: s.every, range: s.range, pct: spell.pct, mul: pw.mul, atkT: 0.3, dur: s.dur });
  }
  gainEnergy(g, el, 1 + (pw.lv >= SPELL_UP.energyAt ? SPELL_UP.energyBonus : 0));
}

// 玩家把第 i 張牌拖到 x 位置放開
export function castFromHand(g, i, x) {
  const card = g.hand[i];
  if (!card || g.over || g.pick) return false;
  g.hand.splice(i, 1);
  castSpell(g, card.el, card.r, x);
  return true;
}

// 區域持續效果（減速、拉扯、持續傷害）與召喚物攻擊
export function updateZones(g, dt) {
  for (let i = g.zones.length - 1; i >= 0; i--) {
    const z = g.zones[i];
    if (z.until <= g.t) { g.zones.splice(i, 1); continue; }
    z.tick -= dt;
    const doTick = z.tick <= 0;
    if (doTick) z.tick += 0.5;
    for (const e of enemiesNear(g, z.x, z.r)) {
      if (z.slow < 1) e.slow = Math.min(e.slow, z.slow);
      if (z.pull && !e.def.noKnock) {
        const dx = z.x - e.x;
        e.x += Math.sign(dx) * Math.min(z.pull * dt, Math.abs(dx));
      }
      if (doTick && z.dps) dealDamage(g, e, z.dps * 0.5 * z.mul * atkOf(g));
    }
  }
}

export function updateSummons(g, dt) {
  for (let i = g.summons.length - 1; i >= 0; i--) {
    const s = g.summons[i];
    if (s.until <= g.t) { g.summons.splice(i, 1); continue; }
    s.atkT -= dt;
    if (s.atkT > 0) continue;
    const near = enemiesNear(g, s.x, s.range).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
    if (near) {
      dealDamage(g, near, s.pct * s.mul * atkOf(g));
      g.events.push({ type: 'summon_hit', x: s.x, tx: near.x });
    }
    s.atkT = s.every;
  }
}
