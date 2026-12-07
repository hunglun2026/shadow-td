// 戰場畫面：每幀推進核心、把核心的資料畫出來。這裡不放任何遊戲規則。
// 打擊感（研究整理）：怪被打閃白、暴擊與反應時短暫停頓（hit stop）、震動、傷害數字、音效。
import { CFG } from '../core/config.js?v=07d879a6';
import { step } from '../core/game.js?v=07d879a6';
import { EL_COLOR } from '../data/spells.js?v=07d879a6';
import { buildTextures } from './textures.js?v=07d879a6';
import { Fx } from './fx.js?v=07d879a6';
import { HandUI } from './hand-ui.js?v=07d879a6';
import { QuizUI } from './quiz-ui.js?v=07d879a6';
import { Hud } from './hud.js?v=07d879a6';
import { sfx } from './audio.js?v=07d879a6';

const TYPE_TEX = { beetle: 'e_beetle', big: 'e_big', crow: 'e_crow', cat: 'e_cat', general: 'e_general' };
const REACT_COLOR = { 融化: '#ff9a6b', 蒸發: '#cfeaff', 碎冰: '#9fd8ff', 感電: '#e08bff', 毒爆: '#9be86b', 擴散: '#ffd27a' };
const STATUS_DOT = { wet: 0x4aa8ff, burn: 0xff7a45, poison: 0x6fcf4a };

export class BattleScene extends Phaser.Scene {
  constructor() { super('battle'); }

  init(data) { this.g = data.game; this.onOver = data.onOver; this.onPick = data.onPick; this.picking = false; }

  create() {
    buildTextures(this);
    this.add.image(0, 0, 'bg').setOrigin(0).setDepth(0);
    this.hero = this.add.image(CFG.HERO_X, CFG.HERO_Y, 'hero').setDepth(10);
    this.fx = new Fx(this);
    this.hand = new HandUI(this, this.g, this.fx);
    this.quiz = new QuizUI(this, this.g, this.fx);
    this.quiz.hand = this.hand;
    this.hud = new Hud(this, this.g);
    this.hpg = this.add.graphics().setDepth(12);          // 怪的血條與狀態點
    this.sprites = new Map();                             // 怪 id -> 圖
    this.flash = new Map();                               // 怪 id -> 閃白到什麼時候（毫秒）
    this.zoneSprites = new Map();                         // 區域物件 -> 圖
    this.sumSprites = new Map();
    this.pool = [];
    this.acc = 0;
    this.hitstop = 0; this.slowLeft = 2.5;                                     // 剩下幾秒的畫面停頓
    this.overSent = false;
  }

  update(_, deltaMs) {
    const g = this.g, dt = Math.min(0.1, deltaMs / 1000);
    if (this.hitstop > 0) this.hitstop -= dt;             // 停頓：規則暫停，畫面與特效照常
    else {
      const aiming = !!this.hand.drag && this.slowLeft > 0;
      if (aiming) this.slowLeft -= dt; else if (!this.hand.drag) this.slowLeft = 2.5;
      this.acc += dt * (aiming ? 0.35 : 1);            // 拖牌瞄準的子彈時間
    }
    while (this.acc >= CFG.STEP && !g.over && !g.pick) { step(g, CFG.STEP); this.acc -= CFG.STEP; }
    if (g.pick) this.acc = 0;                             // 三選一時遊戲暫停，時間不累積
    else if (!g.over && g.pendingPicks > 0) step(g, 0);   // 有待選的升級：開啟選擇
    if (g.pick && !this.picking) { this.picking = true; this.onPick(g, () => { this.picking = false; }); }
    this._events();
    this._syncEnemies();
    this._syncZones();
    this.fx.update(dt);
    this.hand.sync();
    this.quiz.sync();
    this.hud.sync();
    if (g.over && !this.overSent) { this.overSent = true; this.onOver(g); }
  }

  _shake(ms, power) {
    const cam = this.cameras.main;
    if (!cam.shakeEffect.isRunning) cam.shake(ms, power);
  }

  _events() {
    const g = this.g, fx = this.fx, now = this.time.now;
    const reacts = {};                                    // 同一幀同名的反應合併顯示，不要字疊字
    for (const ev of g.events) {
      switch (ev.type) {
        case 'cast':
          fx.ring(ev.x, CFG.GROUND_Y, ev.radius, EL_COLOR[ev.el]);
          fx.burst(ev.x, CFG.GROUND_Y - 10, EL_COLOR[ev.el], 10);
          sfx.cast(ev.el);
          break;
        case 'dmg':
          this.flash.set(ev.id, now + 70);
          if (ev.crit) {
            fx.text(ev.x, ev.y - 46, `${ev.v}!`, '#ffd23f', 32);
            this.hitstop = Math.max(this.hitstop, 0.04);
            sfx.crit();
          } else {
            fx.text(ev.x, ev.y - 40, String(ev.v), '#ffffff', ev.v >= 300 ? 28 : 20);
            sfx.hit();
          }
          break;
        case 'react': {
          const r = reacts[ev.name] || (reacts[ev.name] = { n: 0, x: 0, y: ev.y });
          r.n++; r.x += ev.x;
          fx.burst(ev.x, ev.y - 20, 0xffffff, 6);
          break;
        }
        case 'bolt': fx.bolt(ev.x1, ev.y1, ev.x2, ev.y2); break;
        case 'arrow': fx.arrow(CFG.HERO_X + 30, CFG.HERO_Y + 6, ev.tx, ev.ty - 10); break;
        case 'pierce': fx.arrow(CFG.HERO_X + 30, CFG.HERO_Y + 6, ev.tx, ev.ty - 10); break;
        case 'kill':
          fx.burst(ev.x, ev.y - 10, ev.boss ? 0xffd23f : 0xffffff, ev.boss ? 24 : 6);
          if (ev.boss) { this.hitstop = Math.max(this.hitstop, 0.12); this._shake(300, 0.008); sfx.boss(); } else sfx.kill();
          break;
        case 'hero_hit':
          this.hero.setTint(0xff8a8a);
          this.time.delayedCall(120, () => this.hero.clearTint());
          this._shake(90, 0.002);
          sfx.hurt();
          break;
        case 'heal':
          fx.text(CFG.HERO_X, CFG.HERO_Y - 56, `+${ev.v}`, '#9be8a0', 26);
          sfx.heal();
          break;
        case 'merge': fx.text(640, 520, `合成！${ev.lv} 階`, '#ffe36b', 30); sfx.merge(); break;
        case 'drop': {
          const T = { shard: ['符片+1', '#ffe36b'], fire: ['攻擊上升', '#ff9a6b'], wood: ['回血', '#9be8a0'], purple: ['符能＋手牌升級', '#d9b0ff'] }[ev.kind];
          if (T) fx.text(ev.x, ev.y - 70, T[0], T[1], 20);
          break;
        }
        case 'levelup': fx.text(640, 150, '強化升級！', '#9be8a0', 34); sfx.level(); break;
        case 'upgrade': fx.text(640, 500, `升到 ${ev.lv} 階！`, '#ffe36b', 30); sfx.level(); break;
        case 'wave': this._banner(ev.n); sfx.wave(); break;
        case 'sword': fx.burst(ev.x, ev.y, 0xffe36b, 8); break;
        case 'quake': this._shake(180, 0.004); break;
        case 'quiz': ev.ok ? sfx.right() : sfx.wrong(); break;
        case 'overdrive': fx.text(640, 230, `超載！${ev.lv} 階牌＋免費 +2 階`, '#ffc23a', 36); sfx.level(); break;
        case 'overcast': fx.text(640, 480, '+2 階施放！', '#ffc23a', 30); break;
        default: break;
      }
    }
    for (const [name, r] of Object.entries(reacts)) {
      fx.text(r.x / r.n, r.y - 96, r.n > 1 ? `${name}！ x${r.n}` : `${name}！`, REACT_COLOR[name] || '#ffffff', 34);
      this.hitstop = Math.max(this.hitstop, 0.07);
      this._shake(110, 0.003);
      sfx.react();
    }
    g.events.length = 0;
  }

  _banner(n) {
    const boss = n % 5 === 0 && n >= 10;
    const label = boss ? `第 ${n} 波　大 Boss 出現！` : (n === 7 || n === 13 ? `第 ${n} 波　中型 Boss！` : `第 ${n} 波`);
    this.fx.text(640, 120, label, boss ? '#ff9a9a' : '#ffffff', 38);
  }

  _spriteFor(e) {
    let s = this.sprites.get(e.id);
    if (!s) {
      s = this.pool.pop() || this.add.image(0, 0, 'e_beetle').setDepth(11);
      s.setTexture(TYPE_TEX[e.type]).setVisible(true).setOrigin(0.5, 1).clearTint();
      this.sprites.set(e.id, s);
    }
    return s;
  }

  _syncEnemies() {
    const g = this.g, seen = new Set(), hp = this.hpg, now = this.time.now;
    hp.clear();
    for (const e of g.enemies) {
      seen.add(e.id);
      const s = this._spriteFor(e);
      const bob = e.def.flying ? Math.sin(g.t * 9 + e.id) * 5 : Math.abs(Math.sin(g.t * 7 + e.id)) * -4;
      s.setPosition(e.x, e.y + (e.def.flying ? 18 : 0) + bob);
      if ((this.flash.get(e.id) || 0) > now) s.setTintFill(0xffffff);            // 被打閃白
      else if (e.freeze > g.t) s.setTint(0x9fd8ff);
      else if (e.stun > g.t) s.setTint(0xffe36b);
      else s.clearTint();
      const top = s.y - s.displayHeight - 8;
      if (e.hp < e.maxHp) {
        const w = Math.max(34, e.def.size * 1.4), k = e.hp / e.maxHp;
        hp.fillStyle(0x3a2a52, 0.7).fillRect(e.x - w / 2, top, w, 6).fillStyle(0xff6b6b, 1).fillRect(e.x - w / 2, top, w * k, 6);
      }
      let dx = 0;                                                                   // 元素狀態小圓點：濕、燃燒、中毒
      for (const [k, color] of Object.entries(STATUS_DOT)) {
        if (e.st[k] > g.t) { hp.fillStyle(color, 1).fillCircle(e.x - 16 + dx, top - 8, 5).lineStyle(2, 0xffffff, 1).strokeCircle(e.x - 16 + dx, top - 8, 5); dx += 13; }
      }
    }
    for (const [id, s] of this.sprites) {
      if (!seen.has(id)) { s.setVisible(false); this.pool.push(s); this.sprites.delete(id); this.flash.delete(id); }
    }
  }

  _syncZones() {
    const g = this.g;
    this._syncSet(g.zones, this.zoneSprites, (z) => this.add.image(z.x, CFG.GROUND_Y, 'disc').setDepth(5).setTint(EL_COLOR[z.el]).setAlpha(0.28).setScale(z.r / 126),
      (z, s) => s.setAlpha(0.18 + 0.1 * Math.sin(g.t * 6)));
    this._syncSet(g.summons, this.sumSprites, (u) => this.add.image(u.x, CFG.GROUND_Y, 'beast').setOrigin(0.5, 1).setDepth(10).setTint(EL_COLOR[u.el]),
      () => {});
  }

  _syncSet(list, map, make, upd) {
    for (const o of list) {
      let s = map.get(o);
      if (!s) { s = make(o); map.set(o, s); }
      upd(o, s);
    }
    for (const [o, s] of map) if (!list.includes(o)) { s.destroy(); map.delete(o); }
  }
}
