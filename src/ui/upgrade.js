// 修煉頁：人物 8 項屬性、18 張符咒各自 Lv1~Lv10。花靈玉與元素符片，升級有「戰力 +N」回饋。
import { h, mount } from './dom.js?v=c0587c82';
import { HERO_UP, SPELL_UP } from '../data/progression.js?v=c0587c82';
import { ELEMENTS, EL_NAME, EL_CSS, RARITY_NAME, SPELLS } from '../data/spells.js?v=c0587c82';
import { power, heroCost, upgradeHero, spellCost, canSpell, upgradeSpell } from '../meta/profile.js?v=c0587c82';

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
    const cols = ELEMENTS.map((el) => h('div', { class: 'col', style: `background:${EL_CSS[el]}22` },
      h('div', { class: 'ctitle', style: `background:${EL_CSS[el]}` }, `${EL_NAME[el]}系　符片 ${p.shards[el]}`),
      [0, 1, 2].map((r) => {
        const lv = p.spell[el][r], c = spellCost(p, el, r), s = SPELLS[el][r];
        return h('div', { class: 'srow' },
          h('div', { class: 'sname' }, s.name, h('small', {}, `${RARITY_NAME[r]}　${s.role}　Lv ${lv}/${SPELL_UP.max}`)),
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
      h('h2', {}, '符咒升級（每級傷害 +7%，部分等級有特別效果）'), h('div', { class: 'cols6' }, cols),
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
