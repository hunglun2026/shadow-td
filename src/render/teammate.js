// 隊友的畫面（魔法師、召喚師）。只負責畫：站位、待機輪播（呼吸、眨眼）、出手動畫、受傷、歡呼。
// 規則在 core/team.js；這裡只讀 g.team 與事件（orb、summon_call）。弓箭手在 scene.js 的 _syncHero，不放這裡。
import { HERO_POS } from './layout.js?v=7a2d4c06';

const FONT = '"Noto Sans TC", sans-serif';

// 每個隊友：站位 x、圖片前綴、顯示高（畫布高，與 build_art.py 的 TEAM_H 對應）、待機輪播（[格, 停留毫秒]）
export const MATES = {
  mage: {
    x: 160, prefix: 'mage', h: 110, name: '魔法師',
    idle: [['stand', 1100], ['idle2', 900], ['stand', 700], ['blink', 120], ['stand', 1300], ['idle2', 1000], ['blink', 120]],
    cast: [['cast1', 90], ['cast2', 160], ['cast3', 220]],        // 出手三拍：舉杖、法球射出、收勢
  },
  summoner: {
    x: 560, prefix: 'summoner', h: 104, name: '召喚師',
    idle: [['stand', 1200], ['idle2', 1000], ['stand', 800], ['blink', 120], ['stand', 1200], ['idle2', 900], ['blink', 120]],
    cast: [['cast1', 160], ['cast2', 260], ['cast3', 260]],
  },
};
const FEET = HERO_POS.y + 56;                                       // 腳底：與弓箭手同一條線

export class TeamMates {
  constructor(scene, game) {
    this.scene = scene; this.g = game;
    this.list = [];
    for (const id of game.team) {
      const m = MATES[id];
      if (!m || !scene.textures.exists(`${m.prefix}_stand`)) continue;      // 圖還沒載入就不畫（舊版相容）
      const img = scene.add.image(m.x, FEET + (this.shift ?? 0), `${m.prefix}_stand`).setOrigin(0.5, 1).setDepth(10.05);
      img.setScale(m.h / img.frame.height);
      this.list.push({ id, m, img, castAt: -1e9, hurtAt: -1e9, cheerAt: -1e9, key: 'stand', base: m.h / img.frame.height });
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
    // 待機輪播：總長一圈後從頭，兩個隊友用 id 長度錯開，不會同時眨眼
    const total = t.m.idle.reduce((a, [, d]) => a + d, 0);
    let x = (now + t.id.length * 777) % total;
    for (const [k, d] of t.m.idle) { if (x < d) return ex(k) ? k : 'stand'; x -= d; }
    return 'stand';
  }

  sync(now, shiftY = 0) {
    const win = this.g.over && this.g.won;
    for (const t of this.list) {
      const k = this._frame(t, now, win);
      if (k !== t.key) { t.key = k; t.img.setTexture(`${t.m.prefix}_${k}`); t.base = t.m.h / t.img.frame.height; }
      const breath = Math.sin(now / 560 + t.id.length) * 0.014;
      const castK = Math.max(0, 1 - (now - t.castAt) / 220);                 // 出手瞬間往前一頓
      const hop = (win || now - t.cheerAt < 1000) ? Math.abs(Math.sin(now / 140)) * 12 : 0;
      t.img.setScale(t.base * (1 + 0.04 * castK), t.base * (1 + breath - 0.05 * castK))
        .setPosition(t.m.x + Math.sin(now / 700 + t.id.length) * 1.5, FEET + shiftY - hop);
    }
  }
}
