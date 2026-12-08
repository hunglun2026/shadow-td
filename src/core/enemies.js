// 怪的出生、移動、攻擊主角
import { ENEMIES } from '../data/enemies.js?v=7dd8974e';
import { isDisabled } from './damage.js?v=7dd8974e';
import { onKill } from './drops.js?v=7dd8974e';

export function spawnEnemy(g, type, hpMul) {
  const def = ENEMIES[type];
  const id = g.nextId++;
  const c = g.cfg;
  const big = def.size > 40;
  g.enemies.push({
    id, type, def,
    hp: def.hp * hpMul * c.ENEMY_HP_MUL, maxHp: def.hp * hpMul * c.ENEMY_HP_MUL,
    x: c.SPAWN_X + g.rng.range(0, 60),
    y: def.flying ? g.rng.range(300, 360) : c.GROUND_Y,
    stop: def.flying ? c.HERO_X + 70 : c.STOP_X + (id % 8) * (big ? 22 : 14),
    stun: 0, freeze: 0, stagger: 0, slow: 1, atkT: 0.4, dead: false,
    st: { wet: 0, burn: 0, poison: 0 },      // 元素狀態（到期時間），給元素反應用
  });
}

export function hurtHero(g, dmg) {
  const h = g.hero;
  dmg *= (1 - g.meta.def) * (1 - g.mods.dr);   // 防禦：局外百分比減傷 x 鐵壁 buff
  if (h.shield > 0) {                          // 護盾先擋
    const absorb = Math.min(h.shield, dmg);
    h.shield -= absorb;
    dmg -= absorb;
    if (dmg <= 0) return;
  }
  g.hero.hp -= dmg;
  g.events.push({ type: 'hero_hit', v: dmg });
  if (g.hero.hp <= 0) {
    g.hero.hp = 0;
    g.over = true;
    g.events.push({ type: 'over' });
  }
}

export function updateEnemies(g, dt) {
  const c = g.cfg;
  let attacking = 0;
  for (const e of g.enemies) {
    if (e.dead || isDisabled(g, e)) continue;
    if (e.x > e.stop) {
      e.x -= e.def.speed * e.slow * dt;
      if (e.def.flying) e.y += (c.HERO_Y + 30 - e.y) * Math.min(1, dt * 1.2);
      continue;
    }
    if (attacking++ >= c.MAX_ATTACKERS) continue;
    e.atkT -= dt;
    if (e.atkT <= 0) {
      e.atkT = e.def.atkEvery;
      hurtHero(g, e.def.dmg * c.ENEMY_DMG_MUL);
    }
  }
}

export function sweepDead(g) {
  if (!g.enemies.some((e) => e.dead)) return;
  for (const e of g.enemies) if (e.dead) onKill(g, e);
  g.enemies = g.enemies.filter((e) => !e.dead);
}
