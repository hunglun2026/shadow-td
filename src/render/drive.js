// 親手守牆的操作：手指在戰場上左右拖，主角跟著跑；點一下就跑到那裡。滑鼠按住＝跟著游標跑。
// 鍵盤：左右鍵或 A、D 跑，1～5 出牌，空白鍵放大招。只送出「想去哪」（core/field.js 的 moveTo），不放規則。
import { moveTo, useUlt } from '../core/game.js?v=90b5a3bf';
import { ACT } from '../core/field.js?v=90b5a3bf';

const GAIN = 1.35;                                         // 手指滑 1，主角跑 1.35：拇指不用橫跨整個螢幕

export class Drive {
  constructor(scene, g) {
    this.sc = scene; this.g = g; this.pid = null; this.key = 0; this.code = ''; this.used = false;
    const ok = () => !g.over && !g.pick && !scene.paused, inp = scene.input;
    inp.on('pointerdown', (p, over) => {
      this.wait = 0; if (over.length || p.worldY > 1040) return;
      if (!ok()) { this.wait = p.id + 1; return; }           // 三選一或暫停時就按著：恢復後直接接著拖，不用放開重按
      this.pid = p.id; this.x0 = this.lastX = p.worldX; this.at = scene.time.now; this.far = 0; this.mouse = !p.wasTouch;
      if (this.mouse) this._go(p.worldX);
    });
    inp.on('pointermove', (p) => {
      if (this.pid === null && this.wait === p.id + 1 && p.isDown && ok()) { this.wait = 0; this.pid = p.id; this.x0 = this.lastX = p.worldX; this.at = -1e9; this.far = 0; this.mouse = !p.wasTouch; }
      if (p.id !== this.pid || !p.isDown || !ok()) return;
      const dx = p.worldX - this.lastX; this.lastX = p.worldX; this.far = Math.max(this.far, Math.abs(p.worldX - this.x0));
      if (this.mouse) this._go(p.worldX); else if (this.far > 6) this._go(g.f.to + dx * GAIN);
    });
    const up = (p) => { if (p.id !== this.pid) return; if (!this.mouse && this.far < 12 && scene.time.now - this.at < 280 && ok()) this._go(p.worldX); this.pid = null; };
    inp.on('pointerup', up); inp.on('pointerupoutside', up);
    // 看實體按鍵（code）不看字母：開著注音輸入法時 e.key 會變成 Process，按 A 就沒反應
    const DIR = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
    const kd = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const d = DIR[e.code], n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code || '');
      if (d || e.code === 'Space') e.preventDefault();
      if (!ok()) return;
      if (d) {
        if (e.repeat && this.key === d) return;
        this.key = d; this.code = e.code; this.keyAt = scene.time.now; g.f.cap = 0;            // 最後按的方向算數；放開的訊號漏掉也不會卡住下一次
        moveTo(g, g.f.to + d * ACT.KEY.tap); this._hand();
      } else if (e.repeat) return;
      else if (n && scene.time.now > (scene.pickEnd || 0) + 300) scene.hand.key(+n[1] - 1);      // 剛用數字鍵選完神通的那一下不算出牌
      else if (e.code === 'Space') useUlt(g);
    };
    const ku = (e) => { if (e.code !== this.code) return; const held = scene.time.now - this.keyAt > ACT.KEY.hold * 1000; this.key = 0; this.code = ''; if (held && ok()) moveTo(g, g.f.x + g.f.v * 0.02); }, blur = () => { this.key = 0; this.code = ''; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);
    const off = () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); };
    scene.events.once('shutdown', off); scene.events.once('destroy', off);
  }
  _go(x) { this.g.f.cap = 0; moveTo(this.g, x); this._hand(); }
  // 玩家自己動手了：自動模式先讓開 2 秒，放手後再接回去
  _hand() { this.used = true; this.g.f.hand = this.g.t + 2; }
  sync() {
    if (this.g.pick || this.g.over) { this.pid = null; this.key = 0; return; }
    const d = this.key;
    if (d && this.sc.time.now - this.keyAt > ACT.KEY.hold * 1000) { this.g.f.cap = ACT.KEY.speed; moveTo(this.g, d < 0 ? ACT.MIN : ACT.MAX); this._hand(); }
  }
}
