// 帳號畫面（一步一頁）：建立帳號 → 抄救援碼；登入；忘記密碼用救援碼重設；已登入可同步、登出、刪除帳號。
// 網路與存檔同步在 net/account.js；登入後換成那個帳號自己的進度（net/switch.js），不會把這台的等級複製過去。
import { h, mount, onTap } from './dom.js?v=9e013b1a';
import * as acct from '../net/account.js?v=9e013b1a';

const field = (ph, type = 'text') => h('input', { class: 'nick', placeholder: ph, type, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
const errText = (r) => acct.ERR_TEXT[r.error] || '出了點問題，等一下再試';

export function renderAccount(root, ctx) {
  const page = (...kids) => mount(root, h('div', { class: 'card' }, ...kids));
  const back = (fn = ctx.onBack) => h('button', { class: 'link', onpointerdown: fn }, '返回');
  const busy = (btn, on) => { btn.disabled = on; btn.style.opacity = on ? 0.5 : 1; };

  function menu() {
    if (acct.loggedIn()) return mine();
    page(h('h1', {}, '帳號'),
      h('p', {}, '有帳號，進度就存在雲端，換電腦也能接著玩。', h('br'), '不登入也可以玩，進度只存在這台電腦。'),
      h('button', { class: 'go', onpointerdown: register }, '建立新帳號'),
      h('button', { class: 'go alt', onpointerdown: login }, '我有帳號，登入'),
      h('button', { class: 'link', onpointerdown: forgot }, '忘記密碼'),
      back());
  }

  function form(title, tip, inputs, label, run) {
    const msg = h('div', { class: 'msg' }, '');
    const btn = h('button', { class: 'go' }, label);
    onTap(btn, async () => {
      busy(btn, true); msg.textContent = '處理中…';
      const r = await run(...inputs.map((x) => x.value.trim()));
      busy(btn, false);
      msg.textContent = r && !r.ok ? errText(r) : '';
    });
    page(h('h1', {}, title), tip ? h('p', {}, tip) : null, ...inputs, btn, msg, back(menu));
    inputs[0].focus();
  }

  function register() {
    const u = field('帳號（英文字母或數字，3～16 個字）'), p = field('密碼（至少 4 個字）', 'password'), p2 = field('再打一次密碼', 'password');
    form('建立新帳號', '新帳號從第 1 關開始。不用填真名或 email，建好後不能改名，每台電腦最多建 2 個帳號。', [u, p, p2], '建立帳號', async (user, pw, pw2) => {
      if (pw !== pw2) return { ok: false, error: 'pw_twice' };
      const r = await acct.register(user, pw);
      if (r.ok) rescue(r.rescue);
      return r;
    });
  }

  // 救援碼只出現這一次：要按「我抄好了」才往下，避免小朋友直接跳過
  function rescue(code) {
    page(h('h1', {}, '帳號建立好了！'),
      h('p', {}, '請把下面這組「救援碼」抄在聯絡簿或拍照存起來。', h('br'), '忘記密碼時，要用它才能重設。', h('br'), h('b', {}, '這組碼只會出現這一次。')),
      h('div', { class: 'codeshow' }, code),
      h('button', { class: 'go', onclick: async () => (ctx.guestLv() ? startFrom() : ctx.onLoggedIn(await ctx.enter())) }, '我抄好了'));
  }

  // 沒登入時玩過：問一次要從頭開始（預設），還是把那份進度搬進新帳號（搬走，不是複製）
  function startFrom() {
    const go = (move) => async (e) => { root.querySelectorAll('button').forEach((b) => busy(b, true)); ctx.onLoggedIn(await ctx.enter(move)); };
    page(h('h1', {}, '從哪裡開始？'),
      h('button', { class: 'go', 'data-go': 'fresh', onclick: go(false) }, '從頭開始'),
      h('p', {}, '從 Lv1、第 1 關開始。沒登入時的進度會留著，登出就會回來。'),
      h('button', { class: 'go alt', 'data-go': 'move', onclick: go(true) }, '搬進原本的進度'),
      h('p', {}, `沒登入時玩到 Lv${ctx.guestLv()}，等級和裝備整份搬進這個帳號。`));
  }

  // 登入成功還要拿得到那個帳號的進度才算；拿不到就留在這頁說明
  async function signIn(r) {
    if (!r.ok) return r;
    const s = await ctx.enter();
    if (s.ok) ctx.onLoggedIn(s);
    return s;
  }

  function login() {
    const u = field('帳號'), p = field('密碼', 'password');
    form('登入', '登入後會換成這個帳號的進度。', [u, p], '登入', async (user, pw) => {
      return signIn(await acct.login(user, pw));
    });
  }

  function forgot() {
    const u = field('帳號'), c = field('救援碼（例：K7QM-3PXA-9TRE）'), p = field('新密碼（至少 4 個字）', 'password');
    form('用救援碼重設密碼', '救援碼是建立帳號時抄下來的那組。真的找不到，請找老師幫忙重設。', [u, c, p], '重設密碼並登入', async (user, code, pw) => {
      return signIn(await acct.resetWithRescue(user, code, pw));
    });
  }

  function mine() {
    const msg = h('div', { class: 'msg' }, ctx.note || '');
    page(h('h1', {}, '我的帳號'),
      h('div', { class: 'statrow' }, h('span', {}, `帳號 ${acct.user()}`), h('span', {}, '雲端存檔：開啟')),
      h('p', {}, '每打完一局、升級之後都會自動存到雲端。'),
      h('button', { class: 'go alt', onpointerdown: async () => { msg.textContent = '同步中…'; const s = await ctx.sync(); msg.textContent = s.note || '已同步'; ctx.onSynced(s); } }, '立刻同步'),
      h('button', { class: 'go alt', onclick: async (e) => { busy(e.currentTarget, true); const ok = await ctx.flush(); await acct.logout(); ctx.onLoggedOut(!ok); } }, '登出'),
      h('button', { class: 'link', onpointerdown: removeAsk }, '刪除帳號'),
      msg, back());
  }

  // 刪除帳號：要再打一次密碼，按鈕是紅色的（不用瀏覽器內建的確認框）
  function removeAsk() {
    const p = field('輸入密碼確認', 'password'), msg = h('div', { class: 'msg' }, '');
    const btn = h('button', { class: 'go danger' }, '確定刪除帳號');
    onTap(btn, async () => {
      busy(btn, true);
      const r = await acct.deleteAccount(p.value);
      busy(btn, false);
      if (r.ok) ctx.onDeleted();
      else msg.textContent = errText(r);
    });
    page(h('h1', {}, '刪除帳號'),
      h('p', {}, '這個帳號的等級、裝備和雲端存檔會一起刪掉，不能復原。', h('br'), '沒登入時玩的進度不受影響。'),
      p, btn, msg, back(mine));
  }

  menu();
}
