// 特效用的程式畫貼圖（2026-12-18 Steve：特效要有質感，不要粗糙）。碎石塊、塵土團、地裂痕都在這裡用 canvas 畫，
// 不靠 AI 生圖，風格才跟場景（水彩加墨線）一致：色階對應 tools/rock_style.py 的暖灰石色，墨線同色。
// 每種做幾個變體（固定亂數種子，每次開局長一樣），特效引擎 render/rockfx.js 隨機挑。
const INK = '#34241a';
const mulberry = (seed) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// 低多邊形碎石：不規則多邊形，從中心切成三角面，每面依「朝向左上光源」打亮或暗（平塗色塊），再描墨線與一小道高光
function chunk(scene, key, seed, S) {
  const cv = scene.textures.createCanvas(key, S, S), x = cv.getContext(), r = mulberry(seed), cx = S / 2, cy = S / 2;
  const n = 7 + Math.floor(r() * 3), pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.55, rad = S * (0.3 + 0.17 * r()); pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.88]); }
  const ctr = [cx + (r() - 0.5) * S * 0.12, cy + (r() - 0.5) * S * 0.12], DARK = [96, 78, 62], LIGHT = [228, 212, 180], L = [-0.62, -0.78];
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2 - ctr[0], my = (p[1] + q[1]) / 2 - ctr[1], d = Math.hypot(mx, my) || 1;
    const lit = Math.max(0, Math.min(1, 0.5 + 0.5 * ((mx / d) * L[0] + (my / d) * L[1])));         // 這一面對著光越多越亮
    x.beginPath(); x.moveTo(ctr[0], ctr[1]); x.lineTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.closePath();
    x.fillStyle = css(mix(DARK, LIGHT, 0.12 + 0.82 * lit)); x.fill();
  }
  x.lineJoin = 'round'; x.lineCap = 'round';
  x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath();
  x.strokeStyle = INK; x.lineWidth = Math.min(7, Math.max(2, S * 0.055)); x.stroke();                              // 外輪廓墨線
  x.strokeStyle = 'rgba(52,36,26,0.55)'; x.lineWidth = Math.min(3, Math.max(1, S * 0.022));
  for (let i = 0; i < n; i += 2) { x.beginPath(); x.moveTo(ctr[0], ctr[1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke(); }   // 隔一道畫一條岩面稜線
  x.strokeStyle = 'rgba(255,248,226,0.55)'; x.lineWidth = Math.max(1.5, S * 0.03);                      // 左上緣一小道高光
  x.beginPath(); x.moveTo(pts[n - 1][0] * 0.96 + cx * 0.04, pts[n - 1][1] * 0.96 + cy * 0.04); x.lineTo(pts[0][0] * 0.96 + cx * 0.04, pts[0][1] * 0.96 + cy * 0.04); x.stroke();
  cv.refresh();
}

// 塵土團：幾個重疊的圓雲，先畫偏暗的底影（右下），再畫亮面（左上），邊緣柔化，像水彩暈開的煙塵
function puff(scene, key, seed, S) {
  const cv = scene.textures.createCanvas(key, S, S), x = cv.getContext(), r = mulberry(seed), cx = S / 2, cy = S / 2, lobes = [];
  const n = 6 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.8, d = S * (0.1 + 0.14 * r()); lobes.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, S * (0.17 + 0.1 * r())]); }
  lobes.push([cx, cy, S * 0.27]);
  const draw = (dx, dy, c0, c1, scale) => lobes.forEach(([lx, ly, lr]) => {
    const g = x.createRadialGradient(lx + dx, ly + dy, 0, lx + dx, ly + dy, lr * scale);
    g.addColorStop(0, css(c0, 0.95)); g.addColorStop(0.6, css(mix(c0, c1, 0.6), 0.75)); g.addColorStop(1, css(c1, 0));
    x.fillStyle = g; x.beginPath(); x.arc(lx + dx, ly + dy, lr * scale, 0, Math.PI * 2); x.fill();
  });
  draw(S * 0.025, S * 0.035, [178, 154, 120], [150, 126, 96], 1.12);                                    // 底影
  draw(-S * 0.015, -S * 0.02, [244, 234, 210], [214, 194, 160], 1.0);                                   // 亮面
  draw(-S * 0.045, -S * 0.05, [255, 250, 236], [238, 224, 196], 0.55);                                  // 最亮的高光團
  cv.refresh();
}

// 地裂痕：地面上被砸出的凹痕（暗色橢圓，邊緣柔化）加幾道往外長的裂縫，畫成已經壓扁的透視（寬是高的兩倍）
function crack(scene, key, seed, W, H) {
  const cv = scene.textures.createCanvas(key, W, H), x = cv.getContext(), r = mulberry(seed), cx = W / 2, cy = H / 2;
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, W / 2);
  g.addColorStop(0, 'rgba(60,42,28,0.55)'); g.addColorStop(0.55, 'rgba(60,42,28,0.28)'); g.addColorStop(1, 'rgba(60,42,28,0)');
  x.save(); x.translate(cx, cy); x.scale(1, H / W); x.translate(-cx, -cy); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, W / 2, 0, Math.PI * 2); x.fill(); x.restore();
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (r() - 0.5) * 0.5, len = W * (0.2 + 0.26 * r());
    let px = cx, py = cy; const pts = [[px, py]];
    for (let s = 1; s <= 4; s++) { const aa = a + (r() - 0.5) * 0.7; px += Math.cos(aa) * len / 4; py += Math.sin(aa) * len / 4 * (H / W) * 1.1; pts.push([px, py]); }
    x.strokeStyle = 'rgba(40,28,20,0.85)'; x.lineWidth = 3 - (i % 3) * 0.6;
    x.beginPath(); pts.forEach((p, k) => (k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke();
  }
  cv.refresh();
}

export function buildVfxTextures(scene) {
  if (scene.textures.exists('rock_chunk_0')) return;
  for (let i = 0; i < 5; i++) chunk(scene, `rock_chunk_${i}`, 101 + i * 37, 72);
  chunk(scene, 'toon_boulder', 412, 200);                                 // 從天上掉的巨岩：跟碎石同一種畫法
  for (let i = 0; i < 3; i++) puff(scene, `dust_puff_${i}`, 7 + i * 53, 160);
  crack(scene, 'rock_crack', 5, 220, 110);
  buildBossTextures(scene);
}

// 魔王大招用的圖（render/bossmoves.js）：平塗色塊加墨線，跟場上的怪同一種畫法
function buildBossTextures(scene) {
  const mk = (key, W, H, draw) => { const cv = scene.textures.createCanvas(key, W, H), x = cv.getContext(); x.lineJoin = x.lineCap = 'round'; draw(x); cv.refresh(); };
  const shape = (x, pts, fill, lw = 6) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fillStyle = fill; x.fill(); if (lw) { x.strokeStyle = INK; x.lineWidth = lw; x.stroke(); } };
  mk('boss_slash', 200, 260, (x) => {                                          // 刀氣：朝右的新月，三層顏色
    for (const [c, a, b, w] of [[INK, 118, 84, 0], ['#d8341c', 112, 80, 0], ['#ff8a2a', 104, 82, 0], ['#ffe27a', 95, 86, 0]]) { x.beginPath(); x.ellipse(70, 130, a, a + 8, 0, -1.25, 1.25); x.ellipse(70 - (112 - b) * 0.5, 130, b, a + 2, 0, 1.2, -1.2, true); x.closePath(); x.fillStyle = c; x.fill(); if (w) x.stroke(); }
  });
  mk('boss_claw', 70, 240, (x) => { shape(x, [[60, 6], [42, 120], [8, 234], [20, 116]], '#fff6dc', 8); shape(x, [[56, 20], [38, 120], [14, 216], [24, 116]], '#ff6a3a', 0); });
  mk('boss_spike', 120, 120, (x) => { shape(x, [[8, 114], [22, 62], [36, 84], [58, 8], [76, 72], [92, 46], [112, 114]], '#9a8468'); shape(x, [[58, 14], [74, 74], [64, 108], [48, 108]], '#c9b592', 0); shape(x, [[22, 68], [34, 88], [30, 108], [16, 108]], '#c9b592', 0); });
  mk('boss_hole', 160, 70, (x) => { for (const [c, k] of [[INK, 1], ['#7b3fc0', 0.9], ['#2a1240', 0.72]]) { x.beginPath(); x.ellipse(80, 35, 76 * k, 32 * k, 0, 0, 6.3); x.fillStyle = c; x.fill(); } });
  mk('boss_bug', 90, 110, (x) => { x.strokeStyle = INK; x.lineWidth = 7; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(45 + s * 20, 42 + i * 18); x.lineTo(45 + s * 40, 32 + i * 22); x.stroke(); }
    x.beginPath(); x.ellipse(45, 50, 27, 36, 0, 0, 6.3); x.fillStyle = '#8a4fd0'; x.fill(); x.stroke(); x.beginPath(); x.ellipse(45, 88, 18, 14, 0, 0, 6.3); x.fillStyle = '#5b2c96'; x.fill(); x.stroke();
    x.beginPath(); x.ellipse(36, 40, 7, 13, 0.3, 0, 6.3); x.fillStyle = '#c79bff'; x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.arc(45 + s * 8, 90, 4.5, 0, 6.3); x.fillStyle = '#ffe36b'; x.fill(); } });
  mk('boss_seal', 320, 130, (x) => { x.translate(160, 65); x.scale(1, 0.4); x.strokeStyle = '#b46bff'; for (const [r, w] of [[150, 9], [126, 4], [70, 5]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.stroke(); }
    x.lineWidth = 6; for (const o of [0, Math.PI / 3]) { x.beginPath(); for (let i = 0; i <= 3; i++) { const a = o + i * 2.0944; x.lineTo(Math.cos(a) * 126, Math.sin(a) * 126); } x.stroke(); }
    x.fillStyle = '#e6c8ff'; for (let i = 0; i < 12; i++) { const a = i * 0.5236; x.beginPath(); x.arc(Math.cos(a) * 138, Math.sin(a) * 138, 6, 0, 6.3); x.fill(); } });
}
