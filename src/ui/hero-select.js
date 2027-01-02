// 開局前選主角（一局一位）。三張卡直排，點一張是選，框框變色打勾，按「確定」才開打（2027-01-02 Steve：手機摸到就進遊戲）；上次選的先選好。
import { h, mount } from './dom.js?v=9e013b1a';
import { voiceBtn } from './voice-btn.js?v=9e013b1a';
import { HEROES, heroIdOf } from '../data/heroes.js?v=9e013b1a';
import { marksOf, MARK_GOLD, STYLE_AT, markCount } from '../core/marks.js?v=9e013b1a';
import { artUrl } from '../data/icons.js?v=9e013b1a';

export function renderHeroes(root, { profile, stage, onPick, onBack }) {
  const got = stage ? (profile.marks || {})[stage] | 0 : 0, sum = markCount(profile);
  let sel = heroIdOf(profile);
  const mark = () => root.querySelectorAll('.herocard2').forEach((c) => { const on = c.dataset.hero === sel; c.classList.toggle('last', on); c.setAttribute('aria-pressed', String(on)); });
  mount(root, h('div', { class: 'card heropick' },
    h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: onBack }, '返回'), h('h1', {}, '選主角'), voiceBtn()),
    HEROES.map((x) => h('button', { class: `herocard2 ${x.id}`, 'data-hero': x.id, onclick: () => { sel = x.id; mark(); } },
        h('span', { class: 'hpic' }, h('img', { src: artUrl(x.img), alt: '' })),
        h('span', { class: 'htext' },
          h('b', {}, x.name, h('i', {}, x.tag)),
          x.t.map((s) => h('small', {}, s))))),
    h('div', { class: 'qgo' }, h('button', { class: 'go startgo', onclick: () => onPick(sel) }, '確定')),
    stage ? h('div', { class: 'markbox' }, h('b', {}, `這關的印記，每個金幣 +${MARK_GOLD(stage)}`),
      marksOf(stage).map((m, i) => h('span', { class: got >> i & 1 ? 'on' : '' }, h('i', {}, got >> i & 1 ? '◆' : '◇'), h('em', {}, m.name))),
      sum < STYLE_AT ? h('small', {}, `集滿 ${STYLE_AT} 個，選打法時可以換一批（${sum}/${STYLE_AT}）`) : null) : null));
  mark();
}
