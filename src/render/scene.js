// 戰場畫面：每幀推進核心、把核心的資料畫出來。這裡不放任何遊戲規則。
import { CFG } from '../core/config.js?v=a4cc6e91';
import { step } from '../core/game.js?v=a4cc6e91';
import { EL_COLOR } from '../data/spells.js?v=a4cc6e91';
import { buildTextures } from './textures.js?v=a4cc6e91';
import { Fx } from './fx.js?v=a4cc6e91';
import { HandUI } from './hand-ui.js?v=a4cc6e91';
import { QuizUI } from './quiz-ui.js?v=a4cc6e91';
import { Hud } from './hud.js?v=a4cc6e91';

const TYPE_TEX = { beetle: 'e_beetle', big: 'e_big', crow: 'e_crow', cat: 'e_cat', general: 'e_general' };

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
    this.hud = new Hud(this, this.g);
    this.hpg = this.add.graphics().setDepth(12);          // 怪的血條
    this.sprites = new Map();                             // 怪 id -> 圖
    this.zoneSprites = new Map();                         // 區域物件 -> 圖
    this.sumSprites = new Map();
    this.pool = [];
    this.acc = 0;
    this.overSent = false;
  }

  update(_, deltaMs) {
    const g = this.g, dt = Math.min(0.1, deltaMs / 1000);
    this.acc += dt;
    while (this.acc >= CFG.STEP && !g.over && !g.pick) { step(g, CFG.STEP); this.acc -= CFG.STEP; }
    if (g.pick) this.acc = 0;                                 // 三選一時遊戲暫停，時間不累積
    else if (!g.over && g.pendingPicks > 0) step(g, 0);       // 有待選的升級：開啟選擇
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

  _events() {
    const g = this.g, fx = this.fx;
    for (const ev of g.events) {
      if (ev.type === 'cast') { fx.ring(ev.x, CFG.GROUND_Y, ev.radius, EL_COLOR[ev.el]); fx.burst(ev.x, CFG.GROUND_Y - 10, EL_COLOR[ev.el], 10); }
      else if (ev.type === 'dmg') fx.text(ev.x, ev.y - 40, String(ev.v), '#ffffff', ev.v >= 300 ? 28 : 20);
      else if (ev.type === 'arrow') fx.arrow(CFG.HERO_X + 30, CFG.HERO_Y + 6, ev.tx, ev.ty - 10);
      else if (ev.type === 'kill') fx.burst(ev.x, ev.y - 10, ev.boss ? 0xffd23f : 0xffffff, ev.boss ? 24 : 6);
      else if (ev.type === 'hero_hit') { this.hero.setTint(0xff8a8a); this.time.delayedCall(120, () => this.hero.clearTint()); }
      else if (ev.type === 'merge') fx.text(640, 520, '合成！', '#ffe36b', 30);
      else if (ev.type === 'drop') {
        const T = { shard: ['符片+1', '#ffe36b'], fire: ['攻擊上升', '#ff9a6b'], wood: ['回血', '#9be8a0'], purple: ['符能＋手牌升級', '#d9b0ff'] }[ev.kind];
        if (T) fx.text(ev.x, ev.y - 70, T[0], T[1], 20);
      }
      else if (ev.type === 'levelup') fx.text(640, 150, '強化升級！', '#9be8a0', 34);
      else if (ev.type === 'pierce') fx.arrow(CFG.HERO_X + 30, CFG.HERO_Y + 6, ev.tx, ev.ty - 10);
      else if (ev.type === 'upgrade') fx.text(640, 500, '手牌升級！', '#ffe36b', 30);
      else if (ev.type === 'wave') this._banner(ev.n);
      else if (ev.type === 'sword') fx.burst(ev.x, ev.y, 0xffe36b, 8);
      else if (ev.type === 'quake') this.cameras.main.shake(180, 0.004);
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
    const g = this.g, seen = new Set(), hp = this.hpg;
    hp.clear();
    for (const e of g.enemies) {
      seen.add(e.id);
      const s = this._spriteFor(e);
      const bob = e.def.flying ? Math.sin(g.t * 9 + e.id) * 5 : Math.abs(Math.sin(g.t * 7 + e.id)) * -4;
      s.setPosition(e.x, e.y + (e.def.flying ? 18 : 0) + bob);
      if (e.freeze > g.t) s.setTint(0x9fd8ff); else if (e.stun > g.t) s.setTint(0xffe36b); else s.clearTint();
      if (e.hp < e.maxHp) {
        const w = Math.max(34, e.def.size * 1.4), k = e.hp / e.maxHp, top = s.y - s.displayHeight - 8;
        hp.fillStyle(0x3a2a52, 0.7).fillRect(e.x - w / 2, top, w, 6).fillStyle(0xff6b6b, 1).fillRect(e.x - w / 2, top, w * k, 6);
      }
    }
    for (const [id, s] of this.sprites) {
      if (!seen.has(id)) { s.setVisible(false); this.pool.push(s); this.sprites.delete(id); }
    }
  }

  _syncZones() {
    const g = this.g;
    this._syncSet(g.zones, this.zoneSprites, (z) => this.add.image(z.x, CFG.GROUND_Y, 'disc').setDepth(5).setTint(EL_COLOR[z.el]).setAlpha(0.28).setScale(z.r / 126),
      (z, s) => s.setAlpha(0.18 + 0.1 * Math.sin(g.t * 6)));
    this._syncSet(g.summons, this.sumSprites, (u) => this.add.image(u.x, CFG.GROUND_Y, 'beast').setOrigin(0.5, 1).setDepth(10),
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
