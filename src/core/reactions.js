// 元素反應：怪身上有狀態（濕、燃燒、中毒、被凍）時，被特定元素打到會觸發額外效果。
// 設計原則（研究整理）：反應一定要有新機制、效果要可控、不能無限連鎖。
// 所以每個反應都「消耗」狀態，連鎖的追加傷害不會再觸發反應。
import { dealDamage, enemiesNear } from './damage.js?v=39da1df6';

const DEFAULT_SECS = { wet: 6, burn: 3, poison: 5 };

export function mark(g, e, kind, secs = DEFAULT_SECS[kind]) {
  e.st[kind] = Math.max(e.st[kind], g.t + secs);
}
const has = (g, e, k) => e.st[k] > g.t;

// 2026-12-17 Gemini 討論（筆記/Gemini討論-可玩度與深度-結論.md）：
// ① 元素共鳴超頻：同一種反應這局累積觸發 RESO.need 次，就「覺醒」成超頻版（每局最多 RESO.max 種），玩家用眼睛看就懂：畫面大字、之後這個反應變大
// ⑥ 高階反應質變：2 階以上的牌打出來的反應，附近的怪會暈眩 1 秒（1 階只有普通反應）
export const RESO = { need: 10, max: 2 };
const reso = (g, name) => !!(g.reso && g.reso[name]);
function say(g, e, name) {
  const hi = (g.castStage | 0) >= 2;
  g.events.push({ type: 'react', name, x: e.x, id: e.id, hi, reso: reso(g, name) });
  g.reactions++;
  g.rcount = g.rcount || {}; g.reso = g.reso || {};
  g.rcount[name] = (g.rcount[name] || 0) + 1;
  if (!g.reso[name] && g.rcount[name] >= RESO.need && Object.keys(g.reso).length < RESO.max) {
    g.reso[name] = true;
    g.events.push({ type: 'resonance', name });
  }
  if (hi) for (const o of [e, ...nearestOthers(g, e, 200, 4)]) if (!o.def.boss) o.stun = Math.max(o.stun, g.t + 1);
  if (e.rs > 0) breakShield(g, e);
}

// 反應打穿元素護盾：每次 1 層；破完暈眩（Boss 不暈）並吃最大血量的爆傷
function breakShield(g, e) {
  const S = g.cfg.SHIELD;
  e.rs--; e.rsHit = g.t;
  g.events.push({ type: 'shield_hit', x: e.x, id: e.id, left: e.rs });
  if (e.rs > 0) return;
  g.events.push({ type: 'shield_break', el: e.rsEl, x: e.x, id: e.id });
  if (!e.def.boss) e.stun = Math.max(e.stun, g.t + S.stun);
  dealDamage(g, e, e.maxHp * S.bonusPct);
}

function nearestOthers(g, e, range, n) {
  return enemiesNear(g, e.x, range).filter((o) => o !== e && !o.dead)
    .sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x)).slice(0, n);
}

// 用元素 el 打怪 e，amount 是原本的傷害；回傳是否有觸發反應
export function hitWith(g, e, el, amount) {
  if (g.charms) { dealDamage(g, e, amount * (g.env === 'storm' && el === 'thunder' ? 1.35 : 1)); return; }      // 簡單模式沒有元素反應
  let mul = 1;
  const r0 = g.reactions;
  if (g.env === 'storm' && el === 'thunder') amount *= 1.35;                // 雷暴之夜：雷傷 +35%
  const frozen = e.freeze > g.t;
  let after = null;
  if (el === 'fire') {
    if (frozen) { say(g, e, '融化'); mul = reso(g, '融化') ? 3 : 2; e.freeze = 0; }
    else if (has(g, e, 'wet')) { say(g, e, '蒸發'); mul = reso(g, '蒸發') ? 2.2 : 1.5; e.st.wet = 0; }
    else if (has(g, e, 'poison')) {
      e.st.poison = 0; say(g, e, '毒爆');
      const R = reso(g, '毒爆');
      after = () => { for (const o of nearestOthers(g, e, R ? 200 : 130, R ? 12 : 6)) dealDamage(g, o, amount * (R ? 1.2 : 0.8)); };
    }
  } else if (el === 'earth' && frozen) {
    say(g, e, '碎冰'); mul = reso(g, '碎冰') ? 3.5 : 2.5; e.freeze = 0;
  } else if (el === 'thunder' && has(g, e, 'wet')) {
    e.st.wet = 0; say(g, e, '感電');
    const R = reso(g, '感電');
    after = () => {
      for (const o of nearestOthers(g, e, R ? 320 : 220, R ? 6 : 3)) {
        dealDamage(g, o, amount * (R ? 1.0 : 0.8));
        g.events.push({ type: 'bolt', x1: e.x, i1: e.id, x2: o.x, i2: o.id });
      }
    };
  } else if (el === 'wind' && (has(g, e, 'burn') || has(g, e, 'poison'))) {
    say(g, e, '擴散');
    for (const o of nearestOthers(g, e, reso(g, '擴散') ? 260 : 170, reso(g, '擴散') ? 16 : 8)) {
      if (has(g, e, 'burn')) mark(g, o, 'burn', Math.max(1, e.st.burn - g.t));
      if (has(g, e, 'poison')) mark(g, o, 'poison', Math.max(1, e.st.poison - g.t));
    }
  }
  if (g.env === 'overload' && g.reactions > r0) mul *= 1.4;                  // 元素過載：反應傷害 +40%
  dealDamage(g, e, amount * mul);
  if (after) after();
}
