// 圖案怪頭上的圖：白色圓泡泡裡放要點的那張符咒，符咒好了就跳得更大。規則在 core/weak.js
import { iceIcon } from './ice-icon.js?v=0c297563';
const RING = { fire: 0xff6a2a, ice: 0x3a9be8, bolt: 0xa24be8 };
export class WeakView {
  constructor(scene, g) { this.sc = scene; this.g = g; this.map = new Map(); this.pool = []; this.seen = new Set(); }
  begin() { this.seen.clear(); }
  hold(ids, now) { this.shake = { ids: new Set(ids), till: now + 700 }; }
  draw(e, hp, x, top, fade, now, w, h) {
    const c = e.weak; if (!c || fade < 0.5) return; this.seen.add(e.id);
    let im = this.map.get(e.id); if (!im) { im = this.pool.pop() || this.sc.add.image(0, 0, 'el_fire').setDepth(12.2); this.map.set(e.id, im); im.setTexture(c === 'ice' ? iceIcon(this.sc) : c === 'fire' ? 'el_fire' : 'el_thunder'); }
    const ok = this.g.charms.cd[c] <= 0, r = 21 + (ok ? 3 * Math.abs(Math.sin(now / 160)) : 0), y = top - 15;
    const bad = this.shake && this.shake.till > now; if (bad) x += Math.sin(now / 22) * 5;
    hp.fillStyle(RING[c], bad ? 0.45 : 0.2).fillEllipse(x, top + 10 + h / 2, w * 1.2, h * 1.16).lineStyle(4, bad ? 0xffffff : RING[c], 0.9).strokeEllipse(x, top + 10 + h / 2, w * 1.2, h * 1.16);      // 罩在身上的殼：破了就不見，看得出差別
    hp.fillStyle(0xffffff, 0.96).fillCircle(x, y, r).lineStyle(4, RING[c], 1).strokeCircle(x, y, r);
    im.setVisible(true).setPosition(x, y).setScale(r * 1.45 / im.frame.height);
  }
  end() { for (const [id, im] of this.map) if (!this.seen.has(id)) { im.setVisible(false); this.pool.push(im); this.map.delete(id); } }
}
