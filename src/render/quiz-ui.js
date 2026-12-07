// 答題面板（右下）：答對額外補一張牌
import { answerQuiz } from '../core/game.js?v=a4cc6e91';

const FONT = '"Noto Sans TC", sans-serif';
const X0 = 968, Y0 = 520;

export class QuizUI {
  constructor(scene, game, fx) {
    this.scene = scene; this.g = game; this.fx = fx;
    this.shownKey = '';
    const panel = scene.add.graphics().setDepth(40);
    panel.fillStyle(0xffffff, 0.92).fillRoundedRect(X0, Y0, 300, 190, 16).lineStyle(4, 0x8a6bd8, 1).strokeRoundedRect(X0, Y0, 300, 190, 16);
    this.title = scene.add.text(X0 + 150, Y0 + 16, '答對補 2 張牌，不受手牌上限', { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: '#8a6bd8' }).setOrigin(0.5, 0).setDepth(41);
    this.stem = scene.add.text(X0 + 150, Y0 + 42, '', { fontFamily: FONT, fontSize: '34px', fontStyle: '900', color: '#3a2a52' }).setOrigin(0.5, 0).setDepth(41);
    this.btns = [];
    for (let i = 0; i < 4; i++) {
      const bx = X0 + 14 + (i % 2) * 142, by = Y0 + 94 + Math.floor(i / 2) * 44;
      const r = scene.add.rectangle(bx + 66, by + 19, 132, 38, 0xe9defc).setStrokeStyle(3, 0x8a6bd8).setDepth(41).setInteractive({ useHandCursor: true });
      const t = scene.add.text(bx + 66, by + 19, '', { fontFamily: FONT, fontSize: '24px', fontStyle: '900', color: '#3a2a52' }).setOrigin(0.5).setDepth(42);
      r.on('pointerdown', () => this._pick(i, r));
      this.btns.push({ r, t });
    }
  }

  _pick(i, rect) {
    const ok = answerQuiz(this.g, i);
    if (ok === null) return;
    rect.setFillStyle(ok ? 0x9be8a0 : 0xffa0a0);
    this.scene.time.delayedCall(220, () => rect.setFillStyle(0xe9defc));
    this.fx.text(X0 + 150, Y0 - 10, ok ? '答對！+2 張' : '再想想', ok ? '#9be8a0' : '#ffb0b0', 26);
  }

  sync() {
    const q = this.g.quiz;
    if (this.shownKey !== q.cur.stem + q.correct + q.wrong) {
      this.shownKey = q.cur.stem + q.correct + q.wrong;
      this.stem.setText(q.cur.stem);
      q.cur.options.forEach((v, i) => this.btns[i].t.setText(String(v)));
    }
    const locked = this.g.t < q.lockUntil;
    this.btns.forEach((b) => b.r.setAlpha(locked ? 0.45 : 1));
  }
}
