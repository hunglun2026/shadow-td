// 巨岩落地的衝擊編排（2026-12-18 Steve：特效要有質感）。依 game-feel 的原則：一個事件同時放幾個「短、誇張、有緩動」的小反應，
// 分層錯開時間：預備（落下前的影子，在 fx.js 的 fall）→ 衝擊（閃光、地裂、衝擊波）→ 餘波（塵土、碎石彈跳、岩堆淡出）。
// 全部數字都在這裡。粒子物理（重力、阻力、彈跳）在 fx.js 的 part()，圖在 vfxtex.js。lite：畫面忙或土系符咒一次炸四路時用，只留主要的幾層
import { THEMES } from '../data/stages.js?v=d7003aa8';
const R = (a, b) => a + Math.random() * (b - a);
// 塵土顏色跟這關的地面走（草原偏黃、沙漠橘、雪原偏藍、火山紅褐），再提亮一點：不然白色塵土在橘色地面上像棉花球
const lighten = (c, k) => { const f = (v) => Math.round(v + (255 - v) * k); return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
function dustTint(fx) { const g = fx.scene.g, i = g && g.look ? g.look.theme : (((g && g.stage) || 1) - 1) % THEMES.length; return lighten(THEMES[i].path, 0.3); }
const pick = (n) => Math.floor(Math.random() * n);

export function rockImpact(fx, x, y, size, lite = false) {
  const busy = fx.busy(0.7), L = lite || busy, dust = dustTint(fx);
  // ① 衝擊的一瞬間：暖色短閃光（0.12 秒，不超過每秒 3 次的光敏標準）加貼地衝擊波
  fx.glow(x, y - size * 0.08, size * 0.8, 0xffe2a8, 0.12, L ? 0.25 : 0.38, 27);
  fx.ring(x, y + size * 0.04, size * 0.6, 0xd9c49c, size * 0.16);
  // ② 地面被砸出的凹痕與裂縫：貼在地上、留得比其他都久，慢慢淡掉
  if (!L) fx.part('rock_crack', x, y + size * 0.04, { w: size * 0.55, w2: size * 0.68, dur: 1.7, fadeIn: 0.03, fadeAt: 0.5, a: 0.95, depth: 3.5, rot: R(-0.08, 0.08) });
  // ③ 貼地塵浪：沿著地面往兩側衝出去，很扁、很快就慢下來
  const waves = L ? 3 : 6;
  for (let i = 0; i < waves; i++) {
    const side = i % 2 ? 1 : -1, v = R(170, 330);
    fx.part(`dust_puff_${pick(3)}`, x + side * R(6, 24), y + R(-4, 10), { w: size * R(0.14, 0.2), w2: size * R(0.3, 0.42), vx: side * v, vy: R(-14, 6), drag: 3.4, dur: R(0.55, 0.85), fadeIn: 0.1, fadeAt: 0.4, a: 0.62, tint: dust, depth: 24, rot: R(0, 6.28), spin: R(-0.6, 0.6) });
  }
  // ④ 升起的塵團：從落點往上冒、越長越大，分前後兩層（前層更大更亮，蓋住一部分碎石）
  const clouds = L ? 3 : 7;
  for (let i = 0; i < clouds; i++) {
    const front = i % 3 === 2, a = R(-Math.PI * 0.9, -Math.PI * 0.1);
    fx.part(`dust_puff_${pick(3)}`, x + Math.cos(a) * size * 0.06, y - size * 0.02, { w: size * R(0.12, 0.18), w2: size * R(0.3, front ? 0.5 : 0.4), vx: Math.cos(a) * R(60, 150), vy: Math.sin(a) * R(90, 190) * 0.8, gy: 120, drag: 2.0, dur: R(0.75, 1.15), fadeIn: 0.08, fadeAt: 0.3, a: front ? 0.58 : 0.66, tint: dust, depth: front ? 26 : 24, rot: R(0, 6.28), spin: R(-0.5, 0.5), delay: R(0, 0.06) });
  }
  // ⑤ 碎石：大塊的往上往外噴，吃重力、落地彈兩下、邊轉邊慢下來，最後縮小淡出；小石子更多更遠
  const big = L ? 4 : 10, pebbles = L ? 3 : 14;
  for (let i = 0; i < big + pebbles; i++) {
    const small = i >= big, a = -Math.PI * R(0.12, 0.88), v = small ? R(320, 680) : R(260, 560), s = small ? size * R(0.035, 0.06) : size * R(0.1, 0.19);
    fx.part(`rock_chunk_${pick(5)}`, x + R(-14, 14), y - R(6, 26), { w: s, w2: s * 0.7, vx: Math.cos(a) * v * R(0.8, 1.3), vy: Math.sin(a) * v, gy: 1250, drag: 0.5, floor: y + R(-8, 16), bounce: small ? 0.3 : 0.36, spin: R(-16, 16), rot: R(0, 6.28), dur: small ? R(0.8, 1.2) : R(1.05, 1.6), fadeIn: 0.01, fadeAt: 0.72, depth: small ? 25 : 25.5 });
  }
  // ⑥ 岩堆：塵土稍散開後，一堆手繪的碎岩才露出來，停一下再淡掉
  if (!L && fx.has('fxs_rock_11')) fx.scene.time.delayedCall(90, () => fx.spr('fxs_rock_11', x, y - size * 0.12, { w: size * 0.7, w2: size * 0.76, dur: 1.2, a0: 1, a1: 0, depth: 23 }));
}
