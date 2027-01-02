// 怪的出生、移動、攻擊主角
import { ENEMIES } from '../data/enemies.js?v=1f962997';
import { isDisabled, enemiesNear, dealDamage, atkOf } from './damage.js?v=1f962997';
import { onKill } from './drops.js?v=1f962997';
import { hardOf } from './boss.js?v=1f962997';
import { laneMove, dropPearl, wallWait, biteOf } from './field.js?v=1f962997';

export function spawnEnemy(g, type, hpMul, atX, swarm = false) {
  const def = ENEMIES[type];
  if (swarm) hpMul /= g.cfg.SWARM * g.cfg.SWARM_WEAK;                       // 群聚小怪：數量多、每隻弱
  const id = g.nextId++;
  const c = g.cfg;
  const big = def.size > 40;
  const e = {
    id, type, def,
    hp: def.hp * hpMul * c.ENEMY_HP_MUL, maxHp: def.hp * hpMul * c.ENEMY_HP_MUL,
    x: atX ?? c.SPAWN_X + g.rng.range(0, 60),
    y: def.flying ? g.rng.range(300, 360) : c.GROUND_Y,
    stop: def.range ? c.HERO_X + def.range + (id % 5) * 18 : def.flying ? c.HERO_X + 70 : c.STOP_X + (id % 8) * (big ? 22 : 14),
    sh: def.armor ? def.armor * def.hp * hpMul * c.ENEMY_HP_MUL : 0, cloaked: false,
    swarm, stun: 0, freeze: 0, stagger: 0, slow: 1, atkT: 0.4, dead: false,
    st: { wet: 0, burn: 0, poison: 0 },      // 元素狀態（到期時間），給元素反應用
    lx: 360, lx0: 360,                       // 左右位置（親手守牆用，跟畫面同一把尺 0~720）
    rs: 0, rsEl: null, rsHit: -1,            // 元素護盾層數、顏色、最近一次被反應打穿的時間（同一步內的傷害不打折）
  };
  if (g.f) { e.lx = e.lx0 = g.rng.range(80, 640); e.atkT = wallWait(g); if (e.def.boss) e.stop = c.HANDS_MODE.bossStop; }          // 到牆邊先啃 1.1 秒才扣血
  g.enemies.push(e);
  return e;
}

export function hurtHero(g, dmg, from = '') {
  if (g.f && from !== '') { const k = typeof from === 'number' ? (from < 240 ? 'L' : from > 480 ? 'R' : 'M') : from; g.f.by[k] = (g.f.by[k] || 0) + dmg; }      // 記血是在哪裡掉的，輸了才講得出原因
  if (g.f && typeof from === 'number') dmg *= biteOf(g);
  const h = g.hero;
  dmg *= 1 - g.meta.def;                       // 防禦：等級配點的減傷
  if (h.shield > 0) {                          // 護盾先擋
    const absorb = Math.min(h.shield, dmg);
    h.shield -= absorb;
    dmg -= absorb;
    if (dmg <= 0) return;
  }
  g.hero.hp -= dmg;
  g.events.push({ type: 'hero_hit', v: dmg, from });
  if (g.hero.hp <= 0) {
    g.hero.hp = 0;
    g.over = true;
    g.events.push({ type: 'over' });
  }
}

// Boss 波拖太久怪會狂暴：超過 ENRAGE_AT 秒後，每 ENRAGE_EVERY 秒傷害多 100%
export function enrage(g) {
  const c = g.cfg;
  if (!g.bossWave || g.waveClock <= c.ENRAGE_AT) return 1;
  return 1 + (g.waveClock - c.ENRAGE_AT) / c.ENRAGE_EVERY;
}

// 補師：每隔幾秒，幫範圍內活著的怪（含自己以外）回一點血
function updateHealers(g, dt) {
  for (const e of g.enemies) {
    const hl = e.def.heal;
    if (!hl || e.dead) continue;
    e.healT = (e.healT ?? hl.every) - dt;
    if (e.healT > 0) continue;
    e.healT = hl.every;
    let n = 0;
    for (const o of g.enemies) {
      if (o === e || o.dead || o.hp >= o.maxHp || Math.abs(o.x - e.x) > hl.range) continue;
      // Boss 與中型 Boss 只補 1/4：照最大血量百分比補，大怪會補到打不死（平衡機器人在第 8、20、32 關抓到的牆）
      o.hp = Math.min(o.maxHp, o.hp + o.maxHp * hl.pct * (o.def.boss || o.def.mini ? 0.25 : 1)); n++;
    }
    if (n) g.events.push({ type: 'heal_enemy', x: e.x, id: e.id });
  }
}

// 隱形怪切換、召喚領主召小怪
function updateSpecials(g, dt) {
  for (const e of g.enemies) {
    if (e.dead) continue;
    const ck = e.def.cloak;
    if (ck) {
      e.cloakT = (e.cloakT ?? ck.on) - dt;
      if (e.cloakT <= 0) { e.cloaked = !e.cloaked; e.cloakT = e.cloaked ? ck.off : ck.on; }
    }
    const sm = e.def.summon;
    if (sm && e.x < g.cfg.SPAWN_X - 100) {
      e.sumT = (e.sumT ?? sm.every) - dt;
      if (e.sumT <= 0) {
        e.sumT = sm.every;
        for (let i = 0; i < sm.n; i++) { const o = spawnEnemy(g, sm.type, g.hpMul, e.x + 20 + i * 22); if (g.f) o.lx = o.lx0 = Math.max(60, Math.min(660, e.lx + (i - 1) * 90)); }
        g.events.push({ type: 'summon_call', x: e.x, id: e.id });
      }
    }
  }
}

export function updateEnemies(g, dt) {
  const c = g.cfg;
  updateHealers(g, dt);
  updateSpecials(g, dt);
  let attacking = 0;
  const dmgMul = (g.f ? c.HANDS_MODE.dmg : g.charms ? c.SIMPLE_MODE.dmg * (g.plan && !g.bossWave ? c.SIMPLE_MODE.mid : 1) * (c.TOWER ? 1 : c.SIMPLE_MODE.soft[g.stage - 1] ?? 1) * (c.STUDY ? c.SIMPLE_MODE.study * Math.max(1, g.hero.max / (c.HERO.hp * 1.1)) ** 0.5 * (1 - c.EASE_STEP * Math.min(3, c.EASE)) : 1) : 1) * hardOf(g).dmg * (1 + c.STAGE_DMG * (g.stage - 1)) * (c.FUN ? 1 + (g.f || g.charms ? 0.4 : 1) * Math.min(c.FUN_DMG_MAX, c.FUN_DMG * Math.max(0, g.stage - 5)) : 1) * enrage(g);
  for (const e of g.enemies) {
    if (e.dead || isDisabled(g, e)) continue;
    if (g.f) laneMove(g, e);
    if (e.def.treasure) { moveTreasure(g, e, dt); continue; }
    if (e.x > e.stop) {
      const rush = !c.FUN ? 1 : e.x > c.ENTER_X ? c.FUN_RUSH : g.f ? c.HANDS_MODE.speed : g.charms ? c.SIMPLE_MODE.speed * (g.walk || 1) : c.FUN_SPEED;               // 娛樂模式：還沒進場的這段用衝的，不讓人乾等
      const spd = rush * (g.env === 'wind' ? 1.1 : 1) * (g.f && g.wave === 1 ? 1.1 : 1) * (g.affix === 'berserk' && e.hp < e.maxHp * 0.3 ? 1.4 : 1);   // 疾風補給：怪 +10% 速；狂暴：殘血 +40% 速
      e.x -= e.def.speed * e.slow * dt * spd * (e.def.rage && e.hp < e.maxHp * 0.5 ? 1.8 : 1);
      if (e.def.flying) e.y += (c.HERO_Y + 30 - e.y) * Math.min(1, dt * 1.2);
      continue;
    }
    if (e.def.bomb) {                                      // 自爆蟲：到位就爆，不佔攻擊名額
      e.dead = true;
      hurtHero(g, e.def.dmg * c.ENEMY_DMG_MUL * dmgMul * (e.swarm ? (g.f ? c.HANDS_MODE.swarmDmg : 1) / (c.SWARM * c.SWARM_WEAK) : 1), e.lx);
      g.events.push({ type: 'boom', x: e.x, id: e.id });
      continue;
    }
    if (g.f && e.def.boss) continue;                                                  // Boss 的攻擊在 field.js：砸紅區
    if (attacking++ >= c.MAX_ATTACKERS * (c.FUN ? c.SWARM / 1.5 : 1)) continue;
    e.atkT -= dt;
    if (e.atkT <= 0) {
      e.atkT = e.def.atkEvery;
      hurtHero(g, e.def.dmg * c.ENEMY_DMG_MUL * dmgMul * (e.swarm ? (g.f ? c.HANDS_MODE.swarmDmg : 1) / (c.SWARM * c.SWARM_WEAK) : 1) * (e.def.rage && e.hp < e.maxHp * 0.5 ? 1.6 : 1), e.lx);
    }
  }
}

// 寶藏怪：衝到 stopAt、停一下（挑釁）、掉頭逃跑；跑回出怪處就消失（不算打倒、不掉東西）
function moveTreasure(g, e, dt) {
  const T = g.cfg.TREASURE;
  if (!e.flee) {
    if (e.x > T.stopAt) { e.x -= T.dash * e.slow * dt; return; }
    e.tauntT = (e.tauntT || 0) + dt;
    if (e.tauntT >= T.taunt) { e.flee = true; g.events.push({ type: 'treasure_flee', x: e.x, id: e.id }); }
    return;
  }
  e.x += T.flee * e.slow * dt;
  if (e.x >= g.cfg.SPAWN_X + 60) { e.dead = true; e.escaped = true; g.events.push({ type: 'treasure_escape', x: e.x, id: e.id }); }
}

export function sweepDead(g) {
  if (!g.enemies.some((e) => e.dead)) return;
  for (const e of g.enemies) {
    if (!e.dead) continue;
    if (e.def.split && !e.def.bomb) {                                                  // 蜂巢分裂（2026-12-17 Gemini 討論）：越後面的關卡分裂出越多隻，單體弓箭清不完，要留範圍牌
      const n = e.def.split + (g.stage >= 12 ? 2 : 0) + (g.stage >= 30 ? 2 : 0);
      for (let i = 0; i < n; i++) { const o = spawnEnemy(g, 'beetle', g.hpMul, e.x + (i - (n - 1) / 2) * 22); if (g.f) o.lx = o.lx0 = Math.max(60, Math.min(660, e.lx + (i - (n - 1) / 2) * 44)); }
    }
    if (e.def.bomb && e.hp <= 0) {                                                     // 炸藥桶：半路被打死會連環爆炸，炸傷周圍的怪（等牠跑進怪群再引爆最賺）
      g.src = 'spell';
      for (const o of enemiesNear(g, e.x, 130)) if (o !== e && !o.dead) dealDamage(g, o, atkOf(g) * 3);
      g.events.push({ type: 'boom', x: e.x, id: e.id });
    }
    if (g.affix === 'deathshield' && !e.def.bomb && !e.escaped) {                                    // 亡語護盾：死亡時給附近 3 隻怪各自 10% 血量的護盾
      for (const o of enemiesNear(g, e.x, 160).filter((x) => x !== e).slice(0, 3)) o.sh += o.maxHp * 0.1;
    }
    if (g.f && !e.escaped && e.hp <= 0) dropPearl(g, e);
    if (!e.def.bomb && !e.escaped) onKill(g, e);                                                // 自爆蟲自己炸死，不算被打倒（不掉東西）
  }
  g.enemies = g.enemies.filter((e) => !e.dead);
}
