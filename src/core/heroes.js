// 三位主角的專長（資料在 data/heroes.js）。普通攻擊的流程在 hero.js，三位共用，永久強化與神通誰都吃得到；這裡只管不一樣的地方。
import { atkOf, enemiesNear } from './damage.js?v=221fb83f';
import { hitWith } from './reactions.js?v=221fb83f';
import { ELEMENTS } from '../data/spells.js?v=221fb83f';

export const HERO_CFG = {
  SPLASH_R: 90, SPLASH: 0.5,                 // 法球落地炸到旁邊的怪
  LINK: 1.6, LINK_STEP: 0.4, LINK_R: 150,    // 魔法師：連招第 n 次接上，多射的大法球＝攻擊 x (LINK + LINK_STEP x n)
  BEAST_MAX: 6, BEAST_DUR: 9, BEAST_EVERY: 0.8, BEAST_R: 160, BEAST_PCT: 0.9,   // 召喚師：靈獸
  BLOCK_R: 120, BLOCK: 0.45, BLOCK_BOSS: 0.8,                                   // 靈獸擋怪：身邊的怪走多慢（Boss 影響小）
};
const C = HERO_CFG;

// 普攻用的元素：魔法師跟著上一張打出去的牌；召喚師固定木
export const orbEl = (g) => (g.who === 'summoner' ? 'wood' : g.chain.el || ELEMENTS[Math.floor(g.t / 4) % ELEMENTS.length]);
export function orbHit(g, t, el, amount, big = false) {
  g.events.push({ type: 'orb', el, tx: t.x, tid: t.id, big });
  const near = g.who === 'mage' || big ? enemiesNear(g, t.x, big ? C.LINK_R : C.SPLASH_R).filter((o) => o !== t && !o.dead) : [];
  hitWith(g, t, el, amount);
  for (const o of near) if (!o.dead) hitWith(g, o, el, amount * C.SPLASH);
}

// 出一張牌之後（自動出牌也算靈獸，但不算連招）
export function heroCast(g, el, x, linked) {
  const src = g.src;
  if (g.who === 'mage' && linked) {
    const t = enemiesNear(g, x, 2000).filter((e) => !e.dead && !e.cloaked && e.x <= g.cfg.ENTER_X).sort((a, b) => a.x - b.x)[0];
    if (t) { g.src = 'mage'; orbHit(g, t, el, atkOf(g) * (C.LINK + C.LINK_STEP * g.chain.n) * (1 + g.mods.power), true); }
  } else if (g.who === 'summoner') {
    const mine = g.summons.filter((s) => s.team);
    if (mine.length >= C.BEAST_MAX) mine[0].until = g.t;                       // 滿了就換掉最早的那隻
    g.summons.push({ x, el, until: g.t + C.BEAST_DUR, every: C.BEAST_EVERY, range: C.BEAST_R, pct: C.BEAST_PCT, mul: 1 + g.mods.power, atkT: 0.3, dur: C.BEAST_DUR, heal: null, healT: 0, team: true });
    g.events.push({ type: 'summon_call', x, el, n: 1, team: true });
  }
  g.src = src;
}

// 靈獸擋怪：每步在怪移動之前算
export function beastBlock(g) {
  if (g.who !== 'summoner') return;
  for (const s of g.summons) if (s.team) for (const e of enemiesNear(g, s.x, C.BLOCK_R)) e.slow = Math.min(e.slow, e.def.boss ? C.BLOCK_BOSS : C.BLOCK);
}
