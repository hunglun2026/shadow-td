// 圖鑑：兩個分頁，符咒（三張）、神通、怪物（，打到那一關才解鎖，內容在 data/bestiary.js）（首頁可看，遊戲中也不用背）
import { h, mount } from './dom.js?v=1d2d7d4a';
import { EL_INK } from '../data/spells.js?v=1d2d7d4a';
import { iceCanvas } from '../render/ice-icon.js?v=1d2d7d4a';
import { CHARMS } from '../core/charms.js?v=1d2d7d4a';
import { hasArt, artUrl } from '../data/icons.js?v=1d2d7d4a';
import { ENEMIES } from '../data/enemies.js?v=1d2d7d4a';
import { BESTIARY } from '../data/bestiary.js?v=1d2d7d4a';
import { HEROES } from '../data/heroes.js?v=1d2d7d4a';
import { artIcon, PACE, LIVE_ARTS, ART_BY_ID, LIVE_PAIRS, SCHOOL } from '../data/arts.js?v=1d2d7d4a';

// 怪物圖鑑：打到那一關才解鎖，沒到的顯示剪影與「第 N 關起出現」
function monsterTab(ctx) {
  const reached = Math.max(ctx.profile.cleared | 0, ctx.profile.funCleared | 0) + 1;
  const open = BESTIARY.filter((m) => reached >= m.from).length;
  const rows = BESTIARY.map((m) => {
    const ok = reached >= m.from, def = ENEMIES[m.type], key = 'e_' + m.type;
    return h('div', { class: 'mon' + (ok ? '' : ' lock') },
      hasArt(key) ? h('img', { class: 'monimg', src: artUrl(key), alt: '' }) : h('b', { class: 'monimg none' }, ''),
      h('div', { class: 'montext' },
        h('b', {}, ok ? def.name : '？？？', h('small', {}, `　第 ${m.from} 關起出現`)),
        ok ? h('div', { class: 'montrait' }, m.trait) : h('div', { class: 'montrait' }, `打到第 ${m.from} 關就會認識牠`),
        ok ? h('div', { class: 'montip' }, '怎麼打：' + m.tip) : null));
  });
  return [h('h2', {}, `怪物圖鑑　已認識 ${open} / ${BESTIARY.length}`), h('div', { class: 'monlist' }, rows)];
}

// 神通：各三階，加上相生（data/arts.js）
function artTab() {
  const row = (a) => h('div', { class: 'mon artrow', style: `border-left:7px solid ${SCHOOL[a.school][1]}` },
    h('img', { class: 'monimg', src: artUrl(artIcon(a, 3)), alt: '' }),
    h('div', { class: 'montext' }, h('b', {}, a.name, h('small', {}, `　${SCHOOL[a.school][0]}`)), a.t.map((s, i) => h('div', { class: 'montrait' }, a.base ? '每選一次　' : `${i + 1}　`, h('span', {}, a.names ? `${a.names[i]}：` : ''), h('span', {}, s)))));
  const groups = [...HEROES.map((x) => [x.id, x.name, '專屬神通'])];
  return [h('h2', {}, `三選一：三位主角的升級完全不同，神通最多帶 ${PACE.maxKinds} 種，出關歸零`),
    ...groups.flatMap(([id, n, t]) => [h('h2', {}, h('span', {}, n), t ? '　' : '', h('span', {}, t)), h('div', { class: 'monlist' }, LIVE_ARTS.filter((a) => (a.who || '') === id).map(row))]),
    h('h2', {}, '好搭檔：兩種都有，多一個效果'),
    h('div', { class: 'reacts' }, LIVE_PAIRS.map((p) => h('div', { class: 'react' }, h('b', {}, p.name), h('span', {}, h('span', {}, ART_BY_ID[p.a].name), '＋', h('span', {}, ART_BY_ID[p.b].name)), h('span', {}, p.t))))];
}

const CHARM_TEXT = {
  fire: ['丟到怪最多的地方，炸傷一大片，地上再燒 3 秒。', '怪擠在一起的時候用。'],
  ice: ['場上所有的怪都凍住 3 秒。凍住的怪，受傷多五成。', '快擋不住的時候用。Boss 蓄力時點它，就能打斷。'],
  bolt: ['劈血最多的 3 隻怪，傷害最高，還會暈住 1 秒。', '大隻的怪、Boss 來的時候用。'],
};
export function renderCodex(root, ctx, tab = 'cards') {
  const groups = CHARMS.map((c) => h('div', { class: 'cgroup', style: `border-color:${EL_INK[c.el]}` },
    h('div', { class: 'ctitle', style: `background:${EL_INK[c.el]}` }, c.id === 'ice' ? iceCanvas('cticon') : hasArt('el_' + c.el) ? h('img', { class: 'cticon', src: artUrl('el_' + c.el), alt: '' }) : null, c.name),
    h('div', { class: 'cardinfo' }, h('div', { class: 'cname' }, c.t, h('small', {}, `　冷卻 ${c.cd} 秒`)), h('div', { class: 'cdesc' }, CHARM_TEXT[c.id][0]), h('div', { class: 'chint' }, CHARM_TEXT[c.id][1]))));
  mount(root, h('div', { class: 'card wide codex' },
    h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'), h('h1', {}, '圖鑑'), h('span', {})),
    h('div', { class: 'tabs' },
      h('button', { class: 'go alt sm' + (tab === 'cards' ? ' on' : ''), onpointerdown: () => renderCodex(root, ctx, 'cards') }, '符咒'),
      h('button', { class: 'go alt sm' + (tab === 'mon' ? ' on' : ''), onpointerdown: () => renderCodex(root, ctx, 'mon') }, '怪物'),
      h('button', { class: 'go alt sm' + (tab === 'art' ? ' on' : ''), onpointerdown: () => renderCodex(root, ctx, 'art') }, '神通')),
    ...(tab === 'mon' ? monsterTab(ctx) : tab === 'art' ? artTab() : [h('h2', {}, '三張符咒，點一下就放'),
    h('div', { class: 'cols6' }, groups),
    h('p', { class: 'tip' }, '主角會自己瞄準射擊，不用管他。符咒放完要等一下才能再放，先點冰符凍住，再點火符或雷符最痛。'),
    h('h2', {}, '三選一，慢慢變強'),
    h('p', { class: 'tip' }, '一開始射得很慢。打倒怪會升級，選一張卡變強，只在這一關有效。')])));
}
