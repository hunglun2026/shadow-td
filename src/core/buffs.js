// 局內 buff：答題累積經驗，升級或打倒 Boss 時暫停，三選一。效果只改 g.mods 的參數。
import { BUFFS, BUFF_BY_ID, RARITY_WEIGHT } from '../data/buffs.js?v=d242c789';
import { XP_NEED } from '../data/progression.js?v=d242c789';
import { drawCard } from './hand.js?v=d242c789';
import { dealDamage, atkOf } from './damage.js?v=d242c789';

export function newMods(cfg) {
  return {
    dmg: { fire: 1, water: 1, earth: 1, wind: 1, thunder: 1, wood: 1 },     // 各元素符咒傷害倍率
    drawEvery: cfg.DRAW_EVERY, handCap: cfg.HAND_MAX,
    mergeEnergy: 1, blueChance: 0, third: false,
    haste: 0, shieldPerCorrect: 0, arrow: 1, waveShield: 0, pierce: 0,
  };
}

const EFFECT = {
  fire_up: (g) => { g.mods.dmg.fire += 0.18; },
  water_up: (g) => { g.mods.dmg.water += 0.15; },
  earth_up: (g) => { g.mods.dmg.earth += 0.18; },
  wind_up: (g) => { g.mods.dmg.wind += 0.15; },
  thunder_up: (g) => { g.mods.dmg.thunder += 0.15; },
  wood_up: (g) => { g.mods.dmg.wood += 0.2; },
  draw_fast: (g) => { g.mods.drawEvery -= 0.5; },
  cash: (g) => { g.mods.handCap += 1; drawCard(g, true); drawCard(g, true); },
  merge_energy: (g) => { g.mods.mergeEnergy += 0.25; },
  blue_chance: (g) => { g.mods.blueChance += 0.18; },
  third: (g) => { g.mods.third = true; },
  haste: (g) => { g.mods.haste += 0.4; },
  shield_correct: (g) => { g.mods.shieldPerCorrect += 5; },
  pierce: (g) => { g.mods.pierce += 1; },
  arrow_up: (g) => { g.mods.arrow += 0.25; },
  wave_shield: (g) => {
    g.mods.waveShield += 15;
    g.hero.hp = Math.min(g.hero.max, g.hero.hp + 25);
  },
};

export function xpNeed(lv) { return XP_NEED(lv); }

export function addXp(g, n = 1) {
  g.xp += n;
  while (g.xp >= xpNeed(g.lv)) {
    g.xp -= xpNeed(g.lv);
    g.lv++;
    g.pendingPicks++;
    g.events.push({ type: 'levelup', lv: g.lv });
  }
}

function rollChoices(g) {
  const pool = BUFFS.filter((b) => (g.buffs[b.id] || 0) < b.max);
  const out = [];
  while (out.length < 3 && pool.length) {
    let total = pool.reduce((a, b) => a + RARITY_WEIGHT[b.rarity], 0);
    let x = g.rng.next() * total;
    let idx = 0;
    for (; idx < pool.length; idx++) { x -= RARITY_WEIGHT[pool[idx].rarity]; if (x <= 0) break; }
    out.push(pool.splice(Math.min(idx, pool.length - 1), 1)[0].id);
  }
  return out;
}

// 有待選的升級就開一個選擇（遊戲會暫停到玩家選完）
export function openPickIfAny(g) {
  if (g.pick || g.pendingPicks <= 0) return;
  const choices = rollChoices(g);
  if (!choices.length) { g.pendingPicks = 0; return; }       // 全部疊滿了
  g.pendingPicks--;
  g.pick = { choices };
  g.events.push({ type: 'pick' });
}

export function choosePick(g, i) {
  if (!g.pick) return false;
  const id = g.pick.choices[i];
  if (!id) return false;
  g.buffs[id] = (g.buffs[id] || 0) + 1;
  EFFECT[id](g);
  g.pick = null;
  g.events.push({ type: 'buff', id, name: BUFF_BY_ID[id].name });
  return true;
}

export function rerollPick(g) {
  if (!g.pick || g.rerolls <= 0) return false;
  g.rerolls--;
  g.pick.choices = rollChoices(g);
  return true;
}

// 答對題目時才會觸發的 buff（護盾、攻速、穿透箭）
export function onCorrect(g) {
  const m = g.mods;
  if (m.shieldPerCorrect) g.hero.shield = Math.min(80, g.hero.shield + m.shieldPerCorrect);
  if (m.haste) g.hasteUntil = g.t + 4;
  if (m.pierce) {
    const targets = g.enemies.filter((e) => !e.dead).sort((a, b) => a.x - b.x).slice(0, 3 * m.pierce);
    for (const e of targets) dealDamage(g, e, 1.6 * atkOf(g));
    if (targets.length) g.events.push({ type: 'pierce', ty: targets[0].y, tx: targets[targets.length - 1].x });
  }
}
