// 逐格手繪特效的圖（2026-12-31 Steve：手繪技能還是很有違和感）。
// 以前：一張正面看的爆炸圖放大再淡出，同一張在場上並排蓋四次，像貼紙。現在照動畫師畫特效的方法：
// 每一格重新畫形狀（一秒 14 格），從地面往上長，先畫全部形狀的墨線再填色（重疊處不會有內線），顏色只有暗、中、亮三層平塗，結束時形狀縮小或碎開，不靠透明度淡出。
// 全部在開局時用 canvas 畫好，不下載圖。編排（放在哪、先後、配什麼粒子）在 inkfx.js
export const FW = 208, FH = 232, GY = 196, NF = 11;        // 每格寬高、地面線、每段幾格
const INK = '#3a291d', CX = FW / 2, TAU = Math.PI * 2;
const rng = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cl = (v) => Math.max(0, Math.min(1, v)), out = (v) => 1 - (1 - cl(v)) ** 3, back = (v) => { const k = cl(v) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; };
// 長出→停住→收回：a 長完的時間點、b 開始收的時間點
const env = (t, a, b) => (t < a ? back(t / a) : t < b ? 1 : 1 - cl((t - b) / (1 - b)) ** 1.6);

// 一格裡的形狀先收集起來：ink() 一次把全部輪廓描粗墨線，再依序填色
class Frame {
  constructor(x) { this.x = x; this.s = []; }
  add(path, fill, line = 5) { this.s.push([path, fill, line]); }
  flush() { const x = this.x; x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = INK; for (const [p, , l] of this.s) if (l) { x.lineWidth = l; x.stroke(p); } for (const [p, f] of this.s) { x.fillStyle = f; x.fill(p); } this.s = []; }
}
const poly = (pts) => { const p = new Path2D(); pts.forEach((a, i) => (i ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1]))); p.closePath(); return p; };
const oval = (x, y, rx, ry) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); return p; };
// 火舌：底圓頂尖、尖端往 tip 偏；cut 是底部縮起來多少（離地飄走時底也變尖）
// 用一條往旁邊彎的中軸長出來：每個高度的寬度照火苗的形狀（下面圓、中段鼓、上面收尖），所以怎麼彎都不會折到
const tongue = (x, y, w, h, tip, cut = 0) => {
  const N = 10, L = [], R = [];
  for (let i = 0; i <= N; i++) { const u = i / N, px = x + tip * (1.7 * u * u - 0.7 * u) , py = y - h * u, wd = w * 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u * 0.9 + 0.1, 0.62) * (1 - cut * 0.05))), 0.9) * (u < 0.3 ? 1 - cut * (0.3 - u) * 2.4 : 1); L.push([px - wd, py]); R.push([px + wd, py]); }
  const P = [...L, ...R.reverse()], p = new Path2D(), n = P.length; p.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2);
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if (i === N) { p.lineTo(a[0], a[1]); p.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } else p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  p.closePath(); return p;
};
// 扁平的尖刺星（落地那一下），k 是扁的程度
const star = (x, y, r, n, k, r01, a0 = 0) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = a0 + (i / (n * 2)) * TAU, d = i % 2 ? r * 0.42 : r * (0.72 + 0.4 * r01()); return [x + Math.cos(a) * d, y + Math.sin(a) * d * k]; }));
// 煙團：幾顆圓，亮面在左上
function smoke(f, list, dark, light) { for (const [x, y, r] of list) if (r > 1) f.add(oval(x, y, r, r * 0.92), dark); for (const [x, y, r] of list) if (r > 3) f.add(oval(x - r * 0.2, y - r * 0.22, r * 0.68, r * 0.6), light, 0); }

const DRAW = {
  // 火：地面閃一下 → 火柱竄起 → 底部離地、火舌分開往上縮 → 剩幾團煙
  fire(f, t, r) {
    if (t < 0.13) f.add(star(CX, GY - 14, 78, 9, 0.6, r, r()), '#fbe9b4');
    const T = Array.from({ length: 8 }, (_, i) => ({ x: CX + (i - 3.5) * 17 + (r() - 0.5) * 12, w: 30 + r() * 16, h: (1 - Math.abs(i - 3.5) / 6.4) * (108 + r() * 84), d: r() * 0.1, tip: (r() > 0.5 ? 1 : -1) * (10 + r() * 14) * (1.1 - Math.abs(i - 3.5) / 5), s: r() * 6 }));
    const lay = [['#b9401f', 1, 6], ['#e5772f', 0.76, 0], ['#f5b850', 0.52, 0], ['#fdeec0', 0.28, 0]];
    const life = T.map((q) => { const up = out((t - 0.05 - q.d) / 0.2), off = cl((t - 0.42 - q.d) / 0.42); return { ...q, up, off, y: GY - off * (54 + q.h * 0.42), H: q.h * up * (1 - off) * (1 + 0.1 * Math.sin(t * 26 + q.s)), W: q.w * (0.6 + 0.4 * up) * (1 - off * 0.72) }; });
    if (t > 0.4) smoke(f, T.slice(1, 7).map((q, i) => { const k = cl((t - 0.38 - q.d * 0.8) / 0.6); return [q.x + q.tip * k, GY - 30 - k * (70 + q.h * 0.42), 30 * Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.1)) * (i % 2 ? 1 : 0.7)]; }), '#8b7a6c', '#b7a693');
    lay.forEach(([c, k, l], n) => life.forEach((q) => { if (q.H > 9 && !(n > 1 && q.off > 0.62)) f.add(tongue(q.x, q.y - (n ? 3 : 0), q.W * k, q.H * (n ? k * 0.92 : 1), (q.tip + 9 * Math.sin(t * 20 + q.s)) * k, q.off), c, l); }));
  },
  // 水：水花像皇冠一樣往外濺，頂端甩出水滴，落回水面
  water(f, t, r) {
    const spread = out(t / 0.4), shut = cl((t - 0.72) / 0.28);
    f.add(oval(CX, GY, 78 * spread * (1 - shut * 0.55), 20 * spread * (1 - shut)), '#4f93b8'); f.add(oval(CX, GY - 1, 62 * spread * (1 - shut), 13 * spread * (1 - shut)), '#9ccfdf', 0);
    const P = Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * TAU + r() * 0.35, h: 62 + r() * 66, d: r() * 0.08, w: 15 + r() * 9 })).sort((a, b) => Math.sin(a.a) - Math.sin(b.a));
    for (const q of P) {
      const k = cl((t - q.d) / 0.7), h = q.h * Math.sin(Math.PI * Math.min(1, k * 0.95 + 0.04)), R = 30 + 26 * spread, x = CX + Math.cos(q.a) * R, y = GY + Math.sin(q.a) * R * 0.26, lean = Math.cos(q.a) * (16 + 30 * k), front = Math.sin(q.a) > 0;
      if (h > 17 && k < 1) { const w = q.w * (1 - k * 0.45); f.add(tongue(x, y + 3, w * 1.5, h, lean), front ? '#6fb3d0' : '#4f93b8', 5); f.add(tongue(x - 2, y, w * 0.7, h * 0.74, lean * 0.8), front ? '#cfeaf0' : '#8fc6da', 0); }
      const u = cl((t - q.d - 0.16) / 0.6); if (u > 0 && u < 1) { const dx = x + lean + Math.cos(q.a) * 46 * u, dy = y - q.h * 0.86 - 74 * u + 190 * u * u; if (dy < GY + 6) f.add(oval(dx, dy, 6.5 * (1 - u * 0.4), 8 * (1 - u * 0.4)), '#a9d8e6', 4.5); }
    }
  },
  // 冰：水晶從地面刺出 → 停住 → 裂成碎片往下掉
  ice(f, t, r) { crystals(f, t, r, ['#eef8f7', '#b3dbe6', '#6fa9c6'], 8, 1, 0.68, true); if (t < 0.12) f.add(star(CX, GY - 6, 74, 9, 0.4, r), '#eef8f7'); },
  // 土：石筍一根根頂出來，帶著土塵，最後縮回地裡
  earth(f, t, r) {
    crystals(f, t, r, ['#e6d3a8', '#b8956a', '#7d5d41'], 7, 1.35, 0.74, false);
    smoke(f, Array.from({ length: 7 }, (_, i) => { const s = i - 3, k = cl((t - 0.02 - r() * 0.06) / 0.62); return [CX + s * (12 + 14 * out(k)), GY + 1 - 10 * k - r() * 9, 27 * Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.12)) * (0.7 + 0.4 * r())]; }), '#a98f6d', '#d8c39b');
  },
  // 風：幾道收尖的風帶繞著中心轉，前後有遮擋；結束時尾巴追上頭，自己收掉
  wind(f, t, r) {
    const B = Array.from({ length: 6 }, (_, i) => ({ y: GY - 12 - i * 25, R: 44 + i * 8 + r() * 12, a: r() * TAU, w: 15 - i * 0.8, d: i * 0.035 }));
    for (const front of [false, true]) for (const q of B) {
      const k = cl((t - q.d) / 0.84), head = q.a + k * 7.6, len = 3.5 * Math.sin(Math.PI * cl(k * 0.94 + 0.05)), y = q.y - 16 * k, R = q.R * (0.7 + 0.4 * out(k));
      if (len < 0.25) continue;
      const seg = 22, run = []; let cur = [];
      for (let i = 0; i <= seg; i++) { const u = i / seg, a = head - len * (1 - u), on = Math.sin(a) >= 0 === front; if (on) cur.push([a, u]); else if (cur.length) { run.push(cur); cur = []; } }
      if (cur.length) run.push(cur);
      for (const c of run) if (c.length > 1) {
        const at = ([a, u], s, m) => { const w = q.w * m * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.06)); return [CX + Math.cos(a) * (R + s * w * 0.4), y + Math.sin(a) * R * 0.3 + s * w * 0.55]; };
        f.add(poly([...c.map((p) => at(p, -1, 1)), ...c.map((p) => at(p, 1, 1)).reverse()]), front ? '#a9d9d2' : '#6ea8a5', front ? 4.5 : 3.5);
        if (front) f.add(poly([...c.map((p) => at(p, -0.75, 1)), ...c.map((p) => at(p, 0.05, 1)).reverse()]), '#eef8f0', 0);
      }
    }
  },
  // 雷：落點炸開的扁星、往四周爬的電弧，每格形狀都不同
  thunder(f, t, r, v, n) {
    const q = rng(n * 77 + v * 13 + 5), s = 1 - cl((t - 0.5) / 0.5);
    if (t < 0.55) { f.add(star(CX, GY - 12, 80 * (1 - t * 1.1), 8, 0.52, q, q()), '#e9ad37', 5); f.add(star(CX, GY - 12, 50 * (1 - t * 1.3), 8, 0.55, q, q()), '#fdf3c4', 0); }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + q() * 0.7, d0 = 18 + 64 * t, L = (42 + q() * 30) * s; if (L < 8) continue;
      const pts = [0, 0.33, 0.66, 1].map((u, j) => { const d = d0 + L * u, z = j && j < 3 ? (j % 2 ? 1 : -1) * (7 + q() * 6) : 0; return [CX + Math.cos(a) * d - Math.sin(a) * z, GY - 14 - (1 - Math.abs(Math.cos(a))) * 14 + Math.sin(a) * d * 0.45 + Math.cos(a) * z - u * 18]; });
      const w = [2, 5.5, 4, 0.5].map((v2) => v2 * (0.5 + 0.5 * s)), nx = -Math.sin(a), ny = Math.cos(a);
      f.add(poly([...pts.map((p, j) => [p[0] + nx * w[j], p[1] + ny * w[j]]), ...pts.map((p, j) => [p[0] - nx * w[j], p[1] - ny * w[j]]).reverse()]), '#f7d765', 4.5);
    }
  },
  // 木：帶刺的藤從地面彎著長出來，葉子張開，最後縮回去
  wood(f, t, r) { vines(f, env(t, 0.34, 0.72), r, Math.sin(t * 7) * 3); },
  // ---- 地面效果用的循環（首尾相接）----
  zfire(f, t, r) {
    const T = Array.from({ length: 5 }, (_, i) => ({ x: CX + (i - 2) * 24 + (r() - 0.5) * 12, w: 25 + r() * 13, h: 48 + r() * 56, s: r() * TAU, tip: (r() > 0.5 ? 1 : -1) * (8 + r() * 12) }));
    [['#b9401f', 1, 6], ['#e5772f', 0.74, 0], ['#f7cb6c', 0.44, 0]].forEach(([c, k, l]) => T.forEach((q) => f.add(tongue(q.x, GY, q.w * k, q.h * (l ? 1 : k * 0.92) * (0.8 + 0.24 * Math.sin(t * TAU + q.s)), (q.tip + 9 * Math.sin(t * TAU + q.s + 1)) * k), c, l)));
  },
  zwater(f, t, r) {
    const s = r() * TAU, rim = (k) => poly(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * TAU, d = (0.93 + 0.06 * Math.sin(a * 3 + s) + 0.05 * Math.sin(a * 5 + s * 2)) * k; return [CX + Math.cos(a) * 90 * d, GY - 26 + Math.sin(a) * 29 * d]; }));
    f.add(rim(1), '#5b9cbc', 4.5); f.add(rim(0.86), '#83bccf', 0); f.flush();
    for (let i = 0; i < 2; i++) { const k = (t + i / 2) % 1, x = f.x; x.beginPath(); x.ellipse(CX + (i ? 24 : -20), GY - 26, 8 + 46 * k, (8 + 46 * k) * 0.32, 0, 0.3 + i, 5 + i); x.strokeStyle = '#d9eff0'; x.lineWidth = 4 * Math.sin(Math.PI * k) + 0.2; x.stroke(); }
  },
};
// 稜柱：左亮右暗，中間一道亮面。shatter：收尾碎開；否則縮回地裡
function crystals(f, t, r, [hi, mid, lo], n, fat, hold, shatter) {
  const C = Array.from({ length: n }, (_, i) => { const s = i - (n - 1) / 2; return { x: CX + s * (104 / n) * 1.25 + (r() - 0.5) * 8, h: (1 - Math.abs(s) / n * 1.25) * (112 + r() * 52), w: (19 + r() * 10) * fat, lean: s * 7 + (r() - 0.5) * 10, d: Math.abs(s) * 0.03, c: 0.55 + r() * 0.18, z: r() }; }).sort((a, b) => a.h < b.h ? 1 : -1);
  const br = cl((t - hold) / (1 - hold));
  for (const q of C) {
    const g = out((t - q.d) / 0.16) * (t < 0.24 ? 1.05 : 1), h = q.h * g * (shatter ? 1 : 1 - br ** 1.5), w = q.w * (0.75 + 0.25 * g); if (h < 6) continue;
    if (shatter && br > 0) {                                                  // 碎：一根裂成三塊，往外掉、越來越小
      for (let i = 0; i < 3; i++) { const u = (i + 0.5) / 3, s = (1 - br) * w * 0.62, x = q.x + q.lean * u + (q.x - CX) * 0.55 * br + (i - 1) * 9 * br, y = Math.min(GY, GY - h * u + 150 * br * br * (0.5 + u)), a = q.z * 6 + br * 4 * (i - 1); if (s < 3) continue; const P = [0, 1, 2, 3].map((j) => { const b = a + j * 1.57, d = s * (j % 2 ? 0.75 : 1.35); return [x + Math.cos(b) * d, y + Math.sin(b) * d]; }); f.add(poly(P), mid, 4.5); f.add(poly([P[0], P[1], P[3]]), hi, 0); }
      continue;
    }
    const tx = q.x + q.lean, ty = GY - h, sy = GY - h * q.c, sx = q.x + q.lean * q.c, L = [sx - w / 2, sy], R = [sx + w / 2, sy + h * 0.05], M = [sx + w * 0.08, sy + h * 0.1], bl = [q.x - w * 0.42, GY + 3], brr = [q.x + w * 0.46, GY + 3], bm = [q.x + w * 0.06, GY + 6];
    f.add(poly([[tx, ty], R, brr, bm, bl, L]), mid, 5.5); f.flush();
    f.add(poly([[tx, ty], R, brr, bm, M]), lo, 0); f.add(poly([[tx, ty], M, [L[0] + w * 0.12, L[1] + 2]]), hi, 0); f.flush();
    f.x.beginPath(); f.x.moveTo(tx, ty + 6); f.x.lineTo(M[0], M[1]); f.x.lineTo(bm[0], bm[1] - 4); f.x.strokeStyle = 'rgba(58,41,29,.45)'; f.x.lineWidth = 2; f.x.stroke();
  }
}
function vines(f, g, r, sway) {
  const V = Array.from({ length: 6 }, (_, i) => { const s = i - 2.5; return { x: CX + s * 15, L: 88 + r() * 62, bend: (i % 2 ? 1 : -1) * (i === 0 ? 0.4 : i === 5 ? -0.4 : 1) * (18 + r() * 20), w: 10 + r() * 4, d: r() * 0.16 }; });
  for (const q of V) {
    const k = cl((g - q.d) / (1 - q.d)); if (k < 0.06) continue;
    const pt = (u) => { const h = q.L * u; return [q.x + q.bend * Math.sin(u * 2.7) + sway * u, GY + 4 - h + (u > 0.75 ? (u - 0.75) * 70 : 0)]; }, N = 12, a = [], b = [], c = [];
    for (let i = 0; i <= N; i++) { const u = (i / N) * k, p = pt(u), p2 = pt(u + 0.02), an = Math.atan2(p2[1] - p[1], p2[0] - p[0]) + Math.PI / 2, w = q.w * (1 - i / N) * 0.5 + 0.8; a.push([p[0] + Math.cos(an) * w, p[1] + Math.sin(an) * w]); b.push([p[0] - Math.cos(an) * w, p[1] - Math.sin(an) * w]); c.push([p[0], p[1]]);
      if (i && i % 3 === 0 && i < N) { const s = i % 2 ? 1 : -1, tw = w + 9; f.add(poly([[p[0] - s * 1, p[1] - 5], [p[0] + Math.cos(an) * s * tw, p[1] + Math.sin(an) * s * tw - 4], [p[0], p[1] + 5]]), '#d9c48e', 4); } }
    f.add(poly([...a, ...b.slice().reverse()]), '#557f3a', 5); f.add(poly([...b, ...c.slice().reverse()]), '#8db355', 0);
    for (const [u, s] of [[0.5, 1], [0.78, -1], [1, 1]]) { const p = pt(u * k), z = 19 * cl((k - u * 0.6) / 0.4) * (u === 1 ? 1.1 : 0.85); if (z < 4) continue; const e = [p[0] + s * z * 1.25, p[1] - z * 0.55], l = new Path2D(); l.moveTo(p[0], p[1]); l.quadraticCurveTo(p[0] + s * z * 0.35, p[1] - z * 0.95, e[0], e[1]); l.quadraticCurveTo(p[0] + s * z * 0.95, p[1] + z * 0.3, p[0], p[1]); f.add(l, s > 0 ? '#a6c75c' : '#74a043', 4); }
  }
}

// 水彩顆粒：整張畫完後，在有顏色的地方撒淡淡的深淺斑，跟紙張質感一致
function grain(x, w, h) { x.globalCompositeOperation = 'source-atop'; const r = rng(9); for (let i = 0; i < 900; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,250,235,.09)' : 'rgba(70,45,25,.07)'; x.beginPath(); x.arc(r() * w, r() * h, 4 + r() * 17, 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over'; }

export const TOON = Object.keys(DRAW);
export function buildToon(scene, only = null) {
  for (const name of only || TOON) {
    const key = `toon_${name}`; if (scene.textures.exists(key)) continue;
    const cv = scene.textures.createCanvas(key, FW * NF, FH * 2), x = cv.getContext(), loop = name[0] === 'z';
    for (let v = 0; v < 2; v++) for (let n = 0; n < NF; n++) {
      x.save(); x.beginPath(); x.rect(n * FW, v * FH, FW, FH); x.clip(); x.translate(n * FW, v * FH);
      const f = new Frame(x); DRAW[name](f, loop ? n / NF : (n + 0.35) / NF, rng(v * 101 + 7), v, n); f.flush(); x.restore();
      cv.add(v * NF + n, 0, n * FW, v * FH, FW, FH);
    }
    grain(x, FW * NF, FH * 2); cv.refresh();
  }
  if (only) return;
  // 符咒紙：主角丟出去的就是這張
  for (const [el, ch] of Object.entries({ fire: '火', water: '水', earth: '土', wind: '風', thunder: '雷', wood: '木' })) {
    const key = `charm_${el}`; if (scene.textures.exists(key)) continue;
    const cv = scene.textures.createCanvas(key, 64, 100), x = cv.getContext(); x.lineJoin = 'round';
    x.beginPath(); x.moveTo(6, 7); x.lineTo(57, 4); x.lineTo(59, 95); x.lineTo(8, 96); x.closePath(); x.fillStyle = '#f3d583'; x.fill(); x.lineWidth = 4.5; x.strokeStyle = INK; x.stroke();
    x.strokeStyle = '#b5371f'; x.lineWidth = 3; x.strokeRect(13, 12, 39, 76); x.fillStyle = '#b5371f'; x.font = '900 36px "Noto Sans TC", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 32.5, 45);
    x.beginPath(); x.moveTo(22, 72); x.bezierCurveTo(30, 64, 34, 82, 44, 72); x.stroke(); cv.refresh();
  }
  if (!scene.textures.exists('toon_star')) { const cv = scene.textures.createCanvas('toon_star', 40, 40), x = cv.getContext(), p = poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? 7.5 : 16; return [20 + Math.cos(a) * d, 20 + Math.sin(a) * d]; })); x.lineJoin = 'round'; x.lineWidth = 6; x.strokeStyle = INK; x.stroke(p); x.fillStyle = '#f7d765'; x.fill(p); cv.refresh(); }
  // 冰塊：罩在被凍住的怪外面（以前是把怪整隻染色，褐色的怪會變成一團黑）
  if (!scene.textures.exists('ice_block')) {
    const cv = scene.textures.createCanvas('ice_block', 128, 128), x = cv.getContext(), p = poly([[30, 10], [84, 5], [116, 30], [122, 92], [100, 120], [34, 122], [8, 98], [10, 36]]);
    x.lineJoin = 'round'; x.fillStyle = 'rgba(158,216,236,.36)'; x.fill(p); x.fillStyle = 'rgba(240,250,252,.6)'; x.fill(poly([[30, 10], [84, 5], [70, 22], [24, 40], [10, 36]])); x.fill(poly([[24, 52], [36, 47], [30, 92], [20, 94]])); x.fillStyle = 'rgba(80,150,190,.3)'; x.fill(poly([[116, 30], [122, 92], [100, 120], [92, 44]]));
    x.strokeStyle = INK; x.lineWidth = 5; x.stroke(p); x.strokeStyle = 'rgba(58,41,29,.4)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(24, 40); x.lineTo(92, 44); x.lineTo(116, 30); x.moveTo(92, 44); x.lineTo(100, 120); x.stroke(); cv.refresh();
  }
}
