// 神通三選一：三張直立大卡，圖大、只有一句話，三秒內看得懂。局內唯一的選擇（2026-12-31 起沒有永久強化）。
import { h, mount } from './dom.js?v=87a4204d';
import { voiceBtn } from './voice-btn.js?v=87a4204d';
import { maxOf, artName, artIcon, ART_BY_ID, PILL_BY_ID, SCHOOL, PAIRS, TIER_NAME, PACE, artVoice } from '../data/arts.js?v=87a4204d';
import { HERO_OF } from '../data/heroes.js?v=87a4204d';
import { PATH_BY_ID } from '../data/paths.js?v=87a4204d';
import { STYLE_BY_ID } from '../core/styles.js?v=87a4204d';
import { sfx, say, stopSay } from '../render/audio.js?v=87a4204d';
import { choosePick, rerollPick } from '../core/game.js?v=87a4204d';
import { hasArt, artUrl } from '../data/icons.js?v=87a4204d';

const GUARD_MS = 350;      // 選卡時點在符咒的位置：記下來選完就放，不吃掉（2027-01-02 Muse 第 20 輪：只留 0.7 秒不夠）
//                       // 戰鬥中一直在點牌，剛跳出來的這段時間點了不算，免得誤選
const pips = (n) => h('div', { class: 'apips' }, [1, 2, 3].map((i) => h('i', { class: i <= n ? 'on' : '' })));

export function showArtPick(root, g, onDone, missed = () => null) {
  let t0 = 0, done = false, readN = 0;
  // 答題模式：三張卡輪流亮起來唸一遍，還不認識字也能選；唸到一半就可以點
  const read = async () => {
    const my = ++readN, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(450);
    if (g.coached && !g.runPicks) { const d = await say('g_pick'); if (my !== readN || done) return; await wait((d || 1) * 1000 + 150); }
    for (let i = 0; i < g.pick?.choices.length; i++) {
      if (my !== readN || done || !g.pick) return;
      const id = g.pick.choices[i], box = root.querySelectorAll('.artcard'), d = await say(artVoice(id, Math.min(3, (g.arts.have[id] || 0) + 1)));
      if (my !== readN || done) return;
      box.forEach((c, k) => c.classList.toggle('reading', k === i));
      await wait(d ? d * 1000 + 180 : 900);
    }
    if (my === readN) root.querySelectorAll('.artcard').forEach((c) => c.classList.remove('reading'));
  };
  const take = (i) => {
    if (done || performance.now() - t0 < GUARD_MS || !g.pick || !g.pick.choices[i]) return;
    done = true; readN++; stopSay();
    const box = root.querySelectorAll('.artcard');
    box.forEach((c, k) => c.classList.add(k === i ? 'chosen' : 'gone'));
    setTimeout(() => { window.removeEventListener('keydown', key); root.removeEventListener('pointerdown', late, true); choosePick(g, i); root.classList.remove('show'); onDone(); }, 230);
  };
  const late = (e) => { if (done || (e.target.closest('button') && performance.now() - open >= GUARD_MS)) return; const name = missed(e.clientX, e.clientY); if (!name) return;
    let t = root.querySelector('.heldtip'); if (!t) { t = h('div', { class: 'heldtip' }); (root.querySelector('.artpick') || root).appendChild(t); } t.textContent = `${name}記下了，選完就放！`; };
  const open = performance.now(); root.addEventListener('pointerdown', late, true);
  const key = (e) => { const i = ['1', '2', '3'].indexOf((e.code || '').replace(/^(Digit|Numpad)/, '')); if (i >= 0) take(i); };
  const draw = () => {
    t0 = performance.now();
    const have = g.arts.have;
    if (g.pick.style) {                                    // 第一次圓滿：選打法，好處與代價都寫在卡上
      mount(root, h('div', { class: 'artpick' }, h('h1', {}, '圓滿！選這一局的打法'),
        h('div', { class: 'artcards' }, g.pick.choices.map((id, i) => { const a = STYLE_BY_ID[id];
          return h('button', { class: 'artcard tier3', style: `--c:#8a3ab9;animation-delay:${i * 0.07}s`, onpointerdown: () => take(i) },
            h('div', { class: 'aschool' }, '打法'), h('div', { class: 'apic' }, hasArt(a.icon) ? h('img', { src: artUrl(a.icon), alt: '' }) : null),
            h('div', { class: 'aname' }, a.name), h('div', { class: 'atext' }, a.t), h('div', { class: 'apair acost' }, h('b', {}, '代價'), h('span', {}, a.bad))); })),
        h('div', { class: 'artfoot' }, h('div', { class: 'asub' }, '一局只選一次，選了就換一種玩法'),
          g.styleAgain ? h('button', { class: 'go alt sm', onpointerdown: () => { if (done || performance.now() - t0 < GUARD_MS) return; rerollPick(g); draw(); } }, '換一批') : null)));
      return;
    }
    if (g.pick.path) {                                     // 二選一定型：好處、代價都寫在卡上，選了另一張這場就沒有了
      mount(root, h('div', { class: 'artpick' }, h('h1', {}, '大決定！只能選一條路'),
        g.cfg.STUDY || g.coached ? voiceBtn((on) => { if (on) read(); else readN++; }) : null,
        h('div', { class: 'artcards two' }, g.pick.choices.map((id, i) => { const a = PATH_BY_ID[id];
          return h('button', { class: 'artcard tier3', style: `--c:${i ? '#b5452c' : '#2f6fb5'};animation-delay:${i * 0.07}s`, onpointerdown: () => take(i) },
            h('div', { class: 'aschool' }, '定型'), h('div', { class: 'apic' }, hasArt(a.icon) ? h('img', { src: artUrl(a.icon), alt: '' }) : null),
            h('div', { class: 'aname' }, a.name), h('div', { class: 'atext' }, a.t), h('div', { class: 'apair acost' }, h('b', {}, '可是'), h('span', {}, a.bad))); })),
        h('div', { class: 'artfoot' }, h('div', { class: 'asub' }, '選了這條，另一條這場就不會再出現'))));
      return;
    }
    const cards = g.pick.choices.map((id, i) => {
      const pill = PILL_BY_ID[id], a = pill || ART_BY_ID[id], next = Math.min(pill ? 3 : maxOf(a), (have[id] || 0) + 1), [sName, color] = SCHOOL[a.school];
      const pair = PAIRS.find((p) => (p.a === id && have[p.b]) || (p.b === id && have[p.a])), made = pair && g.arts.pairs[pair.name];
      return h('button', { class: `artcard tier${pill ? 1 : a.base ? Math.ceil(next / 2) : next}`, style: `--c:${color};animation-delay:${i * 0.07}s`, onpointerdown: () => take(i) },
        h('div', { class: 'aschool' }, pill ? '丹藥' : a.base ? sName : !have[id] ? `新　${sName}` : a.beast ? '進化' : `${TIER_NAME[next - 1]}　${sName}`),
        h('div', { class: 'apic' }, hasArt(artIcon(a, next)) ? h('img', { src: artUrl(artIcon(a, next)), alt: '' }) : null),
        h('div', { class: 'aname' }, artName(a, next)),
        pill ? null : a.base ? h('div', { class: 'apips alv' }, `${next} 級`) : pips(next),
        h('div', { class: 'atext' }, a.t[pill || a.base ? 0 : next - 1]),
        pair && !made ? h('div', { class: 'apair' }, h('b', {}, `好搭檔：${pair.name}`), h('span', {}, pair.t)) : null);
    });
    const owned = g.arts.order.map((id) => h('span', { class: `aown tier${have[id]}` }, hasArt(artIcon(ART_BY_ID[id], have[id])) ? h('img', { src: artUrl(artIcon(ART_BY_ID[id], have[id])), alt: '' }) : ART_BY_ID[id].name));
    mount(root, h('div', { class: 'artpick' },
      h('h1', {}, g.charms ? `${HERO_OF[g.who].name}升級！選一個` : g.arts.order.length >= PACE.maxKinds ? (g.who === 'summoner' ? '讓靈獸更強' : '讓神通更強') : g.who === 'summoner' ? `召喚第 ${g.arts.order.length + 1} 隻靈獸` : `選第 ${g.arts.order.length + 1} 種神通`),
      g.cfg.STUDY || g.coached ? voiceBtn((on) => { if (on) read(); else { readN++; root.querySelectorAll('.artcard').forEach((c) => c.classList.remove('reading')); } }) : null,
      h('div', { class: 'artcards' }, cards),
      h('div', { class: 'artfoot' },
        owned.length ? h('div', { class: 'aowns' }, owned) : h('div', { class: 'asub' }, g.who === 'summoner' ? '同一隻再選就進化，三次變神獸' : '同一種可以一直選，越選越強'),
        g.rerolls > 0 ? h('button', { class: 'go alt sm', onpointerdown: () => { if (done || performance.now() - t0 < GUARD_MS) return; rerollPick(g); draw(); if (g.cfg.STUDY || g.coached) read(); } }, `重抽（剩 ${g.rerolls} 次）`) : null)));
  };
  draw();
  if (g.cfg.STUDY || g.coached) read();
  window.addEventListener('keydown', key);
  root.classList.add('show');
}
