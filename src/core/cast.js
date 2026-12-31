// 施放符咒：瞬間範圍、持續區域、召喚、連鎖閃電、落雷、回復。資料在 data/spells.js。
import { spellOf, LV_MUL } from '../data/spells.js?v=eb690d77';
import { aimX } from './aim.js?v=eb690d77';
import { dealDamage, enemiesNear, atkOf, inBand, shieldCap, healMul } from './damage.js?v=eb690d77';
import { hitWith, mark } from './reactions.js?v=eb690d77';
import { chainHit, chainFinish, ultBlast } from './chain.js?v=eb690d77';
import { chargeCast, breakEl } from './boss.js?v=eb690d77';
import { heroCast } from './heroes.js?v=eb690d77';
import { HERO_OF } from '../data/heroes.js?v=eb690d77';
import { styleSpell } from './styles.js?v=eb690d77';
import { artsCast, spellScale, pctDmg } from './arts.js?v=eb690d77';

// 這張牌現在的實際強度：階級（合成與手牌滿了的補給升上去）x 連招 x 主角
function powerOf(g, el, stage, spell) {
  return {
    stage,
    mul: LV_MUL[stage - 1] * (g.chainMul || 1) * HERO_OF[g.who].spell,
    ctrl: 0.1 * (stage - 1),
    radius: (spell.radius || 90) * (1 + 0.03 * (stage - 1)) * spellScale(g),
  };
}

// 娛樂模式的符咒多一份照最大血量算的傷害，連招越長越痛（後期關卡出牌才有份量）
const share = (g, e, spell) => (g.cfg.FUN ? pctDmg(g, e, g.cfg.FUN_CARD_PCT * spell.pct * (g.chainMul || 1)) : 0);
function applyMarks(g, e, spell) {
  for (const [k, secs] of Object.entries(spell.mark || {})) mark(g, e, k, secs);
}

function applyBlast(g, spell, el, x, pw) {
  const atk = atkOf(g);
  let targets = enemiesNear(g, x, pw.radius);
  if (spell.freeze) {                       // 冰錐只凍最近的一隻
    targets.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    targets = targets.slice(0, 1);
  }
  for (const e of targets) {
    if (spell.pct) hitWith(g, e, el, spell.pct * atk * pw.mul + share(g, e, spell));
    if (e.dead) continue;
    applyMarks(g, e, spell);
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

// 閃電：劈最近的一隻，電流再跳到附近的怪
function applyChain(g, spell, el, x, pw) {
  const atk = atkOf(g);
  const first = enemiesNear(g, x, pw.radius).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  if (!first) return;
  hitWith(g, first, el, spell.pct * atk * pw.mul + share(g, first, spell));
  const c = spell.chain;
  const others = enemiesNear(g, first.x, c.range).filter((o) => o !== first)
    .sort((a, b) => Math.abs(a.x - first.x) - Math.abs(b.x - first.x)).slice(0, c.n);
  for (const o of others) {
    dealDamage(g, o, (spell.pct * atk * pw.mul + share(g, o, spell)) * c.falloff);
    g.events.push({ type: 'bolt', x1: first.x, i1: first.id, x2: o.x, i2: o.id });
  }
}

// 雷霆：從天上落下幾道閃電，隨機劈場上的怪
function applyStrike(g, spell, el, pw) {
  const atk = atkOf(g);
  const alive = g.enemies.filter((e) => !e.dead && e.x <= g.cfg.ENTER_X);
  for (let i = 0; i < spell.strike.n && alive.length; i++) {
    const e = alive.splice(g.rng.int(alive.length), 1)[0];
    hitWith(g, e, el, spell.pct * atk * pw.mul + share(g, e, spell));
    if (!e.dead && spell.strike.stun) e.stun = Math.max(e.stun, g.t + spell.strike.stun + pw.ctrl);
    g.events.push({ type: 'bolt', x1: e.x, i1: e.id, sky: true, x2: e.x, i2: e.id });
  }
}

function applyHeal(g, spell, pw) {
  const h = g.hero, c = spell.heal;
  const amount = healMul(g) * h.max * c.pct * (1 + 0.15 * (pw.stage - 1));
  h.hp = Math.min(h.max, h.hp + amount);
  h.shield = Math.min(shieldCap(g), h.shield + c.shield * pw.mul);
  g.events.push({ type: 'heal', v: Math.round(amount) });
}

export function castSpell(g, el, sp, x, stage = 1) {
  g.castStage = stage;                                           // 反應用：2 階以上的牌打出來的反應有質變（見 core/reactions.js）
  const all = !g.f || ['heal', 'strike'].includes(spellOf(el, sp).kind), go = () => castSpellInner(g, el, sp, x, stage);
  try { if (all) go(); else inBand(g, bandX(g, el), bandW(g), go); } finally { g.castStage = 0; }
}
// 親手守牆：符咒只打主角正前方那一段；Boss 蓄力中丟出打斷用的元素會自己飛向 Boss
export const bandW = (g) => Math.min(340, g.cfg.HANDS_MODE.cardW * spellScale(g));
export function bandX(g, el) { const b = (g.charge && breakEl(g) === el && g.enemies.find((e) => e.id === g.charge.id)) || (g.late && g.t < g.late.until && el === g.late.el && g.enemies.find((e) => e.id === g.late.id)); if (b) return b.lx;
  // 站偏一點也算數：正前方剛好沒怪時，自動歪向旁邊最近的那一隻（太遠還是要跑過去）
  const x = g.f.x, near = g.enemies.filter((e) => !e.dead && !e.cloaked && e.x <= g.cfg.ENTER_X).sort((p, q) => Math.abs(p.lx - x) - Math.abs(q.lx - x))[0], d = near ? Math.abs(near.lx - x) : 1e9;
  return d > bandW(g) / 2 && d < bandW(g) / 2 + 110 ? near.lx : x;
}
function castSpellInner(g, el, sp, x, stage = 1) {
  const spell = spellOf(el, sp);
  const pw = powerOf(g, el, stage, spell);
  g.nCast = (g.nCast | 0) + 1;                                   // 新手帶路用：手動施放了幾次
  g.events.push({ type: 'cast', el, sp, stage, x, radius: pw.radius, kind: spell.kind, lx: g.band ? g.band.x : undefined, lw: g.band ? g.band.w : undefined });
  if (spell.kind === 'blast') {
    applyBlast(g, spell, el, x, pw);
  } else if (spell.kind === 'zone') {
    if (spell.pct) applyBlast(g, spell, el, x, pw);
    const z = spell.zone;
    g.zones.push({ x, r: pw.radius, until: g.t + z.dur, dps: z.dps || 0, slow: z.slow || 1, pull: z.pull || 0, tick: 0.5, el, dur: z.dur, mul: pw.mul, mark: spell.mark || null, lx: g.band ? g.band.x : undefined, lw: g.band ? g.band.w : undefined });
  } else if (spell.kind === 'summon') {
    const s = spell.summon;
    g.summons.push({ x, el, until: g.t + s.dur, every: s.every, range: s.range, pct: spell.pct, mul: pw.mul, atkT: 0.3, dur: s.dur,
      lx: g.f ? g.f.x : undefined,                         // 親手守牆：靈獸留在放下的那一邊守著，人可以跑去另一邊
      heal: s.heal || null, healT: s.heal ? s.heal.every : 0 });
  } else if (spell.kind === 'chain') {
    applyChain(g, spell, el, x, pw);
  } else if (spell.kind === 'strike') {
    applyStrike(g, spell, el, pw);
  } else if (spell.kind === 'heal') {
    applyHeal(g, spell, pw);
  }
}

// 玩家把第 i 張牌放到 x 位置。auto＝系統自動出牌，不算連招
export function castFromHand(g, i, x, auto = false) {
  const card = g.hand[i];
  if (!card || g.over || g.pick) return false;
  g.src = 'spell';
  g.hand.splice(i, 1);
  let stage = card.lv;
  if (g.overFree && g.t < g.overUntil) { stage = Math.min(10, stage + 2); g.overFree = false; g.events.push({ type: 'overcast' }); }
  g.chainMul = (auto ? 1 : chainHit(g, card.el)) * styleSpell(g, g.hand.length);                    // 五行連招：接得上就越打越痛
  const mul = g.chainMul;
  castSpell(g, card.el, card.sp, x, stage);
  const linked = !auto && g.chain.n > 1, nc = g.nCast;
  artsCast(g, x, linked, (x2, k) => { g.chainMul = mul * k; g.src = 'spell'; castSpell(g, card.el, card.sp, x2, stage); });   // 神通：分身符等
  g.nCast = nc;
  g.chainMul = 1;
  heroCast(g, card.el, x, linked);                                 // 主角專長：魔法師多射大法球、召喚師叫靈獸
  const ults = g.chain.ults;
  if (!auto) chainFinish(g);
  if (!auto) chargeCast(g, card.el, g.chain.ults > ults);          // Boss 蓄力中：手動出對元素才往打斷推進（自動出牌會碰巧全中，等於放著玩就必勝）
  return true;
}

// 親手守牆：把存著的五行大招放出去（Boss 蓄力中放也算打斷）
export function useUlt(g) {
  if (!g.ultReady || g.over || g.pick) return false;
  g.ultReady = false; ultBlast(g); chargeCast(g, '', true);
  return true;
}

// 點一下就施放：自動瞄準（見 aim.js）。沒有目標就不放，牌留著，回傳 false
export function castAuto(g, i, auto = false) {
  const card = g.hand[i];
  if (!card || g.over || g.pick) return false;
  const x = g.f && !['heal', 'strike'].includes(spellOf(card.el, card.sp).kind) ? inBand(g, bandX(g, card.el), bandW(g), () => aimX(g, card)) : aimX(g, card);
  if (x === null) return false;
  return castFromHand(g, i, x, auto);
}

// 區域持續效果（減速、拉扯、持續傷害、留下狀態）與召喚物
export function updateZones(g, dt) {
  for (let i = g.zones.length - 1; i >= 0; i--) {
    const z = g.zones[i];
    if (z.until <= g.t) { g.zones.splice(i, 1); continue; }
    g.band = z.lw ? { x: z.lx, w: z.lw } : null;
    if (z.boltTick && z.tick - dt <= 0) {                          // 雷暴龍捲：每 0.5 秒從龍捲風裡劈一道雷，打一隻捲進去的怪
      const inside = enemiesNear(g, z.x, z.r).filter((e) => !e.dead);
      if (inside.length) {
        const e = inside[g.rng.int(inside.length)]; g.src = z.src;
        hitWith(g, e, 'thunder', z.boltTick * atkOf(g) + pctDmg(g, e, 0.3));
        g.events.push({ type: 'bolt', x1: e.x, i1: e.id, sky: true, x2: e.x, i2: e.id });
      }
    }
    g.src = z.src || 'spell';
    if (z.move) {                                                   // 移動的區域（龍捲風）：撞到兩端就折返
      z.x += z.move.v * dt;
      if (z.x >= z.move.hi) { z.x = z.move.hi; z.move.v = -Math.abs(z.move.v); }
      else if (z.x <= z.move.lo) { z.x = z.move.lo; z.move.v = Math.abs(z.move.v); }
    }
    z.tick -= dt;
    const doTick = z.tick <= 0;
    if (doTick) z.tick += 0.5;
    for (const e of enemiesNear(g, z.x, z.r)) {
      if (z.slow < 1) e.slow = Math.min(e.slow, z.slow);
      if (z.pull && !e.def.noKnock) {
        const dx = z.x - e.x;
        e.x += Math.sign(dx) * Math.min(z.pull * dt, Math.abs(dx));
      }
      if (!doTick) continue;
      if (z.stun && !e.def.boss) e.stun = Math.max(e.stun, g.t + z.stun);
      if (z.mark) for (const [k, secs] of Object.entries(z.mark)) mark(g, e, k, secs);
      if (z.dps) hitWith(g, e, z.el, z.dps * 0.5 * z.mul * atkOf(g) + (z.pct ? pctDmg(g, e, z.pct) : 0));
    }
  }
  g.band = null;
}

export function updateSummons(g, dt) {
  for (let i = g.summons.length - 1; i >= 0; i--) {
    const s = g.summons[i];
    if (s.until <= g.t) { g.summons.splice(i, 1); continue; }
    if (s.heal) {
      s.healT -= dt;
      if (s.healT <= 0) {
        s.healT += s.heal.every;
        g.hero.hp = Math.min(g.hero.max, g.hero.hp + healMul(g) * g.hero.max * s.heal.pct);
        g.events.push({ type: 'heal', v: Math.round(healMul(g) * g.hero.max * s.heal.pct) });
      }
    }
    s.atkT -= dt;
    if (s.atkT > 0) continue;
    const near = enemiesNear(g, s.x, s.lx === undefined ? s.range : 420).filter((e) => s.lx === undefined || Math.abs(e.lx - s.lx) < 170).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
    if (near) {
      for (const e of s.lx === undefined ? [near] : g.enemies.filter((e) => !e.dead && Math.abs(e.lx - near.lx) < 62 && Math.abs(e.x - near.x) < 60).slice(0, 5)) hitWith(g, e, s.el, s.pct * s.mul * atkOf(g));
      s.hitAt = g.t; s.hx = near.lx; s.hy = near.x;
      g.events.push({ type: 'summon_hit', x: s.x, tx: near.x, tid: near.id });
    }
    s.atkT = s.every;
  }
}
