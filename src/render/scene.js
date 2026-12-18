// 戰場畫面：每幀推進核心、把核心的資料畫出來。這裡不放任何遊戲規則。
// 打擊感（研究整理）：怪被打閃白、暴擊與反應時短暫停頓（hit stop）、震動、傷害數字、音效。
import { CFG } from '../core/config.js?v=e5123c5f';
import { W, HERO_POS, PX_PER, distY, laneX, P as P0, setLayout, LANES, BOOM_X } from './layout.js?v=e5123c5f';
import { step } from '../core/game.js?v=e5123c5f';
import { EL_COLOR, EL_NAME } from '../data/spells.js?v=e5123c5f';
import { buildTextures } from './textures.js?v=e5123c5f';
import { THEMES } from '../data/stages.js?v=e5123c5f';
import { Fx, arrowSec, orbSec, BIG_ARROW_SEC, FALL_SEC, CAST_FLY_SEC } from './fx.js?v=e5123c5f';
import { HandUI } from './hand-ui.js?v=e5123c5f';
import { QuizUI } from './quiz-ui.js?v=e5123c5f';
import { Hud } from './hud.js?v=e5123c5f';
import { sfx, music } from './audio.js?v=e5123c5f';
import { shakeOn } from './prefs.js?v=e5123c5f';
import { ART, ART_H, ART_V } from '../../assets/art/list.js?v=e5123c5f';
import { tierOf } from '../data/buffs.js?v=e5123c5f';
import { TeamMates } from './teammate.js?v=e5123c5f';
import { canShader, makeTornado, updateTornado, releaseTornado } from './tornado.js?v=e5123c5f';
import { RUN, RUN_FPS, SHOOT_PHASES, CAST_SEQ, BIGCAST_SEQ, HURT, CHEER, FACES_RIGHT, atTime, atPhase, idleAt } from '../data/hero_anim.js?v=e5123c5f';

const TYPE_TEX = { beetle: 'e_beetle', big: 'e_big', crow: 'e_crow', cat: 'e_cat', general: 'e_general', runner: 'e_runner', turtle: 'e_turtle', splitter: 'e_splitter', healer: 'e_healer', bomber: 'e_bomber', shielder: 'e_shielder', ghost: 'e_ghost', archer: 'e_archer', summoner: 'e_summoner', warlord: 'e_warlord' };
const REACT_COLOR = { 融化: '#ff9a6b', 蒸發: '#cfeaff', 碎冰: '#9fd8ff', 感電: '#e08bff', 毒爆: '#9be86b', 擴散: '#ffd27a' };
// 正式美術是 2 倍解析度：縮到 ART_H 指定的顯示高度；佔位圖照原尺寸
const fitArt = (img, key) => { const k = ART_H[key] ? ART_H[key] / img.frame.height : 1; img.base = k; return img.setScale(k); };
// 打擊感（game-feel 技能：壓扁回彈）。每幀用「距離事件多久」算出大小，時間到一定回到原本大小（不累積）
const SQUASH_MS = 120, RECOIL_MS = 140, AIM_MS = 360;
const squash = (t) => (t >= 1 ? 0 : Math.sin(t * Math.PI) * (1 - t * 0.3));         // 0→峰值→0，尾巴略回彈
const STATUS_DOT = { wet: 0x4aa8ff, burn: 0xff7a45, poison: 0x6fcf4a };
// 被龍捲風捲起的怪，畫面位置會離開原本站位（_syncEnemies 算）；箭、命中、擊殺特效都用 P 取位置，所以這裡優先回傳捲起後的位置
const SUCKED = new Map();
const P = (x, id) => SUCKED.get(id) || P0(x, id);

export class BattleScene extends Phaser.Scene {
  constructor() { super('battle'); }

  init(data) { this.g = data.game; this.onOver = data.onOver; this.onPick = data.onPick; this.onWave = data.onWave; this.onLoot = data.onLoot; this.onReady = data.onReady; this.onProgress = data.onProgress; this.onLeave = data.onLeave; this.picking = false; this.paused = false; }

  // 正式美術（手繪墨線風，筆記/美術風格-v2.md）：有的才載入，沒有的由 textures.js 畫佔位圖
  preload() {
    this.load.on('progress', (v) => { if (this.onProgress) this.onProgress(v); });   // 開局載入進度條
    for (const k of ART) if (k !== 'title' && (!k.startsWith('ui_') || k === 'ui_btn' || k === 'ui_btn2')) this.load.image(k, `assets/art/${k}.webp?v=${ART_V}`);
  }

  create() {
    setLayout(this.g.cfg.FUN);                            // 要在畫背景之前
    this._tornPool = [];                                  // 龍捲風著色器池：重開一局時舊物件已被銷毀，池子要清空
    SUCKED.clear(); this.suck = new Map();                // 被龍捲風捲起的怪：id → { w 捲起程度 0~1, ax, ay 龍捲風位置 }
    buildTextures(this);
    const bgKey = `bg_${((this.g.stage || 1) - 1) % THEMES.length}`;
    this.add.image(0, 0, bgKey).setOrigin(0).setDepth(0);
    this._fillScreen(bgKey);
    // 主角以腳底為原點（壓扁、呼吸時腳不會浮起來）；ghost 是換姿勢時淡出的上一張，讓姿勢交叉淡化不硬切
    this.heroFeet = HERO_POS.y + 56;                       // 腳底：站姿高 140 的一半。所有主角格共用同一張畫布（腳貼底邊），換格不會跳位
    this.heroGhost = this.add.image(HERO_POS.x, this.heroFeet, 'hero').setOrigin(0.5, 1).setDepth(10).setAlpha(0);
    this.hero = fitArt(this.add.image(HERO_POS.x, this.heroFeet, 'hero').setOrigin(0.5, 1).setDepth(10.1), 'hero');
    this.heroSwapAt = -1e9;
    this.mates = new TeamMates(this, this.g);                // 魔法師、召喚師（沒解鎖就是空的）
    this.fx = new Fx(this);
    this.hand = new HandUI(this, this.g, this.fx);
    this.quiz = this.g.cfg.FUN ? null : new QuizUI(this, this.g, this.fx);   // 娛樂模式沒有答題面板
    if (this.quiz) this.quiz.hand = this.hand;
    this.hud = new Hud(this, this.g);
    this.hpg = this.add.graphics().setDepth(12);          // 怪的血條與狀態點
    this.sprites = new Map();                             // 怪 id -> 圖
    this.flash = new Map();
    this.holdUntil = new Map();                           // 怪 id → 畫面上的屍體留到什麼時候（箭還在飛，不能先消失）
    this.hitAt = new Map();                               // 怪 id → 最近一次被打的時間（毫秒），壓扁回彈用                               // 怪 id -> 閃白到什麼時候（毫秒）
    this.zoneSprites = new Map();                         // 區域物件 -> 圖
    this.sumSprites = new Map();
    this.beastHit = new Map();                      // 召喚獸出手時間（以 x 為鍵），畫面換攻擊圖用
    this.pool = [];
    this.acc = 0;
    this.hitstop = 0;                                     // 剩下幾秒的畫面停頓
    this.overSent = false;
    this.speed = 1;                                       // 快轉：1 或 2 倍
    this.speedBtn = this.add.text(10, 98, '快轉 x1', { fontFamily: '"Noto Sans TC", sans-serif', fontSize: '16px', fontStyle: '900', color: '#ffffff', stroke: '#2b2622', strokeThickness: 4, backgroundColor: '#35507a', padding: { x: 14, y: 12 } })
      .setOrigin(0, 0).setDepth(60).setInteractive({ useHandCursor: true });
    // 快轉時才出現「自動出牌」開關（預設關，記住上次的選擇）
    let autoOn = false;
    try { autoOn = localStorage.getItem('shadow-td-autocast') === '1'; } catch (e) { /* 瀏覽器不給存就用預設 */ }
    this.autoBtn = this.add.text(10, 158, '', { fontFamily: '"Noto Sans TC", sans-serif', fontSize: '16px', fontStyle: '900', color: '#ffffff', stroke: '#2b2622', strokeThickness: 4, padding: { x: 14, y: 12 } })
      .setOrigin(0, 0).setDepth(60).setInteractive({ useHandCursor: true }).setVisible(false);
    // 美術 v3：按鈕底換成畫的木牌（有圖才換，沒圖維持色塊）
    const plank = (btn, key) => {
      if (!this.textures.exists(key)) return null;
      btn.setBackgroundColor('rgba(0,0,0,0)');
      return this.add.image(0, 0, key).setOrigin(0, 0).setDepth(59);
    };
    this.speedBg = plank(this.speedBtn, 'ui_btn2');
    this.autoBg = plank(this.autoBtn, 'ui_btn');
    const fitBg = (bg, btn) => { if (bg) bg.setPosition(btn.x - 4, btn.y - 3).setDisplaySize(btn.width + 8, btn.height + 6).setVisible(btn.visible).setTint(btn === this.autoBtn && !autoOn ? 0x9a9a9a : 0xffffff); };
    const syncAuto = () => {
      const showAuto = this.speed > 1 || this.g.cfg.FUN;          // 娛樂模式一倍速也能開自動出牌
      this.g.autoCast = autoOn && showAuto;
      this.autoBtn.setVisible(showAuto).setText(`自動出牌 ${autoOn ? '開' : '關'}`);
      if (!this.autoBg) this.autoBtn.setBackgroundColor(autoOn ? '#3aa860' : '#8a8a9a');
      fitBg(this.speedBg, this.speedBtn); fitBg(this.autoBg, this.autoBtn);
      // 觸控範圍：畫布縮到手機上很小，按鈕四周多留一圈看不見的可點區域（商用標準 44px；版面擠，只能盡量放大）。文字一變寬度就變，每次同步
      for (const b of [this.speedBtn, this.autoBtn]) if (b.input) b.input.hitArea.setTo(-10, -12, b.width + 16, b.height + 24);
    };
    syncAuto();
    this.autoBtn.on('pointerdown', () => { autoOn = !autoOn; try { localStorage.setItem('shadow-td-autocast', autoOn ? '1' : '0'); } catch (e) { /* 存不了就算了 */ } syncAuto(); });
    this.speedBtn.on('pointerdown', () => { this.speed = this.speed === 3 ? 1 : this.speed + 1; this.g.speed = this.speed; this.speedBtn.setText(`快轉 x${this.speed}`); syncAuto(); });
    this._makePause();
  }

  // 暫停與離開（右側，跟左邊快轉鈕對稱）。暫停時規則不推進；離開要先確認，已拿到的獎勵會保留（main.js 的 onLeave）
  _makePause() {
    const font = '"Noto Sans TC", sans-serif';
    const btn = (label, y, color) => {
      const t = this.add.text(0, y, label, { fontFamily: font, fontSize: '16px', fontStyle: '900', color: '#ffffff', stroke: '#2b2622', strokeThickness: 4, backgroundColor: color, padding: { x: 14, y: 12 } })
        .setOrigin(0, 0).setDepth(60).setInteractive({ useHandCursor: true });
      t.setX(710 - t.width); t.input.hitArea.setTo(-10, -12, t.width + 16, t.height + 24);
      return t;
    };
    this.pauseBtn = btn('暫停', 98, '#35507a');
    this.leaveBtn = btn('離開', 158, '#8a4a3a');
    const mask = this.add.rectangle(360, 640, 720, 4000, 0x000000, 0.6).setDepth(200).setInteractive();   // 擋住底下所有操作
    const title = this.add.text(360, 470, '', { fontFamily: font, fontSize: '40px', fontStyle: '900', color: '#ffffff', stroke: '#2b2622', strokeThickness: 6 }).setOrigin(0.5).setDepth(201);
    const sub = this.add.text(360, 540, '', { fontFamily: font, fontSize: '22px', fontStyle: '700', color: '#f3ead3', stroke: '#2b2622', strokeThickness: 4, align: 'center' }).setOrigin(0.5).setDepth(201);
    const big = (y, color) => this.add.text(360, y, '', { fontFamily: font, fontSize: '30px', fontStyle: '900', color: '#ffffff', stroke: '#2b2622', strokeThickness: 5, backgroundColor: color, padding: { x: 40, y: 18 } })
      .setOrigin(0.5).setDepth(201).setInteractive({ useHandCursor: true });
    const resume = big(650, '#3aa860'), quit = big(750, '#8a4a3a');
    const parts = [mask, title, sub, resume, quit];
    const show = (on, ask) => {
      this.paused = on;
      parts.forEach((p) => p.setVisible(on));
      if (!on) return;
      title.setText(ask ? '離開這一局？' : '遊戲暫停');
      sub.setText(ask ? '已經拿到的獎勵和經驗都會保留' : '時間停住了，慢慢來');
      resume.setText(ask ? '繼續戰鬥' : '繼續');
      quit.setText(ask ? '確定離開' : '離開本局');
    };
    show(false);
    this.pauseBtn.on('pointerdown', () => show(true, false));
    this.leaveBtn.on('pointerdown', () => show(true, true));
    resume.on('pointerdown', () => show(false));
    quit.on('pointerdown', () => { if (this.g.over || this.overSent) return; this.overSent = true; show(false); this.onLeave(); });
  }

  update(_, deltaMs) {
    const g = this.g, dt = Math.min(0.1, deltaMs / 1000);
    if (this.onReady) { const f = this.onReady; this.onReady = null; requestAnimationFrame(() => requestAnimationFrame(f)); }   // 第一幀畫出來後再通知
    if (this.hitstop > 0) this.hitstop -= dt;             // 停頓：規則暫停，畫面與特效照常
    else if (!this.paused) this.acc += dt * this.speed;
    while (this.acc >= CFG.STEP && !g.over && !g.pick) {
      for (const e of g.enemies) e.px = e.x;              // 記下這一步之前的位置，畫面在「上一步→這一步」之間補間
      step(g, CFG.STEP); this.acc -= CFG.STEP;
    }
    // 補間比例：規則固定每 1/60 秒一步，螢幕幀率不一定整除（60Hz 時間間隔不均、90／120Hz），不補間怪會一頓一頓
    this.alpha = g.over || g.pick ? 1 : Math.min(1, this.acc / CFG.STEP);
    if (g.pick) this.acc = 0;                             // 三選一時遊戲暫停，時間不累積
    else if (!g.over && g.pendingPicks > 0) step(g, 0);   // 有待選的升級：開啟選擇
    if (g.pick && !this.picking) { this.picking = true; this.onPick(g, () => { this.picking = false; }); }
    this._events();
    this._syncHero();
    this._syncEnemies();
    this._syncZones();
    this.fx.update(dt);
    if ((this.fpsT = (this.fpsT || 0) + dt) > 1) {         // 每秒看一次幀數：掉到 45 以下就把特效上限降下來，回升再放寬
      this.fpsT = 0;
      this.fx.cap = this.game.loop.actualFps < 45 ? 80 : 150;
    }
    this.hand.sync();
    this.mates.sync(this.time.now, dt, this.heroX ?? HERO_POS.x, this.paused);
    this.mates.hurt(this.hurtAt); this.mates.cheer(this.cheerAt);
    if (this.quiz) this.quiz.sync();
    this.hud.sync();
    if (g.over && !this.overSent) { this.overSent = true; this.onOver(g); }
  }

  // 命中聲的材質：Boss 厚重、幽靈與分裂蟲輕脆、其餘（甲殼、岩龜、盾蟲）悶
  _matOf(id) {
    const e = this.g.enemies.find((x) => x.id === id);
    if (!e) return 'shell';
    if (e.def.boss) return 'boss';
    if (e.type === 'ghost') return 'ghost';
    if (e.type === 'splitter' || e.type === 'healer' || e.type === 'crow') return 'soft';
    return 'shell';
  }

  // 滿版（2026-12-17 Steve：iPhone 上下會留邊）：遊戲設計是 720x1280；螢幕比 9:16 更瘦長時，main.js 把畫布加高，
  // 這裡把 720x1280 的設計畫面放在正中間，上下多出來的部分用背景最上與最下兩列拉伸補滿（天空往上延伸、紙張往下延伸）。
  _fillScreen(bgKey) {
    const src = this.textures.get(bgKey).getSourceImage();
    const band = (name, row) => {
      if (!this.textures.exists(name)) {
        // 取背景最上（或最下）40 列，一半一半縮成 24x1 的平均色（Safari 舊版沒有 canvas 模糊，用逐步縮小代替），再橫向拉成平滑的 720 寬色帶，不會有直條紋
        const ky = src.height / 1280, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
        let cur = src, sx = 0, sy = row * ky, sw = src.width, sh = 40 * ky;
        while (sw > 24 || sh > 1) {
          const nw = Math.max(24, Math.ceil(sw / 2)), nh = Math.max(1, Math.ceil(sh / 2)), t = mk(nw, nh), tc = t.getContext('2d');
          tc.imageSmoothingQuality = 'high'; tc.drawImage(cur, sx, sy, sw, sh, 0, 0, nw, nh);
          cur = t; sx = 0; sy = 0; sw = nw; sh = nh;
        }
        const c = this.textures.createCanvas(name, 720, 2);
        c.context.imageSmoothingEnabled = true; c.context.drawImage(cur, 0, 0, 24, 1, 0, 0, 720, 2); c.refresh();
        // 接縫處理（Steve：調色）：同一條色帶再做一張 90 列高、顏色由實心漸淡到透明的蓋板，蓋在背景最上／最下緣，色帶與原圖就自然銜接
        const f = this.textures.createCanvas(name + '_fade', 720, 90), fc = f.context, up = name.endsWith('_top');
        fc.imageSmoothingEnabled = true; fc.drawImage(cur, 0, 0, 24, 1, 0, 0, 720, 90);
        fc.globalCompositeOperation = 'destination-in';
        const gr = fc.createLinearGradient(0, 0, 0, 90); gr.addColorStop(0, up ? 'rgba(0,0,0,1)' : 'rgba(0,0,0,0)'); gr.addColorStop(1, up ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
        fc.fillStyle = gr; fc.fillRect(0, 0, 720, 90); f.refresh();
      }
      return this.add.image(0, 0, name).setOrigin(0).setDepth(0);
    };
    this.bandT = band(`${bgKey}_top`, 0); this.bandB = band(`${bgKey}_bot`, 1240);
    this.fadeT = this.add.image(0, 0, `${bgKey}_top_fade`).setOrigin(0).setDepth(0.5);
    this.fadeB = this.add.image(0, 1280 - 90, `${bgKey}_bot_fade`).setOrigin(0).setDepth(0.5);
    const apply = () => {
      const dy = Math.max(0, (this.scale.height - 1280) / 2);
      this.cameras.main.setScroll(0, -dy);
      this.bandT.setVisible(dy > 0).setPosition(0, -dy - 2).setScale(1, (dy + 4) / 2);
      this.bandB.setVisible(dy > 0).setPosition(0, 1280 - 2).setScale(1, (dy + 4) / 2);
      this.fadeT.setVisible(dy > 0); this.fadeB.setVisible(dy > 0);
    };
    apply();
    this.scale.on('resize', apply);
    this.events.once('shutdown', () => this.scale.off('resize', apply));
  }

  // 掉書的沖天光柱（天堂式儀式感）：從掉落點直衝上天，加上往上飄的光點
  _pillar(ev, color, k) {
    const q = P(ev.x, ev.id), fx = this.fx;
    fx.spr('glow', q.x, q.y - 300 * k, { w: 70 * k, h: 620 * k, dur: 1.1, a0: 0.95, a1: 0, tint: color, add: true, depth: 60 });
    fx.spr('glow', q.x, q.y - 20, { w: 150 * k, w2: 60 * k, dur: 0.8, a0: 0.9, a1: 0, tint: color, add: true, depth: 61 });
    for (let i = 0; i < 6; i++) this.time.delayedCall(i * 90, () => fx.spr('glow', q.x + (Math.random() - 0.5) * 50, q.y - 20, { x2: q.x + (Math.random() - 0.5) * 70, y2: q.y - 240 - Math.random() * 120, w: 26, dur: 0.8, a0: 1, a1: 0, tint: 0xffffff, add: true, depth: 62 }));
  }

  // 超級技能「天罰」：全螢幕閃光、震動、大字（每道雷由 bolt 事件畫）
  _doom() {
    const flash = this.add.rectangle(360, 640, 720, 4000, 0xe9d6ff, 0.75).setDepth(90);
    this.tweens.add({ targets: flash, alpha: 0, duration: 700, onComplete: () => flash.destroy() });
    this.fx.text(360, 330, '天罰！', '#e0b8ff', 56);
    this._shake(600, 0.01); this.hitstop = Math.max(this.hitstop, 0.15);
    sfx.boss(); sfx.cast('thunder');
  }

  _shake(ms, power) {
    const cam = this.cameras.main;
    if (!shakeOn()) return;                                   // 設定裡關掉畫面震動
    if (!cam.shakeEffect.isRunning) cam.shake(ms, power);
  }

  // 連殺：1.6 秒內連續擊殺累計，到門檻跳大字（只是畫面回饋，不影響規則）
  _streak(q) {
    const t = this.time.now;
    this.killN = (t - (this.killAt || 0) < 1600 ? (this.killN || 0) : 0) + 1;
    this.killAt = t;
    const n = this.killN; if (n > (this.g.maxStreak || 0)) this.g.maxStreak = n;
    const tier = { 5: ['連殺 x5', 28], 10: ['連殺 x10！', 34], 20: ['橫掃千軍 x20！！', 40], 40: ['無雙 x40！！！', 46] }[n];
    if (!tier) return;
    this.fx.text(360, 300, tier[0], n >= 20 ? '#ff7a3a' : '#ffd23f', tier[1]);
    this._shake(140 + n * 4, 0.003 + n * 0.0001);
    sfx.merge();
  }

  _events() {
    const g = this.g, fx = this.fx, now = this.time.now;
    const reacts = {};                                    // 同一幀同名的反應合併顯示，不要字疊字
    const once = {};                                      // 同一幀同一技能只畫一個大特效（進化後不雜亂、也不卡）
    const hp = { x: this.heroX ?? HERO_POS.x, y: HERO_POS.y - 30 };      // 主角會沿城牆跑位，箭與特效從他當下的位置出
    // 彈體慢慢飛，傷害字、受擊閃光、死亡就要等它到才出：先算每個目標「這一幀的箭／法球要飛多久」，dmg、kill 事件照順序領
    const lagQ = new Map(), lagOf = new Map();
    let frameLag = 0, vol = 0;
    const addLag = (id, ms) => { const q = lagQ.get(id); if (q) q.push(ms); else lagQ.set(id, [ms]); };
    for (const ev of g.events) {
      if (ev.type === 'arrow' && !ev.big) {
        const from = ev.fromId !== undefined ? P(ev.from, ev.fromId) : hp, b = P(ev.tx, ev.tid);
        addLag(ev.tid, arrowSec(Math.hypot(b.x - from.x, b.y - 24 - from.y)) * 1000 + (ev.fromId === undefined ? vol++ * 60 : 0));
      } else if (ev.type === 'arrow') addLag(ev.tid, BIG_ARROW_SEC * 1000);
      else if (ev.type === 'pierce') { const b = P(ev.tx, ev.tid); addLag(ev.tid, arrowSec(Math.hypot(b.x - hp.x, b.y - 24 - hp.y)) * 1000); }
      else if (ev.type === 'orb') { const b = P(ev.tx, ev.tid), f = this.mates.muzzle('mage'); addLag(ev.tid, orbSec(Math.hypot(b.x - f.x, b.y - 24 - f.y)) * 1000); }
      else if (ev.type === 'cast' && (ev.skill === 'meteor' || ev.skill === 'ice' || ev.skill === 'rock')) frameLag = FALL_SEC * 1000;
      else if (ev.type === 'cast' && !ev.arrowBlast && ev.kind !== 'heal' && fx.has('fx_burst_' + ev.el)) frameLag = Math.max(frameLag, (CAST_FLY_SEC + 0.15) * 1000);   // 主角丟出的符咒要飛過去，傷害字等它到
    }
    const late = (id, f) => {
      const q = lagQ.get(id), ms = q && q.length ? q.shift() : frameLag;
      lagOf.set(id, ms);
      if (ms > 0) { this.holdUntil.set(id, Math.max(this.holdUntil.get(id) || 0, now + ms + 40)); this.time.delayedCall(ms, f); } else f();
    };
    for (const ev of g.events) {
      this.mates.onEvent(ev, now);
      switch (ev.type) {
        case 'orb': {                                     // 魔法師的元素法球：從法杖水晶飛向目標，命中炸出該元素的爆發
          const b = P(ev.tx, ev.tid), from = this.mates.muzzle('mage');
          this.mates.aim('mage', b.x, now);
          if (ev.big) {                                                              // 每第 5 顆是大法球：更大、爆發更大、有名字與震動
            fx.glow(from.x, from.y, 200, EL_COLOR[ev.el], 0.35, 0.95, 25);
            const dist = Math.hypot(b.x - from.x, b.y - 24 - from.y);
            fx.shot(ev.el, from.x, from.y, b.x, b.y - 24, orbSec(dist), () => { fx.boom(ev.el, b.x, b.y - 24, 300); this._shake(200, 0.005); }, 120);
            fx.text(from.x, from.y - 40, `魔法師・${EL_NAME[ev.el]}系爆發！`, '#d9c2ff', 26);
            sfx.cast(ev.el); sfx.merge();
          } else fx.orb(from.x, from.y, b.x, b.y - 24, ev.el);
          if (!ev.big) sfx.cast(ev.el);
          break;
        }
        case 'summon_call': {                             // 召喚師：在目標前方展開召喚陣，召喚獸從陣裡出現
          const q = P(ev.x, ev.id);
          this.mates.aim('summoner', q.x, now);
          fx.boom('wood', q.x, q.y + 6, 190 + 26 * (ev.n || 1));
          fx.text(q.x, q.y - 70, '召喚！', '#9be8a0', 24);
          sfx.cast('wood');
          break;
        }
        case 'shield_hit': { const q = P(ev.x, ev.id); fx.text(q.x, q.y - 100, `護盾 ${ev.left}`, '#cfeaff', 24); sfx.hit('boss'); break; }
        case 'shield_break': {                           // 破盾：元素爆開、大字、震一下
          const q = P(ev.x, ev.id);
          fx.boom(ev.el || 'wind', q.x, q.y - 30, 230);
          fx.text(q.x, q.y - 110, '破盾！', '#ffd23f', 34);
          this.hitstop = Math.max(this.hitstop, 0.06); this._shake(160, 0.005); sfx.crit();
          break;
        }
        case 'summon_hit': { this.beastHit.set(ev.x, now); const q = P(ev.tx, ev.tid); fx.hit(q.x, q.y - 24); break; }
        case 'cast': {                                    // 範圍是橫跨三路的一條帶
          if (ev.skill === 'doom') { this._doom(); break; }
          const y = distY(ev.x), ry = Math.max(24, ev.radius * PX_PER);
          if (!ev.arrowBlast && ev.kind !== 'heal' && fx.has('fx_burst_' + ev.el)) {          // 2026-12-17 Steve：法術要從主角身上發射出去，飛到目標才炸開（不再憑空出現在怪身上）
            const size = Math.min(260, Math.max(120, ry * 2.4)), n = (once.cast = (once.cast || 0) + 1);
            if (n <= 2) BOOM_X.forEach((x, i) => {                                       // 同一幀最多畫 2 張牌的飛彈，其餘只有規則生效（防卡頓）
              const go = () => fx.shot(ev.el, hp.x + (i - 1.5) * 10, hp.y - 20, x, y, CAST_FLY_SEC, () => fx.boom(ev.el, x, y, size));
              if (i) this.time.delayedCall(i * 45, go); else go();
            });
            else BOOM_X.forEach((x) => this.time.delayedCall(CAST_FLY_SEC * 1000, () => fx.boom(ev.el, x, y, size * 0.8, true)));
            fx.glow(hp.x, hp.y - 20, 130, EL_COLOR[ev.el], 0.3, 0.9, 25);                    // 主角出手那一下亮光
            sfx.cast(ev.el); this.castAt = now; if ((ev.lv || 1) >= 3) this.bigCastAt = now;
            break;
          }
          if (!this._castArt(ev, y, ry, once)) {                   // 美術 v2：手繪特效；圖還沒載入才用舊的環
            fx.ring(W / 2, y, 340, EL_COLOR[ev.el], ry);
            fx.burst(W / 2 + (Math.random() - 0.5) * 300, y, EL_COLOR[ev.el], 12);
          }
          if (!ev.arrowBlast) { sfx.cast(ev.el); this.castAt = now; if ((ev.lv || 1) >= 3) this.bigCastAt = now; }   // 3 階以上的符咒：雙手大招姿勢     // 主角丟符咒的動作
          break;
        }
        case 'dmg': {
          const q = P(ev.x, ev.id);
          late(ev.id, () => {
            const t = this.time.now;
            this.flash.set(ev.id, t + 70);
            this.hitAt.set(ev.id, t);                     // 壓扁回彈從這時開始
            if (ev.crit) {
              fx.text(q.x, q.y - 70, `${ev.v}!`, '#ffd23f', 29);
              fx.hit(q.x, q.y - 30);
              this.hitstop = Math.max(this.hitstop, 0.04);
              sfx.crit();
            } else {
              fx.text(q.x, q.y - 60, String(ev.v), '#ffffff', ev.v >= 300 ? 29 : 26, true);   // 一般傷害字：畫面忙時先省
              sfx.hit(this._matOf(ev.id));
            }
          });
          break;
        }
        case 'react': {
          const q = P(ev.x, ev.id);
          const r = reacts[ev.name] || (reacts[ev.name] = { n: 0, x: 0, y: q.y });
          r.n++; r.x += q.x;
          fx.burst(q.x, q.y - 20, 0xffffff, ev.hi ? 14 : 6);
          if (ev.hi) fx.ring(q.x, q.y, 120, 0xffe36b, 40);
          break;
        }
        case 'bolt': {
          const b = P(ev.x2, ev.i2), a = ev.sky ? { x: b.x + (Math.random() - 0.5) * 50, y: 90 } : P(ev.x1, ev.i1);
          const n = (once.bolt = (once.bolt || 0) + 1), tier = ev.sk === 'bolt' ? tierOf(ev.lv) : 1;
          if (n > 5) { fx.hit(b.x, b.y - 20); break; }                                  // 同一幀最多畫 5 道雷，其餘只出打擊星（防卡頓）
          if (ev.sky && tier === 3 && n === 1 && fx.has('fx_bolt_big')) {                // 進化「雷柱」：第一道換成粗雷柱
            fx.spr('fx_bolt_big', b.x, (90 + b.y) / 2, { h: b.y - 60, w: 150, dur: 0.32, a1: 0, depth: 24 });
            fx.boom('thunder', b.x, b.y - 20, 200); this._shake(140, 0.004);
          } else if (ev.sky && fx.has15('bolt')) fx.seq('bolt', b.x, b.y - 10, Math.max(300, (b.y - 90) * 1.2) * (tier === 2 ? 1.25 : 1), 0.8, { anchor: 'b', depth: 24 });   // 15 格落雷動畫
          else fx.bolt(a.x, a.y, b.x, b.y - 20, tier === 2 ? 1.4 : 1);
          break;
        }
        case 'arrow': {
          const from = ev.fromId !== undefined ? P(ev.from, ev.fromId) : { x: hp.x, y: hp.y }, b = P(ev.tx, ev.tid);
          if (ev.big) fx.bigArrow(from.x, from.y, b.x, b.y - 24, ev.el);              // 破軍大箭：一支大箭穿過去
          else if (ev.fromId === undefined) {                                          // 主角連珠：同一幀的 N 支箭依序錯開 60 毫秒、出手點橫向攤開，才看得出是好幾支
            const n = (this._volley = (this.now0 === now ? (this._volley || 0) + 1 : 1)); this.now0 = now;
            const ox = (n - 1) % 2 ? 14 * Math.ceil((n - 1) / 2) : -14 * Math.ceil((n - 1) / 2);   // 0、+14、-14、+28、-28…
            const d = (n - 1) * 60;
            if (d) this.time.delayedCall(d, () => { if (!this.g.over) fx.arrow(from.x + ox, from.y, b.x, b.y - 24, true); });
            else fx.arrow(from.x, from.y, b.x, b.y - 24, true);
          } else fx.arrow(from.x, from.y, b.x, b.y - 24);
          if (ev.fromId === undefined) {                                        // 主角射的才有後座力、出弓火花與弓弦聲
            this.recoilAt = now; sfx.shoot(this._volley || 1);
            this.heroGoal = Math.max(130, Math.min(590, 360 + (b.x - 360) * 1.15)); this.goalAt = now;      // 往目標那一側跑過去
            this.aimLean = Math.max(-1, Math.min(1, (b.x - hp.x) / 300)); this.aimAt = now;   // 身體往目標那一路微傾
            fx.muzzle(hp.x, hp.y - 20, b.x - hp.x, b.y - hp.y);
          }
          break;
        }
        case 'pierce': { const b = P(ev.tx, ev.tid); fx.arrow(hp.x, hp.y, b.x, b.y - 24); break; }
        case 'kill': {
          const q = P(ev.x, ev.id), ms = lagOf.get(ev.id) || 0;
          const done = () => {
            fx.burst(q.x, q.y - 20, ev.boss ? 0xffd23f : 0xffffff, ev.boss ? 24 : 6);
            if (ev.boss) { this.hitstop = Math.max(this.hitstop, 0.12); this._shake(300, 0.008); sfx.boss(); this.cheerAt = this.time.now; } else sfx.kill();
            this._streak(q);
          };
          if (ms > 0) { this.holdUntil.set(ev.id, Math.max(this.holdUntil.get(ev.id) || 0, now + ms + 40)); this.time.delayedCall(ms, done); } else done();
          break;
        }
        case 'hero_hit':
          this.hero.setTint(0xff8a8a);
          this.hurtAt = now;
          this.time.delayedCall(120, () => this.hero.clearTint());
          this._shake(90, 0.002);
          sfx.hurt();
          break;
        case 'heal':
          fx.text(HERO_POS.x, HERO_POS.y - 70, `+${ev.v}`, '#9be8a0', 26);
          sfx.heal();
          break;
        case 'merge': fx.text(360, HERO_POS.y - 35, `合成！${ev.lv} 階`, '#ffe36b', 30); sfx.merge(); break;
        case 'drop': {
          const T = { shard: ['符片+1', '#ffe36b'], fire: ['攻擊上升', '#ff9a6b'], wood: ['回血', '#9be8a0'], purple: ['符能＋手牌升級', '#d9b0ff'], gear: ['獲得裝備！', '#ffc23a'], book: ['掉到技能書！', '#8fe0ff'], bookcrit: ['金光暴擊！技能書 x3', '#ffd23f'], superbook: ['超級魔法書！！', '#ffd23f'] }[ev.kind];
          if (ev.kind === 'book' || ev.kind === 'bookcrit' || ev.kind === 'superbook') this._pillar(ev, ev.kind === 'book' ? 0x8fe0ff : 0xffd23f, ev.kind === 'book' ? 0.9 : 1.6);
          if (ev.kind === 'superbook') { this._shake(200, 0.004); sfx.level(); this.hitstop = Math.max(this.hitstop, 0.3); } else if (ev.kind === 'bookcrit') { sfx.merge(); }
          const q = P(ev.x, ev.id);
          if (T) fx.text(q.x, q.y - 90, T[0], T[1], 20);
          if (this.onLoot && (ev.kind === 'shard' || ev.kind === 'scroll' || ev.kind === 'gear' || ev.kind === 'book' || ev.kind === 'superbook')) this.onLoot(g);   // 帶得走的東西當下暫存
          break;
        }
        case 'levelup': fx.text(360, 300, '強化升級！', '#9be8a0', 34); sfx.level(); this.cheerAt = now - 300; break;
        case 'upgrade': fx.text(360, HERO_POS.y - 75, `升到 ${ev.lv} 階！`, '#ffe36b', 30); sfx.level(); break;
        case 'overload': fx.text(360, HERO_POS.y - 120, `本局超載：${ev.name}`, '#ffd23f', 28); break;
        case 'modifiers': {                              // 第 21 關起的天象詞綴：進關時在畫面上方顯示兩行，停久一點讓人看得到
          const f = this.fx;
          const show = () => {
            f.text(360, 250, `天象　${ev.env}`, '#ffe08a', 32);
            this.time.delayedCall(150, () => f.text(360, 292, `${ev.envShort}`, '#ffffff', 24));
            this.time.delayedCall(700, () => { f.text(360, 250, `詞綴　${ev.affix}`, '#ff9a9a', 32); f.text(360, 292, `${ev.affixShort}`, '#ffffff', 24); });
          };
          this.time.delayedCall(900, show);
          break;
        }
        case 'resonance': {                               // 元素共鳴覺醒：這局某種反應累積 10 次，進化成超頻版
          const r = this.add.rectangle(360, 640, 720, 4000, 0xffffff, 0.0).setDepth(88);
          this.tweens.add({ targets: r, alpha: { from: 0.35, to: 0 }, duration: 600, onComplete: () => r.destroy() });
          fx.text(360, 360, `共鳴覺醒：${ev.name}超頻！`, '#fff0a0', 40); sfx.level(); this._shake(250, 0.005); break;
        }
        case 'surge': {                                   // 第 5 波怪潮：螢幕邊緣閃紅、大字
          const r = this.add.rectangle(360, 640, 720, 4000, 0xff2a2a, 0.0).setDepth(88);
          this.tweens.add({ targets: r, alpha: { from: 0.28, to: 0 }, duration: 900, yoyo: false, onComplete: () => r.destroy() });
          fx.text(360, 300, '怪潮來襲！', '#ff8a8a', 46); this._shake(300, 0.005); sfx.boss(); break;
        }
        case 'frenzy': {                                  // 倒數第二波：狂熱時間，補牌加速 8 秒，把存的牌轟出去
          const r = this.add.rectangle(360, 640, 720, 4000, 0xffd23f, 0.0).setDepth(88);
          this.tweens.add({ targets: r, alpha: { from: 0.22, to: 0 }, duration: 1200, onComplete: () => r.destroy() });
          fx.text(360, 300, '狂熱時間！補牌加速', '#ffd23f', 44); sfx.level(); this.frenzyShow = now + 8000; break;
        }
        case 'wave': this._banner(ev.n); sfx.wave(); music.play(ev.n % 5 === 0 && ev.n >= 10 ? 'bgm_boss' : 'bgm_battle'); if (this.onWave) this.onWave(g); break;   // 大 Boss 波換 Boss 曲
        case 'sword': {
          const q = P(ev.x, ev.id);
          if (!fx.spr('fx_sword', q.x, q.y + 160, { y2: q.y - 30, w: 54, dur: 0.18, a1: 1, ease: 'lin', depth: 26, then: () => fx.hit(q.x, q.y - 30) })) fx.burst(q.x, q.y - 20, 0xffe36b, 8);
          break;
        }
        case 'quake': this._shake(180, 0.004); for (const x of BOOM_X) fx.boom('earth', x, HERO_POS.y - 160, 170); break;
        case 'boom': { const q = P(ev.x, ev.id); fx.boom('fire', q.x, q.y - 20, 190); this._shake(120, 0.004); break; }
        case 'quiz': if (!g.cfg.FUN) ev.ok ? sfx.right() : sfx.wrong(); break;
        case 'overdrive': fx.text(360, 360, `超載！${ev.lv} 階牌＋免費 +2 階`, '#ffc23a', 34); sfx.level(); break;
        case 'overcast': fx.text(360, HERO_POS.y - 115, '+2 階施放！', '#ffc23a', 30); break;
        default: break;
      }
    }
    for (const [name, r] of Object.entries(reacts)) {
      fx.text(r.x / r.n, r.y - 110, r.n > 1 ? `${name}！ x${r.n}` : `${name}！`, REACT_COLOR[name] || '#ffffff', 34);
      this.hitstop = Math.max(this.hitstop, 0.07);
      this._shake(110, 0.003);
      sfx.react();
    }
    g.events.length = 0;
  }

  _banner(n) {
    const boss = n % 5 === 0 && n >= 10;
    const label = boss ? `第 ${n} 波　大 Boss 出現！` : (n === 7 || n === 13 ? `第 ${n} 波　中型 Boss！` : `第 ${n} 波`);
    this.fx.text(360, 220, label, boss ? '#ff9a9a' : '#ffffff', 38);
  }

  _spriteFor(e) {
    let s = this.sprites.get(e.id);
    if (!s) {
      s = this.pool.pop() || this.add.image(0, 0, 'e_beetle').setDepth(11);
      fitArt(s.setTexture(TYPE_TEX[e.type]).setVisible(true).setOrigin(0.5, 1).clearTint(), TYPE_TEX[e.type]);
      this.sprites.set(e.id, s);
    }
    return s;
  }

  // 施放的手繪特效：技能各有自己的樣子，符咒依元素在三條路上炸開。回傳 false 代表圖還沒載入
  // 技能依等級分三階（data/buffs.js 的 tierOf）：1 一般、2 變大、3 進化換圖；同一幀第二個以後只出小爆炸，不再重畫整套
  _castArt(ev, y, ry, once = {}) {
    const fx = this.fx, lane = () => 90 + Math.random() * 540;
    if (!fx.has('fx_burst_' + ev.el)) return false;
    const size = Math.min(260, Math.max(120, ry * 2.4)), tier = tierOf(ev.lv || 1);
    const first = !once[ev.skill]; once[ev.skill] = true;
    const big = (k) => (tier === 3 && fx.has(k + '_big') ? k + '_big' : k);
    const S = [1, 1.3, 2.2][tier - 1];
    const FALL = { meteor: ['fx_meteor', 'fire', 74, 150, { dx: 140, dy: -420 }, 80], ice: ['fx_icicle', 'water', 60, size, { dx: 0, dy: -380 }, 0], rock: ['fx_boulder', 'earth', 80, size, { dx: -60, dy: -400 }, 110] }[ev.skill];
    if (FALL) {
      const [key, el, w, bw, from, shake] = FALL, x = lane();
      if (!first) { fx.boom(el, x, y, bw * 0.8, true); return true; }                   // 同一幀的其他顆：只炸開，不再畫掉落物
      const sz = Math.min(520, bw * (tier === 3 ? 2.6 : 1.5 + 0.5 * (tier - 1)) * 1.7);
      fx.fall(big(key), x, y, w * S, () => { if (!fx.seq(ev.skill, x, y, sz, ev.skill === 'rock' ? 1.0 : 0.9, { anchor: 'g' })) fx.boom(el, x, y, Math.min(420, bw * (tier === 3 ? 1.9 : S))); if (shake || tier === 3) this._shake(shake + 60 * (tier - 1), 0.002 * tier); }, from);
      return true;
    }
    if (ev.skill === 'blastArrow') { fx.boom('fire', lane(), y, 130); return true; }
    if (ev.kind === 'heal') { fx.boom('wood', HERO_POS.x, HERO_POS.y - 20, 150); return true; }
    for (const x of BOOM_X) fx.boom(ev.el, x, y, size);                                 // 符咒：橫跨整片場地一起炸
    return true;
  }

  // 主角：輕微呼吸（站著不會完全靜止）、射箭往下壓一點、受傷橫向壓扁
  // 主角動作（Steve 2026-12-12：「主角動作一點也不流暢」）
  // 原本每射一箭就在站姿與拉弓之間硬切一次（每 0.5 秒閃一下）。改成：
  // 1. 有在射就一直維持拉弓姿勢，每一箭只用小後座力表現；停火 0.9 秒才放下弓
  // 2. 換姿勢時上一張淡出、新的淡入（0.14 秒），不硬切
  // 3. 站著時有呼吸、輕微左右擺；施法往前一頓；受傷往後縮（都以腳底為原點）
  _syncHero() {
    const now = this.time.now, since = (t) => now - (t ?? -1e9), dt = Math.min(0.1, this.game.loop.delta / 1000);
    // 跑位：射箭時沿城牆往目標那一側滑，停火 2.5 秒回中間。跑的時候兩張站姿快速交替、身體前傾、一步一彈
    if (this.heroX === undefined) this.heroX = HERO_POS.x;
    const goal = since(this.goalAt) < 2500 && this.heroGoal !== undefined ? this.heroGoal : HERO_POS.x, gap = goal - this.heroX;
    const moving = Math.abs(gap) > 5 && !this.paused && !this.g.over;
    if (moving) this.heroX += Math.sign(gap) * Math.min(Math.abs(gap), (Math.abs(gap) > 40 ? 330 : 200) * dt);
    const runK = moving ? Math.sign(gap) : 0;
    // 動作格序列在 data/hero_anim.js；這裡只決定「現在是什麼狀態」再去查表，缺的格由 ex() 擋掉、退回舊姿勢
    // 狀態優先順序：受傷 > 歡呼 > 大招 > 丟符咒 > 跑位 > 射箭（依冷卻進度）> 待機輪播
    const ex = (k) => k && this.textures.exists(k);
    const win = this.g.over && this.g.won;
    const side = Math.abs(this.aimLean || 0) > 0.2;                                         // 往左右兩側射：用朝右畫的側身格，朝左翻面
    const cd = this.g.hero.cd, every = Math.max(0.2, this.g.cfg.HERO.shotEvery / (1 + this.g.meta.spd)), p = Math.max(0, Math.min(1, 1 - cd / every));
    const shooting = since(this.recoilAt) < 1600;
    let key;
    if (since(this.hurtAt) < 360) key = HURT[Math.floor(this.hurtAt / 400) % HURT.length];
    else if (win || since(this.cheerAt) < 1000) key = CHEER[Math.floor(now / 260) % (win ? 2 : CHEER.length)];
    else if (since(this.bigCastAt) < 700 && ex(atTime(BIGCAST_SEQ, since(this.bigCastAt)))) key = atTime(BIGCAST_SEQ, since(this.bigCastAt));
    else if (since(this.castAt) < 520 && ex(atTime(CAST_SEQ, since(this.castAt)))) key = atTime(CAST_SEQ, since(this.castAt));
    else if (since(this.castAt) < 360) key = 'hero_cast';
    else if (moving && ex(RUN[0])) key = since(this.recoilAt) < 120 && ex('hero_release2') ? 'hero_release2' : RUN[Math.floor(now / (1000 / RUN_FPS)) % RUN.length];
    else if (shooting) key = side ? atPhase(SHOOT_PHASES, p) : (p < 0.1 ? 'hero_release' : p < 0.55 ? 'hero_draw' : 'hero_shoot');
    else key = idleAt(now);
    const use = ex(key) ? key : 'hero';
    const runArt = RUN.includes(use);
    const flip = FACES_RIGHT.has(use) ? (runArt ? runK < 0 : (this.aimLean || 0) < 0) : false;
    const quick = runArt || use === 'hero_release2' || use.startsWith('hero_shoot_ft') || use.startsWith('hero_cast_') || use.startsWith('hero_cheer');   // 動作快的格：淡化縮短，不糊
    if (this.hero.texture.key !== use) {
      this.heroGhost.setTexture(this.hero.texture.key).setFlipX(this.hero.flipX).setScale(this.hero.scaleX, this.hero.scaleY).setAlpha(1);
      fitArt(this.hero.setTexture(use), 'hero');
      this.heroSwapAt = now;
      this.heroFadeMs = quick ? 40 : 110;
    }
    this.hero.setFlipX(flip);
    const fade = Math.min(1, since(this.heroSwapAt) / (this.heroFadeMs || 140));
    this.hero.setAlpha(0.35 + 0.65 * fade);
    this.heroGhost.setAlpha(1 - fade).setVisible(fade < 1);
    const b = this.hero.base || 1;
    const idle = use === 'hero' || use.startsWith('hero_idle');
    const hop = (win || since(this.cheerAt) < 900) ? Math.abs(Math.sin(now / 130)) * 14 : (moving ? Math.abs(Math.sin(now / 95)) * 9 : 0);      // 歡呼時上下蹦
    const breath = Math.sin(now / 520) * (idle ? 0.018 : 0.008);
    const rk = squash(since(this.recoilAt) / RECOIL_MS), hk = squash(since(this.hurtAt) / SQUASH_MS);
    const lean = (this.aimLean || 0) * Math.max(0, 1 - since(this.aimAt) / AIM_MS);   // 剛射完往目標傾，慢慢回正
    const ck = squash(Math.min(1, since(this.castAt) / 220));                     // 施法：往前一頓
    const sway = idle ? Math.sin(now / 900) * 0.02 : 0;                            // 站著輕微左右擺（弧度）
    this.hero.setScale(b * (1 + 0.07 * rk + 0.12 * hk + 0.05 * ck), b * (1 + breath - 0.1 * rk - 0.1 * hk - 0.04 * ck))
      .setRotation(sway + Math.sin(now / 410) * (idle ? 0.015 : 0.007) - 0.05 * hk + 0.1 * lean + runK * (runArt ? 0 : 0.13))
      .setPosition(this.heroX - 3 * hk - 3 * rk * lean + Math.sin(now / 640) * (idle ? 3 : 1.2),         // 重心左右輕晃
        this.heroFeet + 5 * rk - 6 * ck - hop - Math.abs(Math.sin(now / 330)) * (idle ? 2.5 : 1));     // 腳尖踮一下的小彈跳
    this.heroGhost.setPosition(this.hero.x, this.hero.y).setRotation(this.hero.rotation);
  }

  _syncEnemies() {
    const g = this.g, seen = new Set(), hp = this.hpg, now = this.time.now;
    hp.clear();
    const torn = [], dt = Math.min(0.05, this.game.loop.delta / 1000);
    for (const [z, c] of this.zoneSprites) if (z.src === 'tornado' && c.roam) torn.push({ z, x: c.x, y: c.y });
    for (const e of g.enemies) {
      seen.add(e.id);
      const s = this._spriteFor(e);
      const a = this.alpha ?? 1, ex = e.px === undefined ? e.x : e.px + (e.x - e.px) * a;   // 新生的怪還沒有上一步位置
      let q = P0(ex, e.id);
      const gt = g.t - (1 - a) * CFG.STEP, sk = this._suck(e, q, gt, torn, dt);
      if (sk) q = sk;
      const bob = e.def.flying ? Math.sin(gt * 9 + e.id) * 5 : Math.abs(Math.sin(gt * 7 + e.id)) * -4;
      s.setPosition(q.x, q.y + bob - (e.def.flying ? 46 : 0)).setDepth(sk ? sk.depth : 11 + q.y / 1000);
      if ((this.flash.get(e.id) || 0) > now) s.setTint(0xff9090);                // 被打變紅（全白會變成一團看不出是什麼的色塊）
      else if (e.freeze > g.t) s.setTint(0x9fd8ff);
      else if (e.stun > g.t) s.setTint(0xffe36b);
      else s.clearTint();
      const fade = Math.max(0, Math.min(1, (s.y - 135 - 0.45 * s.displayHeight) / 55));                       // 從畫面上緣慢慢浮現，不要疊在資源列與技能列上
      s.setAlpha((e.cloaked ? 0.22 : 1) * fade);                                     // 隱形中變很淡
      // 動作（美術 v2）：走路時站姿／走路兩格輪流，到位攻擊時剛出手 0.3 秒換攻擊格；被控住就停在原姿勢
      const base = TYPE_TEX[e.type];
      let key = base;
      const held = e.freeze > g.t || e.stun > g.t;
      if (!held && e.x > e.stop && this.textures.exists(base + '_walk')) {
        const w1 = base + '_walk', w2 = base + '_walk2', four = this.textures.exists(w2);          // 有第二步走路格：站、左步、站、右步四格循環
        const i = Math.floor(now / (four ? 140 : 230) + e.id * 0.37) % (four ? 4 : 2);
        key = four ? [base, w1, base, w2][i] : (i ? w1 : base);
      }
      else if (!held && e.x <= e.stop && this.textures.exists(base + '_attack') && e.atkT > e.def.atkEvery - 0.3) key = base + '_attack';
      if (s.texture.key !== key) fitArt(s.setTexture(key), base);
      const hk = squash((now - (this.hitAt.get(e.id) ?? -1e9)) / SQUASH_MS);
      const walking = !held && e.x > e.stop, ph = gt * 7 + e.id, atk = !held && e.x <= e.stop ? Math.max(0, Math.min(1, (e.atkT - (e.def.atkEvery - 0.3)) / 0.3)) : 0;   // 剛出手 0.3 秒內由 1 降到 0
      const st = walking ? Math.sin(ph * 2) * 0.05 : Math.sin(gt * 2.4 + e.id) * 0.018;           // 走路每一步壓縮再伸展；停下來時輕輕呼吸
      s.setScale((s.base || 1) * (1 + 0.26 * hk - st * 0.6), (s.base || 1) * (1 - 0.22 * hk + st));
      s.setRotation(walking ? Math.sin(ph) * 0.07 : 0.03 * Math.sin(gt * 3 + e.id) - 0.08 * atk); // 走路左右搖擺；出手前身體前傾
      if (sk) s.rotation += sk.spin;                                                 // 被龍捲風捲著轉
      s.y -= 8 * hk;                                                                 // 被打往後頓一下（沿路往上）
      s.y += 9 * atk;                                                                // 攻擊時往前（往下）撲一下
      const top = s.y - s.displayHeight - 8;
      if (fade < 0.6 || (e.swarm && g.enemies.length > 24)) continue;                                                      // 還在浮現中的怪不畫血條與狀態點
      if (e.rs > 0) {                                                              // 元素護盾：元素色的光環＋層數小圓點，Boss 與大怪一眼看得出「要用反應打」
        const c = EL_COLOR[e.rsEl] ?? 0xffffff, rad = Math.max(30, s.displayWidth * 0.55), cy = s.y - s.displayHeight * 0.5;
        const pulse = 0.55 + 0.25 * Math.sin(now / 160 + e.id);
        hp.lineStyle(5, c, pulse).strokeCircle(q.x, cy, rad).lineStyle(2, 0xffffff, pulse * 0.8).strokeCircle(q.x, cy, rad - 4);
        for (let i = 0; i < e.rs; i++) hp.fillStyle(c, 1).fillCircle(q.x - (e.rs - 1) * 9 + i * 18, cy - rad - 8, 6).lineStyle(2, 0xffffff, 1).strokeCircle(q.x - (e.rs - 1) * 9 + i * 18, cy - rad - 8, 6);
      }
      if (e.hp < e.maxHp) {
        const w = Math.max(34, e.def.size * 1.4), k = e.hp / e.maxHp;
        hp.fillStyle(0x2b2622, 0.7).fillRect(q.x - w / 2, top, w, 6).fillStyle(0xff6b6b, 1).fillRect(q.x - w / 2, top, w * k, 6);
      }
      if (e.sh > 0) hp.fillStyle(0x2b2622, 0.7).fillRect(q.x - Math.max(34, e.def.size * 1.4) / 2, top - 8, Math.max(34, e.def.size * 1.4), 5).fillStyle(0x6bb8ff, 1).fillRect(q.x - Math.max(34, e.def.size * 1.4) / 2, top - 8, Math.max(34, e.def.size * 1.4) * Math.min(1, e.sh / (e.def.armor * e.maxHp)), 5);
      let dx = 0;                                                                   // 元素狀態小圓點：濕、燃燒、中毒
      for (const [k, color] of Object.entries(STATUS_DOT)) {
        if (e.st[k] > g.t) { hp.fillStyle(color, 1).fillCircle(q.x - 16 + dx, top - 8, 5).lineStyle(2, 0xffffff, 1).strokeCircle(q.x - 16 + dx, top - 8, 5); dx += 13; }
      }
    }
    for (const [id, s] of this.sprites) {
      if (!seen.has(id)) { if ((this.holdUntil.get(id) || 0) > now) continue; this.holdUntil.delete(id); SUCKED.delete(id); this.suck.delete(id); s.setVisible(false); this.pool.push(s); this.sprites.delete(id); this.flash.delete(id); this.hitAt.delete(id); }
    }
  }

  // 龍捲風吸怪（只改畫面，2026-12-18 Steve：吸怪不明顯）：規則裡在龍捲風範圍內的怪，慢慢被拉到龍捲風身邊、繞著轉、捲上半空；
  // 離開範圍或龍捲風消失就落回原本站位。Boss 與不會被擊退的怪不捲。回傳畫面位置（同時記進 SUCKED 讓特效打得到），沒被捲回傳 null
  _suck(e, q, gt, torn, dt) {
    let st = this.suck.get(e.id);
    const t = e.def.noKnock || e.def.boss ? null : torn.find((o) => Math.abs(e.x - o.z.x) <= o.z.r);
    if (!st && !t) return null;
    if (!st) { st = { w: 0, ax: t.x, ay: t.y }; this.suck.set(e.id, st); }
    if (t) { st.ax = t.x; st.ay = t.y; }
    st.w += ((t ? 1 : 0) - st.w) * Math.min(1, dt * (t ? 3 : 2.2));                 // 捲起約 0.5 秒、落回約 0.7 秒
    if (!t && st.w < 0.02) { this.suck.delete(e.id); SUCKED.delete(e.id); return null; }
    const w = st.w, ang = gt * 4.2 + e.id * 1.7, R = 46 + 30 * (1 - w), sn = Math.sin(ang);
    const ox = st.ax + Math.cos(ang) * R, oy = st.ay - 18 + sn * R * 0.3;           // 繞龍捲風轉的橢圓軌道
    const lift = w * (60 + 30 * Math.sin(gt * 2.6 + e.id));                         // 捲到半空、上下飄
    const out = { x: q.x + (ox - q.x) * w, y: q.y + (oy - q.y) * w - lift, spin: w * (gt * 7 + e.id), depth: sn < 0 && w > 0.5 ? 10.9 : 11 + q.y / 1000 };   // 轉到後半圈時躲到龍捲風後面
    SUCKED.set(e.id, out);
    return out;
  }

  _syncZones() {
    const g = this.g;
    this._syncSet(g.zones, this.zoneSprites, (z) => this._zoneArt(z), (z, s) => {
      if (!s.art) { s.setAlpha(0.18 + 0.1 * Math.sin(g.t * 6)); return; }
      const t = g.t, fade = Math.min(1, (z.until - t) / 0.6);                        // 快結束時淡出
      if (s.roam) {                                                                  // 位置：縱向跟著規則裡的 z.x（底部不低於 330，頭不衝進資訊列），橫向左右大幅擺盪掃過全寬
        const wx = 360 + Math.sin(t * 1.15 + s.phase) * 250 + Math.sin(t * 2.3 + s.phase * 2) * 50;
        s.setPosition(wx, Math.max(distY(z.x) + 60, 520));
        s.setDepth(11 + wx * 0.0001);
      }
      if (s.sh) {                                                                    // 寫實龍捲風（著色器）：位置跟著容器，移動方向決定前傾
        const lean = Math.max(-1, Math.min(1, (s.x - (s.px ?? s.x)) * 0.05)); s.px = s.x;
        s.lean = (s.lean || 0) * 0.9 + lean * 0.1;
        updateTornado(s.sh, s.x, s.y + 48, s.depth, t, s.lean, Math.min(1, fade + 0.15) * Math.min(1, (z.dur - (z.until - t)) / 0.5 + 0.05));
        return;
      }
      if (s.roam) {                                                                  // 龍捲風的旋轉：每條風絲沿橢圓繞柱子；角速度隨高度變慢（下面轉得快）、前後深度決定大小與亮度
        const H = s.tallH, u = H / 480, vis = Math.min(1, fade + 0.15), lean = Math.max(-1, Math.min(1, (s.x - (s.px ?? s.x)) * 0.05)); s.px = s.x;
        s.core.setScale(1.1 * u, H / 110).setAlpha(0.5 * vis);
        for (const st of s.streaks) {
          const hh = st.hh, R = (10 + 120 * Math.pow(hh, 1.2)) * u, w = 8.5 - 5.2 * hh;                   // w：角速度（弧度／秒）
          const a = st.a0 + t * w, cs = Math.cos(a), sn = Math.sin(a), depth = (sn + 1) / 2;               // depth 0 在後面、1 在前面
          const bend = Math.sin(t * 2.2 + hh * 5 + st.wob * 0.2) * 14 * hh * u + lean * 60 * hh * u;      // 柱子像蛇一樣晃、移動時往前傾
          const stretch = 0.45 + 1.05 * Math.abs(sn);                                                    // 在正面與背面橫掃時最長，轉到兩側（朝向或遠離鏡頭）縮短
          st.sp.setPosition(cs * R + bend, -hh * H + sn * R * 0.2)
            .setScale((0.55 + 0.45 * depth) * (0.55 + 0.9 * (1 - hh * 0.5)) * stretch * 1.25 * u + 0.05, (0.55 + 0.45 * depth) * 0.2 * u + 0.04)
            .setRotation(-cs * 0.35 * Math.sign(sn || 1)).setAlpha(vis * (0.2 + 0.8 * depth) * (0.7 + 0.3 * (1 - hh)));
        }
        s.debris.forEach((d, i) => {                                                                     // 大碎屑：軌道更大、轉得慢，一邊轉一邊被捲上去
          const hh = (t * 0.45 + i * 0.0714) % 1, R = (30 + 150 * Math.pow(hh, 1.1)) * u, a = t * (4.4 - 2.6 * hh) + i * 1.9, sn = Math.sin(a), depth = (sn + 1) / 2;
          d.setPosition(Math.cos(a) * R + Math.sin(t * 2.2 + hh * 5) * 14 * hh * u, -hh * H + sn * R * 0.2).setScale((0.05 + (i % 3) * 0.025) * (0.6 + 0.8 * depth) * u + 0.02).setAlpha(vis * (0.25 + 0.7 * depth) * (1 - hh * 0.6));
        });
        s.ground.setPosition(0, 4).setScale(1.7 * u + 0.4 * Math.sin(t * 10) * 0.1, 0.4 * u).setAlpha(0.5 * vis);
        return;
      }
      if (s.seqSk) {                                                                 // 15 格動畫：龍捲風 14 格／秒循環；荊棘 1 秒長出（1~8）、中間搖擺（8~10）、最後 1 秒枯萎（11~15）
        const age = (z.dur || 4) - (z.until - t), left = z.until - t;
        let n;
        if (s.seqSk === 'tornado') n = 1 + (Math.floor(t * 14 + z.x) % 15 + 15) % 15;
        else if (left < 1) n = 11 + Math.min(4, Math.floor((1 - left) * 5));
        else if (age < 1) n = 1 + Math.min(7, Math.floor(age * 8));
        else n = 8 + Math.floor(t * 3) % 3;
        const k = `fxs_${s.seqSk}_${String(n).padStart(2, '0')}`;
        s.list.forEach((im) => { if (im.texture.key !== k) im.setTexture(k); });
        s.setAlpha(Math.min(1, fade + 0.15));
        return;
      }
      s.list.forEach((im, i) => {
        if (s.tornado) im.setRotation(Math.sin(t * 7 + i) * 0.12).setScale(im.base * (1 + 0.05 * Math.sin(t * 11 + i)));
        else im.setScale(im.base * (1 + 0.04 * Math.sin(t * 4 + i)), im.baseY * (1 + 0.04 * Math.sin(t * 4 + i)));
      });
      s.setAlpha(0.9 * fade);
    });
    this._syncSet(g.summons, this.sumSprites,
      (u) => fitArt(this.add.image(laneX(g.summons.indexOf(u)), distY(u.x), 'beast').setOrigin(0.5, 1).setDepth(10).setTint(EL_COLOR[u.el]), 'beast'),
      (u, s) => {                                     // 召喚獸：待機輕輕起伏，出手那一刻換攻擊圖、往前撲一下
        const t = this.time.now, hit = t - (this.beastHit.get(u.x) || -1e4), atk = hit < 220;
        const key = atk ? 'beast_attack' : 'beast';
        if (this.textures.exists(key) && s.texture.key !== key) s.setTexture(key);
        const b = s.base || 1, k = atk ? 1 + 0.22 * Math.sin(hit / 220 * Math.PI) : 1;
        s.setScale(b * (1 + 0.04 * Math.sin(t / 160 + u.x)) * k, b * (1 + 0.05 * Math.cos(t / 130 + u.x)) * (atk ? 2 - k : 1));
      });
  }

  // 地面效果（美術 v2）：三條路各放一張；風是站著的龍捲風，其他是貼地的效果
  _zoneArt(z) {
    const y = distY(z.x), ry = Math.max(30, z.r * PX_PER);
    const tier = z.src && this.g.skills[z.src] ? tierOf(this.g.skills[z.src]) : 1;
    const sk = { tornado: 'tornado', thorn: 'thorn' }[z.src], seqOn = !!sk && this.textures.exists(`fxs_${sk}_15`);      // 15 格動畫：龍捲風循環、荊棘長出→搖擺→枯萎
    const evo = { tornado: 'fx_tornado_big', thorn: 'fx_vine_big' }[z.src];
    const key = seqOn ? `fxs_${sk}_01` : tier === 3 && evo && this.textures.exists(evo) ? evo : `fx_zone_${z.el}`;
    if (this.zoneSprites.size >= 8) return this.add.container(0, 0);   // 防卡頓：同時最多畫 8 個地面效果，其餘不畫（規則照算）
    if (!this.textures.exists(key)) return this.add.image(W / 2, y, 'disc').setDepth(5).setTint(EL_COLOR[z.el]).setAlpha(0.28).setScale(340 / 126, Math.max(0.1, z.r * PX_PER / 126));
    const c = this.add.container(0, 0).setDepth(z.el === 'wind' ? 12 : 5);
    c.art = true; c.tornado = seqOn || z.el === 'wind' || key === 'fx_vine_big'; c.seqSk = seqOn ? sk : null;      // 站著的（龍捲風、進化巨藤）
    const tall = [150, 185, 240][tier - 1] * (seqOn ? (sk === 'tornado' ? 3.1 : 1.7) : 1), flatK = [1, 1.2, 1.2][tier - 1];
    const roam = seqOn && sk === 'tornado';                                   // 龍捲風：只畫一隻大的，隨核心裡的位置在整片場地遊走（不再是固定三隻）
    c.roam = roam; c.phase = Math.random() * 6.28;
    if (roam) c.setPosition(W / 2, y);
    if (roam && canShader(this)) {                                             // WebGL：寫實著色器版（tornado.js）；容器只負責位置，容器拆掉時把著色器收回池子
      c.sh = makeTornado(this, Math.min(tall, 560) * 1.15, tier);
      c.once('destroy', () => releaseTornado(this, c.sh));
      return c;
    }
    if (roam) {                                                                // 真的在「轉」：程式畫的漏斗。30 層由下往上變寬，每層 3 條風絲沿橢圓繞圈（半徑越小轉越快；前半圈放大變亮、後半圈縮小變暗）＋環繞碎屑＋地面塵圈
      const COL = [0xfff8e8, 0x6a5238, 0x8fa6b8, 0x3f3226];                                  // 白、深褐、灰藍、近黑：在草地上要有對比才看得出旋轉
      c.core = this.add.image(0, 0, 'glow').setTint(0x4a3a2a).setOrigin(0.5, 1).setAlpha(0.45); c.add(c.core);      // 漏斗深色底，讓白色風絲看得出來
      c.ground = this.add.image(0, 0, 'glow').setTint(0xb08a5a).setAlpha(0.55); c.add(c.ground);
      c.rows = 30; c.streaks = [];
      for (let r = 0; r < c.rows; r++) for (let k = 0; k < 3; k++) {
        const sp = this.add.image(0, 0, 'glow').setTint(COL[(r + k * 2) % 4]); c.add(sp);
        c.streaks.push({ sp, hh: r / (c.rows - 1), a0: (k / 3) * 6.283 + r * 0.7, wob: Math.random() * 6.28 });
      }
      c.debris = Array.from({ length: 14 }, (_, i) => { const d = this.add.image(0, 0, 'glow').setTint([0xcdb48a, 0x8fbf6a, 0xf2ead8, 0xa98a5c][i % 4]); c.add(d); return d; });
      c.tallH = Math.min(tall, 560); return c;
    }
    for (const x of LANES) {
      const im = this.add.image(roam ? 0 : x, roam ? 0 : (c.tornado ? Math.max(y + 30, 300) : y) + (seqOn ? tall * 0.08 : 0), key).setOrigin(0.5, c.tornado ? 1 : 0.5);   // 站著的效果底部不低於 300，不然頭會衝進頂部資訊列
      if (c.tornado) { im.base = tall / im.frame.height; im.setScale(im.base); }
      else { im.base = 200 * flatK / im.frame.width; im.baseY = Math.min(1.4, (ry * 1.6) / im.frame.height); im.setScale(im.base, im.baseY); }
      c.add(im);
    }
    return c;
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
