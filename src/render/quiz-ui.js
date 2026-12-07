// 答題面板（右下）：3 選 1。連對累積 Combo，每 5 題超載。拖牌時按鈕鎖定，避免手指滑過誤觸。
import { answerQuiz } from '../core/game.js?v=07d879a6';

const FONT = '"Noto Sans TC", sans-serif';
const X0 = 968, Y0 = 520;

export class QuizUI {
  constructor(scene, game, fx) {
    this.scene = scene; this.g = game; this.fx = fx; this.hand = null;
    this.shownKey = '';
    const panel = scene.add.graphics().setDepth(40);
    panel.fillStyle(0xffffff, 0.92).fillRoundedRect(X0, Y0, 300, 190, 16).lineStyle(4, 0x8a6bd8, 1).strokeRoundedRect(X0, Y0, 300, 190, 16);
    this.glow = scene.add.graphics().setDepth(39);
    this.title = scene.add.text(X0 + 150, Y0 + 14, '', { fontFamily: FONT, fontSize: '16px', fontStyle: '900', color: '#8a6bd8' }).setOrigin(0.5, 0).setDepth(41);
    this.stem = scene.add.text(X0 + 150, Y0 + 42, '', { fontFamily: FONT, fontSize: '36px', fontStyle: '900', color: '#3a2a52' }).setOrigin(0.5, 0).setDepth(41);
    this.btns = [];
    for (let i = 0; i < 3; i++) {
      const bx = X0 + 12 + i * 94, by = Y0 + 110;
      const r = scene.add.rectangle(bx + 44, by + 32, 88, 64, 0xe9defc).setStrokeStyle(3, 0x8a6bd8).setDepth(41).setInteractive({ useHandCursor: true });
      const t = scene.add.text(bx + 44, by + 32, '', { fontFamily: FONT, fontSize: '28px', fontStyle: '900', color: '#3a2a52' }).setOrigin(0.5).setDepth(42);
      r.on('pointerup', (p) => { if (Math.hypot(p.x - p.downX, p.y - p.downY) < 20) this._pick(i, r); });   // 滑過不算作答
      this.btns.push({ r, t });
    }
  }

  _pick(i, rect) {
    if (this.hand && this.hand.drag) return;
    const ok = answerQuiz(this.g, i);
    if (ok === null) return;
    rect.setFillStyle(ok ? 0x9be8a0 : 0xffa0a0);
    this.scene.time.delayedCall(220, () => rect.setFillStyle(0xe9defc));
    const s = this.g.quiz.streak;
    this.fx.text(X0 + 150, Y0 - 10, ok ? (s >= 2 ? `答對！連擊 ${s}` : '答對！') : '再想想', ok ? '#9be8a0' : '#ffb0b0', 26);
  }

  sync() {
    const g = this.g, q = g.quiz;
    const key = q.cur.stem + q.correct + q.wrong + q.cur.options.join(',');
    if (this.shownKey !== key) {
      this.shownKey = key;
      this.stem.setText(q.cur.stem);
      q.cur.options.forEach((v, i) => this.btns[i].t.setText(String(v)));
    }
    const locked = g.t < q.lockUntil, dragging = !!(this.hand && this.hand.drag);
    this.btns.forEach((b, i) => {
      b.r.setAlpha(locked || dragging ? 0.4 : 1);
      const show = locked && q.retry && i === q.cur.ans;                           // 答錯後亮出正解
      b.r.setStrokeStyle(show ? 6 : 3, show ? 0x2e9e57 : 0x8a6bd8);
    });
    const over = g.t < g.overUntil && g.overFree;
    this.title.setText(over ? '超載！下一張牌免費 +2 階' : locked ? '看看正確答案，再答一次' : q.retry ? '同一題，再試一次' : `連擊 ${q.streak}　（5 連擊超載）`);
    this.title.setColor(over ? '#ff7a45' : '#8a6bd8');
    this.glow.clear();
    if (over) this.glow.lineStyle(10, 0xffc23a, 0.9).strokeRoundedRect(250, 565, 700, 100, 16);   // 手牌區金框
  }
}
