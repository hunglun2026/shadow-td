// 遊戲核心：只有資料與規則，不碰畫面（Node 機器人與瀏覽器共用）
import { CFG } from './config.js';
import { makeRng } from './rng.js';
import { ELEMENTS } from '../data/spells.js';
import { waveSpec, hpMulOf } from '../data/waves.js';
import { drawCard } from './hand.js';
import { updateZones, updateSummons } from './cast.js';
import { spawnEnemy, updateEnemies, sweepDead } from './enemies.js';
import { updateHero } from './hero.js';
import { newTianshu, updateTianshu } from './tianshu.js';
import { newQuiz } from './quiz.js';

export { castFromHand } from './cast.js';
export { activateTianshu, canActivate } from './tianshu.js';
export { answerQuiz } from './quiz.js';

export function newGame(seed = Date.now(), cfgOverride = {}) {
  const cfg = { ...CFG, ...cfgOverride };
  const rng = makeRng(seed);
  const g = {
    cfg, rng, seed, t: 0, over: false, kills: 0, nextId: 1, events: [],
    wave: 0, waveT: 8, waveClock: 0, spawns: [], spawnI: 0, hpMul: 1,
    hero: { hp: cfg.HERO.hp, max: cfg.HERO.hp, atk: cfg.HERO.atk, cd: 0.5 },
    hand: [], enemies: [], zones: [], summons: [],
    energy: { fire: 0, water: 0, earth: 0, wind: 0 },
    tianshu: newTianshu(), quiz: null, drawT: cfg.DRAW_EVERY,
  };
  g.quiz = newQuiz(rng);
  // 開局「天官賜福」：隨機給 4 份符能（每份 1 或 2 點）
  for (let i = 0; i < 4; i++) g.energy[rng.pick(ELEMENTS)] += 1 + rng.int(2);
  g.events.push({ type: 'roulette' });
  return g;
}

function startWave(g) {
  g.wave++;
  g.waveT = g.cfg.WAVE_LEN;
  g.waveClock = 0;
  g.spawnI = 0;
  g.hpMul = hpMulOf(g.wave);
  g.spawns = waveSpec(g.wave, g.rng);
  g.events.push({ type: 'wave', n: g.wave });
}

function spawnDue(g) {
  while (g.spawnI < g.spawns.length && g.spawns[g.spawnI].at <= g.waveClock) {
    spawnEnemy(g, g.spawns[g.spawnI++].type, g.hpMul);
  }
}

export function step(g, dt) {
  if (g.over) return;
  g.t += dt;
  g.waveT -= dt;
  g.waveClock += dt;
  if (g.waveT <= 0) startWave(g);
  spawnDue(g);

  g.drawT -= dt;                                   // 時間補牌（保底）
  if (g.drawT <= 0) g.drawT = drawCard(g) ? g.cfg.DRAW_EVERY : 0;

  for (const e of g.enemies) e.slow = 1;
  updateZones(g, dt);
  updateSummons(g, dt);
  updateTianshu(g, dt);
  updateEnemies(g, dt);
  updateHero(g, dt);
  sweepDead(g);
}
