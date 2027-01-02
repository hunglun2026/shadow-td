// 遊戲核心：只有資料與規則，不碰畫面（Node 機器人與瀏覽器共用）
import { weakWave } from './weak.js?v=f7a5bbcb';
import { markBits, markCount, STYLE_AT } from './marks.js?v=f7a5bbcb';
import { shieldCap } from './damage.js?v=f7a5bbcb';
import { CFG } from './config.js?v=f7a5bbcb';
import { makeRng } from './rng.js?v=f7a5bbcb';
import { ELEMENTS } from '../data/spells.js?v=f7a5bbcb';
import { waveSpec, hpMulOf, atkRef } from '../data/waves.js?v=f7a5bbcb';
import { newProfile, derive } from '../meta/profile.js?v=f7a5bbcb';
import { drawCard } from './hand.js?v=f7a5bbcb';
import { updateZones, updateSummons } from './cast.js?v=f7a5bbcb';
import { lookOf } from '../data/daily.js?v=f7a5bbcb';
import { spawnEnemy, updateEnemies, sweepDead } from './enemies.js?v=f7a5bbcb';
import { updateHero } from './hero.js?v=f7a5bbcb';
import { newBeasts, updateBeasts } from './beasts.js?v=f7a5bbcb';
import { heroIdOf } from '../data/heroes.js?v=f7a5bbcb';
import { modifiersOf } from '../data/modifiers.js?v=f7a5bbcb';
import { newQuiz, supply, updateStars } from './quiz.js?v=f7a5bbcb';
import { updateSkills } from './skills.js?v=f7a5bbcb';
import { openPickIfAny } from './picks.js?v=f7a5bbcb';
import { newLog } from '../meta/learn.js?v=f7a5bbcb';
import { newChain, openingEls } from './chain.js?v=f7a5bbcb';
import { updateBoss, hardOf } from './boss.js?v=f7a5bbcb';
import { newArts, artsWave, updateArts } from './arts.js?v=f7a5bbcb';
import { autoCastStep } from './autocast.js?v=f7a5bbcb';
import { newCharms, updateCharms } from './charms.js?v=f7a5bbcb';
import { addXp } from './picks.js?v=f7a5bbcb';
import { XP_QUIZ } from '../data/progression.js?v=f7a5bbcb';
import { newField, updateField, assignLanes } from './field.js?v=f7a5bbcb';
import { GEAR } from '../data/gear.js?v=f7a5bbcb';
import { ENEMIES } from '../data/enemies.js?v=f7a5bbcb';

export { castFromHand, castAuto, useUlt } from './cast.js?v=f7a5bbcb';
export { useCharm } from './charms.js?v=f7a5bbcb';
export { moveTo } from './field.js?v=f7a5bbcb';
export { answerQuiz, nextQuiz } from './quiz.js?v=f7a5bbcb';
export { choosePick, rerollPick } from './picks.js?v=f7a5bbcb';

// profile：玩家存檔（局外成長）。沒給就用全新角色
export function newGame(seed = Date.now(), cfgOverride = {}, profile = null) {
  const cfg = { ...CFG, ...cfgOverride };
  if (cfg.FUN) cfg.ENTER_X = cfg.FUN_ENTER_X;                          // 娛樂模式：交戰線往前移，怪群衝到場地中間才開打，不會一進場就死在最上面
  if (cfg.FUN && !('SWARM' in cfgOverride)) cfg.SWARM = cfg.SIMPLE ? cfg.SIMPLE_MODE.swarm : cfg.FUN_SWARM(Math.max(1, cfg.stage | 0)) * (cfg.HANDS ? cfg.HANDS_MODE.swarm : 1);   // 娛樂模式：怪更多、每隻更弱
  const plan = cfg.SIMPLE && !cfg.TOWER && !('STAGE_WAVES' in cfgOverride) ? cfg.STUDY ? cfg.SIMPLE_MODE.planStudy : cfg.SIMPLE_MODE.plan : null;      // 一般關卡的短版波次；每日挑戰自己有 5 波
  if (plan) cfg.STAGE_WAVES = plan.length;
  const rng = makeRng(seed);
  const prof = profile || newProfile();
  const meta = derive(prof);
  const g = {
    stats: {}, src: 'arrow', plan, cfg, rng, seed, meta, t: 0, over: false, kills: 0, nextId: 1, events: [],
    stage: Math.max(1, cfg.stage | 0 || 1), won: false, wave: 0, waveT: 8, waveClock: 0, spawns: [], spawnI: 0, hpMul: 1,
    hero: { hp: meta.hp, max: meta.hp, atk: meta.atk, shield: 0, cd: 0.5, volleys: 0 },
    atkMul: 1, overUntil: 0, overFree: false, skillT: {},
    hand: [], enemies: [], zones: [], summons: [], beasts: [],
    reactions: 0, quiz: null, drawT: cfg.DRAW_EVERY,
    xp: prof.xp || 0, lv: prof.lv || 1, pick: null, rerolls: 2, runPicks: 0, styleAgain: markCount(prof) >= STYLE_AT,      // 帶進來的只有等級、配點與裝備（derive），神通每關從零開始
    run: { treasure: 0, tSeen: 0, tKilled: 0, scrolls: 0, gear: [], boss: { mini: 0, big: 0 }, sinceShard: 0, fireOrbs: 0 },
  };
  g.who = cfg.WHO || heroIdOf(prof);                                      // 這局上場的主角（一局只有一位）；cfg.WHO 可強制指定（測試與模擬用）
  g.chain = newChain();
  if (cfg.HANDS) { g.f = newField(); g.shots = []; g.pearls = []; g.dangers = []; cfg.FUN_EVERY = cfg.HANDS_MODE.every; }      // 親手守牆（field.js）
  if (cfg.SIMPLE) { g.charms = newCharms(); cfg.SHIELD = null; cfg.BOSS_SCALE = { ...cfg.BOSS_SCALE, ...cfg.SIMPLE_MODE.boss }; }      // 簡單模式（charms.js）
  g.arts = newArts(cfg); g.beasts = newBeasts(g);
  g.quiz = newQuiz(rng, prof.learn || null);
  g.learnLog = newLog();                                                  // 這局的答題紀錄，結算時併進存檔的 learn
  const md = modifiersOf(g.stage);                                          // 天象詞綴（第 21 關起）；cfg.ENV／cfg.AFFIX 可強制指定（測試用）
  g.env = cfg.ENV ?? (md ? md.env.id : ''); g.affix = cfg.AFFIX ?? (md ? md.affix.id : '');
  if (md && cfg.ENV === undefined) g.events.push({ type: 'modifiers', env: md.env.name, envShort: md.env.short, affix: md.affix.name, affixShort: md.affix.short });
  g.look = cfg.DAILY ? lookOf(cfg.DAILY) : null;                          // 每日挑戰的專屬場地（只影響畫面）
  g.autoT = cfg.FUN_EVERY * (g.env === 'wind' ? 0.8 : 1);
  g.drawEvery = cfg.DRAW_EVERY / (1 + meta.drawSpd) / (g.env === 'wind' ? 1.2 : 1);   // 靈巧戒；疾風補給再快 20%
  g.drawT = g.drawEvery;
  g.hero.shield = meta.startShield;                                       // 護符：開局就有護盾
  if (cfg.FUN && cfg.FUN_START) { g.waveT = g.plan ? 0 : cfg.FUN_START.wait;      /* 一般關卡一進場怪就在半路上，不乾等 */ if (!g.charms) for (const el of openingEls(g, cfg.FUN_START.cards)) drawCard(g, el); }   // 娛樂模式：一開場手上就有牌可以想
  return g;
}

// 打到目前為止可以帶走的東西：每過一波就暫存一次，中途關掉分頁下次補發（不含通關寶箱，也不動亂數）
export function snapshot(g, gear = [...g.run.gear]) {
  return { short: !!g.plan, hp: g.hero.hp / g.hero.max, low: g.f ? g.f.low ?? 1 : undefined, fun: !!g.cfg.FUN && !g.cfg.STUDY, study: !!g.cfg.STUDY, daily: !!g.cfg.DAILY, tower: !!g.cfg.TOWER, hard: g.cfg.HARD | 0, scrolls: g.run.scrolls, wave: g.wave, stage: g.stage, won: g.won, boss: { ...g.run.boss }, correct: g.quiz.correct, gear,
    lv: g.lv, xp: g.xp,
    learn: JSON.parse(JSON.stringify(g.learnLog)), day: g.cfg.today || '', streak: g.quiz.maxStreak, treasure: g.run.treasure };      // today 由 main.js 給（核心不讀時鐘）    // 永久成長（存檔直接用這些值）
}

// 這局結束時要交給結算的數字
export function runResult(g) {
  const gear = [...g.run.gear];
  if (g.cfg.DAILY) { /* 每日挑戰：不送通關寶箱裝備（每日獎勵另外發） */ }
  else if (g.won) gear.push(g.rng.int(GEAR.length), g.rng.int(GEAR.length));  // 通關寶箱：2 件
  else if (g.wave >= 0.8 * g.cfg.STAGE_WAVES) gear.push(g.rng.int(GEAR.length));                // 沒通關但撐到最後兩波，額外送一件
  return { ...snapshot(g, gear), marks: markBits(g), stats: { ...g.stats }, time: g.t };
}

// 試煉塔（cfg.TOWER，2026-12-18）：一層＝一波，沒有終點；每 10 層一輪，第 10 層是 Boss 層（打倒 Boss 才進下一層）。
// 難度：每 TOWER.floorsPerStage 層當作關卡 +1，出怪組成與血量照一般關卡的公式。
// g.wn＝這一輪的第幾波（一般關卡就是 g.wave），g.bossWave＝這波是不是 Boss 波；出怪、血量、怪潮、狂熱都看這兩個
function startWave(g) {
  g.wave++;
  g.waveT = g.cfg.WAVE_LEN;
  g.waveClock = 0;
  g.spawnI = 0;
  const tw = g.cfg.TOWER, last = tw || g.plan ? 10 : g.cfg.STAGE_WAVES;
  if (tw) { g.stage = 1 + Math.floor((g.wave - 1) / tw.floorsPerStage); if (g.wave % 10 === 1) g.run.tSeen = 0; }   // 每一輪寶藏鼠重新算
  g.wn = tw ? ((g.wave - 1) % 10) + 1 : g.plan ? g.plan[g.wave - 1] : g.wave;
  g.bossWave = g.wn >= last;
  if (g.f && g.bossWave) while (g.hand.length < 3 && drawCard(g));                       // Boss 要靠牌打斷：開場手上至少三張
  const H = g.cfg.HP;
  g.hpMul = H.base * hpMulOf(g.wn, g.stage, H);
  if (g.arts) {
    g.hpMul *= Math.max(1, g.hero.atk / (g.cfg.HERO.atk * atkRef(g.stage, H))) ** H.over;          // 等級練太高時怪跟著硬一些，但追不上：練功一定有感
    g.hpMul *= 1 + H.ramp * Math.min(1, 0.1 + 0.2 * g.stage) * ((tw ? g.wave : g.wn) - 1) ** 2;      // 神通一路變強，怪也要一路變硬；試煉塔不歸零，跟著層數一直加
  }
  if (g.plan) g.hpMul *= (g.cfg.STUDY ? g.cfg.SIMPLE_MODE.planHpStudy : g.cfg.SIMPLE_MODE.planHp)[g.wave - 1];
  g.hpMul *= hardOf(g).hp * (g.charms ? Math.max(g.cfg.SIMPLE_MODE.hpMin, g.cfg.SIMPLE_MODE.hp - g.cfg.SIMPLE_MODE.hpDrop * g.stage) * (g.cfg.TOWER ? 1 : g.cfg.SIMPLE_MODE.ease[g.stage - 1] ?? 1) : g.f ? g.cfg.HANDS_MODE.hp * (g.cfg.TOWER ? 1 : g.cfg.HANDS_MODE.ease[g.stage - 1] ?? Math.max(0.8, 1.03 - 0.013 * g.stage)) : 1);
  g.spawns = waveSpec(g.wn, g.rng, g.stage, last, g.cfg.SWARM, g.cfg.FUN ? g.cfg.FUN_SPREAD : undefined);
  if (g.charms) {                                                        // 簡單模式：每關前幾波怪少一點、走慢一點，等玩家選幾張卡變強了才熱鬧起來（2027-01-01 Steve：一開始射很慢，怪出得太快，打不贏）
    const S = g.cfg.SIMPLE_MODE, w = tw ? g.wave : g.wn, k = (S.early[w - 1] ?? 1) * (w < 7 ? S.crowd[g.who] ?? 1 : 1), n = {};      // crowd：靈獸一開始就清得快，召喚師前六波的小怪要多一點才不會空著
    if (k > 1) g.spawns.push(...g.spawns.filter((x) => x.swarm && g.rng.chance(k - 1)).map((x) => ({ ...x })));
    if (k < 1) g.spawns = g.spawns.filter((x) => { const i = n[x.type] = (n[x.type] || 0) + 1; return Math.ceil(i * k) > Math.ceil((i - 1) * k); });
    g.walk = g.cfg.SIMPLE_MODE.walk[(tw ? g.wave : g.wn) - 1] ?? 1;
  }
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
    for (let i = 0; i < (g.charms ? 9 + Math.min(5, g.stage / 3) : 8) + more * (g.charms ? 0.5 : 1); i++) g.spawns.push({ at: g.rng.range(0.5, g.charms ? 2.5 : 8), type: i % 2 ? 'runner' : 'beetle', swarm: true });
    g.spawns.sort((a, b) => a.at - b.at);
    g.events.push({ type: 'surge' });
  }
  if (last >= 10 && g.wn === last - 1) { g.frenzyUntil = g.t + 8; g.events.push({ type: 'frenzy' }); }
  if (g.f && g.wn >= 2 && g.wn <= 4) g.spawns.push({ at: 3, type: 'big', swarm: false });          // 前幾波就有一隻會砸東西的大怪，早點學會躲
  if (g.f) assignLanes(g);
  weakWave(g); artsWave(g, ENEMIES);
  const h = g.hero;
  if (g.meta.regen && g.wave > 1) h.hp = Math.min(h.max, h.hp + g.meta.regen);                          // 回復
  if (g.wave % 3 === 0 && g.meta.shield) h.shield = Math.min(shieldCap(g), h.shield + g.meta.shield);   // 護心鏡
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
    const en = spawnEnemy(g, type, ENEMIES[type].boss ? g.hpMul * g.cfg.BOSS_HP_MUL * (g.cfg.BOSS_SCALE[type] || 1) * (g.stage >= 25 ? g.cfg.BOSS_SCALE.pair : g.stage >= 3 ? g.cfg.BOSS_SCALE.solo : 1) : g.hpMul, undefined, sp.swarm); if (sp.weak) en.weak = sp.weak;
    if (g.plan && g.wave === 1 && g.waveClock < 1.2) en.x = g.rng.range(760, 1000);      // 第一團直接在場上
    applyShield(g, en); en.art = sp.art || 0; if (g.f && !sp.swarm && !en.def.boss) { const k = Math.max(0.55, 0.92 - 0.02 * g.stage); en.hp *= k; en.maxHp *= k; en.sh *= k; }      // 大怪要站到正前方一直打才倒，血少一點才來得及
    if (g.f) { en.lx = en.lx0 = en.def.boss ? 360 : sp.lx ?? en.lx; if (sp.weave !== undefined) en.weave = sp.weave; }
    if (type === 'treasure') g.events.push({ type: 'treasure_in', x: en.x, id: en.id });
  }
}

// 娛樂模式：這波的怪出完又清光，就不用乾等，下一波馬上來；省下的時間換成金幣，補牌計時也照樣往前走
function earlyWave(g) {
  const E = g.cfg.EARLY;
  if (!g.cfg.FUN || !E || !g.wave || g.bossWave || g.waveT <= E.wait || g.spawnI < g.spawns.length) return;
  const left = g.enemies.filter((e) => !e.dead);
  if (left.length > (g.charms ? g.cfg.SIMPLE_MODE.next : E.left) || left.some((e) => e.def.boss || (e.def.mini && !g.charms) || e.type === 'treasure')) return;      // 只剩一兩隻硬殼的也算清完，不讓玩家空等
  const saved = g.waveT - E.wait, v = Math.round(saved * E.gold(g.stage));
  g.waveT = E.wait; g.drawT -= saved; g.autoT -= saved;
  g.run.treasure += v;
  if (saved > 1 && !left.length) g.events.push({ type: 'early', v });      // 場上還有幾隻時照樣給金幣，但不喊清場
}

export function step(g, dt) {
  if (g.over) return;
  openPickIfAny(g);
  if (g.pick) return;                              // 三選一時整個遊戲暫停
  g.t += dt;
  g.waveT -= dt;
  g.waveClock += dt;
  if (g.cfg.FUN && g.wave && g.spawnI < g.spawns.length && g.enemies.reduce((n, e) => n + !e.dead, 0) <= (g.charms ? g.cfg.SIMPLE_MODE.next : 0)) {   // 娛樂模式：場上清空了就直接叫下一團，不留空檔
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
  if (!g.cfg.TOWER && g.wave >= g.cfg.STAGE_WAVES && g.spawnI >= g.spawns.length && g.t >= (g.starHold || 0) && !g.enemies.some((e) => !e.dead)) {
    g.won = true; g.over = true;
    g.events.push({ type: 'win', stage: g.stage });
    return;
  }

  const fr = g.t < (g.frenzyUntil || 0) ? 2.6 : 1;      // 狂熱時間：補牌計時走得更快
  if (g.charms) { updateCharms(g, dt); if (g.starAt) updateStars(g); if ((g.autoT -= dt) <= 0) { g.autoT = g.cfg.SIMPLE_MODE.xpEvery; addXp(g, XP_QUIZ + g.meta.quizXp); } return tail(g, dt); }
  g.drawT -= dt * fr;                              // 時間補牌（保底）
  if (g.drawT <= 0) g.drawT = drawCard(g) ? g.drawEvery : 0;

  const rf = g.f ? g.cfg.HANDS_MODE.refill[g.hand.length] || 1 : 1;
  if (g.cfg.FUN && (g.autoT -= dt * fr * rf) <= 0) { g.autoT = g.cfg.FUN_EVERY * (g.env === 'wind' ? 0.8 : 1); supply(g, rf); }   // 娛樂模式自動補給；親手守牆手牌越少補得越快（HANDS_MODE.refill），手上永遠有得選
  autoCastStep(g, dt);                             // 快轉自動出牌（開關在畫面上）
  tail(g, dt);
}
// 每一步的後半：法術、怪、Boss、主角
function tail(g, dt) {
  for (const e of g.enemies) e.slow = 1;
  updateZones(g, dt);
  updateBeasts(g, dt);                             // 召喚師的靈獸（要在怪移動之前，水龜才拖得住）
  g.src = 'summon'; updateSummons(g, dt);
  updateSkills(g, dt);
  updateArts(g, dt);                               // 神通（娛樂模式）
  updateEnemies(g, dt);
  updateBoss(g, dt);                               // Boss 蓄力大招
  if (g.over) return;
  g.src = 'arrow'; if (g.f) updateField(g, dt); else updateHero(g, dt);
  if (g.over) return;
  sweepDead(g);
}
