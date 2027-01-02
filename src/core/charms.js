// 簡單模式（2027-01-01 Steve：越簡單越好）：主角自己瞄準射擊，玩家只做兩件事：點三張固定的符咒、升級時三選一。
// 符咒沒有手牌、不用抽，按了就等冷卻。火＝炸一大片，冰＝凍住全場（凍住的怪受傷多五成，也能打斷 Boss 蓄力），雷＝狠劈最硬的幾隻。
// cfg.SIMPLE 開了才有 g.charms；畫面在 render/charm-ui.js
import { dealDamage, enemiesNear, atkOf } from './damage.js?v=f7a5bbcb';
import { artLv, alive, pairOn, powLv, castCd } from './arts.js?v=f7a5bbcb';
import { chargeBreak } from './boss.js?v=f7a5bbcb';
import { crack, weakOf, WEAK } from './weak.js?v=f7a5bbcb';
import { pathMul } from '../data/paths.js?v=f7a5bbcb';
import { commandBeasts } from './beasts.js?v=f7a5bbcb';
import { HERO_OF } from '../data/heroes.js?v=f7a5bbcb';

export const CHARMS = [
  { id: 'fire', el: 'fire', name: '火符', t: '炸傷一大片', cd: 12 },
  { id: 'ice', el: 'water', name: '冰符', t: '凍住全場', cd: 18 },
  { id: 'bolt', el: 'thunder', name: '雷符', t: '劈最硬的', cd: 15 },
];
export const CHARM_OF = Object.fromEntries(CHARMS.map((c) => [c.id, c]));
// share＝打掉最大血量幾成（小怪、大怪、中型 Boss、Boss），atk＝再加攻擊力幾倍；後面關卡怪血再多也有感
export const POW = {
  fire: { atk: 3, share: [0.6, 0.25, 0.08, 0.03], r: 230, burn: 3, dps: [0.05, 0.025, 0.008, 0.003] },
  ice: { atk: 0.5, secs: 3, boss: 1.6 },
  bolt: { atk: 6, share: [0.9, 0.55, 0.16, 0.06], n: 3, stun: 1 },
};
const kind = (e) => (e.def.boss ? 3 : e.def.mini ? 2 : e.def.size > 40 ? 1 : 0);
const fade = (g) => (g.cfg.TOWER ? 1 / (1 + (g.wave / g.cfg.FUN_TOWER_FADE) ** 2) : 1);      // 試煉塔沒有終點，比例傷害要隨層數變弱
const hurt = (g, e, atk, share, k = 1, el = '') => dealDamage(g, e, (atk * atkOf(g) + e.maxHp * share[kind(e)] * fade(g) * (1 + (g.who === 'mage' ? g.cfg.SIMPLE_MODE.magePow : 0.1) * powLv(g))) * k * pathMul(g, 'charm') * HERO_OF[g.who].spell * (g.cfg.CHARM_POW || 1) * (g.env === 'overload' ? 1.4 : g.env === 'storm' && el === 'thunder' ? 1.35 : 1));

export const newCharms = () => ({ cd: { fire: 0, ice: 0, bolt: 0 }, max: { fire: 1, ice: 1, bolt: 1 }, used: { fire: 0, ice: 0, bolt: 0 } });
export const charmWanted = (g, id) => !!g.weakEl && g.weakEl === id && weakOf(g, id).length > 0;      // 場上有這張符咒破得了的殼：牌要跳起來提醒
export const charmReady = (g, id) => g.charms.cd[id] <= 0;
// 升到幾階（0～3）：畫面用來換牌框
export const charmTier = (g, id) => artLv(g, { fire: 'cfire', ice: 'cice', bolt: 'cbolt' }[id]);

const crowd = (g, list, r, not = null) => { let b = null, n = -1; for (const e of list) { if (not !== null && Math.abs(e.x - not) < r) continue; const k = enemiesNear(g, e.x, r).length - e.x * 0.0004; if (k > n) { n = k; b = e; } } return b; };
const RUN = {
  fire(g, list) {
    const P = POW.fire, lv = artLv(g, 'cfire'), at = [];
    for (let i = 0; i < (lv >= 3 ? 2 : 1); i++) { const t = crowd(g, list, P.r, i ? at[0] : null); if (t) at.push(t.x); }
    for (const x of at) {
      for (const e of enemiesNear(g, x, P.r)) hurt(g, e, P.atk, P.share, lv ? 1.5 : 1);
      g.zones.push({ charm: lv, x, r: P.r, until: g.t + P.burn * (lv >= 2 ? 2 : 1), dps: 0, slow: 1, pull: 0, tick: 0.5, el: 'fire', dur: P.burn * (lv >= 2 ? 2 : 1), mul: 1, mark: null, src: 'spell' });
    }
    if (pairOn(g, '天雷地火')) for (const e of [...list].filter((e) => !e.dead).sort((a, b) => b.hp - a.hp).slice(0, 2)) { hurt(g, e, 3, POW.bolt.share, 0.6); g.events.push({ type: 'bolt', x1: e.x, i1: e.id, sky: true, x2: e.x, i2: e.id }); }
    return at;
  },
  ice(g, list) {
    const P = POW.ice, lv = artLv(g, 'cice');
    for (const e of g.enemies) {                                        // 全場都凍，連剛進場的也停住
      if (e.dead) continue;
      e.freeze = Math.max(e.freeze, g.t + (e.def.boss ? P.boss : P.secs) + (lv ? 1.5 : 0) * (e.def.boss ? 0.5 : 1));
      if (lv >= 2) e.frost2 = e.freeze;
    }
    chargeBreak(g);                                                     // 先算打斷再扣血：反過來的話，這一下剛好打死牠就不算打斷、也沒有獎金
    for (const e of list) if (!e.dead) dealDamage(g, e, P.atk * atkOf(g));
    if (pairOn(g, '寒氣逼人')) for (const id of ['fire', 'bolt']) g.charms.cd[id] = Math.max(0, g.charms.cd[id] - 3);
    return [];
  },
  bolt(g, list) {
    const P = POW.bolt, lv = artLv(g, 'cbolt'), hard = [...list].sort((a, b) => b.hp - a.hp).slice(0, P.n + (lv ? 2 : 0)), x = [];
    for (const e of hard) {
      x.push([e.x, e.id]); hurt(g, e, P.atk, P.share, lv >= 2 ? 1.5 : 1, 'thunder');
      if (!e.dead && !e.def.boss) e.stun = Math.max(e.stun, g.t + P.stun);
      if (lv >= 3) for (const o of enemiesNear(g, e.x, 160).filter((o) => !o.dead && !hard.includes(o)).slice(0, 3)) { hurt(g, o, P.atk * 0.4, P.share, 0.5); g.events.push({ type: 'bolt', x1: e.x, i1: e.id, x2: o.x, i2: o.id }); }
    }
    return x;
  },
};

// 點一下符咒。還在冷卻、場上沒怪就不放，回傳 false
export function useCharm(g, id) {
  const c = CHARM_OF[id], m = g.charms;
  if (!m || !c || g.over || g.pick || !charmReady(g, id)) return false;
  const list = alive(g);
  if (!list.length && !(id === 'ice' && g.charge)) return false;
  m.cd[id] = m.max[id] = c.cd * (id === 'ice' && artLv(g, 'cice') >= 3 ? 0.6 : 1) * castCd(g);
  g.castAt = g.t; m.used[id]++; g.nCast = (g.nCast | 0) + 1;
  const src = g.src; g.src = 'spell'; g.band = null;
  const ev = { type: 'charm', id, r: POW[id].r || 0, lv: charmTier(g, id) };      // 先放事件：畫面要先知道符咒飛出去，傷害字才會等它
  g.events.push(ev); const shells = crack(g, id); ev.at = RUN[id](g, list);
  for (const e of shells) dealDamage(g, e, e.maxHp * WEAK.crack);
  if (g.who === 'summoner') commandBeasts(g, list.length ? list.reduce((a, e) => (e.x < a.x ? e : a)).x : 600);
  g.src = src;
  return true;
}

export function updateCharms(g, dt) {
  const m = g.charms, k = dt * (g.t < (g.frenzyUntil || 0) ? 2.6 : 1) * (g.env === 'wind' ? 1.2 : 1) * (g.cfg.CHARM_SPEED || 1) * (1 + g.meta.drawSpd);
  for (const c of CHARMS) if (m.cd[c.id] > 0 && (m.cd[c.id] -= k) <= 0) { m.cd[c.id] = 0; g.events.push({ type: 'charm_ready', id: c.id }); }
  m.tick = (m.tick ?? 0.5) - dt;
  if (m.tick > 0) return;
  m.tick += 0.5; g.src = 'spell';
  for (const z of g.zones) if (z.charm !== undefined) for (const e of enemiesNear(g, z.x, z.r)) hurt(g, e, 0.25, POW.fire.dps, z.charm >= 2 ? 1 : 0.5);
  if (artLv(g, 'cice') >= 2) for (const e of alive(g)) if (e.frost2 > g.t) hurt(g, e, 0.3, [0.08, 0.05, 0.015, 0.004]);      // 冰符進階：凍住時一直掉血
}
