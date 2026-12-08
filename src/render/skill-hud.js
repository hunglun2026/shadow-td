// 右上角技能列：主角現在學會的技能與等級（像《甘道夫醒醒啦》）。
// 自動技能（龍捲風、落雷、冰柱）顯示技能等級，分支學會一個多一顆 ◆；其他強化顯示疊了幾層。
// 升級或新學會時外框閃一下。只讀 g.buffs，不改規則。
import { EL_COLOR } from '../data/spells.js?v=00e15ab2';
import { BUFFS } from '../data/buffs.js?v=00e15ab2';

const FONT = '"Noto Sans TC", sans-serif';
const X = 712, Y0 = 150, W = 128, H = 28, GAP = 4, MAX = 10;
const CAT_COLOR = { arrow: 0xf4a742, def: 0x6bb8ff, quiz: 0xb58cf0 };         // 非元素類的強化
const colorOf = (cat) => EL_COLOR[cat] ?? CAT_COLOR[cat] ?? 0xffffff;
const FLASH_MS = 900;

export class SkillHud {
  constructor(scene) {
    this.scene = scene;
    this.prev = {};                      // id → 上次看到的等級，用來判斷剛升級
    this.flash = {};                     // id → 閃到什麼時候（毫秒）
    this.texts = [];
    // 字型依字分段下載，Phaser 文字只畫一次：先預載會用到的字，載完把文字清掉讓下一幀重畫，不然會卡在備用字型
    const chars = BUFFS.map((b) => b.name).join('') + 'Lv滿◆0123456789 ';
    try {
      document.fonts.load('900 14px "Noto Sans TC"', chars).then(() => { for (const t of this.texts) t.setText(''); });
    } catch (e) { /* 沒有 document.fonts 就算了 */ }
  }

  _text(i) {
    if (!this.texts[i]) {
      this.texts[i] = this.scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: '14px', fontStyle: '900', color: '#ffffff', stroke: '#3a2a52', strokeThickness: 3 })
        .setOrigin(1, 0.5).setDepth(51);
    }
    return this.texts[i];
  }

  // 要顯示的列：自動技能在前，其他強化依拿到的順序
  rows(g) {
    const owned = BUFFS.filter((b) => g.buffs[b.id] && !(b.skill && !b.learn));
    owned.sort((a, b) => (b.learn ? 1 : 0) - (a.learn ? 1 : 0));
    return owned.map((b) => {
      const branches = b.learn ? BUFFS.filter((x) => x.skill === b.skill && !x.learn && g.buffs[x.id]).length : 0;
      return { id: b.id, cat: b.cat, name: b.name, lv: g.buffs[b.id], max: b.max, branches, skill: !!b.learn };
    });
  }

  sync(g, gfx) {
    const now = this.scene.time.now;
    const rows = this.rows(g).slice(0, MAX);
    rows.forEach((r, i) => {
      const y = Y0 + i * (H + GAP);
      if (this.prev[r.id] !== undefined && r.lv > this.prev[r.id]) this.flash[r.id] = now + FLASH_MS;
      if (this.prev[r.id] === undefined && g.t > 1) this.flash[r.id] = now + FLASH_MS;      // 新學會
      this.prev[r.id] = r.lv;
      const flashing = (this.flash[r.id] || 0) > now && Math.floor(now / 150) % 2 === 0;
      gfx.fillStyle(0x3a2a52, 0.72).fillRoundedRect(X - W, y, W, H, 8);
      gfx.fillStyle(colorOf(r.cat), 1).fillRoundedRect(X - W, y, 6, H, { tl: 8, bl: 8, tr: 0, br: 0 });
      gfx.lineStyle(flashing ? 3 : 1.5, flashing ? 0xffffff : colorOf(r.cat), flashing ? 1 : 0.8).strokeRoundedRect(X - W, y, W, H, 8);
      const lvTxt = r.lv >= r.max && r.max > 1 ? '滿' : `Lv${r.lv}`;
      this._text(i).setPosition(X - 8, y + H / 2).setText(`${r.name} ${lvTxt}${r.branches ? ' ' + '◆'.repeat(r.branches) : ''}`).setVisible(true);
    });
    for (let i = rows.length; i < this.texts.length; i++) this.texts[i].setVisible(false);
  }
}
