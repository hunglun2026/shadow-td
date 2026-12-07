// 傷害與狀態的共用函式（施放、主角射箭、天書、召喚都走這裡）
// 主角實際攻擊力＝存檔算出的攻擊 x 局內赤炎珠加成
export const atkOf = (g) => g.hero.atk * g.atkMul;

export const isDisabled = (g, e) => e.stun > g.t || e.freeze > g.t || e.stagger > g.t;

export function dealDamage(g, e, amount) {
  if (e.dead) return;
  let mul = 1;
  if (e.def.shield) mul = e.stun > g.t || e.freeze > g.t ? 1.5 : 0.5;   // 堅不可摧：被控制才破防
  const d = amount * mul;
  e.hp -= d;
  g.events.push({ type: 'dmg', x: e.x, y: e.y, v: Math.round(d), id: e.id });
  if (e.hp <= 0) {
    e.dead = true;
    g.kills++;
    g.events.push({ type: 'kill', x: e.x, y: e.y, id: e.id, boss: !!e.def.boss });
  }
}

// 範圍內還活著的怪（飛行怪的判定範圍小一點）
export function enemiesNear(g, x, radius) {
  const out = [];
  for (const e of g.enemies) {
    if (e.dead) continue;
    const r = e.def.flying ? radius * 0.8 : radius;
    if (Math.abs(e.x - x) <= r) out.push(e);
  }
  return out;
}

export function gainEnergy(g, el, n = 1) {
  g.energy[el] = Math.min(g.cfg.ENERGY_MAX, g.energy[el] + n);
}
