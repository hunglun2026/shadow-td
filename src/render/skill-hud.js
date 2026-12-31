// 戰場上方天空帶的技能圖示列（像《甘道夫醒醒啦》）：主角現在學會的技能，一個技能一個圖示，右下角是等級。
// 電腦：滑鼠移過去出說明；手機平板：手指點一下出說明（再點或點別處關掉，4 秒自動收）。
// 圖示先用程式畫的佔位圖（元素色圓底加一個字），正式美術之後用 Gemini 圖換。只讀 g.buffs，不改規則。
import { EL_COLOR } from '../data/spells.js?v=221fb83f';
import { BUFFS, SKILL_EVO_NAME } from '../data/buffs.js?v=221fb83f';
import { iconOfBuff } from '../data/icons.js?v=221fb83f';
import { TOP } from './layout.js?v=221fb83f';
import { ART_BY_ID, SCHOOL } from '../data/arts.js?v=221fb83f';

const FONT = '"Noto Sans TC", sans-serif';
const X0 = 12, X1 = 564, S = 42, GAP = 5;                   // 圖示 42x42，資訊欄下方由左排到快轉鈕前面
const SY = 114, top = () => SY + TOP;                         // TOP：瘦長手機把上方整組往上貼（layout.js）
const MAX = Math.floor((X1 - X0 + GAP) / (S + GAP));         // 排得下幾個
const CAT_COLOR = { arrow: 0xf4a742, def: 0x6bb8ff, quiz: 0xb58cf0 };    // 非元素類的強化
const colorOf = (cat) => EL_COLOR[cat] ?? CAT_COLOR[cat] ?? 0xffffff;
const FLASH_MS = 900, TIP_MS = 4000;
// 排不下時的合併方式：箭術、元素箭（火冰雷毒）、防禦、答題、修為
const GROUPS = { arrow: ['箭術', 'arrow'], ench: ['元素箭', 'fire'], def: ['防禦', 'def'], quiz: ['答題', 'quiz'], cult: ['修為', 'wind'] };
const GROUP_OF = (b) => (b.max === Infinity ? 'cult' : b.cat === 'arrow' ? 'arrow' : b.cat === 'def' ? 'def' : b.cat === 'quiz' ? 'quiz' : 'ench');
const T = (s, size, color = '#ffffff') => s.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color, stroke: '#2b2622', strokeThickness: 3 });

export class SkillHud {
  constructor(scene) {
    this.scene = scene;
    this.prev = {}; this.flash = {};      // id → 上次等級／閃到什麼時候（毫秒）
    this.slots = [];                      // 每格：{ hit, glyph, lv }
    this.tip = null;                      // { id, until } 目前開著說明的技能
    this.pinned = false;
    this.tipKey = '';
    this.tipBg = scene.add.graphics().setDepth(70).setVisible(false);
    this.tipTxt = T(scene, 16).setDepth(71).setVisible(false).setWordWrapWidth(330, true).setLineSpacing(4);
    scene.input.on('pointerdown', (p, over) => { if (!over.some((o) => o.getData && o.getData('skillSlot'))) this.hideTip(); });
    // 字型依字分段下載，Phaser 文字只畫一次：先預載會用到的字，載完清掉讓下一幀重畫，不然會卡在備用字型
    const chars = BUFFS.map((b) => b.name + b.short + b.desc).join('') + 'Lv滿進◆◇0123456789 ／每層已級：，。（）%';
    try {
      document.fonts.load('900 16px "Noto Sans TC"', chars).then(() => {
        for (const s of this.slots) { s.glyph.setText(''); s.lv.setText(''); }
        this.tipKey = '';
        this.tipTxt.setText('');
      }).catch(() => { /* 字型下載失敗就用系統字，不能讓整個遊戲停掉 */ });
    } catch (e) { /* 沒有 document.fonts 就算了 */ }
  }

  _slot(i) {
    if (!this.slots[i]) {
      const hit = this.scene.add.rectangle(0, 0, S, S, 0x000000, 0.001).setOrigin(0, 0).setDepth(52).setInteractive({ useHandCursor: true }).setData('skillSlot', true);
      hit.on('pointerover', (p) => { if (!p.wasTouch) this.showTip(hit.getData('id')); });
      hit.on('pointerout', (p) => { if (!p.wasTouch && !this.pinned) this.hideTip(); });
      hit.on('pointerdown', (p) => {
        const id = hit.getData('id');
        if (p.wasTouch) { if (this.tip && this.tip.id === id) this.hideTip(); else this.showTip(id, true); }
        else { this.pinned = true; this.showTip(id); }          // 滑鼠點一下＝固定住說明，點別處才關
      });
      this.slots[i] = { hit, glyph: T(this.scene, 20).setOrigin(0.5).setDepth(51), lv: T(this.scene, 12).setOrigin(1, 1).setDepth(53),
        img: this.scene.add.image(0, 0, '__DEFAULT').setDepth(51).setVisible(false) };      // 美術 v2 圖示（有圖才用）
    }
    return this.slots[i];
  }

  // 要顯示的列：自動技能在前，其他強化依拿到的順序。
  // 強化永久累積後會超過一排（MAX 格），這時自動技能照舊一格一個，其他強化依種類合成一格（點開看裡面每一項）
  rows(g) {
    let owned = BUFFS.filter((b) => g.buffs[b.id] && !(b.skill && !b.learn));
    if (g.arts) owned = owned.filter((b) => b.learn);                  // 娛樂模式：這排留給本局的神通與自動技能，永久強化到「背包」看
    owned.sort((a, b) => (b.learn ? 1 : 0) - (a.learn ? 1 : 0));
    const one = (b) => {
      const branches = b.learn ? BUFFS.filter((x) => x.skill === b.skill && !x.learn && g.buffs[x.id]) : [];
      return { id: b.id, def: b, cat: b.cat, name: b.name, lv: g.buffs[b.id], max: b.max, branches };
    };
    if (g.arts) return [...g.arts.order.map((id) => { const a = ART_BY_ID[id], lv = g.arts.have[id]; return { id: 'art_' + id, art: true, icon: a.icon, color: parseInt(SCHOOL[a.school][1].slice(1), 16), def: { desc: a.t[lv - 1] }, name: a.name, lv, max: 3, branches: [] }; }), ...owned.map(one)];
    if (owned.length <= MAX) return owned.map(one);
    const out = owned.filter((b) => b.learn).map(one), groups = {};
    for (const b of owned) {
      if (b.learn) continue;
      const k = GROUP_OF(b);
      (groups[k] = groups[k] || []).push(b);
    }
    for (const [k, list] of Object.entries(groups)) {
      const [name, cat] = GROUPS[k], lv = list.reduce((a, b) => a + g.buffs[b.id], 0);
      const max = list.some((b) => b.max === Infinity) ? Infinity : list.reduce((a, b) => a + b.max, 0);
      const desc = list.map((b) => `・${b.name} ${b.max === Infinity ? `Lv${g.buffs[b.id]}` : `${g.buffs[b.id]}／${b.max}`}：${b.short}`).join('\n');
      out.push({ id: 'grp_' + k, def: { desc }, cat, name, lv, max, branches: [], group: true });
    }
    return out.slice(0, MAX);
  }

  showTip(id, auto = false) {
    this.tip = { id, until: auto ? this.scene.time.now + TIP_MS : Infinity };
    this.tipKey = '';                      // 讓下一幀重畫說明
  }
  hideTip() { this.tip = null; this.pinned = false; this.tipBg.setVisible(false); this.tipTxt.setVisible(false); }

  _drawTip(g, rows, idx) {
    const r = rows[idx];
    const evoName = r.def.evoName || (r.def.learn && SKILL_EVO_NAME[r.def.skill]);
    const evolved = !r.group && evoName && r.lv >= (r.def.evo || 5);
    const lines = [r.group ? `${r.name}（共 ${r.def.desc.split('\n').length} 項）` : evolved ? `${r.name}　已進化：${evoName}` : `${r.name}　${r.max === Infinity ? `Lv${r.lv}` : r.lv >= r.max && r.max > 1 ? '已滿級' : `Lv${r.lv}／${r.max}`}`, r.def.desc];
    if (r.def.learn) {
      for (const b of BUFFS.filter((x) => x.skill === r.def.skill && !x.learn)) {
        lines.push(`${g.buffs[b.id] ? '◆' : '◇'} ${b.name}：${b.desc}`);
      }
    }
    const key = lines.join('|');
    const x = Math.max(10, Math.min(700 - 354, X0 + idx * (S + GAP)));
    this.tipTxt.setPosition(x + 12, top() + S + 20);
    if (key !== this.tipKey) {
      this.tipKey = key;
      this.tipTxt.setText(lines.join('\n').replace(/ (?=[一-鿿])/g, '').replace(/([一-鿿\d]) /g, '$1'));      // 中文旁的空格會害斷行斷在「每 8｜秒」
      const w = 354, h = this.tipTxt.height + 20;
      this.tipBg.clear().fillStyle(0x2b2622, 0.94).fillRoundedRect(x, top() + S + 10, w, h, 12)
        .lineStyle(3, r.color ?? colorOf(r.cat), 1).strokeRoundedRect(x, top() + S + 10, w, h, 12);
    }
    this.tipBg.setVisible(true); this.tipTxt.setVisible(true);
  }

  sync(g, gfx) {
    const now = this.scene.time.now;
    const rows = this.rows(g).slice(0, MAX);
    rows.forEach((r, i) => {
      const x = X0 + i * (S + GAP), c = r.color ?? colorOf(r.cat), s = this._slot(i);
      if (this.prev[r.id] !== undefined && r.lv > this.prev[r.id]) this.flash[r.id] = now + FLASH_MS;
      if (this.prev[r.id] === undefined && g.t > 1) this.flash[r.id] = now + FLASH_MS;      // 新學會
      this.prev[r.id] = r.lv;
      const flashing = (this.flash[r.id] || 0) > now && Math.floor(now / 150) % 2 === 0;
      const icon = r.icon || (r.group ? r.id : iconOfBuff(r.def)), art = this.scene.textures.exists(icon);
      gfx.fillStyle(0x34241a, 0.3).fillRoundedRect(x + 1, top() + 3, S + 1, S + 1, 11).fillStyle(art ? 0xf6eedb : 0x2b2622, art ? 1 : 0.82).fillRoundedRect(x, top(), S, S, 10);      // 有圖：紙色底；沒圖：深色底＋元素色圓
      if (!art) gfx.fillStyle(c, 1).fillCircle(x + S / 2, top() + S / 2 - 1, 15);
      s.img.setVisible(art);
      if (art) { s.img.setTexture(icon); const f = s.img.frame; s.img.setScale(37 / Math.max(f.width, f.height)).setPosition(x + S / 2, top() + S / 2); }
      const evo = r.art ? r.lv >= 3 : !r.group && ((r.def.learn && r.lv >= 5) || (r.def.evo && r.lv >= r.def.evo));      // 進化了：金色粗框
      gfx.lineStyle(flashing || evo ? 4 : 2, flashing ? 0xffffff : evo ? 0xd9a52a : c, 1).strokeRoundedRect(x, top(), S, S, 10);
      for (let k = 0; k < r.branches.length; k++) gfx.fillStyle(0xffffff, 1).fillCircle(x + 7 + k * 8, top() + 6, 3);   // 分支學會幾個，左上角幾顆白點
      s.hit.setPosition(x, top()).setData('id', r.id);
      s.glyph.setPosition(x + S / 2, top() + S / 2 - 1).setText(art ? '' : r.name[0]).setVisible(!art);
      s.lv.setPosition(x + S - 2, top() + S - 1).setText(r.art ? (evo ? '滿' : String(r.lv)) : evo ? '進' : r.lv >= r.max && r.max > 1 ? '滿' : String(r.lv)).setVisible(true);
      s.hit.setVisible(true).setActive(true);
    });
    for (let i = rows.length; i < this.slots.length; i++) {
      const s = this.slots[i];
      s.glyph.setVisible(false); s.lv.setVisible(false); s.img.setVisible(false); s.hit.setVisible(false).setActive(false);
    }
    if (this.tip) {
      const idx = rows.findIndex((r) => r.id === this.tip.id);
      if (idx < 0 || now > this.tip.until) this.hideTip(); else this._drawTip(g, rows, idx);
    }
  }
}
