// 主角在戰場上的樣子（2027-01-01：三位共用一套，取代 scene.js 的 _syncHero、teammate.js、data/hero_anim.js）。只讀 g 與事件，不放規則。
// 每位一張 30 格動作表 hm_<誰>（2027-01-02 起從影片抽，tools/hero_frames.py，格序 heroframes.js），都朝右畫，往左打就翻面；慣性靠 warp.js 變形。
import { HERO_SHEET } from '../../assets/art/list.js?v=45f1218d';
import { HERO_POS } from './layout.js?v=45f1218d';
import { WarpSprite } from './warp.js?v=45f1218d';
import { squash } from './foeview.js?v=45f1218d';
import { pingpong } from './beastframes.js?v=45f1218d';
import { COLS, CELLS, RUN_N, READY, READY_N, WIND, HIT, CHEER } from './heroframes.js?v=45f1218d';

const PX = 1 / 1.7, step = (t, ms) => Math.max(0, Math.min(3, Math.floor(t / ms * 4)));      // 四格的動作：過了 t 毫秒、整段 ms 毫秒，播到第幾格
const PATROL = [120, 600], SPEED = 300;                    // 沿城牆跑位的範圍與最高速度；起步與到站都平滑加減速
const NONE = -1e9;

export class HeroView {
  constructor(scene, g) {
    this.sc = scene; this.g = g; this.key = 'hm_' + g.who; this.m = HERO_SHEET[this.key];
    const t = scene.textures.get(this.key), m = this.m;
    if (!t.has(1)) for (let i = 0; i < CELLS; i++) t.add(i, 0, (i % COLS) * m.w, Math.floor(i / COLS) * m.h, m.w, m.h);
    this.feet = HERO_POS.y + 56; this.x = this.goal = HERO_POS.x; this.dir = 1; this.vx = this.lean = this.lv2 = 0; this.f = READY;
    this.goalAt = this.shotAt = this.castAt = this.bigAt = this.hurtAt = this.cheerAt = this.turnAt = NONE; this.born = scene.time.now;
    this.img = new WarpSprite(scene, this.key).setOrigin(m.ax, m.ay).setDepth(10.1);
    this.ghost = null;                                     // 影分身：拿到神通才建，跟在 0.6 秒前的位置
  }
  // 往目標那一側靠過去，停火 2.5 秒回中間；目標位置慢慢跟，不會因為怪換邊就整個人折返
  aim(tx, now) { const g = Math.max(PATROL[0], Math.min(PATROL[1], 360 + (tx - 360) * 0.9)); this.goal += (g - this.goal) * 0.45; this.goalAt = now; this.tx = tx; }
  shoot(now) { this.shotAt = now; }
  cast(now, big) { this.castAt = now; if (big) this.bigAt = now; }
  hurt(now) { this.hurtAt = now; }
  cheer(now) { this.cheerAt = now; }
  // 出手點：弓的位置或法杖頂端
  muzzle() { return { x: this.x + this.dir * this.m.bh * 0.42, y: this.feet - this.m.bh * 0.82 }; }

  // 優先順序：歡呼 > 大招（先蓄力再甩出）> 出牌 > 剛射完 > 快要射（先拉弓、舉杖）> 跑位 > 備戰
  _frame(now, moving, win) {
    const s = (t) => now - t, cd = this.g.f ? this.g.f.cd : this.g.hero.cd;
    if (win || s(this.cheerAt) < 900) return CHEER + pingpong(now / 110, 4);
    if (s(this.bigAt) < 480) return s(this.bigAt) < 190 ? WIND + step(s(this.bigAt), 190) : HIT + step(s(this.bigAt) - 190, 290);
    if (s(this.castAt) < 300) return HIT + step(s(this.castAt), 300);
    if (!(this.g.f && moving) && s(this.shotAt) < (this.g.f ? 105 : moving ? 110 : 260)) return HIT + step(s(this.shotAt), moving ? 110 : 260);
    if (moving) return Math.floor((this.leg % 1) * RUN_N);
    if (s(this.shotAt) < 2600 && cd < 0.4) return WIND + step((0.4 - cd) * 1000, 400);
    return READY + pingpong(now / 150, READY_N);
  }

  sync(now, dt, paused) {
    if (this.g.f) { this.goal = this.g.f.x; this.tx = undefined; }
    const g = this.g, s = (t) => now - t, win = g.over && g.won, goal = s(this.goalAt) < 2500 ? this.goal : HERO_POS.x, stop = paused || g.over;
    const aimed = !g.f && s(this.shotAt) < 2600 && (s(this.shotAt) < 300 || g.hero.cd < 0.42);      // 要出手時先站定：看得到拉弓、揮杖、放出去
    const want = stop || aimed ? 0 : Math.max(-SPEED, Math.min(SPEED, (goal - this.x) * 3.4));
    this.vx += (want - this.vx) * Math.min(1, dt * (aimed ? 16 : 7)); if (Math.abs(this.vx) < 4 && Math.abs(goal - this.x) < 3) this.vx = 0;
    if (g.f) { this.vx = paused ? 0 : g.f.v; this.x += (g.f.x - this.x) * Math.min(1, dt * 40); } else if (!paused) this.x += this.vx * dt;      // 親手守牆：位置由玩家決定
    const moving = Math.abs(this.vx) > 70; this.leg = (this.leg || 0) + dt * Math.max(1, Math.min(1.9, Math.abs(this.vx) / 170)); const f = this._frame(now, moving, win), fight = f >= WIND && f < CHEER;
    const face = fight && this.tx !== undefined ? Math.sign(this.tx - this.x) : moving ? Math.sign(this.vx) : 0;
    if (face && face !== this.dir && s(this.turnAt) > 160) { this.dir = face; this.turnAt = now; }        // 不連續來回翻面
    if (f !== this.f) { this.f = f; this.img.setFrame(f, false, false); }
    const kick = squash(Math.min(1, s(Math.max(this.shotAt, this.castAt)) / 170)), hk = squash(Math.min(1, s(this.hurtAt) / 200)), big = s(this.bigAt) < 480 ? 1 : 0;
   
    const lean = Math.max(-0.12, Math.min(0.12, -this.vx * this.dir / 3200)) - (f >= WIND && f < HIT ? 0.03 : 0) + 0.05 * kick;
    this.lv2 += ((lean - this.lean) * 160 - this.lv2 * 14) * Math.min(dt, 0.03); this.lean += this.lv2 * Math.min(dt, 0.03);
    const pa = Math.min(1, s(this.born) / 420), k = PX * (0.6 + 0.4 * (1 - (1 - pa) ** 3));
    this.img.dir = this.dir;
    this.img.setAlpha(pa).setScale(k * (1 + 0.03 * kick + 0.08 * hk), k * (1 - 0.03 * kick - 0.08 * hk)).setPosition(this.x - this.dir * (4 * kick + 7 * big * kick) , this.feet + 3 * kick);
    Object.assign(this.img.bend, { breath: 0, tail: 0, tailPh: 0, head: 0, lean: this.lean, long: 0 });
    if (s(this.hurtAt) < 120) this.img.setTint(0xffccc4); else this.img.clearTint();
    if (g.f && g.arts && g.arts.have.shade) this._shade(f, k);
  }
  _shade(f, k) {
    const g = this.g, m = this.m; if (!this.ghost) { this.ghost = this.sc.add.image(0, 0, this.key).setOrigin(m.ax, m.ay).setDepth(10.05); this.gx = this.x; }
    this.gx += ((g.f.trail ?? this.x) - this.gx) * 0.3; const far = Math.abs(this.gx - this.x) > 16;
    this.ghost.setVisible(far).setFrame(f, false, false).setFlipX(this.dir < 0).setScale(k * 0.96).setPosition(this.gx, this.feet).setTint(0x5a7cff).setAlpha(0.3 + 0.12 * g.arts.have.shade);
  }
}
