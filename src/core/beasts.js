// 召喚師的靈獸（2026-12-31 Steve：依照當下升級，可以召喚更強的）。三選一選到哪一種，就一直帶著那一隻；再選一次就進化成大獸、神獸。
// 開場先跟一隻小靈狐，不會空手。出牌＝下令：所有靈獸馬上撲向出牌的地方再出手一次；放五行大招時全體怒吼，下一次出手威力加倍。
// 位置只有一維距離（跟怪同一把尺），左右站位由畫面決定。數字在 BEAST，文字在 data/arts.js。
import { BEASTS } from '../data/arts.js?v=9e013b1a';
import { artLv, artPow, val, beastSpd, pctDmg, pairOn, alive, every } from './arts.js?v=9e013b1a';
import { atkOf, enemiesNear, inBand, healMul } from './damage.js?v=9e013b1a';
import { hitWith } from './reactions.js?v=9e013b1a';

const L = [1, 1.5, 2.1];                                       // 三階的威力
export const BEAST = {
  spirit: { cd: 1.4, r: 70, dmg: 0.7 },                      // 開場的小靈狐
  fox: { cd: 2.6, r: [130, 180, 250], dmg: 1, pct: 0.15 },
  turtle: { cd: 1.6, r: [110, 140, 180], dmg: 0.5, pct: 0.06, slow: [0.65, 0.5, 0.35], boss: [0.85, 0.75, 0.6] },
  deer: { cd: 5, r: [90, 100, 120], dmg: 0.8, pct: 0.1 },
  tiger: { cd: 1.7, r: [0, 0, 220], dmg: 2.4, pct: 0.35 },
  eagle: { cd: 3.2, r: [120, 170, 240], dmg: 0.9, pct: 0.12, push: [45, 70, 100] },
  bear: { cd: 4.6, r: [120, 165, 230], dmg: 1.4, pct: 0.18, stun: [0.6, 0.9, 1.3] },
  pack: { cd: 9, dmg: 1.2, pct: 0.22 },
  wind: { spirit: 0.5, tiger: 0.56, fox: 0.58, eagle: 0.6, deer: 0.64, turtle: 0.62, bear: 0.72 },   // 從衝出去到打中幾秒（2027-01-02 加長：看得到牠跑過去、壓低、撲）；冷卻從蓄力開始算，輸出不變
  simple: 0.45,                                              // 簡單模式靈獸的力道：太強的話，不點符咒也滿血過關
  speed: 620, command: 0.5,                                  // 靈獸跑多快；出牌時各自的冷卻少幾秒
};
const near = (list, x) => list.reduce((b, e) => (!b || Math.abs(e.x - x) < Math.abs(b.x - x) ? e : b), null);
const front = (list) => list.reduce((b, e) => (!b || e.x < b.x ? e : b), null);
const crowd = (g, list, r) => { let b = null, n = -1; for (const e of list) { const k = inBand(g, e.lx, r * 1.1, () => enemiesNear(g, e.x, r)).length; if (k > n) { n = k; b = e; } } return b; };

export const newBeasts = (g) => (g.who === 'summoner' && g.arts ? [{ id: 'spirit', lv: 1, el: 'wood', x: g.cfg.HERO_X + 120, cd: 1, n: 0 }] : []);
// 選到靈獸（或進化）之後叫：補進場上、同步階級，並馬上出手一次
function syncBeasts(g) {
  for (const a of BEASTS) {
    const lv = artLv(g, a.id);
    if (!lv) continue;
    let b = g.beasts.find((x) => x.id === a.id);
    if (!b) { b = { id: a.id, lv: 0, el: a.beast, x: g.cfg.HERO_X + 100, cd: 0.3, n: 0 }; g.beasts.push(b); }
    if (b.lv !== lv) { b.lv = lv; b.cd = 0.3; g.events.push({ type: 'beast_up', id: a.id, lv, x: b.x }); }
  }
}
// 出牌＝下令
export function commandBeasts(g, x) { for (const b of g.beasts) { b.cd -= BEAST.command; b.goal = x; b.goalT = g.t + 0.8; } }
export function rageBeasts(g) { for (const b of g.beasts) { b.rage = true; b.cd = Math.min(b.cd, 0.35); } if (g.beasts.length) g.events.push({ type: 'beast_rage' }); }

const strike = (g, b, t) => inBand(g, t.lx, 1.15 * (([].concat(BEAST[b.id].r))[b.lv - 1] || 150), () => strikeIn(g, b, t));      // 親手守牆：只打目標附近那一段
function strikeIn(g, b, target) {
  const C = BEAST[b.id], i = b.lv - 1, k = L[i] * artPow(g) * (b.rage ? 2 : 1) * (g.charms ? BEAST.simple : 1), r0 = Array.isArray(C.r) ? C.r[i] : C.r, r = b.id === 'fox' && pairOn(g, '風助火勢') ? r0 * 1.6 : r0;
  const hit = (e, m = 1) => hitWith(g, e, b.el, (C.dmg * atkOf(g) * k + pctDmg(g, e, (C.pct || 0) * k)) * m);
  g.events.push({ type: 'beast_hit', id: b.id, lv: b.lv, x: b.x, tx: target.x, tid: target.id, r, rage: !!b.rage });
  b.rage = false; b.n++;
  if (b.id === 'tiger') {
    hit(target, pairOn(g, '猛獸搭檔') && target.stun > g.t ? 2 : 1);
    if (b.lv === 3) for (const e of enemiesNear(g, target.x, r).filter((e) => e !== target).slice(0, 3)) { g.events.push({ type: 'bolt', x1: target.x, i1: target.id, x2: e.x, i2: e.id }); hit(e, 0.4); }
    return;
  }
  for (const e of enemiesNear(g, target.x, r)) {
    hit(e);
    if (e.dead) continue;
    if (b.id === 'fox') e.st.burn = Math.max(e.st.burn, g.t + 2);
    else if (b.id === 'bear' && !e.def.boss) e.stun = Math.max(e.stun, g.t + C.stun[i]);
    else if (b.id === 'eagle' && !e.def.noKnock && !e.def.boss) { e.x += C.push[i]; e.stagger = g.t + 0.25; }
  }
}
function healDeer(g, b) {
  const h = g.hero, v = healMul(g) * h.max * val(g, 'deer') * (pairOn(g, '生命之泉') ? 2 : 1);
  if (h.hp < h.max) g.events.push({ type: 'heal', v: Math.round(v) });
  h.hp = Math.min(h.max, h.hp + v);
  if (b.lv === 3) h.shield = Math.min(h.max * 0.5, h.shield + v);
}

export function updateBeasts(g, dt) {
  if (!g.beasts.length) return;
  syncBeasts(g);
  g.src = 'beast';
  let list = alive(g); if (g.f) { const mine = list.filter((e) => Math.abs(e.lx - g.f.x) < 210 + e.def.size * 0.6); if (mine.length) list = mine; }      // 親手守牆：靈獸跟著主角，優先打主角正前方的
  const fast = g.charms ? beastSpd(g) : 1, home = g.cfg.HERO_X + 120;
  for (const b of g.beasts) {
    b.cd -= dt * fast;
    const C = BEAST[b.id], i = b.lv - 1;
    const t = !list.length ? null : b.id === 'tiger' ? list.reduce((m, e) => (e.hp > m.hp ? e : m)) : b.id === 'fox' || b.id === 'bear' ? crowd(g, list.slice(0, 40), C.r[i]) : b.id === 'spirit' ? near(list, b.x) : front(list);
    const goal = b.goalT > g.t ? b.goal : t ? Math.max(home, t.x - 45) : home;
    if (!b.wind) b.x += Math.max(-BEAST.speed * dt, Math.min(BEAST.speed * dt, goal - b.x));
    if (b.id === 'turtle') for (const e of inBand(g, g.f ? g.f.x : 0, 230, () => enemiesNear(g, b.x, C.r[i]))) e.slow = Math.min(e.slow, e.def.boss ? C.boss[i] : C.slow[i]);     // 水龜：身邊的怪一直走不快
    if (b.wind) {                                                                                  // 蓄力中：時間到才真的打下去；原本盯的那隻死了就換目前的目標
      if ((b.wind -= dt) > 0) continue;
      const w = b.aim && !b.aim.dead ? b.aim : t;
      b.wind = 0; b.aim = null;
      if (!w || w.dead) { b.cd = 0.1; continue; }
      if (b.id === 'deer') healDeer(g, b);
      strike(g, b, w);
      continue;
    }
    if (b.cd > 0 || !t || t.dead) continue;
    b.wind = BEAST.wind[b.id]; b.aim = t; b.cd = C.cd;
    g.events.push({ type: 'beast_wind', id: b.id, lv: b.lv, tx: t.x, tid: t.id, sec: b.wind });
  }
  const rl = artLv(g, 'roar');
  if (rl && list.some((e) => e.x < 640) && every(g, 'roar', val(g, 'roar'), dt)) {                         // 獸王吼：把靠近的怪嚇退，進階嚇呆，圓滿讓靈獸馬上再出手
    g.events.push({ type: 'beast_roar', lv: rl });
    for (const e of list) { if (e.def.boss || e.def.noKnock || e.x > 640) continue; e.x += 60 + 25 * rl; e.stagger = g.t + 0.3; if (rl >= 2) e.stun = Math.max(e.stun, g.t + 0.8); }
    if (rl >= 3) for (const b of g.beasts) b.cd = Math.min(b.cd, 0.1);
  }
  const lv = artLv(g, 'pack');
  if (lv && list.length && every(g, 'pack', BEAST.pack.cd, dt)) {                                    // 獸群狂奔：從城牆衝到遠處，掃過全場
    const C = BEAST.pack, two = pairOn(g, '萬獸奔騰') ? 2 : 1, k = L[lv - 1] * artPow(g) * two;
    g.events.push({ type: 'pack', n: (4 + 2 * lv) * two, lv });
    for (const e of list) { if (e.dead) continue; hitWith(g, e, 'wood', C.dmg * atkOf(g) * k + pctDmg(g, e, C.pct * k)); if (lv === 3 && !e.dead && !e.def.boss) e.stun = Math.max(e.stun, g.t + 0.8); }
  }
}
