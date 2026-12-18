// 隊友的畫面（魔法師、召喚師）。只負責畫：站位、待機輪播（呼吸、眨眼）、出手動畫、受傷、歡呼。
// 規則在 core/team.js；這裡只讀 g.team 與事件（orb、summon_call）。弓箭手在 scene.js 的 _syncHero，不放這裡。
import { HERO_POS } from './layout.js?v=d7003aa8';
import { TEAM_CFG } from '../core/team.js?v=d7003aa8';

const FONT = '"Noto Sans TC", sans-serif';

// 每個隊友：站位 x、圖片前綴、顯示高（畫布高，與 build_art.py 的 TEAM_H 對應）、待機輪播（[格, 停留毫秒]）
export const MATES = {
  mage: {
    x: 160, prefix: 'mage', h: 140, name: '魔法師', color: '#c9a8ff', bar: 0xa06bff,
    idle: [['stand', 1100], ['idle2', 900], ['stand', 700], ['blink', 120], ['stand', 1300], ['idle2', 1000], ['blink', 120]],
    cast: [['cast1', 90], ['cast2', 160], ['cast3', 220]],        // 出手三拍：舉杖、法球射出、收勢
  },
  summoner: {
    x: 560, prefix: 'summoner', h: 132, name: '召喚師', color: '#a8e6a0', bar: 0x4fb534,
    idle: [['stand', 1200], ['idle2', 1000], ['stand', 800], ['blink', 120], ['stand', 1200], ['idle2', 900], ['blink', 120]],
    cast: [['cast1', 160], ['cast2', 260], ['cast3', 260]],
  },
};
const feetY = (scene) => scene.heroFeet ?? HERO_POS.y + 56;          // 腳底：直接用弓箭手的腳底線（娛樂模式戰場下移，不能在載入時算死）
// 巡邏範圍：魔法師在左半、召喚師在右半，會朝目標那一側移動；主角跑過來時讓開
const PATROL = { mage: [70, 270], summoner: [450, 650] };
const RUN_SPEED = 210;                                              // 最高時速（像素／秒）；起步與到站都用平滑加減速，不是等速硬停

export class TeamMates {
  constructor(scene, game) {
    this.scene = scene; this.g = game;
    this.list = [];
    this.gfx = scene.add.graphics().setDepth(10.2);                              // 充能條（下一次出手還要多久）
    this.born = scene.time.now;
    for (const id of game.team) {
      const m = MATES[id];
      if (!m || !scene.textures.exists(`${m.prefix}_stand`)) continue;      // 圖還沒載入就不畫（舊版相容）
      const img = scene.add.image(m.x, feetY(scene), `${m.prefix}_stand`).setOrigin(0.5, 1).setDepth(10.05);
      img.setScale(0);
      const label = scene.add.text(m.x, feetY(scene) - m.h - 8, m.name, { fontFamily: FONT, fontSize: '17px', fontStyle: '900', color: m.color, stroke: '#2b2622', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(10.3);
      if (id !== 'archer') scene.time.delayedCall(500, () => { if (scene.fx) { scene.fx.glow(m.x, feetY(scene) - m.h / 2, 220, m.bar, 0.6, 0.9, 25); scene.fx.text(m.x, feetY(scene) - m.h - 40, `${m.name}加入戰鬥！`, m.color, 24); } });
      this.list.push({ label, born: scene.time.now + 150 * this.list.length,  id, m, img, x: m.x, goal: m.x, goalAt: -1e9, dir: 0, vx: 0, face: 1, castAt: -1e9, hurtAt: -1e9, cheerAt: -1e9, key: 'stand', base: m.h / img.frame.height });
    }
  }

  // 事件：魔法師射法球、召喚師召喚、全隊受傷與歡呼
  onEvent(ev, now) {
    for (const t of this.list) {
      if (ev.type === 'orb' && t.id === 'mage') t.castAt = now;
      else if (ev.type === 'summon_call' && ev.team && t.id === 'summoner') t.castAt = now;
      else if (ev.type === 'hurt') t.hurtAt = now;
      else if (ev.type === 'cheer') t.cheerAt = now;
    }
  }

  // 目標在螢幕 x：隊友朝那一側靠過去（走三分之二的距離），停火 2.5 秒回原位
  aim(id, tx, now) {
    const t = this.list.find((r) => r.id === id);
    if (!t) return;
    const [lo, hi] = PATROL[id];
    const g = Math.max(lo, Math.min(hi, t.m.x + (tx - t.m.x) * 0.45));
    t.goal += (g - t.goal) * 0.5; t.goalAt = now;                       // 目標位置慢慢靠過去，不會因為怪換邊就整個人折返
  }
  // 法杖頂端（法球出手點）與目前站位
  muzzle(id) { const t = this.list.find((r) => r.id === id); return { x: (t ? t.x : MATES[id].x) + 22, y: feetY(this.scene) - MATES[id].h * 0.92 }; }

  hurt(at) { for (const t of this.list) if (at > t.hurtAt) t.hurtAt = at; }     // 主角受傷時全隊跟著縮一下
  cheer(at) { for (const t of this.list) if (at > t.cheerAt) t.cheerAt = at; }

  // 目前該用哪一格
  _frame(t, now, win) {
    const ex = (k) => this.scene.textures.exists(`${t.m.prefix}_${k}`);
    const since = (a) => now - a;
    if (since(t.hurtAt) < 380 && ex('hurt')) return 'hurt';
    if (win || since(t.cheerAt) < 1000) return ex('cheer') ? 'cheer' : 'stand';
    let ms = since(t.castAt);
    if (ms < 500) {
      let acc = 0;
      for (const [k, d] of t.m.cast) { acc += d; if (ms < acc && ex(k)) return k; }
    }
    if (Math.abs(t.vx) > 60 && ex('run1') && ex('run2')) return Math.floor(now / 110) % 2 ? 'run1' : 'run2';     // 在跑：兩格交替（有圖才換）
    // 待機輪播：總長一圈後從頭，兩個隊友用 id 長度錯開，不會同時眨眼
    const total = t.m.idle.reduce((a, [, d]) => a + d, 0);
    let x = (now + t.id.length * 777) % total;
    for (const [k, d] of t.m.idle) { if (x < d) return ex(k) ? k : 'stand'; x -= d; }
    return 'stand';
  }

  sync(now, dt = 0.016, heroX = HERO_POS.x, paused = false) {
    const win = this.g.over && this.g.won;
    this.gfx.clear();
    for (const t of this.list) {
      let goal = now - t.goalAt < 2500 ? t.goal : t.m.x;
      if (Math.abs(goal - heroX) < 80) goal = heroX + (t.m.x < heroX ? -80 : 80);       // 主角跑到身邊就讓開，不重疊
      // 平滑跑位：想要的速度跟距離成正比（越近越慢，自然煞車），實際速度再慢慢追上想要的（起步有加速）
      const want = paused || win ? 0 : Math.max(-RUN_SPEED, Math.min(RUN_SPEED, (goal - t.x) * 3.2));
      t.vx += (want - t.vx) * Math.min(1, dt * 7);
      if (Math.abs(t.vx) < 4 && Math.abs(goal - t.x) < 3) t.vx = 0;
      t.x += t.vx * dt;
      const moving = Math.abs(t.vx) > 22, sp = Math.min(1, Math.abs(t.vx) / RUN_SPEED);
      t.dir = moving ? Math.sign(t.vx) : 0;
      const k = this._frame(t, now, win);
      if (k !== t.key) { t.key = k; t.img.setTexture(`${t.m.prefix}_${k}`); t.base = t.m.h / t.img.frame.height; }
      t.img.setFlipX(k.startsWith('run') && t.vx < 0);                        // 跑步圖畫的是朝右，往左跑要翻面
      const breath =Math.sin(now / 560 + t.id.length) * 0.014;
      const castK = Math.max(0, 1 - (now - t.castAt) / 220);                 // 出手瞬間往前一頓
      const hop = (win || now - t.cheerAt < 1000) ? Math.abs(Math.sin(now / 140)) * 12 : 0;
      const step = Math.abs(Math.sin(now / 105)) * 8 * sp;                       // 跑的時候一步一彈（越快彈越大），身體隨速度前傾
      const pa = Math.max(0, Math.min(1, (now - t.born) / 520)), pop = pa >= 1 ? 1 : 1 + 2.1 * Math.pow(pa - 1, 3) + 1.1 * Math.pow(pa - 1, 2);     // 入場：從無到有彈出來（回彈）
      const fy = feetY(this.scene) - hop - step, px = t.x + Math.sin(now / 700 + t.id.length) * 1.5;
      t.img.setScale(t.base * (1 + 0.04 * castK) * pop, t.base * (1 + breath - 0.05 * castK) * pop).setRotation(t.vx / RUN_SPEED * 0.12).setPosition(px, fy);
      t.label.setPosition(px, fy - t.m.h * pop - 6).setAlpha(pa);
      // 充能條：魔法師看法球計時、召喚師看召喚計時；快好了會閃亮
      const cfg = TEAM_CFG, left = t.id === 'mage' ? this.g.mageT : this.g.summonT, every = t.id === 'mage' ? cfg.MAGE_EVERY : cfg.SUMMON_EVERY;
      const fill = Math.max(0, Math.min(1, 1 - left / every)), ready = fill > 0.85;
      this.gfx.fillStyle(0x2b2622, 0.55).fillRoundedRect(px - 24, fy + 6, 48, 6, 3);
      this.gfx.fillStyle(ready ? 0xffe36b : t.m.bar, 1).fillRoundedRect(px - 24, fy + 6, 48 * fill, 6, 3);
    }
  }
}
