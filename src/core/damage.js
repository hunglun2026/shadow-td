// 傷害與狀態的共用函式（施放、主角射箭、神通、召喚都走這裡）
// g.src 是「這次傷害來自哪」的標籤（arrow／spell／tornado／bolt／ice／summon／quiz），結算頁用來顯示各來源傷害
import { WEAK } from './weak.js?v=87a4204d';
import { artsDamage, artsCull, eyeCrit, eyeDmg, atkUpOf } from './arts.js?v=87a4204d';
// 主角實際攻擊力＝存檔算出的攻擊 x 局內赤炎珠加成
export const atkOf = (g) => g.hero.atk * g.atkMul * (g.charms ? atkUpOf(g) : 1);

export const isDisabled = (g, e) => e.stun > g.t || e.freeze > g.t || e.stagger > g.t;

export function dealDamage(g, e, amount) {
  if (e.dead || e.x > g.cfg.ENTER_X) return;                              // 還在出生區：不受傷
  let mul = artsDamage(g, e) * (g.f ? g.cfg.HANDS_MODE.src[g.src] ?? g.cfg.HANDS_MODE.src.other : 1);                                            // 神通：獵王、寒霜印
  if (g.charms) { if (e.freeze > g.t) mul *= 1.5; if (e.weak && g.src !== 'star') mul *= WEAK.cut; }                       // 簡單模式只有一條規則：凍住的怪受傷多五成
  else if (e.def.shield) mul *= e.stun > g.t || e.freeze > g.t ? 1.5 : 0.5;   // 堅不可摧：被控制才破防
  const cc = g.meta.crit + eyeCrit(g);                                               // 暴擊：箭與符咒都會
  const crit = cc > 0 && g.rng.next() < Math.min(1, cc);
  let d = amount * mul * (crit ? g.meta.cdmg * eyeDmg(g) : 1);
  if (e.cloaked && (g.src === 'arrow' || g.src === 'quiz')) return;      // 隱形中：箭和單體技打不到，範圍技可以
  if (e.sh > 0) {                                                        // 護盾：先吃護盾，被眩暈或冰凍直接破盾
    if (isDisabled(g, e)) e.sh = 0;
    else {
      const a = Math.min(d, e.sh);
      e.sh -= a; d -= a;
      g.stats[g.src] = (g.stats[g.src] || 0) + a;
      g.events.push({ type: 'dmg', x: e.x, v: Math.round(a), id: e.id, crit: false, shield: true, shell: !!e.weak });
      if (d <= 0) return;
    }
  }
  if (g.env === 'overload' && g.src === 'arrow') d *= 0.8;                  // 元素過載：箭的普通傷害 -20%
  if (e.rs > 0 && e.rsHit !== g.t) d *= g.cfg.SHIELD.cut;                 // 元素護盾：沒觸發反應的傷害只剩一小部分
  const dealt = Math.max(0, Math.min(d, e.hp));                          // 傷害統計不算超出血量的部分
  g.stats[g.src] = (g.stats[g.src] || 0) + dealt;
  e.hp -= d;
  if (g.charms && g.charge && g.charge.id === e.id && e.hp <= 0) e.hp = 1;      // 魔王舉著東西蓄力時不會剛好被打死，一定看得到砸下來或被打斷（2027-01-02 Muse 第 25 輪）
  g.events.push({ type: 'dmg', x: e.x, v: Math.round(g.src === 'star' ? dealt : d), id: e.id, crit, r: dealt / e.maxHp, shell: !!e.weak });
  if (e.def.treasure) treasureCoins(g, e);
  artsCull(g, e);                                                        // 神通：斬妖令
  if (e.hp <= 0) {
    e.dead = true;
    g.kills++; if (g.charms && !g.cfg.STUDY) comboKill(g);
    g.events.push({ type: 'kill', x: e.x, id: e.id, boss: !!e.def.boss });
  }
}

// 寶藏怪每掉 10% 血噴一次金幣（打越多拿越多，就算讓牠跑了也不會空手）
function treasureCoins(g, e) {
  const T = g.cfg.TREASURE, steps = Math.min(10, Math.floor((1 - Math.max(0, e.hp) / e.maxHp) * 10));
  while ((e.coins || 0) < steps) {
    e.coins = (e.coins || 0) + 1;
    const v = Math.round(T.gold(g.stage) * T.coin);
    g.run.treasure += v;
    g.events.push({ type: 'treasure_coin', x: e.x, id: e.id, v });
  }
}

// 護盾最多疊到幾成血：親手守牆時低一點，不然永遠滿血加盾，沒有危險的感覺
export const shieldCap = (g) => g.hero.max * (g.f ? 0.3 : g.charms ? 0.2 : 0.75);
// 親手守牆：回血打折，免得後段一路補滿、沒有危險
export const healMul = (g) => (g.f ? 0.7 : 1);
// 在左右某一段裡做一件事（親手守牆才有左右之分）
export function inBand(g, x, w, fn) { const was = g.band; g.band = g.f ? { x, w } : null; try { return fn(); } finally { g.band = was; } }
// 範圍內還活著的怪（飛行怪的判定範圍小一點）
export function enemiesNear(g, x, radius) {
  const out = [], b = g.band;                                            // g.band＝親手守牆時這次攻擊只打左右哪一段（x 中心、w 半寬）；沒設就是整排
  for (const e of g.enemies) {
    if (e.dead || e.x > g.cfg.ENTER_X || (b && Math.abs(e.lx - b.x) > b.w + e.def.size * 0.6)) continue;
    const r = e.def.flying ? radius * 0.8 : radius;
    if (Math.abs(e.x - x) <= r) out.push(e);
  }
  return out;
}

// 連殺獎勵（2027-01-02 Muse 第 22 輪：三張都在等的時候沒事做）：1.6 秒內連續打倒滿 10 隻，最快要好的符咒馬上好；8 秒內最多一次
function comboKill(g) {
  const k = g.speed || 1; g.comboN = g.t - (g.comboAt ?? -9) < 1.6 * k ? g.comboN + 1 : 1; g.comboAt = g.t;
  if (g.comboN < g.cfg.SIMPLE_MODE.combo || g.t - (g.comboGot ?? -99) < 8 * k) return;
  const cd = g.charms.cd, id = Object.keys(cd).filter((x) => cd[x] > 0).sort((a, b) => cd[a] - cd[b])[0]; if (!id) return;
  cd[id] = 0; g.comboGot = g.t; g.comboN = 0; g.events.push({ type: 'combo_ready', id });
}
