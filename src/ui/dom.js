// 很小的 DOM 建立工具：h('div', {class:'x', onclick: fn}, '文字', 子元素…)
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

// 同一頁重畫（按了升級、切分頁）：保留捲動位置，不要每按一次就跳回最上面。key 是頁面名，換頁時從頭
export function remount(root, key, ...nodes) {
  const same = root.dataset.pg === key, card = root.firstElementChild;
  const ys = same ? [root.scrollTop, card ? card.scrollTop : 0] : [0, 0];         // 真正在捲的是卡片本身（.card 自己 overflow），外層也一併記
  mount(root, ...nodes);
  root.dataset.pg = key;
  root.scrollTop = ys[0];
  if (root.firstElementChild) root.firstElementChild.scrollTop = ys[1];
}

export function mount(root, ...nodes) {
  delete root.dataset.pg;                               // 換頁：下一次 remount 從頭開始
  root.classList.remove('homebg');                      // 只有歡迎畫面要主視覺背景，換頁就拿掉（home.js 會再加回去）
  root.replaceChildren(...nodes);
}
