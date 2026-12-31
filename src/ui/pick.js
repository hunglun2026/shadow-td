// 三選一 buff：遊戲暫停，大字標題＋顏色，國小學生一眼看得懂；每局有 1 次免費重抽
import { h, mount } from './dom.js?v=19bf0a6a';
import { showArtPick } from './art-pick.js?v=19bf0a6a';
import { BUFF_BY_ID, SKILL_EVO_NAME } from '../data/buffs.js?v=19bf0a6a';
import { choosePick, rerollPick } from '../core/game.js?v=19bf0a6a';
import { iconOfBuff, hasArt, artUrl } from '../data/icons.js?v=19bf0a6a';
import { OVERLOAD, tagsOf, TAG_NAME } from '../data/overloads.js?v=19bf0a6a';

const CAT_NAME = { fire: '火箭', water: '水箭', earth: '土', wind: '風', thunder: '雷箭', wood: '木箭', arrow: '箭術', def: '生存', quiz: '答題', hero: '主角' };
const RARITY_TAG = ['', '稀有', '傳說'];

export function showPick(root, g, onDone) {
  if (g.arts) { showArtPick(root, g, onDone); return; }        // 娛樂模式：神通大卡
  const draw = () => {
    const cards = g.pick.choices.map((id, i) => {
      const b = BUFF_BY_ID[id], have = g.buffs[id] || 0;
      const m = b.desc.match(/^(.*?)(（第 \d+ 到.*)$/), desc = m ? { main: m[1], extra: m[2] } : { main: b.desc, extra: '' };   // 「第 4 層起每層只加 1%」的其餘說明拆出來放小字
      const evoName = b.evoName || (b.learn && SKILL_EVO_NAME[b.skill]), evoNow = evoName && have + 1 === (b.evo || 5);   // 這次選下去就進化
      return h('button', { class: `pickcard cat-${b.cat} rar-${b.rarity}${evoNow ? ' evo' : ''}`, onpointerdown: () => { choosePick(g, i); root.classList.remove('show'); onDone(); } },
        h('div', { class: 'ptag' }, `${b.skill ? (b.learn ? "自動技能" : "技能分支") : CAT_NAME[b.cat]}${RARITY_TAG[b.rarity] ? '　' + RARITY_TAG[b.rarity] : ''}`),
        hasArt(iconOfBuff(b)) ? h('img', { class: 'picon', src: artUrl(iconOfBuff(b)), alt: '' }) : null,      // 美術 v2 圖示
        h('div', { class: 'pbig' }, evoNow ? `進化！${evoName}` : b.short),
        h('div', { class: 'pname' }, b.name, have ? h('small', {}, `　已有 ${have} 層`) : null),
        h('div', { class: 'pdesc' }, desc.main),
        desc.extra ? h('div', { class: 'plimit' }, desc.extra) : null,
        OVERLOAD[id] ? h('div', { class: 'pover' }, h('b', {}, `本局超載：${OVERLOAD[id].name}`), h('span', {}, OVERLOAD[id].desc)) : null,       // 只這一局生效，出關歸零
        tagsOf(id).length ? h('div', { class: 'ptagrow' }, tagsOf(id).map((x) => TAG_NAME[x]).join('　')) : null);
    });
    mount(root, h('div', { class: 'card pick' },
      h('h1', {}, '選一個強化'),
      h('div', { class: 'picks' }, cards),
      g.rerolls > 0 ? h('button', { class: 'go alt sm', onpointerdown: () => { rerollPick(g); draw(); } }, `重抽（剩 ${g.rerolls} 次）`) : null));
  };
  draw();
  root.classList.add('show');
}
