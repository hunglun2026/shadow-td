// 圖案怪（規則在 core/weak.js）：怪坐在一顆有顏色的蛋殼裡、頭上舉著要點的那張小符咒。點對了蛋殼碎開飛走。
// 2027-01-02 Muse 第 25 輪：以前是把整隻怪圈起來的橘圈、藍圈，滿場都是圈圈，看不懂那是殼
import { iceIcon } from './ice-icon.js?v=87a4204d';
const RING = { fire: 0xff6a2a, ice: 0x3a9be8, bolt: 0xa24be8 }, FILL = { fire: ['#ffb27a', '#ff8a4a'], ice: ['#a8dcff', '#5fb4f2'], bolt: ['#dcb4ff', '#b06cf0'] }, INK = '#34241a';
const ZIG = [[4, 46], [24, 26], [44, 48], [68, 22], [92, 48], [116, 24], [136, 46], [156, 28]];      // 裂開的邊
function build(sc) {
  if (sc.textures.exists('shell_fire')) return;
  for (const [c, [a, b]] of Object.entries(FILL)) {
    const mk = (key, W, H, draw) => { const cv = sc.textures.createCanvas(key, W, H), x = cv.getContext(); x.lineJoin = 'round'; draw(x); cv.refresh(); };
    mk('shell_' + c, 160, 130, (x) => {
      const gr = x.createLinearGradient(20, 0, 140, 0); gr.addColorStop(0, a); gr.addColorStop(1, b);
      x.beginPath(); ZIG.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.bezierCurveTo(158, 96, 122, 126, 80, 126); x.bezierCurveTo(38, 126, 2, 96, 4, 46); x.closePath(); x.fillStyle = gr; x.fill(); x.lineWidth = 7; x.strokeStyle = INK; x.stroke();
      x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(34, 78, 8, 20, 0.25, 0, 6.3); x.fill();
      x.fillStyle = 'rgba(255,255,255,.35)'; for (const [u, v, r] of [[70, 74, 9], [112, 88, 11], [84, 104, 7]]) { x.beginPath(); x.arc(u, v, r, 0, 6.3); x.fill(); }
    });
    mk('shellbit_' + c, 44, 40, (x) => { x.beginPath(); x.moveTo(5, 10); x.lineTo(26, 4); x.lineTo(39, 24); x.lineTo(14, 36); x.closePath(); x.fillStyle = a; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); });
  }
}
export class WeakView {
  constructor(scene, g) { this.sc = scene; this.g = g; this.map = new Map(); this.pool = []; this.seen = new Set(); this.pops = new Map(); build(scene); }
  begin() { this.seen.clear(); }
  hold(ids, now) { this.shake = { ids: new Set(ids), till: now + 700 }; }
  pop(c, ids, at) { for (const id of ids) this.pops.set(id, { c, at }); }      // 點對了：等符咒落地那一刻才碎
  draw(e, hp, x, top, fade, now, w, h) {
    const p = this.pops.get(e.id); if (p && now >= p.at) { this.pops.delete(e.id); this._burst(p.c, x, top + h * 0.7, w); return; }
    const c = e.weak || (p && p.c); if (!c || fade < 0.5) return; this.seen.add(e.id);
    let o = this.map.get(e.id); if (!o) { o = this.pool.pop() || { im: this.sc.add.image(0, 0, 'el_fire').setDepth(12.2), sh: this.sc.add.image(0, 0, 'shell_fire').setOrigin(0.5, 1) }; this.map.set(e.id, o); o.im.setTexture(c === 'ice' ? iceIcon(this.sc) : c === 'fire' ? 'el_fire' : 'el_thunder'); o.sh.setTexture('shell_' + c); }
    const ok = this.g.charms.cd[c] <= 0, r = 21 + (ok ? 3 * Math.abs(Math.sin(now / 160)) : 0), y = top - 15, bad = this.shake && this.shake.till > now; if (bad) x += Math.sin(now / 22) * 7;
    const W = Math.max(w * 1.15, 58), foot = top + 10 + h; o.sh.setVisible(true).setPosition(x, foot + 9).setScale(W / 160, Math.max(h * 0.78, 40) / 130).setRotation(Math.sin(now / 170 + e.id) * 0.06).setDepth(11.0005 + foot / 1000 + 0.02).setAlpha(fade);
    if (bad) o.sh.setTintFill(0xffffff); else o.sh.clearTint();
    hp.fillStyle(0xfffaf0, 0.97).fillRoundedRect(x - r, y - r, r * 2, r * 2, 8).lineStyle(4, RING[c], 1).strokeRoundedRect(x - r, y - r, r * 2, r * 2, 8);      // 小符咒牌，跟下面那三張同一種方形
    o.im.setVisible(true).setPosition(x, y).setScale(r * 1.45 / o.im.frame.height);
  }
  _burst(c, x, y, w) { for (let i = 0; i < (this.sc.fx.busy(0.6) ? 3 : 6); i++) { const a = -Math.PI * (0.1 + 0.16 * i); this.sc.fx.part('shellbit_' + c, x + Math.cos(a) * w * 0.3, y, { w: 24 + Math.random() * 14, vx: Math.cos(a) * 300, vy: Math.sin(a) * 380 - 60, gy: 1100, dur: 0.75, spin: 8 - 16 * Math.random(), depth: 26 }); } }
  end() { for (const [id, o] of this.map) if (!this.seen.has(id)) { o.im.setVisible(false); o.sh.setVisible(false); this.pool.push(o); this.map.delete(id); } }
}
