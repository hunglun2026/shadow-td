// 召喚師的靈獸在戰場上的樣子（規則在 core/beasts.js，這裡只讀 g.beasts 與事件）。
// 每種靈獸三階各一張圖 beast_<id>_<階>：越進化越大隻。動作用程式做：跑動一跳一跳、出手往目標撲、進化時冒煙彈大。
import { distY, WALL_Y, GROUND_Y } from './layout.js?v=0ff4d845';
import { poof, rays } from './inkfx.js?v=0ff4d845';
import { sfx } from './audio.js?v=0ff4d845';

const H = [84, 124, 176], SLOT = [210, 510, 110, 610, 360], HIT_MS = 300, UP_MS = 520;   // 三階的高度；左右站位，錯開才不會疊在一起
const EL = { fox: 'fire', turtle: 'water', deer: 'wood', tiger: 'thunder', eagle: 'wind', bear: 'earth' };

export class BeastView {
  constructor(scene, g) { this.sc = scene; this.g = g; this.map = new Map(); }

  _make(b, i) {
    const sh = this.sc.add.ellipse(0, 0, 100, 30, 0x5fae4a, 0.38).setStrokeStyle(4, 0xe9ffb8, 0.95).setDepth(10.4), img = this.sc.add.image(0, 0, 'beast').setOrigin(0.5, 1);
    const v = { sh, img, x: SLOT[i % SLOT.length], home: SLOT[i % SLOT.length], y: WALL_Y - 10, tx: 0, ty: 0, hitAt: -1e9, upAt: this.sc.time.now, key: '' };
    this.map.set(b.id, v);
    return v;
  }
  clear() { for (const v of this.map.values()) { v.sh.destroy(); v.img.destroy(); } this.map.clear(); }

  sync(now, dt) {
    this.g.beasts.forEach((b, i) => {
      const v = this.map.get(b.id) || this._make(b, i), key = b.id === 'spirit' ? 'beast' : `beast_${b.id}_${b.lv || 1}`;
      const hit = now - v.hitAt, atk = hit < HIT_MS ? Math.sin(hit / HIT_MS * Math.PI) : 0, up = Math.min(1, (now - v.upAt) / UP_MS);
      const tex = b.id === 'spirit' && atk ? 'beast_attack' : key;
      if (v.key !== tex && this.sc.textures.exists(tex)) { v.key = tex; v.img.setTexture(tex); }
      const gy = Math.max(GROUND_Y + 150, Math.min(WALL_Y - 8, distY(b.x) + 26)), move = gy - v.y;
      v.y += move * Math.min(1, dt * 7);
      v.x += (v.home + Math.sin(now / 1300 + i * 2) * 26 - v.x) * Math.min(1, dt * 4);
      const run = Math.min(1, Math.abs(move) / 40), hop = Math.abs(Math.sin(now / (run > 0.3 ? 85 : 320) + i)) * (4 + 9 * run);
      const px = v.x + (v.tx - v.x) * 0.55 * atk, py = v.y + (v.ty - v.y) * 0.55 * atk, big = b.id === 'spirit' ? 66 : H[(b.lv || 1) - 1];
      const pop = up < 1 ? 1 + 0.45 * Math.sin(up * Math.PI) : 1, k = big / v.img.frame.height * pop * (b.rage ? 1.12 : 1), sq = Math.sin(now / 260 + i) * 0.025;
      v.img.setPosition(px, Math.min(WALL_Y, py) - hop - atk * 18).setScale(k * (1 + sq + 0.12 * atk), k * (1 - sq - 0.06 * atk)).setDepth(11 + py / 1000);
      if (atk) v.img.setFlipX(v.tx > v.x);
      v.sh.setPosition(px, Math.min(WALL_Y, py) - 3).setScale(big * 0.0095);           // 腳下綠圈＝自己人，跟怪混在一起也認得出
    });
  }

  event(ev, P, now) {
    const fx = this.sc.fx, v = ev.id && this.map.get(ev.id);
    switch (ev.type) {
      case 'beast_hit': {
        const q = P(ev.tx, ev.tid), el = EL[ev.id], y = Math.min(q.y, WALL_Y - 6);
        if (v) { v.hitAt = now; v.tx = q.x; v.ty = y; }
        this.sc.time.delayedCall(HIT_MS * 0.45, () => {
          if (this.sc.g.over) return;
          if (!el || ev.id === 'tiger') { fx.hit(q.x, q.y - 24); if (ev.id === 'tiger' && ev.lv > 1) fx.hit(q.x + 22, q.y - 40); if (!el) return; }
          if (ev.id !== 'tiger' && !fx.busy(0.6)) fx.boom(el, q.x, y, 70 + ev.lv * 34 + (ev.rage ? 40 : 0));
          if (ev.lv === 3 && ev.id === 'fox') for (const dx of [-120, 120]) fx.boom(el, Math.max(60, Math.min(660, q.x + dx)), y + 6, 110, true);
          if (ev.id === 'bear') { this.sc._shake(80 + ev.lv * 40, 0.0015 * ev.lv); if (ev.lv === 3) fx.boom(el, q.x - 110, y + 4, 120, true); }
        });
        return true;
      }
      case 'beast_up': {
        this.sc.time.delayedCall(30, () => {
          const w = this.map.get(ev.id); if (!w) return;
          w.upAt = this.sc.time.now; poof(fx, w.x, w.y, 60 + ev.lv * 34, ev.lv === 3);
          if (ev.lv > 1) rays(fx, w.x, w.y - 50, 180 + ev.lv * 70, 0.8, 10.6);
        });
        return true;
      }
      case 'beast_rage': { for (const w of this.map.values()) w.upAt = now; if (this.map.size > 1) sfx.merge(); return true; }
      case 'pack': {                                         // 獸群狂奔：一群白狐從城牆前往遠處衝，跑過去帶起塵土
        const n = Math.min(16, ev.n), top = GROUND_Y + 40;
        sfx.merge(); this.sc._shake(420, 0.0025);
        for (let i = 0; i < n; i++) this.sc.time.delayedCall(i * 55, () => {
          if (this.sc.g.over) return;
          const x = 50 + ((i * 0.618) % 1) * 620, w = 84 + ev.lv * 12;
          fx.spr('beast_attack', x, WALL_Y - 40, { x2: x + (360 - x) * 0.25, y2: top, w, w2: w * 0.7, dur: 0.85, a0: 1, a1: 1, depth: 12.4 });
          for (let k = 0; k < 3; k++) this.sc.time.delayedCall(k * 220, () => { if (!fx.busy(0.6)) poof(fx, x, WALL_Y - 60 - k * 150, 46); });
        });
        return true;
      }
      default: return false;
    }
  }
}
