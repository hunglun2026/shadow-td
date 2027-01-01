// 手繪特效的編排（2026-12-30 Steve：提升整個遊戲質感）。
// 為什麼：2026-12-17 的特效是照片質感的火焰、雷電、泥土，疊在水彩墨線的場景上像兩個遊戲。主體改成逐格手繪動畫（toon.js，2026-12-31 起），
// 動態交給有物理的小粒子（fx.js 的 part：初速、重力、落地彈跳、旋轉）。每個元素的「餘波」都不一樣：火舌往上竄、水滴落地彈開、葉子飄落、電弧跳動、風捲繞圈。
// 粒子圖全部在這裡用 canvas 畫（2 倍解析度、深褐墨線），巨岩的編排在 rockfx.js。
import { WALL_Y } from './layout.js?v=0d8cae63';
const INK = '#34241a';
const R = (a, b) => a + Math.random() * (b - a);
const pick = (n) => Math.floor(Math.random() * n);

function tex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const cv = scene.textures.createCanvas(key, w, h), x = cv.getContext();
  x.lineJoin = 'round'; x.lineCap = 'round';
  draw(x, w, h);
  cv.refresh();
}
const ink = (x, w = 3.5) => { x.strokeStyle = INK; x.lineWidth = w; x.stroke(); };

export function buildInkTextures(scene) {
  // 火舌：外橘、內黃，尖端歪一邊
  for (let v = 0; v < 2; v++) tex(scene, `ink_flame_${v}`, 48, 64, (x) => {
    const s = v ? -1 : 1, X = (a) => 24 + s * (a - 24);
    x.beginPath(); x.moveTo(X(28), 4); x.bezierCurveTo(X(30), 20, X(44), 26, X(42), 44); x.bezierCurveTo(X(40), 58, X(30), 61, X(23), 61); x.bezierCurveTo(X(10), 61, X(4), 50, X(7), 38); x.bezierCurveTo(X(9), 29, X(16), 28, X(16), 18); x.bezierCurveTo(X(22), 18, X(25), 12, X(28), 4); x.closePath();
    const g = x.createLinearGradient(0, 4, 0, 61); g.addColorStop(0, '#e8401c'); g.addColorStop(0.6, '#ff8a2a'); g.addColorStop(1, '#ffb53a'); x.fillStyle = g; x.fill(); ink(x);
    x.beginPath(); x.moveTo(X(25), 30); x.bezierCurveTo(X(26), 40, X(34), 42, X(32), 50); x.bezierCurveTo(X(30), 57, X(18), 58, X(16), 50); x.bezierCurveTo(X(15), 42, X(23), 40, X(25), 30); x.fillStyle = '#ffe58a'; x.fill();
  });
  tex(scene, 'ink_ember', 16, 16, (x) => { x.beginPath(); x.arc(8, 8, 5, 0, 7); x.fillStyle = '#ffc14a'; x.fill(); ink(x, 2); });
  // 水滴
  tex(scene, 'ink_drop', 30, 42, (x) => {
    x.beginPath(); x.moveTo(15, 3); x.bezierCurveTo(18, 14, 27, 20, 27, 28); x.arc(15, 28, 12, 0, Math.PI); x.bezierCurveTo(3, 20, 12, 14, 15, 3); x.closePath();
    const g = x.createLinearGradient(0, 3, 0, 40); g.addColorStop(0, '#a9e2ff'); g.addColorStop(1, '#2f8fe0'); x.fillStyle = g; x.fill(); ink(x, 3);
    x.beginPath(); x.arc(11, 28, 3.2, 0, 7); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill();
  });
  // 冰片：左亮右暗的稜面
  for (let v = 0; v < 2; v++) tex(scene, `ink_ice_${v}`, 40, 64, (x) => {
    const p = v ? [[20, 3], [35, 26], [27, 61], [9, 46], [5, 20]] : [[18, 3], [34, 17], [31, 47], [17, 61], [6, 33]], c = [19, 30];
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.closePath(); x.fillStyle = ['#cdeeff', '#8fcdf2', '#69b2e4', '#b4e0fa', '#f2fbff'][i]; x.fill(); });
    x.beginPath(); p.forEach((a, i) => (i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]))); x.closePath(); ink(x, 3);
  });
  // 葉子：一深一淺兩色
  for (let v = 0; v < 2; v++) tex(scene, `ink_leaf_${v}`, 52, 30, (x) => {
    x.beginPath(); x.moveTo(3, 17); x.bezierCurveTo(14, 1, 36, 0, 49, 12); x.bezierCurveTo(38, 29, 16, 31, 3, 17); x.closePath(); x.fillStyle = v ? '#a6d957' : '#5fb53c'; x.fill(); ink(x, 3);
    x.beginPath(); x.moveTo(4, 17); x.quadraticCurveTo(26, 13, 44, 13); x.moveTo(20, 15); x.lineTo(26, 7); x.moveTo(29, 14); x.lineTo(35, 22); x.strokeStyle = v ? '#5a8f2a' : '#2f6d20'; x.lineWidth = 2; x.stroke();
  });
  // 小電弧
  for (let v = 0; v < 2; v++) tex(scene, `ink_spark_${v}`, 34, 52, (x) => {
    const p = v ? [[20, 3], [6, 27], [15, 28], [9, 49], [29, 21], [18, 20], [27, 5]] : [[12, 3], [22, 4], [18, 18], [29, 18], [11, 49], [15, 28], [5, 28]];
    x.beginPath(); p.forEach((a, i) => (i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]))); x.closePath(); x.fillStyle = '#ffe04a'; x.fill(); ink(x, 3);
  });
  // 風捲：一筆收尖的弧
  tex(scene, 'ink_curl', 72, 40, (x) => {
    const path = () => { x.beginPath(); x.moveTo(4, 30); x.bezierCurveTo(20, 34, 48, 32, 58, 20); x.bezierCurveTo(66, 9, 54, 3, 47, 9); x.bezierCurveTo(42, 14, 47, 20, 52, 17); };
    path(); x.strokeStyle = INK; x.lineWidth = 9; x.stroke(); path(); x.strokeStyle = '#7fdfe0'; x.lineWidth = 4.5; x.stroke();
  });
  // 放射光芒（大招、升級的背景）：中間實、外面淡
  tex(scene, 'ink_rays', 512, 512, (x) => {
    x.translate(256, 256);
    for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.beginPath(); x.moveTo(0, 0); x.lineTo(-22 - (i % 2) * 10, -250); x.lineTo(22 + (i % 2) * 10, -250); x.closePath(); const g = x.createRadialGradient(0, 0, 20, 0, 0, 250); g.addColorStop(0, 'rgba(255,238,170,.95)'); g.addColorStop(0.55, 'rgba(255,214,90,.45)'); g.addColorStop(1, 'rgba(255,200,60,0)'); x.fillStyle = g; x.fill(); }
  });
  // 焦痕／水漬：貼地的一灘，讓打過的地方留一下痕跡（白色，用 tint 上色）
  tex(scene, 'ink_stain', 200, 90, (x) => { x.scale(1, 0.45); const g = x.createRadialGradient(100, 100, 10, 100, 100, 98); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.6, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 200, 200); });
}

const FLAMES = ['ink_flame_0', 'ink_flame_1'], ICE = ['ink_ice_0', 'ink_ice_1'], LEAF = ['ink_leaf_0', 'ink_leaf_1'], SPARK = ['ink_spark_0', 'ink_spark_1'];

// 元素爆發：逐格動畫站在地上（toon.js），旁邊配少量有物理的小粒子。size＝大約多寬
const TALL = { fire: 1.1, water: 0.95, earth: 0.9, wind: 1, thunder: 1, wood: 0.95, ice: 1 }, DUR = { fire: 0.8, water: 0.72, ice: 0.95, earth: 0.95, wind: 0.78, thunder: 0.5, wood: 1.05 };
// 圖只用在原尺寸附近：放大會讓墨線變粗、又變回貼紙。要更大的爆發就多長幾叢，不放大單張圖
const BIG = 190, RING = [[0, 0.1, 1], [-0.42, 0.02, 0.82], [0.44, 0, 0.86], [-0.2, -0.2, 0.74], [0.24, -0.22, 0.78], [-0.72, 0.1, 0.66], [0.74, 0.1, 0.62]];
export function inkBoom(fx, el, x, y, size, o = {}) {
  y = Math.min(y, WALL_Y - size * 0.2);
  if (size > BIG) { RING.slice(0, size > 260 ? 7 : 5).forEach(([ox, oy, k], i) => inkBoom(fx, el, x + ox * size * 0.95, y + size * 0.12 + oy * size * 0.6, 165 * k, { ...o, delay: (o.delay || 0) + Math.abs(ox) * 0.14, lite: i > 2 || o.lite })); return true; }
  const w = size * 1.3, d = o.delay || 0, L = fx.busy(0.5) || o.lite, art = o.art || el;
  fx.flip(art, x, y + size * 0.2, w, { dur: DUR[art] * R(0.92, 1.08), tall: TALL[art] * R(0.92, 1.1), delay: d, depth: o.depth, v: o.v });
  if (L) return true;
  const gy = y + size * 0.2, few = (keys, n, v, q) => { for (let i = 0; i < n; i++) { const a = -Math.PI * R(0.14, 0.86), sp = R(v * 0.6, v), pw = R(q.w * 0.7, q.w * 1.2); fx.part(keys[pick(keys.length)], x + Math.cos(a) * size * 0.2, gy - size * 0.12, { depth: 12.5, spin: R(-7, 7), rot: R(0, 6.28), fadeAt: 0.9, w2: pw * 0.4, ...q, w: pw, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, delay: d + (q.delay || 0) + R(0, 0.08), floor: q.gy > 400 ? gy + R(-6, 12) : undefined }); } };
  if (art === 'fire') few(['ink_ember', ...FLAMES], 5, 330, { w: 15, gy: 560, dur: 0.75 });
  else if (art === 'water') few(['ink_drop'], 3, 360, { w: 13, gy: 1000, dur: 0.7, spin: 0, rot: 0 });
  else if (art === 'ice') few(ICE, 4, 330, { w: 17, gy: 1000, dur: 0.8, delay: 0.05 });
  else if (art === 'earth') few([0, 1, 2, 3, 4].map((i) => `rock_chunk_${i}`), 5, 420, { w: 19, gy: 1200, dur: 0.9, w2: 12 });
  else if (art === 'wood' || art === 'wind') few(LEAF, art === 'wood' ? 5 : 3, 240, { w: 24, gy: 150, drag: 1.8, dur: 1.1, w2: 15 });
  else few(SPARK, 3, 380, { w: 15, drag: 3.2, dur: 0.4 });
  return true;
}

// 符咒落地：從落點往兩邊一叢接一叢長出去，大小、前後、樣子都不一樣（以前是同一張圖等距蓋四次）
export const SPREAD_V = 1500;                               // 往外擴的速度（每秒幾像素）
export const CLUMPS = [[0, 0, 1.22], [-104, -14, 0.92], [98, 16, 1], [-214, 20, 1.06], [206, -18, 0.84], [-322, -6, 0.8], [312, 10, 1.02], [-430, 14, 0.94], [420, -10, 0.8], [-540, 0, 0.9], [530, 8, 0.96]];
export function castSpread(fx, el, cx, y, ry, o = {}) {
  const size = Math.max(112, Math.min(178, ry * 1.75)), f = Math.random() < 0.5 ? -1 : 1, dy = Math.min(1.5, ry / 46);
  let n = 0; y = Math.min(y, WALL_Y - 26 * dy - size * 0.2);                 // 整片往上收，最前面那幾叢才不會全擠在牆邊排成一直線
  for (const [i, [ox, oy, k]] of CLUMPS.entries()) {
    const x = cx + ox * f + R(-14, 14); if (Math.abs(ox) > (o.half ?? 999) || x < 16 || x > 704 || (el === 'wind' && i % 2)) continue;       // 風帶細長，叢數減半、每叢放大，才看得出在轉
    inkBoom(fx, el, x, y + oy * dy + R(-5, 5), Math.min(BIG, size * k * (el === 'wind' ? 1.4 : 1)), { delay: (o.delay || 0) + Math.abs(ox) / SPREAD_V, lite: n++ > 3 || o.lite, art: o.art });
  }
}
// 主角丟出去的黃符：轉著飛、快到時變小，落地燒掉
export function throwCharm(fx, el, x1, y1, x2, y2, sec, then) {
  const mx = (x1 + x2) / 2 + (x2 - x1) * 0.1, my = Math.min(y1, y2) + Math.abs(y1 - y2) * 0.28;
  fx.spr(`charm_${el}`, x1, y1, { x2: mx, y2: my, w: 34, w2: 50, dur: sec * 0.55, a1: 1, ease: 'out', rot: R(-0.5, 0.5), spin: 9, depth: 26,
    then: () => fx.spr(`charm_${el}`, mx, my, { x2, y2, w: 50, w2: 30, dur: sec * 0.45, a1: 1, ease: 'in', rot: R(-0.5, 0.5), spin: 13, depth: 26, then }) });
}
// 回血：葉子繞著人往上飄
export function healLeaves(fx, x, y) { fx.flip('wind', x, y + 34, 170, { free: true, tint: 0xd8f0a0, dur: 0.9, depth: 12.6 }); for (let i = 0; i < 8; i++) fx.part(LEAF[i % 2], x + R(-60, 60), y + R(0, 40), { w: 22, w2: 14, vy: -R(90, 170), vx: R(-40, 40), drag: 0.8, dur: R(0.8, 1.2), delay: i * 0.05, spin: R(-4, 4), rot: R(0, 6), fadeAt: 0.85, depth: 13 }); }

// 怪被打倒：原地噴一小團墨煙加幾顆碎點，Boss 用大一號、多一圈光芒（以前是直接消失）
export function poof(fx, x, y, size, boss = false) {
  if (!fx.has('dust_puff_0')) return;
  const n = boss ? 9 : fx.busy(0.5) ? 1 : 3;
  for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(20, boss ? 190 : 85); fx.part(`dust_puff_${pick(3)}`, x + Math.cos(a) * size * 0.12, y + Math.sin(a) * size * 0.1, { w: size * 0.4, w2: size * R(0.75, 1), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 30, drag: 3, dur: boss ? R(0.7, 1.1) : R(0.32, 0.5), fadeIn: 0.05, fadeAt: 0.25, a: 0.85, depth: 21, spin: R(-1.5, 1.5), rot: R(0, 6.28) }); }
  if (boss) rays(fx, x, y, 620, 0.9);
}
// 放射光芒：轉著淡出（大招、Boss 倒下、升級）
export function rays(fx, x, y, size, dur = 0.8, depth = 20.5) { fx.spr('ink_rays', x, y, { w: size * 0.5, w2: size, dur, a0: 0.85, a1: 0, spin: 0.7, add: true, depth }); }
