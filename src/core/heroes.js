// 三位主角的專長（資料在 data/heroes.js）。普通攻擊的流程在 hero.js，三位共用，神通誰都吃得到；這裡只管不一樣的地方。
import { atkOf, enemiesNear, dealDamage } from './damage.js?v=6aaf2b2b';
import { artsShot, pctDmg } from './arts.js?v=6aaf2b2b';
import { hitWith } from './reactions.js?v=6aaf2b2b';
import { commandBeasts } from './beasts.js?v=6aaf2b2b';
import { ELEMENTS } from '../data/spells.js?v=6aaf2b2b';
import { fanShot } from './field.js?v=6aaf2b2b';

export const HERO_CFG = {
  QUICK: { n: 3, dmg: 1.8, pct: 0.6, push: 75 },          // 弓箭手出牌連射：幾箭、每箭是普攻幾倍、加小怪幾成血、把怪射退多遠
  SPLASH_R: 90, SPLASH: 0.5,                 // 法球落地炸到旁邊的怪
  LINK: 1.6, LINK_STEP: 0.4, LINK_R: 150,    // 魔法師：連招第 n 次接上，多射的大法球＝攻擊 x (LINK + LINK_STEP x n)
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

// 出一張牌之後（自動出牌也會對靈獸下令，但不算連招）
export function heroCast(g, el, x, linked) {
  const src = g.src;
  if (g.who === 'mage' && linked) {
    const t = enemiesNear(g, x, 2000).filter((e) => !e.dead && !e.cloaked && e.x <= g.cfg.ENTER_X).sort((a, b) => a.x - b.x)[0];
    if (t) { g.src = 'mage'; orbHit(g, t, el, atkOf(g) * (C.LINK + C.LINK_STEP * g.chain.n), true); }
  } else if (g.who === 'summoner') commandBeasts(g, x);
  else if (g.f) fanShot(g);
  else quickShot(g, x);
  g.src = src;
}

// 弓箭手：每出一張牌，立刻朝那裡連射三箭（跟普攻一樣吃彈射、寒冰、鷹眼）
function quickShot(g, x) {
  const Q = HERO_CFG.QUICK, ts = g.enemies.filter((e) => !e.dead && !e.cloaked && e.x <= g.cfg.ENTER_X).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
  g.src = 'arrow';
  for (let i = 0; i < Q.n && ts.length; i++) {
    const t = ts[i % ts.length];
    if (t.dead) continue;
    const base = atkOf(g) * g.cfg.HERO.shotPct * Q.dmg + pctDmg(g, t, Q.pct);
    g.events.push({ type: 'arrow', tx: t.x, tid: t.id });
    if (!t.def.noKnock && !t.def.boss) { t.x += Q.push; t.stagger = g.t + 0.3; }                 // 先射退再算傷害：站不穩的怪護盾會破
    dealDamage(g, t, base); artsShot(g, t, base);
  }
}
