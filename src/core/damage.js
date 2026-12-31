// 傷害與狀態的共用函式（施放、主角射箭、天書、召喚都走這裡）
// g.src 是「這次傷害來自哪」的標籤（arrow／spell／tornado／bolt／ice／tianshu／summon／quiz），結算頁用來顯示各來源傷害
import { artsDamage, artsCull } from './arts.js?v=80175227';
// 主角實際攻擊力＝存檔算出的攻擊 x 局內赤炎珠加成
export const atkOf = (g) => g.hero.atk * g.atkMul * (g.ovl && g.ovl.vamp && g.hero.hp < g.hero.max * 0.5 ? 1.25 : 1);   // 超載「血怒」

export const isDisabled = (g, e) => e.stun > g.t || e.freeze > g.t || e.stagger > g.t;

export function dealDamage(g, e, amount) {
  if (e.dead || e.x > g.cfg.ENTER_X) return;                              // 還在出生區：不受傷
  let mul = artsDamage(g, e);                                            // 神通：獵王、寒霜印
  if (e.def.shield) mul *= e.stun > g.t || e.freeze > g.t ? 1.5 : 0.5;   // 堅不可摧：被控制才破防
  const cc = g.meta.crit + g.mods.crit;                                  // 暴擊：箭與符咒都會（局外加鷹眼 buff）
  const crit = cc > 0 && g.rng.next() < Math.min(1, cc);
  let d = amount * mul * (crit ? g.meta.cdmg + g.mods.cdmg : 1) * (1 + g.mods.power);   // power：修為
  if (e.cloaked && (g.src === 'arrow' || g.src === 'quiz')) return;      // 隱形中：箭和單體技打不到，範圍技可以
  if (e.sh > 0) {                                                        // 護盾：先吃護盾，被眩暈或冰凍直接破盾
    if (isDisabled(g, e)) e.sh = 0;
    else {
      const a = Math.min(d, e.sh);
      e.sh -= a; d -= a;
      g.stats[g.src] = (g.stats[g.src] || 0) + a;
      g.events.push({ type: 'dmg', x: e.x, v: Math.round(a), id: e.id, crit: false, shield: true });
      if (d <= 0) return;
    }
  }
  if (g.env === 'overload' && g.src === 'arrow') d *= 0.8;                  // 元素過載：箭的普通傷害 -20%
  if (e.rs > 0 && e.rsHit !== g.t) d *= g.cfg.SHIELD.cut;                 // 元素護盾：沒觸發反應的傷害只剩一小部分
  const dealt = Math.max(0, Math.min(d, e.hp));                          // 傷害統計不算超出血量的部分
  g.stats[g.src] = (g.stats[g.src] || 0) + dealt;
  e.hp -= d;
  if (crit && g.ovl && g.ovl.crit_up && g.src === 'arrow' && g.rng.chance(0.25)) {         // 超載「暴擊落雷」：用 src='bolt' 避免遞迴
    const x = Math.min(Math.max(0, e.hp), atkOf(g) * 1.2);                                  // 只補打還剩的血量，不會讓血量變多
    e.hp -= x; g.stats.bolt = (g.stats.bolt || 0) + x;
    g.events.push({ type: 'bolt', x1: e.x, i1: e.id, sky: true, x2: e.x, i2: e.id });
  }
  g.events.push({ type: 'dmg', x: e.x, v: Math.round(d), id: e.id, crit });
  if (e.def.treasure) treasureCoins(g, e);
  artsCull(g, e);                                                        // 神通：斬妖令
  if (e.hp <= 0) {
    e.dead = true;
    g.kills++;
    g.events.push({ type: 'kill', x: e.x, id: e.id, boss: !!e.def.boss });
  }
}

// 寶藏怪每掉 10% 血噴一次金幣（打越多拿越多，就算讓牠跑了也不會空手）
function treasureCoins(g, e) {
  const T = g.cfg.TREASURE, steps = Math.min(10, Math.floor((1 - Math.max(0, e.hp) / e.maxHp) * 10));
  while ((e.coins || 0) < steps) {
    e.coins = (e.coins || 0) + 1;
    const v = Math.round(T.gold(g.stage) * T.coin);
    g.run.treasure += v;
    g.events.push({ type: 'treasure_coin', x: e.x, id: e.id, v });
  }
}

// 範圍內還活著的怪（飛行怪的判定範圍小一點）
export function enemiesNear(g, x, radius) {
  const out = [];
  for (const e of g.enemies) {
    if (e.dead || e.x > g.cfg.ENTER_X) continue;
    const r = e.def.flying ? radius * 0.8 : radius;
    if (Math.abs(e.x - x) <= r) out.push(e);
  }
  return out;
}

export function gainEnergy(g, el, n = 1) {
  g.energy[el] = Math.min(g.cfg.ENERGY_MAX, g.energy[el] + n);
}
