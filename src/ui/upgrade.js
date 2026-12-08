// 修煉頁：人物 8 項屬性、3 本技能書、16 件裝備。花靈玉升級，升級有「戰力 +N」回饋。
import { h, mount } from './dom.js?v=657a234a';
import { HERO_UP, BOOK } from '../data/progression.js?v=657a234a';
import { BUFFS } from '../data/buffs.js?v=657a234a';
import { GEAR, GEAR_SLOTS, GEAR_BY_SLOT, GEAR_MAX, GEAR_LV_NAME, fmtStat } from '../data/gear.js?v=657a234a';
import { EL_NAME, EL_CSS } from '../data/spells.js?v=657a234a';
import { power, heroCost, upgradeHero, bookCost, canBook, upgradeBook, totalShards, equipGear, gearCost, upgradeGear } from '../meta/profile.js?v=657a234a';

const fmt = (u, v) => (u.fmt === 'pct' ? `${Math.round(v * 1000) / 10}%` : String(Math.round(v * 10) / 10));
const SKILL_NAME = { tornado: '龍捲風', bolt: '落雷', ice: '冰柱' };
const SLOT_COLOR = ['#e05a8a', '#3fb86a', '#d9a52a', '#8a6bd8'];

export function renderUpgrade(root, ctx) {
  const p = ctx.profile;
  let flash = '';
  const redraw = () => {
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
          : h('button', { class: 'buy', disabled: !canBook(p, id), onpointerdown: () => buy(() => upgradeBook(p, id)) }, `${c.ling} 靈玉 + ${c.shards} 符片`));
    });
    const gearCols = GEAR_BY_SLOT.map((items, si) => h('div', { class: 'col', style: `background:${SLOT_COLOR[si]}22` },
      h('div', { class: 'ctitle', style: `background:${SLOT_COLOR[si]}` }, GEAR_SLOTS[si]),
      items.map((it) => {
        const id = GEAR.indexOf(it);
        const lv = p.gear.lv[id], worn = p.gear.eq[si] === id, cost = gearCost(p, id);
        return h('div', { class: worn ? 'srow worn' : 'srow' },
          h('div', { class: 'sname' }, it.name, h('small', {}, `${GEAR_LV_NAME[lv]}　Lv ${lv}/${GEAR_MAX}`)),
          h('div', { class: 'sdesc' }, `${it.desc} ${fmtStat(it, it.per * Math.max(1, lv))}`),
          lv === 0 ? h('div', { class: 'snote' }, '還沒有（打 Boss 會掉）')
            : h('div', { class: 'gbtns' },
              worn ? h('span', { class: 'maxed' }, '穿戴中') : h('button', { class: 'buy', onpointerdown: () => buy(() => equipGear(p, id)) }, '穿上'),
              cost === null ? h('span', { class: 'maxed' }, lv >= GEAR_MAX ? '滿級' : '')
                : h('button', { class: 'buy', disabled: p.ling < cost, onpointerdown: () => buy(() => upgradeGear(p, id)) }, `強化 ${cost}`)));
      })));
    mount(root, h('div', { class: 'card wide upg' },
      h('div', { class: 'uptop' },
        h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'),
        h('div', { class: 'upstat' }, h('b', {}, `戰力 ${power(p)}`), flash ? h('span', { class: 'flash' }, flash) : null),
        h('div', { class: 'upstat' }, `靈玉 ${p.ling}　符片 ${totalShards(p)}`)),
      h('h2', {}, '裝備（打 Boss 掉落，拿到重複的會升級）'), h('div', { class: 'cols4' }, gearCols),
      h('h2', {}, '技能書（等級越高，局內三選一會出現越多分支）'), h('div', { class: 'books' }, bookCards),
      h('h2', {}, '人物屬性'), h('div', { class: 'rows' }, heroRows),
      h('p', { class: 'tip' }, '打怪會掉符片，答對題目多拿靈玉。打得越遠，拿到越多。')));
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
