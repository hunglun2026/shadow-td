// 五行連招（2026-12-30，完全娛樂與試煉塔專用；Steve：完全娛樂給大人玩，要靠出牌技巧分高下）。
// 為什麼要有：tools/agency_sim.mjs 量到「會玩、隨手點、自動出牌」勝率幾乎一樣，手牌傷害從第 1 關 36% 掉到第 10 關 5%，動腦沒有回報。
// 規則：每張手動打出的牌，下一張只要接得上（NEXT，每個元素接 2 種）就 +1 連，傷害越來越高；接滿 CHAIN.need 張放「五行大招」打全場，然後重新算。
// 接錯不會被罰，只是從 1 重新開始；超過 CHAIN.window 秒沒出牌就斷。自動出牌（autocast.js）不算連招，也不會打斷連招。
// 大招用「最大血量的百分比」，所以後面的關卡也一樣有感，不會像固定倍率那樣被自動技能稀釋。
import { dealDamage } from './damage.js?v=00d86492';
import { ultMul, ultNeed, pairOn } from './arts.js?v=00d86492';
import { drawCard } from './hand.js?v=00d86492';
import { rageBeasts } from './beasts.js?v=00d86492';

export const NEXT = {
  water: { thunder: '感電', wood: '滋養' },
  wood: { fire: '木生火', wind: '飄毒' },
  fire: { wind: '擴散', earth: '火生土' },
  earth: { water: '湧泉', thunder: '引雷' },
  wind: { fire: '風助火勢', water: '呼風喚雨' },
  thunder: { earth: '震裂', wood: '春雷' },
};
export const newChain = () => ({ n: 0, el: '', until: 0, max: 0, ults: 0 });
const live = (g) => g.chain.n > 0 && g.t < g.chain.until;

// 這張牌現在接得上嗎？接得上回傳連招名稱，否則空字串（畫面用來讓牌發亮）
export const linkOf = (g, el) => (g.cfg.FUN && live(g) ? NEXT[g.chain.el][el] || '' : '');
export const chainNow = (g) => (live(g) ? g.chain.n : 0);
export const chainLeft = (g) => (live(g) ? (g.chain.until - g.t) / (g.cfg.CHAIN.window * (g.speed || 1)) : 0);

// 補牌要給哪個元素：連招進行中有 assist 的機率給接得上的；回傳空字串＝照平常隨機
export const assistEl = (g) => (g.cfg.FUN && live(g) && g.rng.chance(g.f && g.stage <= 2 ? (g.chain.n >= 3 ? 1 : 0.85) : g.cfg.CHAIN.assist || 0) ? g.rng.pick(Object.keys(NEXT[g.chain.el])) : '');
// 開局手牌：沿著相接順序走 n 步，保證一開始就排得出 n 連
export function openingEls(g, n) {
  const out = [g.rng.pick(Object.keys(NEXT))];
  while (out.length < n) out.push(g.rng.pick(Object.keys(NEXT[out[out.length - 1]])));
  return out;
}

// 出牌前呼叫：更新連數，回傳這張牌的傷害倍率
export function chainHit(g, el) {
  if (!g.cfg.FUN || !g.cfg.CHAIN) return 1;
  const C = g.cfg.CHAIN, c = g.chain, name = linkOf(g, el);
  c.n = name ? c.n + 1 : g.f && live(g) ? Math.max(1, c.n - 1) : 1;                 // 親手守牆：手忙腳亂時點錯只退一格，不從頭來
  c.el = el;
  c.until = g.t + C.window * (g.speed || 1);                 // 快轉時給一樣的真實時間
  c.max = Math.max(c.max, c.n);
  if (name) g.events.push({ type: 'chain', n: c.n, name, el });
  return C.mul[Math.min(c.n, C.mul.length) - 1];
}

// 出牌後呼叫：接滿了就放大招（全場，打最大血量的百分比並暈眩），連數歸零
export function chainFinish(g) {
  const C = g.cfg.CHAIN, c = g.chain;
  if (!g.cfg.FUN || !C || c.n < ultNeed(g, C.need)) return;
  c.n = 0;
  if (g.f && !g.ultReady) { g.ultReady = true; g.f.ultAt = g.t; g.f.ultHeld = false; g.events.push({ type: 'ult_ready' }); return; }      // 親手守牆：大招先存著，玩家自己挑時機；已經有一顆還沒放，就直接放掉這一顆
  ultBlast(g);
}
export function ultBlast(g) {
  const C = g.cfg.CHAIN, c = g.chain, M = g.f ? g.cfg.HANDS_MODE : null;
  c.ults++;
  g.events.push({ type: 'chain_ult' });
  const src = g.src; g.src = 'chain';
  for (const e of [...g.enemies]) {
    if (e.dead || e.x > g.cfg.ENTER_X) continue;
    dealDamage(g, e, ultMul(g) * e.maxHp * (e.def.boss ? C.bossPct : e.swarm ? (M ? M.ultSwarm : C.swarmPct) : M ? M.ultPct : C.pct));
    if (!e.dead && !e.def.boss) e.stun = Math.max(e.stun, g.t + C.stun);
  }
  g.src = src;
  rageBeasts(g);
  if (pairOn(g, '周而復始')) { drawCard(g); drawCard(g); }
}
