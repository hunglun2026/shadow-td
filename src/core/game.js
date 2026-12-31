// 遊戲核心：只有資料與規則，不碰畫面（Node 機器人與瀏覽器共用）
import { CFG } from './config.js?v=caebc897';
import { makeRng } from './rng.js?v=caebc897';
import { ELEMENTS } from '../data/spells.js?v=caebc897';
import { waveSpec, hpMulOf } from '../data/waves.js?v=caebc897';
import { newProfile, derive } from '../meta/profile.js?v=caebc897';
import { drawCard } from './hand.js?v=caebc897';
import { updateZones, updateSummons } from './cast.js?v=caebc897';
import { refreshCombos } from './skills.js?v=caebc897';
import { lookOf } from '../data/daily.js?v=caebc897';
import { spawnEnemy, updateEnemies, sweepDead } from './enemies.js?v=caebc897';
import { updateHero } from './hero.js?v=caebc897';
import { updateTeam } from './team.js?v=caebc897';
import { UNLOCK } from '../data/progression.js?v=caebc897';
import { modifiersOf } from '../data/modifiers.js?v=caebc897';
import { newTianshu, updateTianshu } from './tianshu.js?v=caebc897';
import { newQuiz, answerQuiz } from './quiz.js?v=caebc897';
import { updateSkills } from './skills.js?v=caebc897';
import { newMods, openPickIfAny, applyStoredBuffs } from './buffs.js?v=caebc897';
import { newLog } from '../meta/learn.js?v=caebc897';
import { newChain, openingEls } from './chain.js?v=caebc897';
import { updateBoss, hardOf } from './boss.js?v=caebc897';
import { newArts, artsWave, updateArts } from './arts.js?v=caebc897';
import { autoCastStep } from './autocast.js?v=caebc897';
import { GEAR } from '../data/gear.js?v=caebc897';
import { ENEMIES } from '../data/enemies.js?v=caebc897';

export { castFromHand, castAuto } from './cast.js?v=caebc897';
export { activateTianshu, canActivate } from './tianshu.js?v=caebc897';
export { answerQuiz } from './quiz.js?v=caebc897';
export { choosePick, rerollPick } from './buffs.js?v=caebc897';

// profile：玩家存檔（局外成長）。沒給就用全新角色
export function newGame(seed = Date.now(), cfgOverride = {}, profile = null) {
  const cfg = { ...CFG, ...cfgOverride };
  if (cfg.FUN) cfg.ENTER_X = cfg.FUN_ENTER_X;                          // 娛樂模式：交戰線往前移，怪群衝到場地中間才開打，不會一進場就死在最上面
  if (cfg.FUN && !('SWARM' in cfgOverride)) cfg.SWARM = cfg.FUN_SWARM(Math.max(1, cfg.stage | 0));   // 娛樂模式：怪更多、每隻更弱
  const rng = makeRng(seed);
  const prof = profile || newProfile();
  const meta = derive(prof);
  const g = {
    stats: {}, src: 'arrow', cfg, rng, seed, meta, t: 0, over: false, kills: 0, nextId: 1, events: [],
    stage: Math.max(1, cfg.stage | 0 || 1), won: false, wave: 0, waveT: 8, waveClock: 0, spawns: [], spawnI: 0, hpMul: 1,
    hero: { hp: meta.hp, max: meta.hp, atk: meta.atk, shield: 0, cd: 0.5, volleys: 0 },
    atkMul: 1, hasteUntil: 0, overUntil: 0, overFree: false, skills: { tornado: 0, bolt: 0, ice: 0, meteor: 0, thorn: 0, rock: 0 }, skillT: {}, opts: {},
    hand: [], enemies: [], zones: [], summons: [],
    energy: Object.fromEntries(ELEMENTS.map((el) => [el, 0])), reactions: 0,
    tianshu: newTianshu(), quiz: null, drawT: cfg.DRAW_EVERY,
    mods: newMods(cfg), buffs: {}, xp: 0, lv: 1, pendingPicks: 0, pick: null, rerolls: 1,
    run: { treasure: 0, tSeen: 0, tKilled: 0, scrolls: 0, books: [], gear: [], shards: Object.fromEntries(ELEMENTS.map((el) => [el, 0])), boss: { mini: 0, big: 0 }, sinceShard: 0, fireOrbs: 0 },
  };
  // 隊伍：弓箭手一開始就有；魔法師、召喚師依通關進度加入（兩種模式取通關較多的，同 profile.unlocked）；cfg.TEAM 可強制指定（測試與模擬用）
  const prog = Math.max(prof.cleared | 0, prof.funCleared | 0);
  g.team = cfg.TEAM || ['archer', ...(prog >= UNLOCK.mage ? ['mage'] : []), ...(prog >= UNLOCK.summoner ? ['summoner'] : [])];
  g.chain = newChain();
  g.mageT = 1.2; g.summonT = 3;
  g.ovl = {}; g.ovlPicked = {}; g.runPicks = 0; g.ovKills = 0; g.ovHasteUntil = 0;      // 本局超載：只在這一局生效
  g.quiz = newQuiz(rng, prof.learn || null);
  g.learnLog = newLog();                                                  // 這局的答題紀錄，結算時併進存檔的 learn
  const md = modifiersOf(g.stage);                                          // 天象詞綴（第 21 關起）；cfg.ENV／cfg.AFFIX 可強制指定（測試用）
  g.env = cfg.ENV ?? (md ? md.env.id : ''); g.affix = cfg.AFFIX ?? (md ? md.affix.id : '');
  if (md && cfg.ENV === undefined) g.events.push({ type: 'modifiers', env: md.env.name, envShort: md.env.short, affix: md.affix.name, affixShort: md.affix.short });
  g.look = cfg.DAILY ? lookOf(cfg.DAILY) : null;                          // 每日挑戰的專屬場地（只影響畫面）
  g.autoT = cfg.FUN_EVERY * (g.env === 'wind' ? 0.8 : 1);
  g.mods.drawEvery = cfg.DRAW_EVERY / (1 + meta.drawSpd) / (g.env === 'wind' ? 1.2 : 1);   // 靈巧戒；疾風補給再快 20%
  g.drawT = g.mods.drawEvery;
  g.hero.shield = meta.startShield;                                       // 護符：開局就有護盾
  // 永久成長：人物等級、經驗、選過的強化、還沒選的升級都從存檔接著來（Steve 2026-12-09）
  g.lv = prof.lv || 1; g.xp = prof.xp || 0; g.pendingPicks = (prof.picks || 0) + (cfg.FUN ? 0 : cfg.START_PICKS || 0); g.arts = newArts(cfg); if (g.arts) g.rerolls = 2;   // START_PICKS：每日挑戰「開局三強化」
  applyStoredBuffs(g, prof.buffs);
  // 技能：只有「裝備」的技能會帶進戰鬥（2026-12-17 撿書制）。skillFull＝真實等級（最高 999，管傷害倍率）；g.skills＝形狀等級（最高 5，管顆數、持續時間、進化）。
  // 另外把 xxx_skill 記進 g.buffs 只是給技能列顯示用（沒有 EFFECT，不會重複套用，結算時也會被濾掉）
  g.skillFull = {};
  const sk = prof.sk || { lv: {}, slot: [] };
  if (sk.lv && sk.lv.doom > 0) { g.skillFull.doom = sk.lv.doom; g.skills.doom = Math.min(5, sk.lv.doom); }      // 天罰：學會就帶著，不佔技能欄
  for (const id of sk.slot) { const lv = sk.lv[id] | 0; if (lv > 0) { g.skillFull[id] = lv; g.skills[id] = Math.min(5, lv); g.buffs[id + '_skill'] = g.skills[id]; } }
  refreshCombos(g);                                                     // 組合技：帶進戰鬥的技能湊得出哪些（data/combos.js）
  // 開局「天官賜福」：隨機給 4 份符能（每份 1 或 2 點）
  for (let i = 0; i < 4; i++) g.energy[rng.pick(ELEMENTS)] += 1 + rng.int(2);
  g.events.push({ type: 'roulette' });
  if (cfg.FUN && cfg.FUN_START) { g.waveT = cfg.FUN_START.wait; for (const el of openingEls(g, cfg.FUN_START.cards)) drawCard(g, false, el); }   // 娛樂模式：一開場手上就有牌可以想
  return g;
}

// 打到目前為止可以帶走的東西：每過一波就暫存一次，中途關掉分頁下次補發（不含通關寶箱，也不動亂數）
export function snapshot(g, gear = [...g.run.gear]) {
  return { hp: g.hero.hp / g.hero.max, fun: g.cfg.FUN, daily: !!g.cfg.DAILY, tower: !!g.cfg.TOWER, hard: g.cfg.HARD | 0, scrolls: g.run.scrolls, wave: g.wave, stage: g.stage, won: g.won, boss: { ...g.run.boss }, correct: g.quiz.correct, shards: { ...g.run.shards }, gear,
    lv: g.lv, xp: g.xp, buffs: { ...g.buffs }, picks: Math.max(0, g.pendingPicks + (g.pick && (!g.arts || g.pick.perm) ? 1 : 0) - (g.arts ? 0 : Math.max(0, (g.cfg.START_PICKS || 0) - (g.runPicks || 0)))),
    learn: JSON.parse(JSON.stringify(g.learnLog)), day: g.cfg.today || '', streak: g.quiz.maxStreak, books: [...g.run.books], treasure: g.run.treasure };      // today 由 main.js 給（核心不讀時鐘）    // 永久成長（存檔直接用這些值）
}

// 這局結束時要交給結算的數字
export function runResult(g) {
  const gear = [...g.run.gear];
  if (g.cfg.DAILY) { /* 每日挑戰：不送通關寶箱裝備（每日獎勵另外發） */ }
  else if (g.won) gear.push(g.rng.int(GEAR.length), g.rng.int(GEAR.length));  // 通關寶箱：2 件
  else if (g.wave >= 8) gear.push(g.rng.int(GEAR.length));                // 沒通關但撐到第 8 波，額外送一件
  return { ...snapshot(g, gear), stats: { ...g.stats }, time: g.t };
}

// 試煉塔（cfg.TOWER，2026-12-18）：一層＝一波，沒有終點；每 10 層一輪，第 10 層是 Boss 層（打倒 Boss 才進下一層）。
// 難度：每 TOWER.floorsPerStage 層當作關卡 +1，出怪組成與血量照一般關卡的公式。
// g.wn＝這一輪的第幾波（一般關卡就是 g.wave），g.bossWave＝這波是不是 Boss 波；出怪、血量、怪潮、狂熱都看這兩個
function startWave(g) {
  g.wave++;
  g.waveT = g.cfg.WAVE_LEN;
  g.waveClock = 0;
  g.spawnI = 0;
  const tw = g.cfg.TOWER, last = tw ? 10 : g.cfg.STAGE_WAVES;
  if (tw) { g.stage = 1 + Math.floor((g.wave - 1) / tw.floorsPerStage); if (g.wave % 10 === 1) g.run.tSeen = 0; }   // 每一輪寶藏鼠重新算
  g.wn = tw ? ((g.wave - 1) % 10) + 1 : g.wave;
  g.bossWave = g.wn >= last;
  g.hpMul = g.cfg.HP_BASE * hpMulOf(g.wn, g.cfg.HP_GROW, g.stage, g.cfg.STAGE_GROW, [g.cfg.STAGE_TAIL_K, g.cfg.STAGE_TAIL_Q, g.cfg.EARLY_EASE, g.cfg.STAGE_BUMP]);
  if (g.cfg.FUN) {                                                       // 娛樂模式：成長是永久累積的，怪血量跟著戰力走，前幾波才不會無感
    const c = g.cfg, ref = c.FUN_ATK_REF * (1 + c.FUN_ATK_PER * (g.stage - 1));
    g.hpMul *= Math.max(1, g.hero.atk / ref) ** (c.FUN_POW_Q * (g.bossWave ? 0.5 : 1));   // Boss 波加難減半（Steve 2026-12-17：Boss 關過不了）
  }
  if (g.arts) g.hpMul *= 1 + g.cfg.FUN_RAMP * (g.stage < 5 ? 0.1 + 0.2 * g.stage : 1 + g.cfg.FUN_RAMP_STAGE * (g.stage - 5)) * ((tw ? g.wave : g.wn) - 1) ** (tw ? g.cfg.FUN_TOWER_Q : 2);   // 神通一路變強，怪也要一路變硬；試煉塔不歸零，跟著層數一直加
  g.hpMul *= hardOf(g).hp;
  g.spawns = waveSpec(g.wn, g.rng, g.stage, last, g.cfg.SWARM, g.cfg.FUN ? g.cfg.FUN_SPREAD : undefined);
  if (g.cfg.FUN) {                                                       // 娛樂模式：小怪一團一團衝進來（平均散開的話會一隻一隻被射掉，畫面永遠空空的）
    const C = g.cfg.FUN_CLUMPS;
    g.spawns.forEach((x, i) => { if (x.swarm) x.at = C[i % C.length] + g.rng.range(0, 1); });
    g.spawns.sort((a, b) => a.at - b.at);
  }
  if (g.affix === 'splitwave' && g.wn === 5) {                           // 分裂潮：第 5 波多 6 隻分裂蟲
    for (let i = 0; i < 6; i++) g.spawns.push({ at: g.rng.range(1, 9), type: 'splitter', swarm: false });
    g.spawns.sort((a, b) => a.at - b.at);
  }
  const T = g.cfg.TREASURE;                                               // 寶藏怪：第 2 波到 Boss 前，每波有機率出一隻（每關最多 perStage 隻）
  if (T && g.wn >= 2 && !g.bossWave && g.run.tSeen < T.perStage && g.rng.chance(T.chance)) {
    g.run.tSeen++;
    g.spawns.push({ at: g.rng.range(2, 6), type: 'treasure', swarm: false });
    g.spawns.sort((a, b) => a.at - b.at);
  }
  // 2026-12-17 Gemini 討論（筆記/Gemini討論-可玩度與深度-結論.md）：每關有情緒曲線。第 5 波＝怪潮壓迫（多一批疾衝鼠與甲蟲，螢幕閃紅）；倒數第二波＝狂熱時間（8 秒補牌加速 2.6 倍，把玩家存的牌一口氣轟出去）；最後一波＝Boss
  if (g.wn === 5 && !g.bossWave) {
    const more = Math.min(g.stage - 1, 10);
    for (let i = 0; i < 8 + more; i++) g.spawns.push({ at: g.rng.range(0.5, 8), type: i % 2 ? 'runner' : 'beetle', swarm: true });
    g.spawns.sort((a, b) => a.at - b.at);
    g.events.push({ type: 'surge' });
  }
  if (last >= 10 && g.wn === last - 1) { g.frenzyUntil = g.t + 8; g.events.push({ type: 'frenzy' }); }
  artsWave(g, ENEMIES);
  const h = g.hero;
  if (g.meta.regen && g.wave > 1) h.hp = Math.min(h.max, h.hp + g.meta.regen);                          // 回復
  if (g.wave % 3 === 0 && g.meta.shield) h.shield = Math.min(h.max * 0.75, h.shield + g.meta.shield);   // 護心鏡
  if (g.ovl.wave_shield && g.wave > 1) h.hp = Math.min(h.max, h.hp + h.max * 0.1);                       // 超載「重整旗鼓」
  if (g.mods.waveShield) h.shield = Math.min(h.max * 0.75, h.shield + g.mods.waveShield);               // 金鐘護體
  g.events.push({ type: 'wave', n: g.wave });
}

// 元素護盾：第 SHIELD.from 關起，第 5 波的大甲蟲與 Boss 波的 Boss 帶護盾（只有反應能快速破）
function applyShield(g, e) {
  const S = g.cfg.SHIELD;
  if (!S || g.stage < S.from) return;
  let n = 0;
  if (e.def.boss && g.bossWave) n = g.stage >= S.lateStage ? S.bossLate : S.boss;
  else if (e.type === 'big' && g.wn === 5) n = S.elite;
  if (n) { e.rs = n; e.rsEl = ELEMENTS[g.rng.int(ELEMENTS.length)]; }
}

function spawnDue(g) {
  while (g.spawnI < g.spawns.length && g.spawns[g.spawnI].at <= g.waveClock) {
    const sp = g.spawns[g.spawnI++], type = sp.type;
    const en = spawnEnemy(g, type, ENEMIES[type].boss ? g.hpMul * g.cfg.BOSS_HP_MUL * (g.cfg.BOSS_SCALE[type] || 1) * (type === 'summoner' && g.stage >= 40 ? g.cfg.BOSS_SCALE.pair : 1) : g.hpMul, undefined, sp.swarm);   // 第 40 關起召喚領主 2 隻，各自血量打折
    applyShield(g, en); en.art = sp.art || 0;
    if (type === 'treasure') g.events.push({ type: 'treasure_in', x: en.x, id: en.id });
  }
}

// 娛樂模式：這波的怪出完又清光，就不用乾等，下一波馬上來；省下的時間換成金幣，補牌計時也照樣往前走
function earlyWave(g) {
  const E = g.cfg.EARLY;
  if (!g.cfg.FUN || !E || !g.wave || g.bossWave || g.waveT <= E.wait || g.spawnI < g.spawns.length || g.enemies.some((e) => !e.dead)) return;
  const saved = g.waveT - E.wait, v = Math.round(saved * E.gold(g.stage));
  g.waveT = E.wait; g.drawT -= saved; g.autoT -= saved;
  g.run.treasure += v;
  if (saved > 1) g.events.push({ type: 'early', v });
}

export function step(g, dt) {
  if (g.over) return;
  openPickIfAny(g);
  if (g.pick) return;                              // 三選一時整個遊戲暫停
  g.t += dt;
  g.waveT -= dt;
  g.waveClock += dt;
  if (g.cfg.FUN && g.wave && g.spawnI < g.spawns.length && !g.enemies.some((e) => !e.dead)) {   // 娛樂模式：場上清空了就直接叫下一團，不留空檔
    const skip = Math.max(0, g.spawns[g.spawnI].at - g.waveClock);
    g.waveClock += skip; g.waveT = Math.max(g.cfg.EARLY.wait, g.waveT - skip); g.drawT -= skip * 0.5; g.autoT -= skip * 0.5;
  }
  earlyWave(g);
  if (g.waveT <= 0) {
    if (g.cfg.TOWER) { if (g.bossWave && g.enemies.some((e) => e.def.boss && !e.dead)) g.waveT = 0; else startWave(g); }   // 試煉塔：Boss 層要打倒 Boss 才上樓
    else if (g.wave < g.cfg.STAGE_WAVES) startWave(g);
    else g.waveT = 0;                              // Boss 波不會再換波，要把場上的怪全清掉才通關
  }
  spawnDue(g);
  if (!g.cfg.TOWER && g.wave >= g.cfg.STAGE_WAVES && g.spawnI >= g.spawns.length && !g.enemies.some((e) => !e.dead)) {
    g.won = true; g.over = true;
    g.events.push({ type: 'win', stage: g.stage });
    return;
  }

  const fr = g.t < (g.frenzyUntil || 0) ? 2.6 : 1;      // 狂熱時間：補牌計時走得更快
  g.drawT -= dt * fr;                              // 時間補牌（保底）
  if (g.drawT <= 0) g.drawT = drawCard(g) ? g.mods.drawEvery : 0;

  if (g.cfg.FUN && (g.autoT -= dt * fr) <= 0) { g.autoT = g.cfg.FUN_EVERY * (g.env === 'wind' ? 0.8 : 1); answerQuiz(g, g.quiz.cur.ans); }   // 娛樂模式自動補給
  autoCastStep(g, dt);                             // 快轉自動出牌（開關在畫面上）

  for (const e of g.enemies) e.slow = 1;
  updateZones(g, dt);
  g.src = 'summon'; updateSummons(g, dt);
  g.src = 'tianshu'; updateTianshu(g, dt);
  updateSkills(g, dt);
  updateArts(g, dt);                               // 神通（娛樂模式）
  updateEnemies(g, dt);
  updateBoss(g, dt);                               // Boss 蓄力大招
  if (g.over) return;
  g.src = 'arrow'; updateHero(g, dt);
  updateTeam(g, dt);                               // 魔法師、召喚師（沒解鎖就什麼都不做）
  sweepDead(g);
}
