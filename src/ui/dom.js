// 按鈕的點法（2027-01-02 Steve：手機很容易摸到螢幕就進入遊戲）：按下、在同一顆上放開才算。
// 以前手指一碰到就算，滑頁面會按到、想反悔滑開也來不及，換頁後放開手指還會點到新頁面上的鈕。
const SLIP = 18, SAME_MS = 400;                         // 滑動超過幾像素不算；換頁後同一個位置多久內的連點不算
let last = { t: -1e9, x: 0, y: 0, el: null, key: '' };
export const tapHook = { fn: null };                    // 真的按到時叫一下（main.js 放按鈕聲）
const keyOf = (el) => el.textContent.replace(/[\d\s]/g, '');
export function onTap(el, fn) {
  let d = null;
  const fire = (e) => { if (el.disabled) return; last = { t: performance.now(), x: e.clientX || 0, y: e.clientY || 0, el, key: keyOf(el) }; if (tapHook.fn) tapHook.fn(el); fn(e); };
  el.addEventListener('pointerdown', (e) => {
    d = null; if (e.button) return;
    // 連點兩下，第一下已經換頁：第二下落在新頁面別的鈕上，不算（同一顆鈕重畫，例如 +1，照算）
    if (last.el !== el && !last.el?.isConnected && performance.now() - last.t < SAME_MS && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 60 && keyOf(el) !== last.key) return;
    d = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  el.addEventListener('pointercancel', () => { d = null; });      // 開始捲動頁面時瀏覽器會送這個
  el.addEventListener('pointerup', (e) => {
    const p = d; d = null; if (!p || p.id !== e.pointerId || Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLIP) return;
    const r = el.getBoundingClientRect(); if (e.clientX < r.left - 4 || e.clientX > r.right + 4 || e.clientY < r.top - 4 || e.clientY > r.bottom + 4) return;
    fire(e);
  });
  el.addEventListener('click', (e) => { if (!e.detail) fire(e); });      // 鍵盤 Enter、輔助工具
}

// 很小的 DOM 建立工具：h('div', {class:'x', onclick: fn}, '文字', 子元素…)
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (tag === 'button' && (k === 'onpointerdown' || k === 'onclick')) onTap(el, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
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
