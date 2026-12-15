// 局內 buff：答題累積經驗，升級或打倒 Boss 時暫停，三選一。效果只改 g.mods 的參數。
import { BUFFS, BUFF_BY_ID, RARITY_WEIGHT, FILLER, EXTRA_POWER } from '../data/buffs.js?v=5cd61c7e';
import { XP_NEED } from '../data/progression.js?v=5cd61c7e';
import { CFG } from './config.js?v=5cd61c7e';
import { drawCard } from './hand.js?v=5cd61c7e';
import { dealDamage, atkOf } from './damage.js?v=5cd61c7e';

export function newMods(cfg) {
  return {
    dmg: { fire: 1, water: 1, earth: 1, wind: 1, thunder: 1, wood: 1 },     // 各元素符咒傷害倍率
    drawEvery: cfg.DRAW_EVERY, handCap: cfg.HAND_MAX,
    mergeEnergy: 1, blueChance: 0, third: false,
    haste: 0, shieldPerCorrect: 0, arrow: 1, waveShield: 0, pierce: 0,
    multi: 0, pierceArrow: 0, blast: 0, spd: 0, crit: 0, cdmg: 0, dr: 0, killHeal: 0, ench: [], power: 0,
  };
}

// 全部是主角的技能，永久疊加：選過的存在存檔，每局開始由 applyStoredBuffs 套回來
const EFFECT = {
  cultivate: (g) => { g.mods.power += 0.02; },
  multi_shot: (g) => { g.mods.multi += 1; },
  pierce_arrow: (g) => { g.mods.pierceArrow += 1; },
  blast_arrow: (g) => { g.mods.blast += 1; },
  spd_up: (g) => { g.mods.spd += 0.25; },
  arrow_up: (g) => { g.mods.arrow += 0.3; },
  crit_up: (g) => { g.mods.crit += 0.08; g.mods.cdmg += 0.2; },
  fire_arrow: (g) => { g.mods.ench.push('fire'); },
  ice_arrow: (g) => { g.mods.ench.push('water'); },
  thunder_arrow: (g) => { g.mods.ench.push('thunder'); },
  poison_arrow: (g) => { g.mods.ench.push('wood'); },
  iron_wall: (g) => { g.mods.dr += 0.08; },
  vamp: (g) => { g.mods.killHeal += 2; },
  hp_up: (g) => { const add = Math.round(g.hero.max * 0.2); g.hero.max += add; g.hero.hp += add; },
  wave_shield: (g) => {
    g.mods.waveShield += 15;
    g.hero.hp = Math.min(g.hero.max, g.hero.hp + 25);
  },
  haste: (g) => { g.mods.haste += 0.4; },
  shield_correct: (g) => { g.mods.shieldPerCorrect += 5; },
  pierce: (g) => { g.mods.pierce += 1; },
  t_wide: (g) => { g.opts.t_wide = 1; },
  t_long: (g) => { g.opts.t_long = 1; },
  t_stun: (g) => { g.opts.t_stun = 1; },
  b_more: (g) => { g.opts.b_more = 1; },
  b_para: (g) => { g.opts.b_para = 1; },
  b_chain: (g) => { g.opts.b_chain = 1; },
  i_wide: (g) => { g.opts.i_wide = 1; },
  i_long: (g) => { g.opts.i_long = 1; },
  i_shatter: (g) => { g.opts.i_shatter = 1; },
  m_more: (g) => { g.opts.m_more = 1; },
  m_burn: (g) => { g.opts.m_burn = 1; },
  h_wide: (g) => { g.opts.h_wide = 1; },
  h_heal: (g) => { g.opts.h_heal = 1; },
  r_push: (g) => { g.opts.r_push = 1; },
  r_stun: (g) => { g.opts.r_stun = 1; },
  meteor_skill: (g) => { g.skills.meteor += 1; },
  thorn_skill: (g) => { g.skills.thorn += 1; },
  rock_skill: (g) => { g.skills.rock += 1; },
  tornado_skill: (g) => { g.skills.tornado += 1; },
  bolt_skill: (g) => { g.skills.bolt += 1; },
  ice_skill: (g) => { g.skills.ice += 1; },
};

// 套用某個強化的第 level 層：超過原本上限的層數只給全部傷害加成（見 data/buffs.js）
function applyLevel(g, id, level) {
  const b = BUFF_BY_ID[id];
  if (b && b.full && level > b.full) g.mods.power += EXTRA_POWER; else EFFECT[id](g);
}

export function xpNeed(lv, q = CFG.XP_Q) { return XP_NEED(lv, q); }

// 開局把存檔裡選過的 buff 全部套回來（不認得的 id 跳過，存檔升級時不會壞）
export function applyStoredBuffs(g, stored = {}) {
  for (const [id, n] of Object.entries(stored)) {
    if (!EFFECT[id]) continue;
    for (let k = 0; k < n; k++) applyLevel(g, id, k + 1);
    g.buffs[id] = n;
  }
}

export function addXp(g, n = 1) {
  g.xp += n * (1 + g.meta.xpPct);
  while (g.xp >= xpNeed(g.lv, g.cfg.XP_Q)) {
    g.xp -= xpNeed(g.lv, g.cfg.XP_Q);
    g.lv++;
    g.pendingPicks++;
    g.events.push({ type: 'levelup', lv: g.lv });
  }
}

function rollChoices(g) {
  // 分支要先學會該技能、且技能書等級夠才出現；已學會的技能不再出現「學習」，只會出現升級用的同名選項
  const pool = BUFFS.filter((b) => b !== FILLER && (g.buffs[b.id] || 0) < b.max
    && (!b.skill || b.book === 0 || (g.skills[b.skill] > 0 && (g.meta.book[b.skill] || 0) >= b.book)));
  const out = [];
  if (pool.length < 3) out.push(FILLER.id);                    // 快疊滿了：補一個「修為」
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
  applyLevel(g, id, g.buffs[id]);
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
  g.src = 'quiz';
  if (m.shieldPerCorrect) g.hero.shield = Math.min(80, g.hero.shield + m.shieldPerCorrect);
  if (m.haste) g.hasteUntil = g.t + 4;
  if (m.pierce) {
    const targets = g.enemies.filter((e) => !e.dead).sort((a, b) => a.x - b.x).slice(0, 3 * m.pierce);
    for (const e of targets) dealDamage(g, e, 1.6 * atkOf(g));
    if (targets.length) g.events.push({ type: 'pierce', tx: targets[targets.length - 1].x, tid: targets[targets.length - 1].id });
  }
}
