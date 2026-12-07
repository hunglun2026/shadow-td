// 修煉頁：人物 8 項屬性、18 張符咒各自 Lv1~Lv10。花靈玉與元素符片，升級有「戰力 +N」回饋。
import { h, mount } from './dom.js?v=1c162ba0';
import { HERO_UP, SPELL_UP, BOOK } from '../data/progression.js?v=1c162ba0';
import { BUFFS } from '../data/buffs.js?v=1c162ba0';
import { ELEMENTS, EL_NAME, EL_CSS, SPELLS } from '../data/spells.js?v=1c162ba0';
import { power, heroCost, upgradeHero, spellCost, canSpell, upgradeSpell, bookCost, canBook, upgradeBook } from '../meta/profile.js?v=1c162ba0';

const SKILL_NAME = { tornado: '龍捲風', bolt: '落雷', ice: '冰柱' };

const fmt = (u, v) => (u.fmt === 'pct' ? `${Math.round(v * 1000) / 10}%` : String(Math.round(v * 10) / 10));

const SPELL_NOTE = (lv) => {
  const notes = [];
  if (lv >= 3) notes.push('施放多給符能');
  if (lv >= SPELL_UP.radiusAt) notes.push('範圍變大');
  if (lv >= 7) notes.push('主角攻擊 +2');
  if (lv >= 10) notes.push('主角攻擊再 +3');
  return notes.join('、');
};

export function renderUpgrade(root, ctx) {
  const p = ctx.profile;
  let flash = '';
  const redraw = () => {
    const pw = power(p);
    const heroRows = Object.entries(HERO_UP).map(([key, u]) => {
      const lv = p.hero[key], cost = heroCost(p, key);
      const now = u.base + u.per * lv;
      return h('div', { class: 'row' },
        h('div', { class: 'rname' }, u.name, h('small', {}, `Lv ${lv}/${u.max}`)),
        h('div', { class: 'rnote' }, h('b', {}, `${u.unit} ${fmt(u, now)}`), cost === null ? '（已滿級）' : ` → ${fmt(u, now + u.per)}`, h('small', {}, u.desc)),
        cost === null ? h('span', { class: 'maxed' }, '滿級')
          : h('button', { class: 'buy', disabled: p.ling < cost, onpointerdown: () => buy(() => upgradeHero(p, key)) }, `${cost} 靈玉`));
    });
    const bookCards = Object.keys(BOOK.skills).map((id) => {
      const lv = p.book[id], c = bookCost(p, id), el = BOOK.skills[id];
      const branches = BUFFS.filter((b) => b.skill === id && b.book > 0);
      return h('div', { class: 'book', style: `border-color:${EL_CSS[el]}` },
        h('div', { class: 'ctitle', style: `background:${EL_CSS[el]}` }, `${SKILL_NAME[id]}　Lv ${lv}/${BOOK.max}`),
        h('div', { class: 'snote' }, `技能傷害 +${Math.round(BOOK.dmgPer * lv * 100)}%`),
        branches.map((b) => h('div', { class: lv >= b.book ? 'br on' : 'br' }, `${lv >= b.book ? '✔' : '🔒'} Lv${b.book}：${b.name}　${b.desc}`)),
        c === null ? h('span', { class: 'maxed' }, '滿級')
          : h('button', { class: 'buy', disabled: !canBook(p, id), onpointerdown: () => buy(() => upgradeBook(p, id)) }, `${c.ling} 靈玉 + ${c.shards} ${EL_NAME[el]}符片`));
    });
    const cols = ELEMENTS.map((el) => h('div', { class: 'col', style: `background:${EL_CSS[el]}22` },
      h('div', { class: 'ctitle', style: `background:${EL_CSS[el]}` }, `${EL_NAME[el]}系　符片 ${p.shards[el]}`),
      [0, 1, 2].map((r) => {
        const lv = p.spell[el][r], c = spellCost(p, el, r), s = SPELLS[el][r];
        return h('div', { class: 'srow' },
          h('div', { class: 'sname' }, s.name, h('small', {}, `${['第一種','第二種','第三種'][r]}　${s.role}　Lv ${lv}/${SPELL_UP.max}`)),
          h('div', { class: 'sdesc' }, s.desc),
          h('div', { class: 'snote' }, `傷害 +${Math.round(SPELL_UP.mulPer * (lv - 1) * 100)}%`, SPELL_NOTE(lv) ? `　${SPELL_NOTE(lv)}` : ''),
          c === null ? h('span', { class: 'maxed' }, '滿級')
            : h('button', { class: 'buy', disabled: !canSpell(p, el, r), onpointerdown: () => buy(() => upgradeSpell(p, el, r)) },
              `${c.ling} 靈玉${c.shards ? ` + ${c.shards} 符片` : ''}`));
      })));
    mount(root, h('div', { class: 'card wide upg' },
      h('div', { class: 'uptop' },
        h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'),
        h('div', { class: 'upstat' }, h('b', {}, `戰力 ${pw}`), flash ? h('span', { class: 'flash' }, flash) : null),
        h('div', { class: 'upstat' }, `靈玉 ${p.ling}`)),
      h('h2', {}, '人物屬性'), h('div', { class: 'rows' }, heroRows),
      h('h2', {}, '技能書（等級越高，局內三選一會出現越多分支）'), h('div', { class: 'books' }, bookCards),
      h('h2', {}, '符咒永久升級（局內另外靠答題升到 10 階）'), h('div', { class: 'cols6' }, cols),
      h('p', { class: 'tip' }, '打怪會掉元素符片，答對題目多拿靈玉。打得越遠，拿到越多。')));
  };
  function buy(fn) {
    const before = power(p);
    if (!fn()) return;
    flash = `戰力 +${power(p) - before}`;
    ctx.onChange();
    redraw();
    setTimeout(() => { flash = ''; redraw(); }, 1400);
  }
  redraw();
}
