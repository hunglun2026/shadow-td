// Boss 蓄力大招（2026-12-31，娛樂模式與試煉塔）：以前 Boss 只會走過來挨打，沒有要看懂、要反應的招。
// 規則：Boss 與中型 Boss 每隔一段時間蓄力，亮出 1~3 個元素；時間內照順序打出這些元素的牌就打斷（Boss 暈眩、掉一段血、給金幣）。
// 放出五行大招也直接打斷。沒打斷就吃招：守衛將軍、貓妖、狂戰將重擊主角，召喚領主叫一群小怪並回血。
// 公平：要的牌手上沒有就當場補，所以永遠打得斷；順序照五行相接（chain.js 的 NEXT），照著出等於順便接連招。
import { NEXT } from './chain.js?v=87a4204d';
import { dealDamage } from './damage.js?v=87a4204d';
import { ensureCard, drawCard } from './hand.js?v=87a4204d';
import { hurtHero, spawnEnemy } from './enemies.js?v=87a4204d';

export const HARD = [                                      // 自選難度：怪血量、怪傷害、金幣倍率、蓄力時間倍率
  { name: '普通', hp: 1, dmg: 1, gold: 1, time: 1 },
  { name: '困難', hp: 1.25, dmg: 1.25, gold: 1.4, time: 0.9 },
  { name: '惡夢', hp: 1.5, dmg: 1.5, gold: 2, time: 0.8 },
  { name: '地獄', hp: 1.9, dmg: 1.8, gold: 3, time: 0.7 },
];
export const hardOf = (g) => HARD[g.cfg.HARD | 0] || HARD[0];
export const CLUTCH = 1.8;                                  // 蓄力條最後幾秒算「壓秒」，畫面把這一段畫成金色
const SLACK = 0.25;                                         // 畫面上的條子空了之後還有這麼久才真的吃招，看著條子出手不會差一點點
export const chargeLeft = (g) => Math.max(0, (g.charge.until - g.t) / (g.speed || 1) - (g.f ? SLACK : 0));      // 玩家看到的剩餘秒數
export const inGold = (g) => !!(g.f && g.charge && chargeLeft(g) < CLUTCH);
const SKILL = { general: '震地重擊', warlord: '狂暴重斬', summoner: '蟲群召喚', cat: '飛撲' };

const stepsOf = (g, e) => (e.def.mini ? 1 : Math.min(3, 1 + (g.stage >= 6 ? 1 : 0) + (g.stage >= 25 ? 1 : 0)));

function begin(g, e) {
  if (g.charms) {                                                                // 簡單模式：蓄力一律用冰符打斷，蓄力時冰符馬上好
    const dur = (g.cfg.BOSS.time + (g.stage <= 3 ? 2.5 : 0)) * hardOf(g).time * (g.speed || 1);
    g.charge = { id: e.id, need: ['water'], i: 0, until: g.t + dur, dur, name: SKILL[e.type] || '大招' }; if (g.cfg.STUDY || g.stage <= 2) g.charms.cd.ice = 0;      // 前兩關與答題模式：冰符馬上好，一定打得斷。第 3 關起要自己留著，冰符還在等就吃這一招（2027-01-02 Muse：永遠打得斷，Boss 只是血包）
    g.events.push({ type: 'charge', id: e.id, x: e.x, name: g.charge.name }); return;
  }
  const B = g.cfg.BOSS, n = stepsOf(g, e), els = [...new Set(g.hand.map((c) => c.el))];
  const need = [els.length ? g.rng.pick(els) : g.rng.pick(Object.keys(NEXT))];
  while (need.length < n) need.push(g.rng.pick(Object.keys(NEXT[need[need.length - 1]])));
  for (const el of new Set(need)) ensureCard(g, el, need);
  const dur = (B.time + B.perStep * (n - 1) + (g.stage <= 3 ? 2.5 : 0)) * hardOf(g).time * (g.speed || 1);      // 快轉時給一樣的真實時間
  g.charge = { id: e.id, need, i: 0, until: g.t + dur, dur, name: SKILL[e.type] || '大招' };
  g.events.push({ type: 'charge', id: e.id, x: e.x, name: g.charge.name });
}

// 三選一先等一下：蓄力的結果（打斷或吃招）要讓玩家看完，才准跳面板（2027-01-01 Muse 兩次都被蓋住，以為沒打斷是面板害的）
const later = (g, e) => { if (g.charms) for (const o of g.enemies) if (o !== e && (o.def.boss || o.def.mini)) o.chT = Math.max(o.chT ?? 0, 9); };      // 兩隻輪流放招，中間隔開，不要接在一起看不懂誰在放
const hush = (g, s = g.charms ? 2.6 : 1.3) => {  g.quiet = Math.max(g.quiet || 0, g.t + s * (g.speed || 1)); };

const ensureCards = (g, n) => { while (n-- > 0 && drawCard(g)); };
// 打斷：暈眩、掉最大血量的一段、給金幣
function broken(g, e) {
  const B = g.cfg.BOSS, v = Math.round(B.gold(g.stage) * hardOf(g).gold);
  const left = g.f && g.charge ? chargeLeft(g) : 99, clutch = g.f && left < CLUTCH;       // 壓秒打斷：進了金色段才打斷，補兩張牌
  if (g.f && g.charge) g.bestClutch = Math.min(g.bestClutch ?? 99, left);
  if (clutch) { g.clutch = (g.clutch | 0) + 1; ensureCards(g, 2); }
  hush(g); later(g, e); g.charge = null; g.breaks = (g.breaks | 0) + 1; g.run.treasure += v;
  e.stun = Math.max(e.stun, g.t + B.stun);
  g.events.push({ type: 'charge_break', id: e.id, x: e.x, v, clutch });
  const src = g.src; g.src = 'brk'; dealDamage(g, e, e.maxHp * B.breakPct); g.src = src;
}

// 沒打斷：吃招
function land(g, e) {
  const B = g.cfg.BOSS;
  g.late = { el: g.charge.need[g.charge.i], until: g.t + 1.5 * (g.speed || 1), id: e.id }; hush(g); later(g, e); g.charge = null; g.hits = (g.hits | 0) + 1;
  const ev = { type: 'charge_hit', id: e.id, x: e.x, name: SKILL[e.type] || '大招' }, hp0 = g.hero.hp; g.events.push(ev);
  if (e.def.summon) {
    for (let i = 0; i < B.horde; i++) spawnEnemy(g, 'beetle', g.hpMul, Math.min(g.cfg.SPAWN_X, e.x + 20 + (i % 5) * 26), true);
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * B.heal);
  }
  const k = (e.def.mini ? 0.5 : 1) * (e.def.summon ? 0.5 : 1);
  hurtHero(g, g.hero.max * Math.min(B.dmgMax, B.dmg + B.dmgPer * (g.stage - 1)) * k * Math.sqrt(hardOf(g).dmg)); ev.blocked = g.hero.hp >= hp0;      // 護盾全擋：畫面不裂牆
}

// 每出一張牌叫一次；ult＝這張剛好放出五行大招
export function chargeCast(g, el, ult) {
  const c = g.charge;
  if (!c) { if (g.late && g.t < g.late.until && el === g.late.el) { g.events.push({ type: 'charge_late', id: g.late.id }); g.late = null; } return; }      // 牌對了但慢一步：說清楚是太晚，不是打錯
  const e = g.enemies.find((x) => x.id === c.id && !x.dead);
  if (!e) { g.charge = null; return; }
  if (ult) { broken(g, e); return; }
  if (el !== c.need[c.i]) { g.events.push({ type: 'charge_wrong', id: e.id, x: e.x, need: c.need[c.i] }); return; }      // 出錯不罰，時間照走，但要講清楚該打哪個
  c.i++;
  if (c.i >= c.need.length) broken(g, e); else g.events.push({ type: 'charge_step', id: e.id, x: e.x, el });
}
// 簡單模式：點冰符就打斷
export function chargeBreak(g) { const c = g.charge, e = c && g.enemies.find((x) => x.id === c.id && !x.dead); if (e) broken(g, e); }
// 這張牌是不是現在要拿來打斷的（畫面用來標示）
export const breakEl = (g) => (g.charge ? g.charge.need[g.charge.i] : '');

export function updateBoss(g, dt) {
  const B = g.cfg.BOSS;
  if (!g.cfg.FUN || !B) return;
  if (g.charge) {
    const e = g.enemies.find((x) => x.id === g.charge.id && !x.dead);
    if (!e) g.charge = null;
    else if (g.t >= g.charge.until) land(g, e);
    return;
  }
  if (g.charms && g.bossWave && g.t >= (g.escortAt ?? 0) && g.spawnI >= g.spawns.length) {      // 護衛打完了就再來一小群，不讓 Boss 一隻站著挨打
    const [n, every] = g.cfg.SIMPLE_MODE.escort, b = g.enemies.find((e) => e.def.boss && !e.dead);
    if (b && g.enemies.filter((e) => !e.dead).length <= 3) { g.escortAt = g.t + every; for (let i = 0; i < n + Math.min(4, g.stage >> 2); i++) spawnEnemy(g, i % 3 ? 'beetle' : 'runner', g.hpMul, undefined, true); }
  }
  if (g.t < (g.starHold || 0)) return;                                               // 星星大招正在放，晚一點再蓄力
  for (const e of g.enemies) {
    if (e.dead || !(e.def.boss || e.def.mini) || e.x > g.cfg.ENTER_X - 40 || e.stun > g.t || e.freeze > g.t) continue;
    e.chT = (e.chT ?? B.first) - dt;
    if (e.chT <= 0 && g.dangers && g.dangers.length) continue;                       // 紅圈還在就先不蓄力，一次只考一件事
    if (e.chT <= 0) { e.chT = B.every; begin(g, e); return; }
  }
}
