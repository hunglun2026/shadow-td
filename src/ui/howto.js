// 新手說明：第一次玩（還沒打完任何一局）的開局顯示一次。內容要跟實際操作一致：
//   答對題目抽牌（core/quiz.js）、點一下牌施放與按住顯示說明（render/hand-ui.js）、連對 5 題超載（core/quiz.js overdrive）。
// 網址帶 ?debug 時不顯示（自動測試要點畫面，不能被擋住）。
import { h } from './dom.js?v=18b48754';

export function showHowto(onClose, fun = false) {
  if (/[?&]debug/.test(location.search)) return;
  const done = () => { box.remove(); onClose(); };
  const box = h('div', { class: 'howto', role: 'dialog', 'aria-label': '怎麼玩' },
    h('div', { class: 'howcard' },
      h('h2', {}, '怎麼玩'),
      h('ol', {}, ...(fun ? [
        h('li', {}, '符咒牌會定時自動補給，下面的進度條就是下一張的倒數。'),
        h('li', {}, '點一下牌，就會施放。按住牌不放，會看到它的說明。'),
        h('li', {}, '三張一樣的牌會自動合成，階數越高威力越大。'),
        h('li', {}, '右上角「快轉」可以加速，打開「自動出牌」就能放鬆看。')] : [
        h('li', {}, '答對下面的算式，就能抽到符咒牌。'),
        h('li', {}, '點一下牌，就會施放。按住牌不放，會看到它的說明。'),
        h('li', {}, '連續答對 5 題會「超載」：補一張牌，下一張牌免費升 2 階。'),
        h('li', {}, '答錯不會扣血，看過正確答案再答一次就好。')])),
      h('button', { class: 'go', onpointerdown: done }, '知道了，開始')));
  document.body.append(box);
}
