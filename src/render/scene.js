// 戰場畫面：每幀推進核心、把核心的資料畫出來。這裡不放任何遊戲規則。
// 打擊感（研究整理）：怪被打閃白、暴擊與反應時短暫停頓（hit stop）、震動、傷害數字、音效。
import { EN } from '../i18n/index.js?v=45f1218d';
import { FORMS } from '../core/field.js?v=45f1218d';
import { CFG } from '../core/config.js?v=45f1218d';
import { W, HERO_POS, PX_PER, distY, P as P0, setLayout, setScreen, TOP, GROUND_Y, WALL_Y, setWall, BG_DY, LX } from './layout.js?v=45f1218d';
import { step } from '../core/game.js?v=45f1218d';
import { EL_COLOR, EL_NAME } from '../data/spells.js?v=45f1218d';
import { buildTextures } from './textures.js?v=45f1218d';
import { THEMES } from '../data/stages.js?v=45f1218d';
import { battleArt, needOf } from './needs.js?v=45f1218d';
import { Fx, arrowSec, orbSec, BIG_ARROW_SEC, FALL_SEC, CAST_FLY_SEC } from './fx.js?v=45f1218d';
import { HandUI } from './hand-ui.js?v=45f1218d';
import { CharmUI, charmEvent, CHARM_LAG } from './charm-ui.js?v=45f1218d';
import { CHARMS } from '../core/charms.js?v=45f1218d';
import { Hud } from './hud.js?v=45f1218d';
import { sfx, music } from './audio.js?v=45f1218d';
import { shakeOn } from './prefs.js?v=45f1218d';
import { ART_V } from '../../assets/art/list.js?v=45f1218d';
import { tierOf } from '../data/arts.js?v=45f1218d';
import { HERO_OF } from '../data/heroes.js?v=45f1218d';
import { PTS_PER_LV } from '../data/progression.js?v=45f1218d';
import { HeroView } from './heroview.js?v=45f1218d';
import { ZoneView, SUCKED } from './zones.js?v=45f1218d';
import { SPREAD } from './spread.js?v=45f1218d';
import { BeastView } from './beastview.js?v=45f1218d';
import { artEvent, rainMs } from './artfx.js?v=45f1218d';
import { chainEvent } from './chainfx.js?v=45f1218d';
import { BossFx, big, bossEvent } from './bossfx.js?v=45f1218d';
import { FoeView } from './foeview.js?v=45f1218d';
import { rockImpact } from './rockfx.js?v=45f1218d';
import { poof, rays, inkBoom, castSpread, throwCharm, healLeaves } from './inkfx.js?v=45f1218d';
import { Ambience } from './ambience.js?v=45f1218d';
import { ActView } from './actview.js?v=45f1218d';
import { Drive } from './drive.js?v=45f1218d';
import { makeBtn } from './skin.js?v=45f1218d';
import { ribbon, PauseBox } from './panels.js?v=45f1218d';

const REACT_COLOR = { 融化: '#ff9a6b', 蒸發: '#cfeaff', 碎冰: '#9fd8ff', 感電: '#e08bff', 毒爆: '#9be86b', 擴散: '#ffd27a' };
// 被龍捲風捲起的怪，畫面位置會離開原本站位（zones.js 算）；箭、命中、擊殺特效都用 P 取位置，所以這裡優先回傳捲起後的位置
const P = (x, id) => { const s = SUCKED.get(id); if (s) return s; const q = P0(x, id), o = SPREAD.get(id); return o ? { ...q, x: q.x + o.x, y: q.y + o.y } : q; };

// 慢速試玩（網址 ?debug=1&slow=0.3）：給反應慢的 AI 試玩員用，遊戲整個放慢；帶 debug 不會送排行榜
const SLOW = /[?&]debug/.test(location.search) ? Math.min(1, Math.max(0.1, +(/[?&]slow=([\d.]+)/.exec(location.search) || [0, 1])[1] || 1)) : 1;

// 傷害數字上萬就縮短成「4.1萬」：五六位數滿天飛，看不出重點
const short = (v) => (v >= 10000 ? (EN ? `${Math.round(v / 1000)}K` : `${(v / 10000).toFixed(v >= 1e5 ? 0 : 1)}萬`) : String(Math.round(v)));

export class BattleScene extends Phaser.Scene {
  constructor() { super('battle'); }

  init(data) { this.g = data.game; this.onOver = data.onOver; this.onPick = data.onPick; this.onWave = data.onWave; this.onLoot = data.onLoot; this.onReady = data.onReady; this.onProgress = data.onProgress; this.onLeave = data.onLeave; this.picking = false; this.paused = false; this.held = null; this.slowTill = 0; }

  // 正式美術（手繪墨線風，筆記/美術風格-v2.md）：有的才載入，沒有的由 textures.js 畫佔位圖
  preload() {
    this.load.on('progress', (v) => { if (this.onProgress) this.onProgress(v); });   // 開局載入進度條
    for (const k of battleArt(needOf(this.g))) if (!this.textures.exists(k)) this.load.image(k, `assets/art/${k}.webp?v=${ART_V}`);      // 平常首頁就載好了（engine.js），這裡只補換主角後少的
  }

  create() {
    setLayout(this.g.cfg.FUN && !this.g.cfg.STUDY);                            // 要在畫背景之前
    this._bossDim = this._dim = null; this.falling = 0;     // 上一局的物件已被銷毀
    this._tornPool = [];                                  // 龍捲風著色器池：重開一局時舊物件已被銷毀，池子要清空
    buildTextures(this);
    const theme = this.g.look ? this.g.look.theme : ((this.g.stage || 1) - 1) % THEMES.length, bgKey = `bg_${theme}`;
    setWall(theme);
    this.add.image(0, BG_DY, bgKey).setOrigin(0).setDepth(0);
    this._fillScreen(bgKey);
    if (this.g.look) this.add.rectangle(360, 640, 780, 2400, this.g.look.tint, this.g.look.a).setDepth(5);     // 每日挑戰的場地色調：只蓋背景（角色、怪、手牌都在它上面）
    this.hero = new HeroView(this, this.g);              // 主角（heroview.js）：三位共用，一局只有一位
    this.air = new Ambience(this, this.g);                   // 影子、雲影、飄浮物、四周壓暗（ambience.js）
    this.fx = new Fx(this);
    this.hand = new (this.g.charms ? CharmUI : HandUI)(this, this.g, this.fx);
    this.hud = new Hud(this, this.g);
    this.bossFx = new BossFx(this, this.g);               // Boss 蓄力警告牌（bossfx.js）
    this.zv = new ZoneView(this, this.g);                 // 地面效果、龍捲風、召喚獸、吸怪（zones.js）
    this.bv = new BeastView(this, this.g);                // 召喚師的靈獸（beastview.js）
    this.foes = new FoeView(this, this.g);               // 怪物（foeview.js）
    LX.clear(); this.act = this.g.f ? new ActView(this, this.g) : null; this.drive = this.g.f ? new Drive(this, this.g) : null;      // 親手守牆：畫面與操作
    this.acc = 0;
    this.hitstop = 0;                                     // 剩下幾秒的畫面停頓
    this.overSent = false;
    this.speed = 1;                                       // 快轉：1 或 2 倍
    let autoOn = false;                                   // 自動出牌（記住上次的選擇）：娛樂模式隨時能開，答題模式要快轉才出現
    try { autoOn = localStorage.getItem('shadow-td-auto2') === '1'; } catch (e) { /* 瀏覽器不給存就用預設 */ }
    this.speedBtn = makeBtn(this, { x: 640, y: 138, w: 134, h: 42, size: 19, text: '快轉 x1', onDown: () => { this.speed = this.speed === 3 ? 1 : this.speed + 1; this.g.speed = this.speed; syncAuto(); } });
    this.autoBtn = makeBtn(this, { x: 640, y: 192, w: 134, h: 42, size: 19, onDown: () => { autoOn = !autoOn; try { localStorage.setItem('shadow-td-auto2', autoOn ? '1' : '0'); } catch (e) { /* 存不了就算了 */ } syncAuto(); } });
    const syncAuto = () => {
      const showAuto = !this.g.charms && (this.speed > 1 || this.g.cfg.FUN);      // 簡單模式沒有自動出牌：符咒一定要自己點
      this.g.autoCast = autoOn && showAuto;
      this.speedBtn.label(`快轉 x${this.speed}`).color(this.speed > 1 ? 'red' : 'paper');
      this.autoBtn.show(showAuto).label(`自動 ${autoOn ? '開' : '關'}`).color(autoOn ? 'green' : 'paper');
    };
    syncAuto();
    this.pauseBox = new PauseBox(this, { onPause: (on) => { this.paused = on; }, onQuit: () => { if (this.g.over || this.overSent) return; this.overSent = true; this.onLeave(); } });
  }

  askPause() { if (!this.g.over) this.pauseBox.show(true); }      // 上方暫停鈕（hud.js）；離開本局也在這個視窗裡

  update(_, deltaMs) {
    const g = this.g, dt = Math.min(0.1, deltaMs / 1000);
    if (this.onReady) { const f = this.onReady; this.onReady = null; requestAnimationFrame(() => requestAnimationFrame(f)); }   // 第一幀畫出來後再通知
    if (this.hitstop > 0) this.hitstop -= dt;             // 停頓：規則暫停，畫面與特效照常
    else if (!this.paused) this.acc += dt * this.speed * SLOW * (g.slowmo || 1) * (this.time.now < (this.slowTill || 0) ? 0.3 : 1);      // slowTill：打斷 Boss 那一刻的慢動作；slowmo：新手帶路等他動手時放慢（ui/coach.js）
    while (this.acc >= CFG.STEP && !g.over && !g.pick) {
      for (const e of g.enemies) e.px = e.x;              // 記下這一步之前的位置，畫面在「上一步→這一步」之間補間
      step(g, CFG.STEP); this.acc -= CFG.STEP;
    }
    // 補間比例：規則固定每 1/60 秒一步，螢幕幀率不一定整除（60Hz 時間間隔不均、90／120Hz），不補間怪會一頓一頓
    this.alpha = g.over || g.pick ? 1 : Math.min(1, this.acc / CFG.STEP);
    if (this.act) { this.drive.sync(); for (const e of g.enemies) LX.set(e.id, e.lx); }
    if (g.pick) this.acc = 0;                             // 三選一時遊戲暫停，時間不累積
    else if (!g.over && g.arts && g.arts.due > 0) step(g, 0);   // 有待選的神通：開啟選擇
    if (g.pick && !this.picking) { this.picking = true; this.onPick(g, () => { this.picking = false; this.pickEnd = this.time.now; const held = this.held; this.held = null; if (held) for (const id of held) this.hand.press(CHARMS.findIndex((c) => c.id === id)); }, (x, y) => { const id = this.hand.slotAt ? this.hand.slotAt(x, y) : null; if (!id || !g.charms || g.charms.cd[id] > 0) return ''; (this.held ||= new Set()).add(id); return CHARMS.find((c) => c.id === id).name; }); }
    this._events(); this._flushDmg(this.time.now);
    this.air.begin();
    this.hero.sync(this.time.now, Math.min(0.05, dt), this.paused); this.heroX = this.hero.x;
    this.foes.sync(); if (this.act) this.act.sync(this.time.now, this.heroX);
    this.zv.sync();
    this.bv.sync(this.time.now, Math.min(0.05, this.game.loop.delta / 1000));
    this.fx.update(dt);
    if ((this.fpsT = (this.fpsT || 0) + dt) > 1) {         // 每秒看一次幀數：掉到 45 以下就把特效上限降下來，回升再放寬
      this.fpsT = 0;
      this.fx.cap = this.game.loop.actualFps < 45 ? 80 : 150;
    }
    this.air.shade(this.hero.x, this.hero.feet - 2, 92);
    this.air.end(this.time.now, this.scale.height);
    this.hand.sync();
    this.speedBtn.sit(TOP + 138); this.autoBtn.sit(TOP + 192);
    this.hud.sync(); this.bossFx.sync();
    if (g.over && !this.overSent && !(this.falling > 0)) { this.overSent = true; this.onOver(g); }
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
    this.fadeT = this.add.image(0, BG_DY, `${bgKey}_top_fade`).setOrigin(0).setDepth(0.5);
    this.fadeB = this.add.image(0, 1280 - 90, `${bgKey}_bot_fade`).setOrigin(0).setDepth(0.5);
    const apply = () => {
      const dy = Math.max(0, (this.scale.height - 1280) / 2);
      this.cameras.main.setScroll(0, -dy);
      const css = getComputedStyle(document.documentElement), k = 720 / (this.game.canvas.clientWidth || 720), inset = (n) => (parseFloat(css.getPropertyValue(n)) || 0) * k;
      setScreen(dy, inset('--sat'), inset('--sab'));                                    // 上方資訊欄與手牌依螢幕多出來的高度往外靠，避開瀏海
      const up = dy + BG_DY;                                                            // 背景往上移的那一段本來就有天空，剩下的才要補
      this.bandT.setVisible(up > 0).setPosition(0, -dy - 2).setScale(1, (Math.max(0, up) + 4) / 2);
      this.bandB.setVisible(dy > 0).setPosition(0, 1280 - 2).setScale(1, (dy + 4) / 2);
      this.fadeT.setVisible(up > 0); this.fadeB.setVisible(dy > 0);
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
    const tier = { ...(this.g.charms ? {} : { 5: ['連殺 x5', 28] }), 10: ['連殺 x10！', 34], 20: ['橫掃千軍 x20！！', 40], 40: ['無雙 x40！！！', 46] }[n];
    if (!tier) return;
    if (t < (this.bigTill || 0) || this._rib) return;         // 波次橫幅還在也不疊； 「打斷！」這種大字還在，就不疊連殺
    this.fx.text(360, 300, tier[0], n >= 20 ? '#ff7a3a' : '#ffd23f', tier[1]);
    this._shake(140 + n * 4, 0.003 + n * 0.0001);
    sfx.merge();
  }

  // 小怪一大群時，同一塊區域 0.25 秒內的傷害加總成一個數字，不要每隻都跳（字蓋住怪，看不懂誰被打）
  _sumDmg(ev, q, t) {
    const k = Math.floor(q.x / 180), m = this.sums || (this.sums = new Map()), r = m.get(k) || { v: 0, at: t, n: 0, x: 0, y: 1e9 };
    if (ev.shell) return;                                    // 有殼的怪打不太動，不跳數字（跳了反而像打得很痛）
    r.v += ev.v; r.n++; r.x += q.x; r.y = Math.min(r.y, q.y); m.set(k, r);
  }
  _flushDmg(t) {
    const b = this.bites; if (b && t - b.at >= 350) { this.bites = null; if (!this.foes.moves.busy()) this.fx.text(b.x / b.n, WALL_Y - 6, `-${Math.max(1, Math.round(b.v))}`, '#ff6a52', 32); }      // 好幾隻一起咬牆：合成一個數字，不要疊成一整條 -1
    for (const [k, r] of this.sums || []) if (t - r.at >= 250) { this.sums.delete(k); if (t >= (this.bigTill || 0) && !this.foes.moves.busy()) this.fx.text(r.x / r.n, r.y - 60, short(r.v), '#ffffff', r.v >= 300 ? 30 : 26, true); }
  }

  _events() {
    const g = this.g, fx = this.fx, now = this.time.now;
    const reacts = {};                                    // 同一幀同名的反應合併顯示，不要字疊字
    const once = {};                                      // 同一幀同一技能只畫一個大特效（進化後不雜亂、也不卡）
    if (this.act) for (const e of g.enemies) LX.set(e.id, e.lx);
    const hp = { x: this.heroX ?? HERO_POS.x, y: HERO_POS.y - 30 };      // 主角會沿城牆跑位，箭與特效從他當下的位置出
    // 彈體慢慢飛，傷害字、受擊閃光、死亡就要等它到才出：先算每個目標「這一幀的箭／法球要飛多久」，dmg、kill 事件照順序領
    const lagQ = new Map(), lagOf = new Map();
    let frameLag = 0, vol = 0;
    const addLag = (id, ms) => { const q = lagQ.get(id); if (q) q.push(ms); else lagQ.set(id, [ms]); };
    for (const ev of g.events) {
      if (ev.type === 'arrow' && !ev.big) {
        const from = ev.fromId !== undefined ? P(ev.from, ev.fromId) : hp, b = P(ev.tx, ev.tid);
        addLag(ev.tid, arrowSec(Math.hypot(b.x - from.x, b.y - 24 - from.y)) * 1000 + (ev.fromId === undefined ? vol++ * 60 : 0));
      } else if (ev.type === 'rain') addLag(ev.id, rainMs(ev.i));
      else if (ev.type === 'arrow') addLag(ev.tid, BIG_ARROW_SEC * 1000);
      else if (ev.type === 'pierce') { const b = P(ev.tx, ev.tid); addLag(ev.tid, arrowSec(Math.hypot(b.x - hp.x, b.y - 24 - hp.y)) * 1000); }
      else if (ev.type === 'orb') { const b = P(ev.tx, ev.tid), f = this.hero.muzzle(); addLag(ev.tid, orbSec(Math.hypot(b.x - f.x, b.y - 24 - f.y)) * 1000); }
      else if (ev.type === 'cast' && (ev.skill === 'meteor' || ev.skill === 'ice' || ev.skill === 'rock')) frameLag = FALL_SEC * 1000;
      else if (ev.type === 'charm') frameLag = Math.max(frameLag, CHARM_LAG[ev.id] * 1000);
      else if (ev.type === 'cast' && !ev.arrowBlast && ev.kind !== 'heal') frameLag = Math.max(frameLag, (CAST_FLY_SEC + 0.15) * 1000);   // 主角丟出的符咒要飛過去，傷害字等它到
    }
    if (frameLag) this.lagUntil = now + frameLag;                   // 冰塊、暈眩星星也等法術落地才出現
    const late = (id, f) => {
      const q = lagQ.get(id), ms = q && q.length ? q.shift() : frameLag;
      lagOf.set(id, ms);
      if (ms > 0) { this.foes.holdUntil.set(id, Math.max(this.foes.holdUntil.get(id) || 0, now + ms + 40)); this.time.delayedCall(ms, f); } else f();
    };
    for (const ev of g.events) {
      if (charmEvent(this, ev, P, now) || (this.act && this.act.event(ev, P, now)) || this.bv.event(ev, P, now) || chainEvent(this, ev) || bossEvent(this, ev) || artEvent(this, ev, P, once)) continue;
      switch (ev.type) {
        case 'orb': {                                     // 元素法球：從法杖飛向目標，命中炸出該元素的爆發
          const b = P(ev.tx, ev.tid), from = this.hero.muzzle();
          this.hero.aim(b.x, now); this.hero.shoot(now);
          if (ev.big) {                                                              // 連招接上時的大法球：更大、爆發更大、會震一下
            fx.glow(from.x, from.y, 200, EL_COLOR[ev.el], 0.35, 0.95, 25);
            const dist = Math.hypot(b.x - from.x, b.y - 24 - from.y);
            fx.shot(ev.el, from.x, from.y, b.x, b.y - 24, orbSec(dist), () => { fx.boom(ev.el, b.x, b.y - 24, 300); this._shake(200, 0.005); }, 120);
            sfx.cast(ev.el); sfx.merge();
          } else fx.orb(from.x, from.y, b.x, b.y - 24, ev.el);
          if (!ev.big) sfx.cast(ev.el);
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
        case 'summon_hit': { const q = P(ev.tx, ev.tid); fx.hit(q.x, q.y - 24); break; }
        case 'cast': {                                    // 範圍是橫跨三路的一條帶
          const y = distY(ev.x), ry = Math.max(24, ev.radius * PX_PER);
          if (!ev.arrowBlast) {                                                      // 符咒：主角丟出一張黃符，落地後才從那裡往兩邊長出去
            this._charm(ev, y, ry, hp, (once.cast = (once.cast || 0) + 1));
            sfx.cast(ev.el); this.hero.cast(now, (ev.lv || 1) >= 3);                    // 3 階以上的符咒：雙手大招姿勢
            break;
          }
          if (!this._castArt(ev, y, ry, once)) {                   // 美術 v2：手繪特效；圖還沒載入才用舊的環
            fx.ring(W / 2, y, 340, EL_COLOR[ev.el], ry);
            fx.burst(W / 2 + (Math.random() - 0.5) * 300, y, EL_COLOR[ev.el], 12);
          }
          break;
        }
        case 'dmg': {
          const q = P(ev.x, ev.id);
          late(ev.id, () => {
            const t = this.time.now;
            if (ev.crit || ev.r >= 0.07 || t - (this.foes.hitAt.get(ev.id) ?? -1e9) > 500) this.foes.hitAt.set(ev.id, t); this.foes.flinch(ev.id, ev.r, t);                     // 壓扁回彈從這時開始
            if (ev.crit && !ev.shell) {
              this.foes.flash.set(ev.id, t + 60);                                   // 只有暴擊閃一下白（以前每次扣血整隻變紅，持續傷害時一整排都是暗紅色）
              if (t >= (this.bigTill || 0) && !this.foes.moves.busy()) fx.text(q.x, q.y - 70, `${short(ev.v)}!`, '#ffd23f', 29);
              fx.hit(q.x, q.y - 30);
              this.hitstop = Math.max(this.hitstop, 0.04);
              sfx.crit();
            } else {
              this._sumDmg(ev, q, t);   // 一般傷害字：畫面忙時先省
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
          const go = () => { fx.bolt(a.x, a.y, b.x, b.y - 20, ev.sky ? (tier === 3 && n === 1 ? 2.4 : 1 + 0.3 * tier) : 0.85); if (tier === 3 && n === 1) this._shake(140, 0.004); };
          if (!ev.sk && frameLag) this.time.delayedCall(frameLag, go); else go();            // 符咒叫來的雷：等黃符飛到才劈
          break;
        }
        case 'arrow': {
          const from = ev.fromId !== undefined ? P(ev.from, ev.fromId) : { x: hp.x, y: hp.y }, b = P(ev.tx, ev.tid);
          if (ev.big) fx.bigArrow(from.x, from.y, b.x, b.y - 24, ev.el);              // 破軍大箭：一支大箭穿過去
          else if (ev.fromId === undefined) {                                          // 主角連珠：同一幀的 N 支箭依序錯開 60 毫秒、出手點橫向攤開，才看得出是好幾支
            const n = (this._volley = (this.now0 === now ? (this._volley || 0) + 1 : 1)); this.now0 = now;
            const ox = (n - 1) % 2 ? 14 * Math.ceil((n - 1) / 2) : -14 * Math.ceil((n - 1) / 2);   // 0、+14、-14、+28、-28…
            const d = (n - 1) * 60;
            if (d) this.time.delayedCall(d, () => { if (!this.g.over) fx.arrow(from.x + ox, from.y, b.x, b.y - 24, 1 + 0.12 * (this.g.arts ? this.g.arts.have.atk | 0 : 0)); });
            else fx.arrow(from.x, from.y, b.x, b.y - 24, 1 + 0.12 * (this.g.arts ? this.g.arts.have.atk | 0 : 0));
          } else fx.arrow(from.x, from.y, b.x, b.y - 24);
          if (ev.fromId === undefined) {                                        // 主角射的才有後座力、出弓火花與弓弦聲
            this.hero.aim(b.x, now); this.hero.shoot(now); sfx.shoot(this._volley || 1);
            fx.muzzle(hp.x, hp.y - 20, b.x - hp.x, b.y - hp.y);
          }
          break;
        }
        case 'pierce': { const b = P(ev.tx, ev.tid); fx.arrow(hp.x, hp.y, b.x, b.y - 24); break; }
        case 'kill': {
          const q = P(ev.x, ev.id), ms = lagOf.get(ev.id) || 0;
          const done = () => {
            if (!ev.boss) fx.burst(q.x, q.y - 20, 0xffffff, 5);      /* 煙團等牠翻完落地才冒（foeview.js 的 _drop），先冒會把倒下的動作蓋住 */      // Boss 倒下的演出在 bossfx.js
            if (ev.boss) { this.hitstop = Math.max(this.hitstop, 0.12); this._shake(300, 0.008); sfx.boss(); this.hero.cheer(this.time.now); } else sfx.kill();
            this._streak(q);
          };
          if (ms > 0) { this.foes.holdUntil.set(ev.id, Math.max(this.foes.holdUntil.get(ev.id) || 0, now + ms + 40)); this.time.delayedCall(ms, done); } else done();
          break;
        }
        case 'hero_hit':
          this.hero.hurt(now); if (this.bigHit && ev.from === '') { this.bigHit = null; big(this, `-${Math.max(1, Math.round(ev.v))}`, '#ff3b25', HERO_POS.y - 130, 120, 1000); }      // 魔王大招：扣血是全場最大的字，停一秒
          if (typeof ev.from === 'number') { const b = this.bites ||= { v: 0, x: 0, n: 0, at: this.time.now }; b.v += ev.v; b.x += ev.from; b.n++; } else if (ev.from === 'red') this.fx.text(this.heroX, HERO_POS.y - 60, `-${Math.max(1, Math.round(ev.v))}`, '#ff6a52', 40);      // 血從哪裡掉：牆上哪一段、還是落石
          this._shake(90, 0.002);
          sfx.hurt();
          break;
        case 'heal':
          fx.text(HERO_POS.x, HERO_POS.y - 70, `+${ev.v}`, '#9be8a0', 26);
          sfx.heal();
          break;
        case 'merge': fx.text(360, HERO_POS.y - 35, `合成！${ev.lv} 階`, '#ffe36b', 30); sfx.merge(); break;
        case 'drop': {
          const T = { fire: ['攻擊上升', '#ff9a6b'], wood: ['回血', '#9be8a0'], gear: ['獲得裝備！', '#ffc23a'] }[ev.kind];
          const q = P(ev.x, ev.id);
          if (ev.kind === 'coin') fx.coins(q.x, q.y - 30, Math.min(3, ev.v / 50));
          if (T) { const n = once.drop = (once.drop || 0) + 1; fx.text(q.x, q.y - 90 - (n - 1) * 30, T[0], T[1], 24); }      // 同時掉兩種：上下排開，不要字疊字
          if (this.onLoot && (ev.kind === 'coin' || ev.kind === 'scroll' || ev.kind === 'gear')) this.onLoot(g);   // 帶得走的東西當下暫存
          break;
        }
        // 寶藏鼠（core/enemies.js 的 moveTreasure）：出場大字、被打噴金幣、要逃跑提醒、打倒大爆金幣、逃走提示
        case 'treasure_in': fx.text(360, 250, '寶藏鼠出現了！快打牠！', '#ffd23f', 32); sfx.merge(); break;
        case 'treasure_coin': { const q = P(ev.x, ev.id); fx.coins(q.x, q.y - 30, 3); fx.text(q.x + 30, q.y - 70, `+${ev.v}`, '#ffd23f', 18, true); break; }
        case 'treasure_flee': { const q = P(ev.x, ev.id); fx.text(q.x, q.y - 80, '要逃跑了！', '#ffb35a', 24); break; }
        case 'treasure_kill': {
          const q = P(ev.x, ev.id);
          fx.coins(q.x, q.y - 30, 14); fx.glow(q.x, q.y - 30, 260, 0xffd23f, 0.5, 0.9, 25);
          fx.text(q.x, q.y - 110, `寶藏 +${ev.v} 金幣！`, '#ffd23f', 30);
          this._shake(160, 0.004); sfx.level(); this.hitstop = Math.max(this.hitstop, 0.12);
          if (this.onLoot) this.onLoot(g);
          break;
        }
        case 'treasure_escape': fx.text(360, 250, '寶藏鼠逃走了⋯', '#d8cdb8', 26); break;
        case 'levelup': fx.text(this.heroX ?? 360, HERO_POS.y - 96, `升到 Lv${ev.lv}，點數 +${PTS_PER_LV}`, '#9be8a0', 24); break;
        case 'upgrade': break;                                    // 手牌自己會跳一下並換框，不另外出大字（手牌滿了每次補給都會升，出字會很吵）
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
          fx.text(360, g.charms ? 410 : 300, '怪潮來襲！', '#ff8a8a', 46); this._shake(300, 0.005); sfx.boss(); break;
        }
        case 'frenzy': {                                  // 倒數第二波：狂熱時間，補牌加速 8 秒，把存的牌轟出去
          const r = this.add.rectangle(360, 640, 720, 4000, 0xffd23f, 0.0).setDepth(88);
          this.tweens.add({ targets: r, alpha: { from: 0.22, to: 0 }, duration: 1200, onComplete: () => r.destroy() });
          fx.text(360, 300, g.charms ? '狂熱時間！符咒冷卻加速' : '狂熱時間！補牌加速', '#ffd23f', 44); sfx.level(); this.frenzyShow = now + 8000; break;
        }
        case 'wave': this._banner(ev.n); sfx.wave(); music.play(g.bossWave || (ev.n % 5 === 0 && ev.n >= 10 && !g.cfg.TOWER) ? 'bgm_boss' : 'bgm_battle'); if (this.onWave) this.onWave(g); break;   // 大 Boss 波換 Boss 曲
        case 'sword': {
          const q = P(ev.x, ev.id), n = once.sword = (once.sword || 0) + 1, ox = (n % 2 ? -1 : 1) * 13 * (n >> 1);      // 一把接一把、左右錯開：寫 5 把就看得到 5 把
          this.time.delayedCall((n - 1) * 70, () => { if (!fx.spr('fx_sword', q.x + ox, q.y + 190, { x2: q.x + ox * 0.5, y2: q.y - 30, w: 58, dur: 0.24, a1: 1, ease: 'lin', depth: 26, then: () => fx.hit(q.x + ox * 0.5, q.y - 30) })) fx.burst(q.x, q.y - 20, 0xffe36b, 8); });
          break;
        }
        case 'boom': { const q = P(ev.x, ev.id); fx.boom('fire', q.x, q.y - 20, 190); this._shake(120, 0.004); break; }
        case 'quiz': break;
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
    if (this.bigHit) { this.bigHit = null; big(this, '護盾擋住了！', '#9fe4ff', HERO_POS.y - 130, 64, 1000); }      // 大招砸下來但護盾全吃掉：也要講，不然像沒打到
    g.events.length = 0;
  }

  // 波次開場：紅緞帶從左邊滑進來、停一下、往右滑出（panels.js）
  _banner(n) {
    const lk = this.g.look, C = this.g.cfg, last = n >= C.STAGE_WAVES;
    if (lk && n === 1) { ribbon(this, `每日挑戰：${lk.name}`, lk.desc, false, 1500); return; }
    if (lk) { ribbon(this, `第 ${n} 波`, last ? '大 Boss 出現！' : '', last); return; }
    if (C.TOWER) { ribbon(this, `試煉塔 第 ${n} 層`, this.g.bossWave ? 'Boss！' : '', this.g.bossWave); return; }
    const boss = n % 5 === 0 && n >= 10, mid = n === 7 || n === 13;
    const fm = FORMS[this.g.f?.form];
    const we = this.g.weakEl && CHARMS.find((c) => c.id === this.g.weakEl);
    ribbon(this, `第 ${n} 波`, we ? `頭上有圖案的怪有硬殼，點${we.name}破殼！` : boss ? '大 Boss 出現！' : mid ? '中型 Boss！' : fm ? `${fm.name}：${fm.tip}` : n === 1 && C.SIMPLE ? `${HERO_OF[this.g.who].name}　第 ${this.g.stage} 關` : '', boss, we ? 1700 : fm ? 1000 : 750);
  }

  // 施放的手繪特效：技能各有自己的樣子，符咒依元素在三條路上炸開。回傳 false 代表圖還沒載入
  // 法術依階級分三階（data/arts.js 的 tierOf）：1 一般、2 變大、3 進化換圖；同一幀第二個以後只出小爆炸，不再重畫整套
  _castArt(ev, y, ry, once = {}) {
    const fx = this.fx, lane = () => ev.lx ?? 90 + Math.random() * 540;
    if (!fx.has('toon_fire')) return false;
    y = Math.min(y, WALL_Y - 30);                                                         // 掉落點與爆發不越過城牆
    const size = Math.min(260, Math.max(120, ry * 2.4)), tier = tierOf(ev.lv || 1);
    const first = !once[ev.skill]; once[ev.skill] = true;
    const big = (k) => (tier === 3 && fx.has(k + '_big') ? k + '_big' : k);
    const S = [1, 1.3, 2.2][tier - 1];
    const FALL = { meteor: ['fx_meteor', 'fire', 74, 150, { dx: 140, dy: -420 }, 80], ice: ['fx_icicle', 'ice', 60, size, { dx: 0, dy: -380 }, 0], rock: ['toon_boulder', 'earth', 112, size, { dx: -60, dy: -400 }, 110] }[ev.skill];
    if (FALL) {
      const [key, el, w, bw, from, shake] = FALL, x = lane();
      if (!first) { fx.boom(el, x, y, bw * 0.8, true); return true; }                   // 同一幀的其他顆：只炸開，不再畫掉落物
      const sz = Math.min(520, bw * (tier === 3 ? 2.6 : 1.5 + 0.5 * (tier - 1)) * 1.7) * (ev.skill === 'rock' ? 0.62 : 1);   // 巨岩畫面原本比打擊範圍大一倍多、蓋住半個畫面，縮到跟範圍差不多（2026-12-18）
      fx.fall(big(key), x, y, w * S, () => { if (ev.skill === 'rock' && fx.has('rock_chunk_0')) { rockImpact(fx, x, y, sz); this.hitstop = Math.max(this.hitstop, 0.06 + 0.02 * (tier - 1)); } else { const w = Math.min(330, bw * (tier === 3 ? 1.9 : S)); fx.boom(el, x, y, w); if (ev.skill === 'ice') for (const k of [-1, 1]) inkBoom(fx, 'ice', x + k * w * 0.62, y + 8 * k, w * 0.66, { delay: 0.07, lite: true }); } if (shake || tier === 3) this._shake(shake + 60 * (tier - 1), 0.002 * tier); }, from);
      return true;
    }
    if (ev.skill === 'tornado' || ev.skill === 'thorn') return true;                     // 龍捲風與荊棘自己會長出來（zones.js），不用再蓋一層爆炸
    castSpread(fx, ev.el, 360, Math.max(GROUND_Y, y), ry);
    return true;
  }

  // 主角丟黃符：落點對準範圍內那群怪的中間。落地後的樣子依牌的種類
  _charm(ev, y, ry, hp, nth) {
    const fx = this.fx, g = this.g, el = ev.el;
    if (ev.kind === 'heal') { healLeaves(fx, this.heroX ?? HERO_POS.x, HERO_POS.y - 20); return; }
    const near = g.enemies.filter((e) => Math.abs(e.x - ev.x) <= ev.radius + 30 && (ev.lx === undefined || Math.abs(e.lx - ev.lx) <= ev.lw + 40)).map((e) => ({ d: Math.abs(e.x - ev.x), q: P0(e.x, e.id) })).sort((a, b) => a.d - b.d);
    const one = ev.kind === 'chain' || (el === 'water' && ev.sp === 0), q = near[0] && near[0].q;                // 只打一隻的牌：對準最近那隻
    const cx = one && q ? q.x : ev.lx !== undefined ? ev.lx : near.length ? Math.max(120, Math.min(600, near.reduce((a, b) => a + b.q.x, 0) / near.length)) : 360, ty = Math.max(GROUND_Y, one && q ? q.y : y);
    const land = () => {
      if (ev.kind === 'chain') { fx.bolt(cx + 30, 90, cx, ty - 20, 1.3); return; }
      if (ev.kind === 'strike') { fx.flip('thunder', cx, ty, 190, { dur: 0.5 }); return; }
      if (ev.kind === 'summon') { inkBoom(fx, el, cx, ty, 170); return; }
      if (one) { inkBoom(fx, 'ice', cx, ty, 128); return; }
      if (el === 'wood') { inkBoom(fx, el, cx, ty, 110); return; }                 // 荊棘由地面效果自己長滿整條，不疊兩層
      castSpread(fx, el, cx, ty, ry, { lite: nth > 1, half: ev.lw });
    };
    if (nth <= 2) throwCharm(fx, el, hp.x, hp.y - 30, cx, ty, CAST_FLY_SEC, land); else this.time.delayedCall(CAST_FLY_SEC * 1000, land);      // 同一幀最多丟 2 張，其餘只畫落地（防卡頓）
  }
}
