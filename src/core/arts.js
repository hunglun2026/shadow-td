// 神通的規則：何時給選擇、抽哪三個、選了之後各自做什麼。資料與數字在 data/arts.js。g.arts 是 null 代表沒開神通（只有單元測試會這樣）。
import { maxOf, artsOf, baseOf, artName, ART_BY_ID, PAIRS, PILLS, PILL_BY_ID, PACE } from '../data/arts.js?v=a0b07eb4';
import { pathMul } from '../data/paths.js?v=a0b07eb4';
import { styleUlt, styleUltNeed } from './styles.js?v=a0b07eb4';
import { dealDamage, enemiesNear, atkOf, inBand, shieldCap, healMul } from './damage.js?v=a0b07eb4';
import { hitWith } from './reactions.js?v=a0b07eb4';
import { drawCard, upgradeCard } from './hand.js?v=a0b07eb4';

// 三選一的節奏：一般關卡（短版波次）用簡單模式的 pace，一場約 5 次；試煉塔、每日挑戰與舊玩法照 PACE。回傳 [第一次, 之後每隔幾波, 太久沒跳幾秒補一次]
export const paceOf = (cfg) => { const p = cfg.SIMPLE && !cfg.TOWER && !cfg.DAILY && cfg.SIMPLE_MODE.pace; return p ? [p[0], p[cfg.STUDY ? 2 : 1], p[3]] : [PACE.first, PACE.every, PACE.slow]; };
// 一般關卡：第一次三選一最早幾秒、之後至少隔幾秒（開場只做「點符咒」一件事，2027-01-02 Muse 第 20 輪）
const gateOf = (g, i) => (g.plan ? g.cfg.SIMPLE_MODE.gate[i] * (g.speed || 1) : 0);
export const newArts = (cfg) => (cfg.FUN && cfg.ARTS !== false ? { have: {}, order: [], got: 0, next: paceOf(cfg)[0], due: cfg.START_PICKS || 0, q: [], cd: {}, kills: 0, casts: 0, pairs: {} } : null);
export const artLv = (g, id) => (g.arts ? g.arts.have[id] || 0 : 0);
export const val = (g, id) => { const n = artLv(g, id); return n ? ART_BY_ID[id].v[n - 1] : 0; };
export const PILL_IDS = PILLS.map((p) => p.id);
// 裝備對神通的加成：靈符加固定傷害、法冠縮短間隔
export const artPow = (g) => 1 + g.meta.skillDmg;
export const artCd = (g) => (1 - g.meta.cdr) * castCd(g);
// 簡單模式的基本功（各主角各兩種，data/arts.js）：更痛的選了幾次、弓箭手射多快、靈獸出手多快、法師的符咒與法術等多久
export const powLv = (g) => artLv(g, 'atk') + artLv(g, 'mpow') + artLv(g, 'bpow');
// 變強頁的「速度」三位都要有用（2027-01-02）：弓箭手是射箭，魔法師是法術與符咒，召喚師是靈獸；打四折，因為法術與靈獸一次的份量比一箭重
const growSpd = (g, who) => (g.who === who ? 0.4 * g.meta.spd : 0);
export const beastSpd = (g) => (1 + g.cfg.SIMPLE_MODE.spdUp * artLv(g, 'bfast') + growSpd(g, 'summoner')) * pathMul(g, 'beast');
export const castCd = (g) => (1 - g.cfg.SIMPLE_MODE.cdUp * artLv(g, 'mcd')) / (1 + growSpd(g, 'mage')) * pathMul(g, 'cd');
export const atkUpOf = (g) => (1 + g.cfg.SIMPLE_MODE.atkUp * powLv(g)) * pathMul(g, 'atk');
export const spdOf = (g) => (1 + g.cfg.SIMPLE_MODE.spdUp * artLv(g, 'spd')) * pathMul(g, 'spd');
export const multiOf = (g) => val(g, 'multi');
export const pairOn = (g, name) => !!(g.arts && g.arts.pairs[name]);
// 距離下一次抉擇還差多少（0~1，畫面的進度條用）
export const artProgress = (g) => { const a = g.arts, [p0, p1] = paceOf(g.cfg), from = a.next - (a.next === p0 ? p0 : p1); return a.due > 0 ? 1 : Math.max(0, Math.min(1, (a.got - from) / (a.next - from))); };

// 每波開始：算這波總共多重，每隻怪打倒時給自己的那一份
const weight = (def) => (def.boss ? 10 : def.mini ? 6 : def.size > 40 ? 3 : 1);
export function artsWave(g, defs) {
  if (!g.arts) return;
  const W = g.spawns.reduce((s, x) => s + (x.type === 'treasure' ? 0 : weight(defs[x.type]) / (x.swarm ? g.cfg.SWARM : 1)), 0) || 1;
  for (const x of g.spawns) x.art = x.type === 'treasure' ? 0 : weight(defs[x.type]) / (x.swarm ? g.cfg.SWARM : 1) / W;
}

export function artsKill(g, e) {
  const a = g.arts;
  if (!a) return;
  a.got += e.art || 0;
  while (a.got >= a.next && g.t >= (a.gate ?? gateOf(g, 0))) { a.gate = g.t + gateOf(g, 1); a.next += paceOf(g.cfg)[1]; a.due++; a.idle = 0; }
  const n = val(g, 'leech');
  if (n && ++a.kills >= n) {
    a.kills = 0;
    const h = g.hero, v = healMul(g) * h.max * 0.06;
    if (pairOn(g, '血盾') && h.hp >= h.max) h.shield = Math.min(shieldCap(g), h.shield + v); else h.hp = Math.min(h.max, h.hp + v);
  }
  if (artLv(g, 'corpse') && !e.def.boss && !e.def.mini && (e.boomed | 0) < (artLv(g, 'corpse') === 3 ? 3 : 1)) a.q.push({ x: e.x, lx: e.lx, id: e.id, gen: (e.boomed | 0) + 1, dmg: e.maxHp * val(g, 'corpse') });
}

// 三選一：第一次給看得見、馬上有感的；之後已經有的、跟手上湊得成相生的比較容易出現
const OPENERS = ['multi', 'storm', 'corpse', 'sword', 'echo', 'star', 'cfire', 'cbolt', 'bounce', 'spark', 'tornado', 'bolt', 'fox', 'turtle', 'tiger', 'bear', 'eagle'];
export function rollArts(g) {
  if (!g.charms) return rollFx(g, 3);
  const a = g.arts, BASE = baseOf(g.who).map((x) => x.id), base = BASE.filter((id) => (a.have[id] || 0) < maxOf(ART_BY_ID[id]));
  const snub = (a.last || []).some((id) => BASE.includes(id)) && !BASE.includes(a.took);      // 上次有基本功卻沒選：這次讓位給效果，不然同一張一直佔著
  const fresh = base.filter((id) => !(a.last || []).includes(id)), first = !g.runPicks && !a.order.length, take = first ? base : base.length && !snub ? [g.rng.pick(fresh.length ? fresh : base)] : [];      // 簡單模式：第一次三張＝自己的兩種基本功、一種效果；之後至少一張基本功
  const fx = rollFx(g, 3 - take.length, false), out = [...take, ...fx]; a.last = out;
  for (const id of base) if (out.length < 3 && !out.includes(id)) out.push(id);
  for (const p of PILLS) if (out.length < 3) out.push(p.id);
  return out;
}
function rollFx(g, count, pills = true) {
  const a = g.arts, full = a.order.length >= PACE.maxKinds;
  let pool = artsOf(g.who).filter((x) => (g.charms ? !x.old : g.f || !/^c(fire|ice|bolt)$/.test(x.id)) && (g.f || !x.hands) && (a.have[x.id] || 0) < 3 && (a.have[x.id] || !full));
  if (!a.order.length) pool = pool.filter((x) => OPENERS.includes(x.id));
  const mate = (id) => PAIRS.some((p) => (p.a === id && a.have[p.b]) || (p.b === id && a.have[p.a]));
  const wt = (x) => (a.have[x.id] ? 2 : 1) * (!a.have[x.id] && mate(x.id) ? 2.2 : 1) * (g.charms && (a.last || []).includes(x.id) ? 0.3 : 1);      // 剛剛出過沒選的，這次少出
  const out = [];
  while (out.length < count && pool.length) {
    let r = g.rng.next() * pool.reduce((s, x) => s + wt(x), 0), i = 0;
    for (; i < pool.length - 1; i++) { r -= wt(pool[i]); if (r <= 0) break; }
    out.push(pool.splice(i, 1)[0].id);
  }
  if (pills) for (const p of PILLS) if (out.length < count) out.push(p.id);
  return out;
}
export function takeArt(g, id) {
  const a = g.arts; a.took = id;
  const pill = PILL_BY_ID[id], h = g.hero;
  if (pill) {
    if (id === 'feast') h.hp = Math.min(h.max, h.hp + h.max * pill.v[0]);
    else if (id === 'pill_atk') g.atkMul += pill.v[0];
    else h.shield = Math.min(shieldCap(g), h.shield + h.max * pill.v[0]);
    g.events.push({ type: 'art', id, lv: 1, name: pill.name });
    return;
  }
  const base = ART_BY_ID[id].base;
  if (!a.have[id] && !base) a.order.push(id);
  a.have[id] = (a.have[id] || 0) + 1;
  if (g.f && a.have[id] === 3 && !a.style) a.styleDue = true;                       // 第一次圓滿：接著選打法（core/styles.js）
  if (base) { g.events.push({ type: 'art', id, lv: 1, name: `${ART_BY_ID[id].name} ${a.have[id]} 級` }); return; }
  g.events.push({ type: 'art', id, lv: a.have[id], name: artName(ART_BY_ID[id], a.have[id]) });
  for (const p of PAIRS) if (a.have[p.a] && a.have[p.b] && !a.pairs[p.name]) { a.pairs[p.name] = true; g.events.push({ type: 'art_pair', name: p.name, t: p.t }); }
}

// 傷害加成（dealDamage 開頭叫）：獵王、寒霜；順便蓋上寒霜
export function artsDamage(g, e) {
  if (!g.arts) return 1;
  let m = 1;
  if (e.def.boss || e.def.mini || e.def.size > 40) m *= g.f || g.charms ? 1 : val(g, 'giant') || 1;
  const fr = artLv(g, 'frost');
  if (fr && (g.src === 'arrow' || e.frostT > g.t)) { if (fr === 3 && e.frostT > g.t) m *= 1.3; if (g.src === 'arrow') e.frostT = g.t + 2.5; }
  return m;
}
// 鷹眼：只有箭的暴擊機率與百步穿楊的暴擊傷害
export const eyeCrit = (g) => (g.src !== 'arrow' ? 0 : g.f ? (g.f.still >= 0.4 ? [0, 0.3, 0.6, 1][artLv(g, 'eye')] : 0) : val(g, 'eye'));      // 親手守牆：站穩才會暴擊，要在安全的時候停下來
export const eyeDmg = (g) => (g.src === 'arrow' && pairOn(g, '百步穿楊') ? 1.5 : 1);
// 扣完血之後：斬妖令
export const artsCull = (g, e) => { const v = val(g, 'cull'); if (v && e.hp > 0 && e.swarm && e.hp < e.maxHp * v) { e.hp = 0; g.events.push({ type: 'cull', x: e.x, id: e.id }); } };

// 照最大血量算的傷害：固定倍率到後面關卡會沒感覺，所以神通與符咒都多一份「小怪幾成、大怪與 Boss 少很多」
// 試煉塔沒有終點，比例傷害要隨層數變弱，不然怪再硬都一樣好打、永遠爬不完
export const pctDmg = (g, e, p) => g.cfg.FUN_PCT * e.maxHp * p / (g.cfg.TOWER ? 1 + (g.wave / g.cfg.FUN_TOWER_FADE) ** 2 : 1) * (e.def.boss ? 0.06 : e.def.mini ? 0.1 : e.swarm ? 1 : 0.3);
export const alive = (g) => g.enemies.filter((e) => !e.dead && !e.cloaked && e.x <= g.cfg.ENTER_X);
const some = (g, list, n) => { const p = [...list], out = []; while (p.length && out.length < n) out.push(p.splice(g.rng.int(p.length), 1)[0]); return out; };

// 箭射出去之後：彈射與萬箭齊發
export function artsShot(g, t, base, k = 1) {
  if (!g.arts) return;
  const gi = artLv(g, 'giant');                          // 獵王：同一隻大怪中滿幾箭就炸一次，連旁邊的小怪一起
  if ((g.f || g.charms) && gi && !t.dead && t.def.size > 40 && (t.mk = (t.mk || 0) + 1) >= (g.f ? [0, 12, 9, 6] : [0, 5, 4, 3])[gi]) {
    t.mk = 0; g.events.push({ type: 'hunt', x: t.x, id: t.id, lx: t.lx, lv: gi });
    dealDamage(g, t, base * 5 + pctDmg(g, t, 0.5 + 0.2 * gi));
    for (const o of inBand(g, t.lx, 70 + gi * 40, () => enemiesNear(g, t.x, 70 + gi * 30))) if (o !== t) dealDamage(g, o, base * 2 + pctDmg(g, o, 0.3));
  }
  const n = val(g, 'bounce');
  if (n) {
    let from = t;
    for (const o of enemiesNear(g, t.x, 260).filter((x) => x !== t && !x.dead).sort((p, q) => Math.abs(p.x - t.x) + Math.abs(p.lx - t.lx) - Math.abs(q.x - t.x) - Math.abs(q.lx - t.lx)).slice(0, n)) {
      g.events.push({ type: 'arrow', tx: o.x, tid: o.id, from: from.x, fromId: from.id });
      dealDamage(g, o, base * 0.7 + pctDmg(g, o, 0.16 * k)); from = o;
    }
  }
}
export function artsVolley(g, base) {
  const lv = artLv(g, 'storm');
  if (!lv || g.hero.volleys % (lv === 3 ? 4 : 5)) return;
  const list = alive(g), n = Math.round(val(g, 'storm') * (pairOn(g, '箭海') ? 1.5 : 1));
  if (!list.length) return;
  for (let i = 0; i < n; i++) { const e = list[g.rng.int(list.length)]; if (e.dead) continue; g.events.push({ type: 'rain', x: e.x, id: e.id, i }); dealDamage(g, e, base + pctDmg(g, e, 0.2)); }
}

// 手動或自動出一張牌之後：分身、補牌、引雷。recast(x, 威力) 由 cast.js 提供，避免互相匯入
export function artsCast(g, x, linked, recast) {
  if (!g.arts) return;
  const lv = artLv(g, 'echo'), rf = val(g, 'refill');
  if (lv) for (let k = 0; k < (lv === 3 ? 2 : 1); k++) {
    const far = alive(g).filter((e) => Math.abs(e.x - x) > 60), t = far.length ? far[g.rng.int(far.length)].x : x + (k ? -80 : 80);
    recast(t, val(g, 'echo'));
  }
  if (rf && ++g.arts.casts >= rf) { g.arts.casts = 0; if (!drawCard(g)) upgradeCard(g); }
  if (linked && artLv(g, 'spark')) {
    const src = g.src; g.src = 'art';
    for (const e of some(g, alive(g), val(g, 'spark') * (pairOn(g, '雙重引雷') ? 2 : 1))) { hitWith(g, e, 'thunder', atkOf(g) * 1.6 * artPow(g) + pctDmg(g, e, 0.35)); g.events.push({ type: 'bolt', x1: e.x, i1: e.id, sky: true, x2: e.x, i2: e.id }); }
    g.src = src;
  }
}
export const ultMul = (g) => (val(g, 'ult') || 1) * styleUlt(g);
export const ultNeed = (g, need) => (artLv(g, 'ult') === 3 ? need - 1 : need) - styleUltNeed(g);
export const spellScale = (g) => val(g, 'huge') || 1;

export function every(g, id, s0, dt) { const c = g.arts.cd, secs = s0 * artCd(g); c[id] = (c[id] ?? secs * 0.35) - dt; if (c[id] > 0) return false; c[id] = secs; return true; }
export function updateArts(g, dt) {
  const a = g.arts;
  if (!a) return;
  if (!a.due && g.wave && (a.idle = (a.idle || 0) + dt) > paceOf(g.cfg)[2] / (g.runPicks ? 1 : 2) && a.lateN !== g.wave && g.t >= (a.gate ?? gateOf(g, 0))) { a.gate = g.t + gateOf(g, 1); a.idle = 0; a.lateN = g.wave; a.due++; }   // 每波最多補一次
  g.src = 'art';
  for (const b of a.q.splice(0, 6)) {                                      // 爆爆妖：一步最多處理 6 個，連環炸看得出一個接一個
    g.events.push({ type: 'corpse', x: b.x, id: b.id });
    for (const o of inBand(g, b.lx, 95, () => enemiesNear(g, b.x, 95))) { o.boomed = b.gen; dealDamage(g, o, b.dmg); if (!o.dead) { o.boomed = 0; if (pairOn(g, '冰爆') && !o.def.boss) o.freeze = Math.max(o.freeze, g.t + 0.8); } }
  }
  const fr = val(g, 'frost');
  if (fr) for (const e of g.enemies) if (e.frostT > g.t) e.slow = Math.min(e.slow, e.def.boss ? 1 - (1 - fr) / 2 : fr);
  const list = alive(g);
  if (!list.length) return;
  if (artLv(g, 'sword') && every(g, 'sword', 4, dt)) {
    const by = [...list].sort((p, q) => q.hp - p.hp);                       // 飛劍優先找血最多的
    for (let i = 0, n = val(g, 'sword'); i < n; i++) { const e = by[i % by.length]; g.events.push({ type: 'sword', x: e.x, id: e.id }); dealDamage(g, e, (atkOf(g) * 2 * artPow(g) + pctDmg(g, e, 0.85)) * (pairOn(g, '劍斬') ? 2 : 1)); }
  }
  if (artLv(g, 'star') && every(g, 'star', artLv(g, 'star') === 1 ? 7 : 5, dt)) {
    const r = 130 * (pairOn(g, '滅世') ? 1.6 : 1);
    for (let k = 0; k < val(g, 'star'); k++) {
      let best = null, bn = -1;
      for (const e of list) { if (e.dead) continue; const n = inBand(g, e.lx, r, () => enemiesNear(g, e.x, r)).length * (k ? g.rng.next() : 1); if (n > bn) { bn = n; best = e; } }
      if (!best) break;
      g.events.push({ type: 'cast', el: 'fire', sp: 0, stage: 1, x: best.x, radius: r, kind: 'blast', arrowBlast: true, skill: 'meteor', lv: artLv(g, 'star') === 3 ? 5 : 3, sk: 'meteor', lx: g.f ? best.lx : undefined });
      for (const o of inBand(g, best.lx, r * 1.1, () => enemiesNear(g, best.x, r))) hitWith(g, o, 'fire', atkOf(g) * 3 * artPow(g) + pctDmg(g, o, 0.6));
    }
  }
  const gl = artLv(g, 'guard');
  if (gl && every(g, 'guard', [9, 7, 5][gl - 1], dt)) {
    const h = g.hero; h.shield = Math.min(shieldCap(g), h.shield + h.max * val(g, 'guard'));
    g.events.push({ type: 'guard' });
    if (gl === 3) for (const e of list) if (e.x < 460 && !e.def.noKnock && !e.def.boss) { e.x += 90; e.stagger = g.t + 0.25; }
  }
}
