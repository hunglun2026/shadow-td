// 圖鑑：兩個分頁，符咒牌（元素反應與 18 張牌）、怪物（15 種，打到那一關才解鎖，內容在 data/bestiary.js）（首頁可看，遊戲中也不用背）
import { h, mount } from './dom.js?v=765d571d';
import { ELEMENTS, EL_NAME, EL_INK, SPELLS, REACTIONS, RARITY_NAME } from '../data/spells.js?v=765d571d';
import { NEXT } from '../core/chain.js?v=765d571d';
import { hasArt, artUrl } from '../data/icons.js?v=765d571d';
import { ENEMIES } from '../data/enemies.js?v=765d571d';
import { BESTIARY } from '../data/bestiary.js?v=765d571d';
import { HEROES } from '../data/heroes.js?v=765d571d';
import { artIcon, PACE, ARTS, ART_BY_ID, PAIRS, SCHOOL } from '../data/arts.js?v=765d571d';

// 怪物圖鑑：打到那一關才解鎖，沒到的顯示剪影與「第 N 關起出現」
function monsterTab(ctx) {
  const reached = (ctx.profile.cleared || 0) + 1;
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
    h('div', { class: 'montext' }, h('b', {}, a.name, h('small', {}, `　${SCHOOL[a.school][0]}`)), a.t.map((s, i) => h('div', { class: 'montrait' }, `${i + 1}　`, h('span', {}, a.names ? `${a.names[i]}：` : ''), h('span', {}, s)))));
  const groups = [...HEROES.map((x) => [x.id, x.name, '專屬神通']), ['', '三位都有', '']];
  return [h('h2', {}, `神通：每關約 12 次三選一，最多帶 ${PACE.maxKinds} 種，出關歸零`),
    ...groups.flatMap(([id, n, t]) => [h('h2', {}, h('span', {}, n), t ? '　' : '', h('span', {}, t)), h('div', { class: 'monlist' }, ARTS.filter((a) => (a.who || '') === id).map(row))]),
    h('h2', {}, '相生：兩種都有，多一個效果'),
    h('div', { class: 'reacts' }, PAIRS.map((p) => h('div', { class: 'react' }, h('b', {}, p.name), h('span', {}, h('span', {}, ART_BY_ID[p.a].name), '＋', h('span', {}, ART_BY_ID[p.b].name)), h('span', {}, p.t))))];
}

export function renderCodex(root, ctx, tab = 'cards') {
  const reactions = REACTIONS.map((r) => h('div', { class: 'react' },
    h('b', {}, r.name), h('span', {}, `${r.how} → ${r.effect}`)));
  const groups = ELEMENTS.map((el) => h('div', { class: 'cgroup', style: `border-color:${EL_INK[el]}` },
    h('div', { class: 'ctitle', style: `background:${EL_INK[el]}` }, hasArt('el_' + el) ? h('img', { class: 'cticon', src: artUrl('el_' + el), alt: '' }) : null, `${EL_NAME[el]}系`),
    SPELLS[el].map((s, r) => h('div', { class: 'cardinfo' },
      h('div', { class: 'cname' }, s.name, h('small', {}, `　${RARITY_NAME[r]}色牌　${s.role}`)),
      h('div', { class: 'cdesc' }, s.desc),
      h('div', { class: 'chint' }, s.hint)))));
  mount(root, h('div', { class: 'card wide codex' },
    h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'), h('h1', {}, '圖鑑'), h('span', {})),
    h('div', { class: 'tabs' },
      h('button', { class: 'go alt sm' + (tab === 'cards' ? ' on' : ''), onpointerdown: () => renderCodex(root, ctx, 'cards') }, '符咒牌'),
      h('button', { class: 'go alt sm' + (tab === 'mon' ? ' on' : ''), onpointerdown: () => renderCodex(root, ctx, 'mon') }, '怪物'),
      h('button', { class: 'go alt sm' + (tab === 'art' ? ' on' : ''), onpointerdown: () => renderCodex(root, ctx, 'art') }, '神通')),
    ...(tab === 'mon' ? monsterTab(ctx) : tab === 'art' ? artTab() : [h('h2', {}, '元素反應：先上狀態，再用對的元素打，傷害更高'),
    h('div', { class: 'reacts' }, reactions),
    h('p', { class: 'tip' }, '狀態來源：水弄濕、火燃燒、木中毒、水冰凍。每個反應用完狀態就消失，所以要換招。'),
    h('h2', {}, '跑位：只打得到正前方，所以要一直跑'),
    h('p', { class: 'tip' }, '手指左右拖就能跑。珠子要自己去撿，藍珠補牌、火珠連射、紅心回血。地上出現紅圈就快離開。'),
    h('h2', {}, '五行連招：點發亮的牌，連 5 張存一顆大招'),
    h('div', { class: 'reacts' }, Object.entries(NEXT).map(([el, to]) => h('div', { class: 'link5' }, h('b', {}, `${EL_NAME[el]}之後`), h('span', {}, Object.entries(to).map(([t, name]) => `${EL_NAME[t]}（${name}）`).join('、'))))),
    h('p', { class: 'tip' }, '8 秒內接下一張才算。先把牌存著、想好順序，再一口氣打完最厲害。打開「自動」不會接連招。'),
    h('h2', {}, '六種元素 x 每種 3 張牌'),
    h('div', { class: 'cols6' }, groups),
    h('p', { class: 'tip' }, '每張牌有 1~10 階：手牌最多 5 張，滿了之後的補給，會讓最低階的牌升一階；湊三張一樣的也會合成升階。階數越高威力越大（10 階是 1 階的 12.5 倍）。手牌點一下就會自動施放在最划算的位置。')])));
}
