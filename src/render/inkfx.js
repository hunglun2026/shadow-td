// 手繪特效的編排（2026-12-30 Steve：提升整個遊戲質感）。
// 為什麼：2026-12-17 的特效是照片質感的火焰、雷電、泥土，疊在水彩墨線的場景上像兩個遊戲。改用同畫風的手繪圖（assets/art/fx_burst_*、fx_bolt…）當主體，
// 動態交給有物理的小粒子（fx.js 的 part：初速、重力、落地彈跳、旋轉）。每個元素的「餘波」都不一樣：火舌往上竄、水滴落地彈開、葉子飄落、電弧跳動、風捲繞圈。
// 粒子圖全部在這裡用 canvas 畫（2 倍解析度、深褐墨線），巨岩的編排在 rockfx.js。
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

// 往外噴一圈粒子：n 顆、速度 v、角度範圍（預設往上半圈）
const spray = (fx, keys, x, y, n, v, o) => {
  for (let i = 0; i < n; i++) {
    const a = o.ring ? (i / n) * Math.PI * 2 + R(-0.2, 0.2) : -Math.PI * R(0.1, 0.9), sp = R(v * 0.55, v), w = R(o.w * 0.7, o.w * 1.15);
    fx.part(keys[pick(keys.length)], x + Math.cos(a) * 8, y + Math.sin(a) * 6, { depth: 25, spin: R(-7, 7), rot: R(0, 6.28), ...o, w, w2: w * (o.shrink ?? 0.6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * (o.flat ?? 1), dur: R(o.dur * 0.8, o.dur * 1.2), floor: o.floor === undefined ? undefined : y + o.floor + R(-6, 12) });
  }
};
const FLAMES = ['ink_flame_0', 'ink_flame_1'], ICE = ['ink_ice_0', 'ink_ice_1'], LEAF = ['ink_leaf_0', 'ink_leaf_1'], SPARK = ['ink_spark_0', 'ink_spark_1'];

// 元素爆發。回傳 false＝手繪圖沒載入，呼叫端退回舊做法。畫面忙時只留主圖
export function inkBoom(fx, el, x, y, size) {
  const key = `fx_burst_${el}`;
  if (!fx.has(key) || !fx.has('ink_ember')) return false;
  const L = fx.busy(0.55), k = size / 160, n = (full, lite) => (L ? lite : Math.round(full * Math.min(1.4, 0.7 + k * 0.4)));
  const swirl = el === 'wind' || el === 'wood';
  // 主圖：快速撐開、稍微衝過頭再收回，停一下才淡掉；風與木邊轉邊開
  fx.spr(key, x, y, { w: size * 0.3, w2: size * 1.08, dur: swirl ? 0.62 : 0.52, a0: 1, a1: 0, rot: R(-0.4, 0.4), spin: swirl ? 5 : R(-0.6, 0.6), ease: 'back', depth: 23 });
  if (el === 'fire') {
    if (!L) fx.part('ink_stain', x, y + size * 0.16, { w: size * 0.7, w2: size * 0.85, dur: 1.3, a: 0.5, tint: 0x3a2012, depth: 3.4, fadeAt: 0.4 });
    for (let i = 0; i < n(6, 2); i++) { const w = R(22, 38) * k; fx.part(FLAMES[pick(2)], x + R(-0.42, 0.42) * size, y + R(-0.3, 0.1) * size, { w, w2: w * 0.35, vy: -R(150, 270), vx: R(-30, 30), drag: 1.2, dur: R(0.4, 0.75), delay: R(0, 0.12), fadeAt: 0.6, spin: R(-1, 1), depth: 22.8 }); }
    spray(fx, ['ink_ember'], x, y, n(7, 2), 300, { w: 9, gy: 520, dur: 0.7 });
    if (!L) for (let i = 0; i < 3; i++) fx.part(`dust_puff_${pick(3)}`, x + R(-0.25, 0.25) * size, y - size * 0.1, { w: size * 0.18, w2: size * 0.42, vy: -R(50, 100), drag: 1, dur: 0.95, delay: 0.16, fadeAt: 0.25, a: 0.42, tint: 0x8d7f78, depth: 22.5, spin: R(-0.5, 0.5) });
  } else if (el === 'water') {
    if (!L) fx.part('ink_stain', x, y + size * 0.16, { w: size * 0.6, w2: size * 0.95, dur: 1.1, a: 0.6, tint: 0x8fd4ff, depth: 3.4, fadeAt: 0.4 });
    spray(fx, ['ink_drop'], x, y, n(6, 2), 380, { w: 13 * Math.min(1.3, k + 0.3), gy: 1050, dur: 0.75, floor: 22, bounce: 0.2, spin: 0, rot: 0 });
    spray(fx, ICE, x, y, n(5, 1), 330, { w: 18 * Math.min(1.4, k + 0.3), gy: 1000, dur: 0.95, floor: 24, bounce: 0.35, fadeAt: 0.7 });
  } else if (el === 'wood') {
    spray(fx, LEAF, x, y, n(9, 3), 260, { w: 24 * Math.min(1.3, k + 0.3), gy: 170, drag: 1.9, dur: 1.15, ring: true, flat: 0.7, spin: R(-4, 4), fadeAt: 0.6, shrink: 0.8 });
  } else if (el === 'thunder') {
    if (!L) fx.part('ink_stain', x, y + size * 0.16, { w: size * 0.6, w2: size * 0.7, dur: 1, a: 0.5, tint: 0x35284a, depth: 3.4, fadeAt: 0.35 });
    spray(fx, SPARK, x, y, n(6, 2), 420, { w: 16 * Math.min(1.4, k + 0.3), drag: 3.5, dur: 0.42, ring: true, spin: R(-2, 2) });
  } else if (el === 'wind') {
    for (let i = 0; i < n(4, 2); i++) { const s = i % 2 ? 1 : -1; fx.part('ink_curl', x + s * size * 0.38, y + (i / 3 - 0.5) * size * 0.8, { w: R(20, 30) * k, w2: R(30, 42) * k, a: 0.85, vx: s * R(200, 330), vy: R(-50, 10), drag: 2.2, dur: R(0.45, 0.7), delay: R(0, 0.1), flip: s < 0, fadeAt: 0.4, depth: 24.5 }); }
    spray(fx, LEAF, x, y, n(3, 0), 240, { w: 18, gy: 120, drag: 1.6, dur: 0.9, ring: true });
  }
  return true;
}

// 怪被打倒：原地噴一小團墨煙加幾顆碎點，Boss 用大一號、多一圈光芒（以前是直接消失）
export function poof(fx, x, y, size, boss = false) {
  if (!fx.has('dust_puff_0')) return;
  const n = boss ? 9 : fx.busy(0.5) ? 1 : 3;
  for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(20, boss ? 190 : 85); fx.part(`dust_puff_${pick(3)}`, x + Math.cos(a) * size * 0.12, y + Math.sin(a) * size * 0.1, { w: size * 0.4, w2: size * R(0.75, 1), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 30, drag: 3, dur: boss ? R(0.7, 1.1) : R(0.32, 0.5), fadeIn: 0.05, fadeAt: 0.25, a: 0.85, depth: 21, spin: R(-1.5, 1.5), rot: R(0, 6.28) }); }
  if (boss) rays(fx, x, y, 620, 0.9);
}
// 放射光芒：轉著淡出（大招、Boss 倒下、升級）
export function rays(fx, x, y, size, dur = 0.8, depth = 20.5) { fx.spr('ink_rays', x, y, { w: size * 0.5, w2: size, dur, a0: 0.85, a1: 0, spin: 0.7, add: true, depth }); }
