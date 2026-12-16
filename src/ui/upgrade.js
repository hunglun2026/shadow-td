// 修煉頁：人物 8 項屬性、3 本技能書（裝備在角色狀態頁 hero.js）。花金幣升級，升級有「戰力 +N」回饋。
import { h, mount, remount } from './dom.js?v=a49f9c87';
import { gate } from './gate.js?v=a49f9c87';
import { HERO_UP, BOOK, bookDmg, SHARD_EXCHANGE, heroVal } from '../data/progression.js?v=a49f9c87';
import { BUFFS } from '../data/buffs.js?v=a49f9c87';
import { EL_NAME, EL_INK } from '../data/spells.js?v=a49f9c87';
import { power, heroCost, upgradeHero, bookCost, canBook, upgradeBook, totalShards, exchangeShards } from '../meta/profile.js?v=a49f9c87';

const fmt = (u, v) => (u.fmt === 'pct' ? `${Math.round(v * 1000) / 10}%` : String(Math.round(v * 10) / 10));
const SKILL_NAME = { tornado: '龍捲風', bolt: '落雷', ice: '冰柱' };

export function renderUpgrade(root, ctx) {
  const p = ctx.profile;
  let flash = '';
  const redraw = () => {
    const heroRows = Object.entries(HERO_UP).map(([key, u]) => {
      const lv = p.hero[key], cost = heroCost(p, key);
      const now = heroVal(key, lv), next = heroVal(key, lv + 1);
      return h('div', { class: 'row' },
        h('div', { class: 'rname' }, u.name, h('small', {}, `Lv ${lv}/${u.max}`)),
        h('div', { class: 'rnote' }, h('b', {}, `${u.unit} ${fmt(u, now)}`), cost === null ? '（已滿級）' : ` → ${fmt(u, next)}`, h('small', {}, u.desc)),
        cost === null ? h('span', { class: 'maxed' }, '滿級')
          : h('button', { class: 'buy', disabled: p.ling < cost, onpointerdown: () => buy(() => upgradeHero(p, key)) }, `${cost} 金幣`));
    });
    const bookCards = Object.keys(BOOK.skills).map((id) => {
      const lv = p.book[id], c = bookCost(p, id), el = BOOK.skills[id];
      const branches = BUFFS.filter((b) => b.skill === id && b.book > 0);
      return h('div', { class: 'book', style: `border-color:${EL_INK[el]}` },
        h('div', { class: 'ctitle', style: `background:${EL_INK[el]}` }, `${SKILL_NAME[id]}　Lv ${lv}/${BOOK.max}`),
        h('div', { class: 'snote' }, `技能傷害 +${Math.round(bookDmg(lv) * 100)}%${lv >= 10 && lv < BOOK.max ? `　→　下一級 +${Math.round(bookDmg(lv + 1) * 100)}%` : ''}`),
        branches.map((b) => h('div', { class: lv >= b.book ? 'br on' : 'br' }, `${lv >= b.book ? '✓' : '未學'} Lv${b.book}：${b.name}　${b.desc}`)),
        c === null ? h('span', { class: 'maxed' }, '滿級')
          : h('button', { class: 'buy', disabled: !canBook(p, id), onpointerdown: () => buy(() => upgradeBook(p, id)) }, `${c.ling} 金幣 + ${c.shards} 符片`));
    });
    remount(root, 'upgrade', h('div', { class: 'card wide upg' },
      h('div', { class: 'uptop' },
        h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'),
        gate(p, 'hero', '角色狀態與裝備', ctx.onHero, 'sm'),
        h('div', { class: 'upstat' }, h('b', {}, `戰力 ${power(p)}`), flash ? h('span', { class: 'flash' }, flash) : null),
        h('div', { class: 'upstat' }, h('span', {}, `金幣 ${p.ling}`), h('span', {}, `符片 ${totalShards(p)}`))),
      h('h2', {}, '技能書（等級越高，局內三選一會出現越多分支）'), h('div', { class: 'books' }, bookCards),
      h('div', { class: 'row' }, h('div', { class: 'rname' }, '符片兌換', h('small', {}, `${SHARD_EXCHANGE.batch} 片 → ${SHARD_EXCHANGE.batch * SHARD_EXCHANGE.lingEach} 金幣`)),
        h('div', { class: 'rnote' }, '技能書滿了或符片太多時，可以換成金幣。'),
        h('button', { class: 'buy', disabled: totalShards(p) < SHARD_EXCHANGE.batch, onpointerdown: () => buy(() => exchangeShards(p)) }, '兌換一次')),
      h('h2', {}, '人物屬性'), h('div', { class: 'rows' }, heroRows),
      h('p', { class: 'tip' }, '打怪會掉符片，答對題目多拿金幣。打得越遠，拿到越多。')));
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
