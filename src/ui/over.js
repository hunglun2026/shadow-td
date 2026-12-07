// 結算頁：輸了也有獎勵。第一局結束後引導去修煉。
import { h, mount } from './dom.js?v=d242c789';
import { ELEMENTS, EL_NAME } from '../data/spells.js?v=d242c789';

export function renderOver(root, ctx) {
  const { g, sum, profile } = ctx;
  const shardTxt = ELEMENTS.filter((el) => sum.shards[el] > 0).map((el) => `${EL_NAME[el]}符片 +${sum.shards[el]}`).join('　') || '這局沒有掉符片';
  mount(root, h('div', { class: 'card over' },
    h('h1', {}, `撐到第 ${g.wave} 波`),
    sum.newBest ? h('div', { class: 'newbest' }, '新紀錄！') : null,
    h('div', { class: 'rewards' },
      h('div', { class: 'big' }, `靈玉 +${sum.ling}`),
      h('div', { class: 'small' }, `撐過 ${sum.cleared} 波 ${sum.parts.waves}　Boss ${sum.parts.boss}　答對 ${g.quiz.correct} 題 ${sum.parts.quiz}`),
      h('div', { class: 'small' }, shardTxt)),
    h('p', {}, `現在有靈玉 ${profile.ling}，可以去修煉變強`),
    h('button', { class: 'go', onpointerdown: ctx.onUpgrade }, '去修煉變強'),
    h('button', { class: 'go alt', onpointerdown: ctx.onAgain }, '再玩一次'),
    h('button', { class: 'link', onpointerdown: ctx.onHome }, '回首頁')));
}
