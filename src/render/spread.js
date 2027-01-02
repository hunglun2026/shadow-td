// 小怪不要臉貼臉疊成一團（2027-01-02 Muse 第 28 輪）：畫面上靠太近的兩隻互相推開一點，走散了再慢慢回原位。
// 只影響畫面，規則的位置不變；SPREAD 讓 scene.js 的 P() 把箭與特效打到推開後的位置。
export const SPREAD = new Map();
const MAX_X = 58, MAX_UP = 46, MAX_DOWN = 20, NEAR = 0.72, TALL = 0.5;      // 最多推多遠；兩隻的寬度加起來幾成算太近；上下只算一半（畫面是斜看的）

export class Spread {
  constructor() { this.list = []; SPREAD.clear(); }
  at(id) { return SPREAD.get(id); }
  // 每隻報自己的位置（已含推開量）與半寬；wall＝已經在牆前，不能再往下推
  add(id, x, y, r, wall) { this.list.push({ id, x, y, r, wall, dx: 0, dy: 0 }); }
  solve(dt) {
    const L = this.list.sort((a, b) => a.y - b.y), n = L.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = L[i], b = L[j], R = (a.r + b.r) * NEAR, dy = b.y - a.y; if (dy > R * TALL) { if (dy > 90) break; continue; }
      let dx = b.x - a.x; if (Math.abs(dx) >= R) continue; if (Math.abs(dx) < 1) dx = a.id < b.id ? 1 : -1;
      const u = dx / R, v = dy / (R * TALL), d = Math.hypot(u, v); if (d >= 1) continue;
      const k = (1 - d) * R * 0.5, px = u / (d || 1) * k, py = v / (d || 1) * k * TALL; a.dx -= px; b.dx += px; a.dy -= py; b.dy += py;
    }
    const go = Math.min(1, dt * 7), back = Math.max(0, 1 - dt * 0.9), seen = new Set();
    for (const a of L) {
      seen.add(a.id); let o = SPREAD.get(a.id); if (!o) SPREAD.set(a.id, o = { x: 0, y: 0 });
      o.x = Math.max(-MAX_X, Math.min(MAX_X, o.x * back + a.dx * go)); o.y = Math.max(-MAX_UP, Math.min(a.wall ? 0 : MAX_DOWN, o.y * back + a.dy * go));
      const left = a.x - o.x; if (left + o.x < 40) o.x = Math.max(o.x, 0); else if (left + o.x > 680) o.x = Math.min(o.x, 0);
    }
    for (const id of SPREAD.keys()) if (!seen.has(id)) SPREAD.delete(id);
    L.length = 0;
  }
}
