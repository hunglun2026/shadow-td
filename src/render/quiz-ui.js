// 答題面板（直式，手牌正上方）：3 選 1。連對累積 Combo，每 5 題超載。
import { answerQuiz } from '../core/game.js?v=a1e930cc';
import { TOPIC_BY_ID } from '../data/topics.js?v=a1e930cc';

const FONT = '"Noto Sans TC", sans-serif';
const Y0 = 874, BX = [340, 490, 640];
const BASE = 0xf3ead3;
const BXL = [125, 360, 595];                  // 長題目版型：題目獨佔一行，三個選項改寬版排在下面
const LONG_LEN = 11;                          // 題目超過幾個字就用長題目版型
// 選項底圖是木牌（ui_btn2，用上色表示答對答錯）；沒有圖就退回色塊
const paint = (r, c) => (r.setTint ? (c ? r.setTint(c) : r.clearTint()) : r.setFillStyle(c || BASE));
// 題型變多以後題目長短不一（分數、方程式）：從預設字級往下縮，直到放得進 maxW
function fit(t, str, maxW, base, min) {
  t.setText(str);
  for (let fs = base; fs >= min; fs -= 2) { t.setFontSize(fs); if (t.width <= maxW) return; }
}

export class QuizUI {
  constructor(scene, game, fx) {
    this.scene = scene; this.g = game; this.fx = fx; this.hand = null;
    this.shownKey = '';
    const panel = scene.add.graphics().setDepth(40);
    panel.fillStyle(0x2b2622, 0.85).fillRoundedRect(11, Y0 + 6, 708, 120, 10)            // 紙卡的錯位陰影（美術 v2）
      .fillStyle(0xf6eedb, 1).fillRoundedRect(6, Y0, 708, 120, 10).lineStyle(3, 0x2b2622, 1).strokeRoundedRect(6, Y0, 708, 120, 10);
    this.glow = scene.add.graphics().setDepth(39);
    this.bar = scene.add.graphics().setDepth(42);
    this.title = scene.add.text(360, Y0 + 15, '', { fontFamily: FONT, fontSize: '22px', fontStyle: '900', color: '#35507a' }).setOrigin(0.5).setDepth(41);
    this.full = scene.add.text(706, Y0 + 15, '', { fontFamily: FONT, fontSize: '17px', fontStyle: '700', color: '#a0651a' }).setOrigin(1, 0.5).setDepth(41);
    this.stem = scene.add.text(130, Y0 + 66, '', { fontFamily: FONT, fontSize: '38px', fontStyle: '900', color: '#2b2622' }).setOrigin(0.5).setDepth(41);
    this.btns = [];
    for (let i = 0; i < 3; i++) {
      const art = scene.textures.exists('ui_btn2');
      const r = (art ? scene.add.image(BX[i], Y0 + 70, 'ui_btn2').setDisplaySize(142, 72) : scene.add.rectangle(BX[i], Y0 + 70, 136, 64, BASE).setStrokeStyle(3, 0x2b2622)).setDepth(41).setInteractive({ useHandCursor: true });
      const t = scene.add.text(BX[i], Y0 + 70, '', { fontFamily: FONT, fontSize: '30px', fontStyle: '900', color: '#2b2622' }).setOrigin(0.5).setDepth(42);
      r.on('pointerup', (p) => { if (Math.hypot(p.x - p.downX, p.y - p.downY) < 20) this._pick(i, r); });   // 滑過不算作答
      r._sx = r.scaleX; r._sy = r.scaleY;
      this.btns.push({ r, t });
    }
    this.long = false;
  }

  // 換版型：短題目（九九乘法這類）題目在左、選項在右；長題目（方程式、應用題）題目一整行、選項在下面
  _layout(long) {
    this.long = long;
    this.stem.setPosition(long ? 360 : 130, Y0 + (long ? 41 : 66));
    this.btns.forEach((b, i) => {
      const x = long ? BXL[i] : BX[i], y = Y0 + (long ? 85 : 70);
      b.r.setPosition(x, y); b.t.setPosition(x, y);
      if (b.r.setDisplaySize) b.r.setDisplaySize(long ? 200 : 142, long ? 48 : 72); else b.r.setSize(long ? 190 : 136, long ? 44 : 64);
      b.r._sx = b.r.scaleX; b.r._sy = b.r.scaleY;
    });
  }

  _pick(i, rect) {
    const ok = answerQuiz(this.g, i);
    if (ok === null) return;
    paint(rect, ok ? 0x9be8a0 : 0xffa0a0);
    this.scene.time.delayedCall(220, () => { if (!this.btns[i].rev) paint(rect, 0); });
    const b = this.btns[i];
    if (ok) {                                                                // 答對彈一下（用絕對縮放值，連續答題也不會越彈越大）
      this.scene.tweens.killTweensOf([rect, b.t]); rect.setScale(rect._sx, rect._sy); b.t.setScale(1);
      this.scene.tweens.add({ targets: rect, scaleX: rect._sx * 1.12, scaleY: rect._sy * 1.12, duration: 90, yoyo: true });
      this.scene.tweens.add({ targets: b.t, scale: 1.18, duration: 90, yoyo: true });
    }
    const s = this.g.quiz.streak;
    this.fx.text(360, Y0 - 16, ok ? (s >= 2 ? `答對！連擊 ${s}` : '答對！') : '再想想', ok ? '#9be8a0' : '#ffb0b0', 26);
  }

  sync() {
    const g = this.g, q = g.quiz;
    const key = q.cur.stem + q.correct + q.wrong + q.cur.options.join(',');
    if (this.shownKey !== key) {
      this.shownKey = key;
      const long = q.cur.stem.length > LONG_LEN;
      if (long !== this.long) this._layout(long);
      if (long) { fit(this.stem.setAlign('center'), q.cur.stem, 680, 32, 20); if (this.stem.width > 680) fit(this.stem, q.cur.stem.replace('，', '\n'), 680, 28, 20); }   // 一行放不下才在逗號換行
      else fit(this.stem.setAlign('center'), q.cur.stem, 250, 38, 18);
      q.cur.options.forEach((v, i) => fit(this.btns[i].t, String(v), long ? 176 : 126, 30, 16));
    }
    const locked = g.t < q.lockUntil;
    this.btns.forEach((b, i) => {
      b.r.setAlpha(locked ? 0.4 : 1);
      const show = locked && q.retry && i === q.cur.ans;                           // 答錯後亮出正解（綠色）
      if (show) { b.r.setAlpha(1); paint(b.r, 0x7fdc94); b.rev = true; } else if (b.rev) { paint(b.r, 0); b.rev = false; }
    });
    const over = g.t < g.overUntil && g.overFree;
    this.title.setText(over ? '超載！下一張牌免費 +2 階' : locked ? (TOPIC_BY_ID[q.cur.topic] && TOPIC_BY_ID[q.cur.topic].hint ? '提示：' + TOPIC_BY_ID[q.cur.topic].hint : '看看正確答案，再答一次') : q.retry ? '同一題，再試一次' : `連擊 ${q.streak}　（連對 5 題超載）`);
    this.title.setColor(over ? '#ff7a45' : '#35507a');
    // 補牌倒數條（面板底部）；手牌滿了就顯示提示
    const handFull = g.hand.length >= g.mods.handCap;
    const dk = handFull ? 1 : 1 - Math.max(0, g.drawT) / g.mods.drawEvery;
    this.bar.clear().fillStyle(0xddd3bd, 1).fillRoundedRect(20, Y0 + 111, 680, 5, 3).fillStyle(handFull ? 0xffc23a : 0x9be8ff, 1).fillRoundedRect(20, Y0 + 111, 680 * dk, 5, 3);
    this.full.setText(handFull ? '手牌滿了，答對升階' : '');
    this.glow.clear();
    if (over) this.glow.lineStyle(10, 0xffc23a, 0.9).strokeRoundedRect(4, 1000, 712, 272, 16);   // 手牌區金框
  }
}
