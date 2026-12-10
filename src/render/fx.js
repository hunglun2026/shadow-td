// 特效與飄字。全部用物件池，遊戲中途不建新物件，避免卡頓。
const FONT = '"Noto Sans TC", sans-serif';
const TEXT_TOP = 190;                                  // 上方資訊列（技能列底在 y=134）＋飄字往上 38px 的空間

export class Fx {
  constructor(scene) {
    this.scene = scene;
    this.live = [];
    this.rings = scene.add.group({ defaultKey: 'ring', maxSize: 40 });
    this.texts = scene.add.group({ classType: Phaser.GameObjects.Text, maxSize: 60 });
    this.arrows = scene.add.group({ defaultKey: 'arrow', maxSize: 20 });
    this.dots = scene.add.group({ defaultKey: 'dot', maxSize: 120 });
    this.boltG = scene.add.graphics().setDepth(24);
    this.bolts = [];
  }

  _take(group, create) {
    let o = group.getFirstDead(false);
    if (!o) o = create ? create() : group.get();
    if (!o) return null;
    o.setActive(true).setVisible(true);
    return o;
  }

  // 橢圓環（直式戰場上，範圍是橫跨三路的一條帶）：rx 橫向半徑、ry 縱向半徑
  ring(x, y, rx, color, ry = rx) {
    const o = this._take(this.rings);
    if (!o) return;
    o.setPosition(x, y).setTint(color).setAlpha(0.9).setScale(0.2).setDepth(20);
    this.live.push({ o, g: this.rings, t: 0, dur: 0.38, kind: 'ring', s1: rx / 120, s2: ry / 120 });
  }

  text(x, y, str, color = '#ffffff', size = 22) {
    y = Math.max(y, TEXT_TOP);                           // 怪從上方出來，傷害數字會飄進上方資訊列：最高只到這裡
    const o = this._take(this.texts, () => {
      const t = this.scene.add.text(0, 0, '', { fontFamily: FONT, fontStyle: '900' });
      this.texts.add(t);
      return t;
    });
    if (!o) return;
    o.setText(str).setPosition(x, y).setOrigin(0.5).setAlpha(1).setDepth(30)
      .setStyle({ fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#2b2622', strokeThickness: 4 });
    this.live.push({ o, g: this.texts, t: 0, dur: 0.7, kind: 'text', y0: y });
  }

  arrow(x1, y1, x2, y2) {
    const o = this._take(this.arrows);
    if (!o) return;
    o.setPosition(x1, y1).setRotation(Math.atan2(y2 - y1, x2 - x1)).setAlpha(1).setDepth(15);
    this.live.push({ o, g: this.arrows, t: 0, dur: 0.14, kind: 'arrow', x1, y1, x2, y2 });
  }

  // 閃電：從 (x1,y1) 到 (x2,y2) 的鋸齒線，0.18 秒後消失
  bolt(x1, y1, x2, y2) {
    if (this.bolts.length > 24) return;
    const pts = [[x1, y1]];
    for (let i = 1; i < 5; i++) pts.push([x1 + (x2 - x1) * i / 5 + (Math.random() - 0.5) * 36, y1 + (y2 - y1) * i / 5 + (Math.random() - 0.5) * 36]);
    pts.push([x2, y2]);
    this.bolts.push({ pts, t: 0, dur: 0.18 });
  }

  burst(x, y, color, n = 8) {
    for (let i = 0; i < n; i++) {
      const o = this._take(this.dots);
      if (!o) return;
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 120;
      o.setPosition(x, y).setTint(color).setAlpha(1).setScale(0.8).setDepth(25);
      this.live.push({ o, g: this.dots, t: 0, dur: 0.45, kind: 'dot', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40 });
    }
  }

  update(dt) {
    this.boltG.clear();
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.t += dt;
      if (b.t >= b.dur) { this.bolts.splice(i, 1); continue; }
      const a = 1 - b.t / b.dur;
      this.boltG.lineStyle(7, 0xd16bff, 0.5 * a).beginPath().moveTo(b.pts[0][0], b.pts[0][1]);
      for (const p of b.pts) this.boltG.lineTo(p[0], p[1]);
      this.boltG.strokePath();
      this.boltG.lineStyle(3, 0xffffff, a).beginPath().moveTo(b.pts[0][0], b.pts[0][1]);
      for (const p of b.pts) this.boltG.lineTo(p[0], p[1]);
      this.boltG.strokePath();
    }
    for (let i = this.live.length - 1; i >= 0; i--) {
      const f = this.live[i];
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const o = f.o;
      if (f.kind === 'ring') { o.setScale(0.2 + (f.s1 - 0.2) * k, 0.2 + (f.s2 - 0.2) * k).setAlpha(0.9 * (1 - k)); }
      else if (f.kind === 'text') { o.y = f.y0 - 38 * k; o.setAlpha(1 - k * k); }
      else if (f.kind === 'arrow') { o.setPosition(f.x1 + (f.x2 - f.x1) * k, f.y1 + (f.y2 - f.y1) * k); }
      else if (f.kind === 'dot') { o.x += f.vx * dt; o.y += f.vy * dt; f.vy += 300 * dt; o.setAlpha(1 - k); }
      if (k >= 1) {
        f.g.killAndHide(o);
        o.setActive(false);
        this.live[i] = this.live[this.live.length - 1];
        this.live.pop();
      }
    }
  }
}
