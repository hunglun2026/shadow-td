// 玩家存檔（局外成長）。純函式，不碰 DOM；存取靠傳進來的 storage（localStorage 或測試用假物件）。
// 內容：人物 8 項屬性、3 本技能書、16 件裝備（含穿戴）、金幣與符片。符咒不再有局外等級（局內靠答題升階）。
import { HARD } from '../core/boss.js?v=221fb83f';
import { normDaily } from './daily.js?v=221fb83f';
import { normQuest, newQuest } from './quest.js?v=221fb83f';
import { newSk, migrateSkills, addBooks } from './skillbook.js?v=221fb83f';
import { HERO_UP, HERO_KEYS, HERO_GROUPS, AUTO_ORDER, PTS_PER_LV, bookFromLv, REWARD, BOOK, BADGE, SCROLL, SHARD_EXCHANGE, STAR, UNLOCK, starsFor, scrollPrice, heroVal, heroLvCost, SKILL_IDS } from '../data/progression.js?v=221fb83f';
import { heroIdOf } from '../data/heroes.js?v=221fb83f';
import { GEAR, GEAR_SLOTS, GEAR_MAX, GEAR_SAFE, GEAR_UP_COST, GEAR_DUP_REFUND, gearEff, plusOf, successRate } from '../data/gear.js?v=221fb83f';
import { ELEMENTS } from '../data/spells.js?v=221fb83f';
import { newLearn, normLearn, mergeLearn } from './learn.js?v=221fb83f';
import { BUFF_BY_ID, BUFFS } from '../data/buffs.js?v=221fb83f';
import { CFG } from '../core/config.js?v=221fb83f';

export const SAVE_KEY = 'shadow-td-profile-v1';     // 鍵名不變，內容有 v 欄位，舊存檔會自動升級
export const VERSION = 8;
export const NONE = 255;                            // 該部位沒穿裝備

export const NAME_CHANGES = 3;                  // 綽號總共可以設定幾次（含第一次，Steve 2026-12-17：可以改三次）
export const renamesLeft = (p) => Math.max(0, NAME_CHANGES - (p.renames | 0));

export function newProfile() {
  const shards = {};
  for (const el of ELEMENTS) shards[el] = 0;
  const hero = {};
  for (const k of HERO_KEYS) hero[k] = 0;
  return {
    who: 'archer',                                              // 上場的主角（data/heroes.js）
    v: VERSION, name: '', renames: 0, daily: { last: '', wk: '', n: 0, wkDone: false }, ling: 0, shards, hero, book: { tornado: 0, bolt: 0, ice: 0 },
    gear: { lv: new Array(GEAR.length).fill(0), eq: new Array(GEAR_SLOTS.length).fill(NONE) },
    hard: {}, stars: {}, funCleared: 0, towerBest: 0, waves: {},                              // 娛樂模式通關到第幾關；waves：還沒通關的關卡最遠打到第幾波
    runs: 0, best: 0, correct: 0, cleared: 0, scrolls: 0, bought: 0,   // scrolls：幸運卷軸數量；bought：商店買過幾張（決定價格）
    lv: 1, xp: 0, buffs: {}, picks: 0, learn: newLearn(), ach: {}, bosses: 0, bestStreak: 0, fixed: 0, quest: newQuest(), sk: newSk(),   // ach：領過的成就；其餘三個是成就用的累計   // learn：學習紀錄（meta/learn.js）
                                    // v8 永久成長：人物等級、經驗、選過的強化（id→層數）、還沒選的升級次數
           // cleared：已通關到第幾關
  };
}

// 這個功能開放了沒（兩種模式取通關較多的那個）
export const unlocked = (p, key) => Math.max(p.cleared, p.funCleared | 0) >= UNLOCK[key];

// 穿在身上的裝備加成：{ 欄位: 數值 }
export function gearStats(p) {
  const s = {};
  p.gear.eq.forEach((id) => {
    if (id === NONE) return;
    const lv = p.gear.lv[id], it = GEAR[id];
    if (lv > 0) s[it.stat] = (s[it.stat] || 0) + it.per * gearEff(lv);
  });
  return s;
}

// 從存檔算出實際用的數值（人物屬性＋裝備）
export function derive(p) {
  const badge = Math.max(p.cleared, p.funCleared | 0);         // 通關徽章：兩種模式取通關較多的（娛樂模式通關也算成長，Steve 2026-12-10）
  const gs = gearStats(p), x = (k) => gs[k] || 0;
  const val = (k) => heroVal(k, p.hero[k]);
  return {
    atk: val('atk') * (1 + x('atkPct')) * (1 + BADGE.atk * badge), hp: val('hp') * (1 + x('hpPct')) * (1 + BADGE.hp * badge), shield: val('shield') + x('shield'),
    spd: val('spd') + x('spd'), crit: Math.min(1, val('crit') + x('crit')), cdmg: val('cdmg') + x('cdmg'),
    def: Math.min(0.6, val('def') + x('def')), regen: val('regen') + x('regen'),
    xpPct: x('xpPct'), quizXp: x('quizXp'), lingPct: x('lingPct'), drawSpd: x('drawSpd'),
    skillDmg: x('skillDmg'), cdr: Math.min(0.5, x('cdr')), startShield: x('startShield'), shardPct: x('shardPct'),
    book: p.book,
  };
}

// 戰力：只是給學生看「變強了多少」的數字
export function power(p) {
  const d = derive(p);
  const books = Object.values(p.book).reduce((a, b) => a + b, 0), gears = p.gear.lv.reduce((a, b) => a + b, 0);
  return Math.round(d.atk + d.hp / 2 + d.shield + d.spd * 200 + d.crit * 300 + (d.cdmg - 1.5) * 100 + d.def * 300 + d.regen * 5 + books * 10 + gears * 8);
}

// ---- 人物屬性升級 ----
export function heroCost(p, key) {
  const u = HERO_UP[key];
  return p.hero[key] >= u.max ? null : heroLvCost(key, p.hero[key]);
}
export function upgradeHero(p, key) {
  const cost = heroCost(p, key);
  if (cost === null || p.ling < cost) return false;
  p.ling -= cost;
  p.hero[key] += 1;
  return true;
}

// ---- 配點（2026-12-17，像天堂）：人物每升 1 級 PTS_PER_LV 點，加在 5 種能力上；一點＝組內每項屬性各 +1 級 ----
const GROUP_BY_ID = Object.fromEntries(HERO_GROUPS.map((g) => [g.id, g]));
export const groupLv = (p, id) => Math.min(...GROUP_BY_ID[id].keys.map((k) => p.hero[k]));          // 分組等級＝組內最低的那項
export const groupMax = (id) => Math.min(...GROUP_BY_ID[id].keys.map((k) => HERO_UP[k].max));
export const ptsEarned = (p) => Math.max(0, (p.lv - 1) * PTS_PER_LV);
export const ptsSpent = (p) => HERO_GROUPS.reduce((a, g) => a + groupLv(p, g.id), 0);
export const ptsFree = (p) => ptsEarned(p) - ptsSpent(p);
export function addPoints(p, id, n = 1) {
  const g = GROUP_BY_ID[id], room = groupMax(id) - groupLv(p, id), k = Math.min(n, ptsFree(p), room);
  if (k <= 0) return 0;
  for (const key of g.keys) p.hero[key] = groupLv(p, id) + k;
  return k;
}
export function resetPoints(p) { for (const key of HERO_KEYS) p.hero[key] = 0; }                 // 洗點免費（國小到高中的學生，配錯不該被罰）
// 剩下的點數平均分給 5 種能力（照 AUTO_ORDER 輪流）
export function autoPoints(p) {
  let n = 0;
  for (let progress = true; progress && ptsFree(p) > 0;) {
    progress = false;
    for (const id of AUTO_ORDER) if (addPoints(p, id) > 0) { n++; progress = true; }
  }
  return n;
}
export function syncBooks(p) { const b = bookFromLv(p.lv); for (const id of Object.keys(BOOK.skills)) p.book[id] = b; }
// 舊存檔與外來咒語整理成新規則：①分組內各項拉齊到最低的那項（多的折金幣）②配的點超過可用點數就全部洗掉、金幣退還③技能書等級改跟人物等級④符片、卷軸換金幣
export function normGrowth(p) {
  const back = (key, from, to) => { for (let l = from; l < to; l++) p.ling += heroLvCost(key, l); };
  for (const g of HERO_GROUPS) { const m = groupLv(p, g.id); for (const k of g.keys) { back(k, m, p.hero[k]); p.hero[k] = m; } }
  if (ptsSpent(p) > ptsEarned(p)) { for (const k of HERO_KEYS) { back(k, 0, p.hero[k]); p.hero[k] = 0; } }
  for (const id of Object.keys(BOOK.skills)) if ((p.book[id] | 0) !== bookFromLv(p.lv)) for (let l = 0; l < (p.book[id] | 0); l++) p.ling += BOOK.ling(l);   // 技能書等級已經跟人物等級一致就不是舊購買，不退（整理兩次結果要一樣）
  syncBooks(p);
  const sh = ELEMENTS.reduce((a, el) => a + (p.shards[el] | 0), 0);
  if (sh) { p.ling += sh * SHARD_EXCHANGE.lingEach; for (const el of ELEMENTS) p.shards[el] = 0; }
  if (p.scrolls > 0) { p.ling += p.scrolls * SCROLL.gold; p.scrolls = 0; }
  if (p.runes && typeof p.runes === 'object') {                                    // 符石已取消：背包裡的每顆折 2000 金幣（Lv1）、每高一級再 x3，然後清掉
    for (const [k, n] of Object.entries(p.runes)) p.ling += (n | 0) * 2000 * 3 ** Math.max(0, (parseInt(k.replace(/\D+/g, ''), 10) || 1) - 1);
    delete p.runes; delete p.sock;
  }
  return p;
}
// 一鍵變強：剩下的點數自動分配＋穿著的裝備能強化就強化（便宜的先）
export function autoUpgrade(p) {
  let n = autoPoints(p);
  for (let guard = 0; guard < 500; guard++) {
    const ids = p.gear.eq.filter((id) => id !== NONE && gearCost(p, id) !== null).sort((a, b) => gearCost(p, a) - gearCost(p, b));
    if (!ids.length || p.ling < gearCost(p, ids[0])) break;
    enhanceGear(p, ids[0]); n++;
  }
  return n;
}

// ---- 符片：全部元素算在一起用（優先扣該技能對應的元素） ----
export const totalShards = (p) => ELEMENTS.reduce((a, el) => a + p.shards[el], 0);
function spendShards(p, n, prefer) {
  const order = [prefer, ...ELEMENTS.filter((e) => e !== prefer)];
  for (const el of order) {
    const take = Math.min(n, p.shards[el]);
    p.shards[el] -= take;
    n -= take;
  }
}

// ---- 技能書 ----
export function bookCost(p, id) {
  const lv = p.book[id];
  return lv >= BOOK.max ? null : { ling: BOOK.ling(lv), shards: BOOK.shards(lv), el: BOOK.skills[id] };
}
export function canBook(p, id) {
  const c = bookCost(p, id);
  return !!c && p.ling >= c.ling && totalShards(p) >= c.shards;
}
export function upgradeBook(p, id) {
  if (!canBook(p, id)) return false;
  const c = bookCost(p, id);
  p.ling -= c.ling;
  spendShards(p, c.shards, c.el);
  p.book[id] += 1;
  return true;
}

// ---- 裝備 ----
// 得到一件裝備：沒有就獲得（該部位沒穿就自動穿上）；重複掉落只在安定值以內幫忙加 1 級，之後換成金幣
export function addGear(p, id) {
  const it = GEAR[id];
  const lv = p.gear.lv[id];
  if (lv > 0 && plusOf(lv) >= GEAR_SAFE) { p.ling += GEAR_DUP_REFUND; return { id, lv, refund: GEAR_DUP_REFUND }; }
  const isNew = lv === 0;
  p.gear.lv[id] += 1;
  if (p.gear.eq[it.slot] === NONE) p.gear.eq[it.slot] = id;
  return { id, lv: p.gear.lv[id], isNew };
}
export function equipGear(p, id) {
  if (p.gear.lv[id] <= 0) return false;
  p.gear.eq[GEAR[id].slot] = id;
  return true;
}
// 下一次強化要多少金幣；沒有這件或已經 +99 就是 null
export function gearCost(p, id) {
  const lv = p.gear.lv[id];
  return lv <= 0 || lv >= GEAR_MAX ? null : GEAR_UP_COST(plusOf(lv));     // 2026-12-17：強化一定成功、不會爆炸，最高 +99（Steve 要求維持 +99）
}
// 強化一次。回傳 { ok:false } 金幣不夠；{ ok:true, result:'up', lv } 成功；{ ok:true, result:'boom' } 爆炸（裝備永久消失）。rand 可傳固定亂數來測試
export function enhanceGear(p, id) {
  const c = gearCost(p, id);
  if (c === null || p.ling < c) return { ok: false };
  p.ling -= c;
  p.gear.lv[id] += 1;
  return { ok: true, result: 'up', lv: p.gear.lv[id] };
}

// ---- 符片兌換金幣：每次換 SHARD_EXCHANGE.batch 片 ----
export function exchangeShards(p) {
  const n = SHARD_EXCHANGE.batch;
  if (totalShards(p) < n) return false;
  spendShards(p, n, ELEMENTS[0]);
  p.ling += n * SHARD_EXCHANGE.lingEach;
  return true;
}

// ---- 商店：幸運卷軸，很貴，越買越貴 ----
export const scrollCost = (p) => (p.bought >= SCROLL.shopMax || p.scrolls >= 255 ? null : scrollPrice(p.bought));
export function buyScroll(p) {
  const c = scrollCost(p);
  if (c === null || p.ling < c) return false;
  p.ling -= c; p.scrolls++; p.bought++;
  return true;
}

// ---- 結算：一局結束把獎勵寫進存檔 ----
export const HARD_BONUS = (stage, k) => (100 + 30 * stage) * k;
export function settleRun(p, run) {
  const cleared = Math.max(0, run.wave - 1);
  const parts = {
    waves: cleared * REWARD.perWave,
    boss: run.boss.mini * REWARD.mini + run.boss.big * REWARD.big,
    quiz: Math.min(REWARD.correctCap, run.correct * REWARD.perCorrect * (run.study ? 2 : 1)),
    treasure: run.treasure | 0,                                          // 寶藏怪噴的金幣
  };
  const tw = !!run.tower;                                                 // 試煉塔：只記最高層數與里程碑獎勵，不動關卡進度、星星
  const dly = !!run.daily;                                                // 每日挑戰：只領每日獎勵，不動主線進度、不給通關獎勵與星級寶箱（不然天天重玩就是無限金幣）
  parts.clear = run.won && !dly ? REWARD.clear * run.stage : 0;           // 通關獎勵，關卡越後面越多
  const hard = run.fun && !dly && !tw ? Math.max(0, Math.min(HARD.length - 1, run.hard | 0)) : 0;      // 自選難度：金幣加成；每關每個難度第一次通關另有獎金
  const base = (parts.waves + parts.boss + parts.quiz + parts.clear + parts.treasure) * HARD[hard].gold;
  let hardBonus = 0;
  if (hard && run.won) { p.hard = p.hard || {}; for (let k = (p.hard[run.stage] | 0) + 1; k <= hard; k++) hardBonus += HARD_BONUS(run.stage, k); p.hard[run.stage] = Math.max(p.hard[run.stage] | 0, hard); p.ling += hardBonus; }
  const ling = Math.round(base * (1 + derive(p).lingPct));
  p.ling += ling;
  let stars = 0, chest = 0;
  if (run.won && !dly) {
    const sk = (run.fun ? 'f' : 'n') + run.stage, had = p.stars[sk] || 0;
    stars = starsFor(run.hp || 0);
    for (let s = Math.max(2, had + 1); s <= stars; s++) chest += STAR.chest[s](run.stage);
    p.stars[sk] = Math.max(had, stars);
    p.ling += chest;
  }
  for (const el of ELEMENTS) p.shards[el] += run.shards[el] || 0;
  const gear = (run.gear || []).map((id) => addGear(p, id));
  const gotScrolls = run.scrolls || 0;
  p.ling += gotScrolls * SCROLL.gold;                                      // 卷軸改成直接換金幣
  p.runs += 1;
  const study = run.fun || !run.learn ? { right: 0, wrong: 0, added: 0, fixed: 0 } : mergeLearn(p.learn = normLearn(p.learn), run.learn, run.day);   // 娛樂模式不記學習
  p.bosses = (p.bosses | 0) + ((run.boss && run.boss.mini) | 0) + ((run.boss && run.boss.big) | 0);
  if (!run.fun) p.bestStreak = Math.max(p.bestStreak | 0, run.streak | 0);
  p.fixed = (p.fixed | 0) + study.fixed;
  if (run.lv) { p.lv = run.lv; p.xp = run.xp; p.buffs = { ...run.buffs }; p.picks = run.picks || 0; for (const k of Object.keys(p.buffs)) if (k.endsWith('_skill')) delete p.buffs[k]; }   // xxx_skill 只是技能列顯示用，不存
  let tower = null;
  if (tw) {                                                                // 試煉塔：到達的樓層＝撐到的波（倒在那層，算到達但沒通過）；破紀錄經過 10 的倍數層送技能書
    const old = p.towerBest | 0, reach = Math.max(0, run.wave - 1), books = [], floors = [];
    for (let f = old + 1; f <= reach; f++) if (f % 10 === 0) { books.push(SKILL_IDS[(f / 10 - 1) % SKILL_IDS.length]); floors.push(f); }
    p.towerBest = Math.max(old, reach);
    run = { ...run, books: [...(run.books || []), ...books] };
    tower = { reach, best: p.towerBest, newBest: reach > old, books, floors };
  }
  addBooks(p, run.books);
  const shardGold = ELEMENTS.reduce((a, el) => a + p.shards[el], 0) * SHARD_EXCHANGE.lingEach;     // 符片沒有用途了（技能書取消），直接換金幣
  if (shardGold) { p.ling += shardGold; for (const el of ELEMENTS) p.shards[el] = 0; }
  syncBooks(p);   // 局內升的等級與強化永久留著
  if (!run.fun) p.correct += run.correct;
  const newBest = run.wave > p.best;
  p.best = Math.max(p.best, run.wave);
  const key = run.fun ? 'funCleared' : 'cleared';          // 兩種模式的關卡進度分開（排行榜只看答題模式）
  const newStage = !dly && !!run.won && run.stage > p[key];
  if (run.won && !dly) p[key] = Math.min(CFG.MAX_STAGE, Math.max(p[key], run.stage));
  const wk = (run.fun ? 'f' : 'n') + run.stage;
  if (!dly && !tw) { if (run.won) delete p.waves[wk]; else if (run.stage > p[key]) p.waves[wk] = Math.max(p.waves[wk] || 0, run.wave); }
  return { hard, hardBonus, tower, books: [...(run.books || [])], shardGold, study, stars, chest, ling, parts, shards: { ...run.shards }, gear, cleared, newBest, newStage, scrolls: gotScrolls };
}

// ---- 存取 ----
export function loadProfile(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    return (raw && parseProfile(JSON.parse(raw))) || newProfile();
  } catch (e) { return newProfile(); }
}
// 外來的存檔物件（本機或雲端）：升級成新格式並檢查，不合格回 null
export function parseProfile(obj) {
  try {
    const p = migrate(JSON.parse(JSON.stringify(obj)));
    if (p) padGear(p);
    if (!validate(p)) return null;
    p.funCleared = Math.min(CFG.MAX_STAGE, p.funCleared | 0); p.waves = p.waves || {}; p.stars = p.stars || {};      // 舊存檔沒有這兩欄
    p.towerBest = Math.max(0, Math.min(100000, p.towerBest | 0));                                              // 試煉塔最高層（2026-12-18 新增；舊存檔沒有）
    p.hard = Object.fromEntries(Object.entries(p.hard && typeof p.hard === 'object' ? p.hard : {}).map(([k, v]) => [k | 0, v | 0]).filter(([k, v]) => k > 0 && k <= CFG.MAX_STAGE && v > 0 && v < HARD.length));   // 自選難度紀錄（2026-12-31 新增）
    p.who = heroIdOf(p);                                                                                       // 舊存檔沒有選過主角
    p.learn = normLearn(p.learn);                                                                                // 舊存檔沒有學習紀錄
    if (p.scrolls > 0) { p.ling += p.scrolls * SCROLL.gold; p.scrolls = 0; }                                    // 舊存檔的卷軸換成金幣
    p.ach = p.ach && typeof p.ach === 'object' ? p.ach : {}; p.bosses = p.bosses | 0; p.bestStreak = p.bestStreak | 0; p.fixed = p.fixed | 0;   // 舊存檔沒有成就欄位
    migrateSkills(p); normGrowth(p); p.quest = normQuest(p.quest);                                                                                             // 配點、技能等級、符片、卷軸（2026-12-17 簡化）
    p.daily = normDaily(p.daily);                                                                              // 舊存檔沒有每日挑戰紀錄
    p.renames = Math.max(0, Math.min(NAME_CHANGES, p.renames | 0)) || (p.name ? 1 : 0);                        // 舊存檔沒有改名次數：已經有綽號的算用掉 1 次
    return p;
  } catch (e) { return null; }
}
export function saveProfile(storage, p) {
  try { storage.setItem(SAVE_KEY, JSON.stringify(p)); return true; } catch (e) { return false; }
}

// 舊存檔只有 4 件裝備、4 個欄位：補成現在的數量（新增的欄位是空的）
function padGear(p) {
  if (!p || !p.gear || !Array.isArray(p.gear.lv) || !Array.isArray(p.gear.eq)) return;
  while (p.gear.lv.length < GEAR.length) p.gear.lv.push(0);
  while (p.gear.eq.length < GEAR_SLOTS.length) p.gear.eq.push(NONE);
}

// 舊存檔升級成新格式，進度不丟（舊的符咒等級已取消，直接丟掉）
function migrate(p) {
  if (!p || typeof p !== 'object') return null;
  if (p.v === VERSION) return p;
  if (p.v === 7) return { ...p, v: VERSION, lv: 1, xp: 0, buffs: {}, picks: 0 };    // v7 → v8：加永久成長欄位，其他不動
  if (p.v === 6) return migrate({ ...p, v: 7, scrolls: 0, bought: 0 });
  if (p.v === 4 || p.v === 5) {                                       // v4／v5 有 16 件裝備，只留弓衣戒符各一件，其他折成金幣
    const keep = [0, 4, 8, 12], n = { ...p, v: VERSION, lv: 1, xp: 0, buffs: {}, picks: 0, cleared: p.cleared || 0, ling: p.ling, scrolls: 0, bought: 0 };
    n.gear = { lv: keep.map((id) => Math.min(GEAR_MAX, (p.gear && p.gear.lv && p.gear.lv[id]) || 0)), eq: new Array(GEAR_SLOTS.length).fill(NONE) };
    n.gear.lv.forEach((lv, s) => { if (lv > 0) n.gear.eq[s] = s; });
    ((p.gear && p.gear.lv) || []).forEach((lv, id) => { if (!keep.includes(id)) n.ling += 100 * lv; });
    return n;
  }
  if (p.v < 1 || p.v > 3) return null;
  const n = newProfile();
  n.name = p.name || ''; n.ling = p.ling; n.runs = p.runs; n.best = p.best; n.correct = p.correct;
  for (const k of HERO_KEYS) n.hero[k] = (p.hero && p.hero[k]) || 0;
  for (const el of ELEMENTS) n.shards[el] = (p.shards && p.shards[el]) || 0;
  if (p.book) n.book = { tornado: p.book.tornado || 0, bolt: p.book.bolt || 0, ice: p.book.ice || 0 };
  return n;
}

function validate(p) {
  if (!p || p.v !== VERSION || typeof p.ling !== 'number' || p.ling < 0 || !(p.cleared >= 0 && p.cleared <= 255) || !(p.scrolls >= 0 && p.scrolls <= 255) || !(p.bought >= 0 && p.bought <= 255)) return false;
  for (const k of HERO_KEYS) if (!(p.hero[k] >= 0 && p.hero[k] <= HERO_UP[k].max)) return false;
  if (!p.book || Object.keys(BOOK.skills).some((k) => !(p.book[k] >= 0 && p.book[k] <= BOOK.max))) return false;
  for (const el of ELEMENTS) if (!(p.shards[el] >= 0)) return false;
  if (!(p.lv >= 1) || !(p.xp >= 0) || !(p.picks >= 0) || !p.buffs || typeof p.buffs !== 'object') return false;
  for (const [id, n] of Object.entries(p.buffs)) if (!BUFF_BY_ID[id] || !(n >= 0 && n <= BUFF_BY_ID[id].max)) return false;
  const g = p.gear;
  if (!g || g.lv.length !== GEAR.length || g.eq.length !== GEAR_SLOTS.length) return false;
  if (g.lv.some((lv) => !(lv >= 0 && lv <= GEAR_MAX))) return false;
  return g.eq.every((id, s) => id === NONE || (GEAR[id] && GEAR[id].slot === s && g.lv[id] > 0));
}

// ---- 備份咒語：把存檔壓成短碼（含檢查碼），換電腦或被清掉時貼回來還原 ----
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const SALT = [115, 104, 97, 100, 111, 119, 45, 116, 100];            // 檢查碼的鹽，只擋隨手亂改
const CODE_GEAR = 4;                                                   // 備份咒語只存前 4 件裝備與前 4 個欄位（第 5 格「法冠」2026-12-17 才加，不在咒語裡，還原後是空的）
const BODY = 1 + HERO_KEYS.length + 4 + ELEMENTS.length * 2 + 5 + 1 + 2 + 3 + CODE_GEAR + CODE_GEAR;   // v7 的位元組數
// 備份咒語裡強化的順序：照 BUFFS 的順序（修為另外存）。之後新增強化只能加在 BUFFS 最後面，不然舊咒語會對錯
const BUF_ORDER = BUFFS.filter((x) => x.max !== Infinity);
const EXT = 1 + 2 + 3 + 1 + 2 + Math.ceil(BUF_ORDER.length / 2);       // v8 咒語：每個強化半個位元組（最多 15 層）
const EXT9 = 1 + 2 + 3 + 1 + 2 + BUF_ORDER.length;                       // v9 咒語：每個強化一個位元組（強化上限提高到 99 層）
const CODE_V = 9;

function crc16(bytes) {
  let c = 0xffff;
  for (const b of [...SALT, ...bytes]) {
    c ^= b << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c;
}

export function exportCode(p) {
  const b = [CODE_V];
  for (const k of HERO_KEYS) b.push(p.hero[k]);
  const ling = Math.min(0xffffffff, Math.floor(p.ling)), u16 = (n) => Math.min(0xffff, n | 0);          // 超過欄位寬度就卡在最大值，不要繞回 0
  b.push((ling >>> 24) & 255, (ling >>> 16) & 255, (ling >>> 8) & 255, ling & 255);
  for (const el of ELEMENTS) b.push((u16(p.shards[el]) >> 8) & 255, u16(p.shards[el]) & 255);
  b.push((u16(p.runs) >> 8) & 255, u16(p.runs) & 255, Math.min(255, p.best), (u16(p.correct) >> 8) & 255, u16(p.correct) & 255, p.cleared, p.scrolls, p.bought);
  b.push(p.book.tornado, p.book.bolt, p.book.ice);
  b.push(...p.gear.lv.slice(0, CODE_GEAR), ...p.gear.eq.slice(0, CODE_GEAR));
  // v8：娛樂關卡固定 1 位元組，再接永久成長（等級 2、經驗 3、待選 1、修為 2、其他強化每個半位元組）
  b.push(p.funCleared | 0, (p.lv >> 8) & 255, p.lv & 255);
  const xp = Math.min(0xffffff, Math.floor(p.xp));
  b.push((xp >> 16) & 255, (xp >> 8) & 255, xp & 255, Math.min(255, p.picks));
  const cul = Math.min(0xffff, p.buffs.cultivate || 0);
  b.push(cul >> 8, cul & 255);
  for (const x of BUF_ORDER) b.push(Math.min(255, p.buffs[x.id] || 0));
  const c = crc16(b);
  b.push(c >> 8, c & 255);
  return encode(b).match(/.{1,4}/g).join('-');
}

export function importCode(text) { const p = importCodeRaw(text); if (p) delete p.sk; return p ? migrateSkills(normGrowth(p)) : p; }
function importCodeRaw(text) {
  const s = String(text || '').toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (!s.length || [...s].some((ch) => !ALPHA.includes(ch))) return null;
  let bits = '';
  for (const ch of s) bits += ALPHA.indexOf(ch).toString(2).padStart(5, '0');
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  if (bytes.length === BODY + EXT9 + 2 && bytes[0] === CODE_V) return importV8(bytes, bits, true);
  if (bytes.length === BODY + EXT + 2 && bytes[0] === VERSION) return importV8(bytes, bits, false);
  const legacy = bytes.length === BODY;                                                     // v6 舊咒語：少了卷軸與商店兩個欄位（2 個位元組）
  const hasFun = bytes.length === BODY + 3;
  if ((bytes.length !== BODY + 2 && !hasFun && !legacy) || /1/.test(bits.slice(bytes.length * 8))) return null;     // 長度要剛好，補位的位元一定是 0
  const bl = legacy ? BODY - 2 : (hasFun ? BODY + 1 : BODY);
  const body = bytes.slice(0, bl), crc = (bytes[bl] << 8) | bytes[bl + 1];
  if (crc16(body) !== crc || body[0] !== (legacy ? 6 : 7)) return null;
  const p = newProfile();
  let i = 1;
  for (const k of HERO_KEYS) p.hero[k] = body[i++];
  p.ling = ((body[i] << 24) | (body[i + 1] << 16) | (body[i + 2] << 8) | body[i + 3]) >>> 0; i += 4;
  for (const el of ELEMENTS) { p.shards[el] = (body[i] << 8) | body[i + 1]; i += 2; }
  p.runs = (body[i] << 8) | body[i + 1]; i += 2;
  p.best = body[i++];
  p.correct = (body[i] << 8) | body[i + 1]; i += 2;
  p.cleared = body[i++];
  if (!legacy) { p.scrolls = body[i++]; p.bought = body[i++]; }
  p.book = { tornado: body[i], bolt: body[i + 1], ice: body[i + 2] }; i += 3;
  p.gear.lv = body.slice(i, i + CODE_GEAR); i += CODE_GEAR;
  p.gear.eq = body.slice(i, i + CODE_GEAR);
  padGear(p);
  if (hasFun) p.funCleared = body[bl - 1];
  lockStars(p);
  return validate(p) ? p : null;
}

// 咒語裡沒有星級（放進去咒語會長到學生抄不完）：還原時已通關的關卡一律當作三星，三星寶箱不能靠還原咒語重領
function lockStars(p) {
  for (let st = 1; st <= p.cleared; st++) p.stars['n' + st] = 3;
  for (let st = 1; st <= (p.funCleared | 0); st++) p.stars['f' + st] = 3;
}

// v8 咒語：前面跟 v7 一樣（以 v7 版號解），後面接永久成長
function importV8(bytes, bits, wide) {
  if (/1/.test(bits.slice(bytes.length * 8))) return null;
  const bl = BODY + (wide ? EXT9 : EXT), body = bytes.slice(0, bl);
  if (crc16(body) !== ((bytes[bl] << 8) | bytes[bl + 1])) return null;
  const v7 = body.slice(0, BODY);
  v7[0] = 7;
  const c = crc16(v7), p = importCodeRaw(encode([...v7, c >> 8, c & 255]));
  if (!p) return null;
  let i = BODY;
  p.funCleared = body[i++];
  p.lv = (body[i] << 8) | body[i + 1]; i += 2;
  p.xp = (body[i] << 16) | (body[i + 1] << 8) | body[i + 2]; i += 3;
  p.picks = body[i++];
  const cul = (body[i] << 8) | body[i + 1]; i += 2;
  p.buffs = {};
  if (cul) p.buffs.cultivate = cul;
  BUF_ORDER.forEach((x, k) => { const n = wide ? body[i + k] : (body[i + (k >> 1)] >> (k % 2 ? 0 : 4)) & 15; if (n) p.buffs[x.id] = n; });
  lockStars(p);
  return validate(p) ? p : null;
}

function encode(b) {
  let bits = '';
  for (const x of b) bits += x.toString(2).padStart(8, '0');
  while (bits.length % 5) bits += '0';
  let s = '';
  for (let i = 0; i < bits.length; i += 5) s += ALPHA[parseInt(bits.slice(i, i + 5), 2)];
  return s;
}
