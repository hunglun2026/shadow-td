// 親手守牆的操作：手指在戰場上左右拖，主角跟著跑；點一下就跑到那裡。滑鼠按住＝跟著游標跑。
// 鍵盤：左右鍵或 A、D 跑，1～5 出牌，空白鍵放大招。只送出「想去哪」（core/field.js 的 moveTo），不放規則。
import { moveTo, castAuto, useUlt } from '../core/game.js?v=a70fc049';
import { ACT } from '../core/field.js?v=a70fc049';

const GAIN = 1.35;                                         // 手指滑 1，主角跑 1.35：拇指不用橫跨整個螢幕

export class Drive {
  constructor(scene, g) {
    this.sc = scene; this.g = g; this.pid = null; this.keys = new Set(); this.used = false;
    const ok = () => !g.over && !g.pick && !scene.paused, inp = scene.input;
    inp.on('pointerdown', (p, over) => {
      if (over.length || !ok() || p.worldY > 1040) return;
      this.pid = p.id; this.x0 = this.lastX = p.worldX; this.at = scene.time.now; this.far = 0; this.mouse = !p.wasTouch;
      if (this.mouse) this._go(p.worldX);
    });
    inp.on('pointermove', (p) => {
      if (p.id !== this.pid || !p.isDown || !ok()) return;
      const dx = p.worldX - this.lastX; this.lastX = p.worldX; this.far = Math.max(this.far, Math.abs(p.worldX - this.x0));
      if (this.mouse) this._go(p.worldX); else if (this.far > 6) this._go(g.f.to + dx * GAIN);
    });
    const up = (p) => { if (p.id !== this.pid) return; if (!this.mouse && this.far < 12 && scene.time.now - this.at < 280 && ok()) this._go(p.worldX); this.pid = null; };
    inp.on('pointerup', up); inp.on('pointerupoutside', up);
    const dir = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
    const kd = (e) => {
      if (!ok()) return;
      if (dir[e.key]) { this.keys.add(dir[e.key]); e.preventDefault(); } else if (e.repeat) return;
      else if (e.key >= '1' && e.key <= '5' && scene.time.now > (scene.pickEnd || 0) + 300) castAuto(g, +e.key - 1);      // 剛用數字鍵選完神通的那一下不算出牌
      else if (e.key === ' ') { useUlt(g); e.preventDefault(); }
    };
    const ku = (e) => { if (dir[e.key] && this.keys.delete(dir[e.key]) && !this.keys.size) moveTo(g, g.f.x + g.f.v * 0.03); }, blur = () => this.keys.clear();
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);
    const off = () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); };
    scene.events.once('shutdown', off); scene.events.once('destroy', off);
  }
  _go(x) { moveTo(this.g, x); this._hand(); }
  // 玩家自己動手了：自動模式先讓開 2 秒，放手後再接回去
  _hand() { this.used = true; this.g.f.hand = this.g.t + 2; }
  sync() {
    if (this.g.pick || this.g.over) { this.pid = null; this.keys.clear(); return; }
    const d = [...this.keys].reduce((a, b) => a + b, 0);
    if (d) { moveTo(this.g, d < 0 ? ACT.MIN : ACT.MAX); this._hand(); }
  }
}
