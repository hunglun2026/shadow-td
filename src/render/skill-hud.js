// 戰場上方天空帶的技能列：主角現在學會的技能與等級（像《甘道夫醒醒啦》）。放在非戰場的區域，不擋怪。
// 自動技能（龍捲風、落雷、冰柱）顯示技能等級，分支學會一個多一顆 ◆；其他強化顯示疊了幾層。
// 升級或新學會時外框閃一下。只讀 g.buffs，不改規則。
import { EL_COLOR } from '../data/spells.js?v=4d6d3ead';
import { BUFFS } from '../data/buffs.js?v=4d6d3ead';

const FONT = '"Noto Sans TC", sans-serif';
const X0 = 108, X1 = 712, Y = 98, H = 28, GAP = 4;          // 橫排範圍：快轉鈕右邊到畫面右緣，天空帶 y 98~126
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
        .setOrigin(0, 0.5).setDepth(51);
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
    const rows = this.rows(g);
    let x = X0, shown = 0, full = false;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (this.prev[r.id] !== undefined && r.lv > this.prev[r.id]) this.flash[r.id] = now + FLASH_MS;
      if (this.prev[r.id] === undefined && g.t > 1) this.flash[r.id] = now + FLASH_MS;      // 新學會
      this.prev[r.id] = r.lv;
      const lvTxt = r.lv >= r.max && r.max > 1 ? '滿' : `Lv${r.lv}`;
      const t = this._text(i).setText(`${r.name} ${lvTxt}${r.branches ? ' ' + '◆'.repeat(r.branches) : ''}`);
      const w = Math.ceil(t.width) + 18;
      if (full || (x + w > X1 - 40 && i < rows.length - 1) || x + w > X1) { full = true; t.setVisible(false); continue; }     // 放不下的收成「+N」（最後留 40px），之後的也都收
      shown++;
      const flashing = (this.flash[r.id] || 0) > now && Math.floor(now / 150) % 2 === 0;
      gfx.fillStyle(0x3a2a52, 0.78).fillRoundedRect(x, Y, w, H, 8);
      gfx.fillStyle(colorOf(r.cat), 1).fillRoundedRect(x, Y, 6, H, { tl: 8, bl: 8, tr: 0, br: 0 });
      gfx.lineStyle(flashing ? 3 : 1.5, flashing ? 0xffffff : colorOf(r.cat), flashing ? 1 : 0.8).strokeRoundedRect(x, Y, w, H, 8);
      t.setPosition(x + 12, Y + H / 2).setVisible(true);
      x += w + GAP;
    }
    for (let i = rows.length; i < this.texts.length; i++) this.texts[i].setVisible(false);
    const hidden = rows.length - shown;
    if (hidden > 0) {
      gfx.fillStyle(0x3a2a52, 0.78).fillRoundedRect(x, Y, 36, H, 8);
      this.more = this.more || this.scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: '14px', fontStyle: '900', color: '#ffffff', stroke: '#3a2a52', strokeThickness: 3 }).setOrigin(0.5).setDepth(51);
      this.more.setPosition(x + 18, Y + H / 2).setText(`+${hidden}`).setVisible(true);
    } else if (this.more) this.more.setVisible(false);
  }
}
