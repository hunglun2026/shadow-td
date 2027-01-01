// 開局前選主角（一局一位）。三張卡直排，點一張就直接開打，記住上次選的。
import { h, mount } from './dom.js?v=1d2d7d4a';
import { voiceBtn } from './voice-btn.js?v=1d2d7d4a';
import { HEROES, heroIdOf } from '../data/heroes.js?v=1d2d7d4a';
import { marksOf, MARK_GOLD, STYLE_AT, markCount } from '../core/marks.js?v=1d2d7d4a';
import { artUrl } from '../data/icons.js?v=1d2d7d4a';

export function renderHeroes(root, { profile, stage, onPick, onBack }) {
  const got = stage ? (profile.marks || {})[stage] | 0 : 0, sum = markCount(profile);
  const last = heroIdOf(profile);
  let armed = '';                                       // 手機按「開始守護」的同一下會點到剛出現的卡，所以要在卡上重新按下才算（鍵盤的 detail 是 0）
  mount(root, h('div', { class: 'card heropick' },
    h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: onBack }, '返回'), h('h1', {}, '這一局誰上場？'), voiceBtn()),
    HEROES.map((x) => h('button', { class: `herocard2 ${x.id}${x.id === last ? ' last' : ''}`, 'data-hero': x.id, onpointerdown: () => { armed = x.id; }, onclick: (e) => { if (armed === x.id || e.detail === 0) onPick(x.id); } },
        h('span', { class: 'hpic' }, h('img', { src: artUrl(x.img), alt: '' })),
        h('span', { class: 'htext' },
          h('b', {}, x.name, h('i', {}, x.tag)),
          x.t.map((s) => h('small', {}, s))))),
    stage ? h('div', { class: 'markbox' }, h('b', {}, `這關的印記，每個金幣 +${MARK_GOLD(stage)}`),
      marksOf(stage).map((m, i) => h('span', { class: got >> i & 1 ? 'on' : '' }, h('i', {}, got >> i & 1 ? '◆' : '◇'), h('em', {}, m.name))),
      sum < STYLE_AT ? h('small', {}, `集滿 ${STYLE_AT} 個，選打法時可以換一批（${sum}/${STYLE_AT}）`) : null) : null));
}
