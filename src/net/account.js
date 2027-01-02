// 帳號網路層：登入狀態、雲端存檔上傳下載、同一個帳號的兩份進度挑多的那份（換人在 net/switch.js）。連不上就安靜失敗，不影響遊戲。
// 後端規則見 functions/_lib/acct.js。沒登入就跟以前一樣只存在這台電腦。
import { getCid, setCid, devId } from './rank.js?v=9e013b1a';

const TOKEN_KEY = 'shadow-td-token', USER_KEY = 'shadow-td-user', BAK_KEY = 'shadow-td-local-backup';
const mem = {};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } },
  set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { if (v === null) delete mem[k]; else mem[k] = v; } },
};

export const ERR_TEXT = {
  user_format: '帳號要 3～16 個英文字母、數字或底線', pw_format: '密碼至少 4 個字', taken: '這個帳號已經有人用了，換一個', dev_limit: '這台電腦最多只能建 2 個帳號，請用已經建好的帳號登入',
  wrong: '帳號或密碼不對', rate: '試太多次了，等 10 分鐘再試', offline: '連不上網路，等一下再試', login: '登入過期了，請重新登入',
  pw_twice: '兩次密碼不一樣', too_big: '存檔太大，傳不上去', save_format: '存檔格式不對', server: '伺服器忙不過來，等一下再試', format: '資料格式不對',
};

export const user = () => store.get(USER_KEY) || '';
export const loggedIn = () => !!store.get(TOKEN_KEY);

// 逾時訊號：舊瀏覽器沒有 AbortSignal.timeout 就不設逾時（行為跟以前一樣）
const timeoutSignal = (ms) => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

export async function call(method, action, body) {
  try {
    const headers = { 'Content-Type': 'application/json' };
    const t = store.get(TOKEN_KEY);
    if (t) headers['X-Session-Token'] = t;
    const r = await fetch('/api/acct/' + action, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', keepalive: method === 'POST', signal: timeoutSignal(action === 'register' || action === 'delete' ? 25000 : 15000) });   // 網路掛住最多等這麼久，帳號畫面才不會一直轉圈
    const j = await r.json().catch(() => ({ ok: false, error: 'server' }));
    if (j.error === 'login') { store.set(TOKEN_KEY, null); store.set(USER_KEY, null); }   // 憑證失效就當作登出
    return j;
  } catch (e) { return { ok: false, error: 'offline' }; }
}

function remember(r) {
  if (r.ok && r.token) { store.set(TOKEN_KEY, r.token); store.set(USER_KEY, r.username); }
  return r;
}

export const register = async (username, password) => remember(await call('POST', 'register', { username, password, cid: devId() }));
export const login = async (username, password) => remember(await call('POST', 'login', { username, password }));
export const resetWithRescue = async (username, rescue, password) => remember(await call('POST', 'reset', { username, rescue, password }));
export const dropSession = () => { store.set(TOKEN_KEY, null); store.set(USER_KEY, null); };
export async function logout() {
  await call('POST', 'logout');
  store.set(TOKEN_KEY, null); store.set(USER_KEY, null);
}
export async function deleteAccount(password) {
  const r = await call('POST', 'delete', { password });
  if (r.ok) { store.set(TOKEN_KEY, null); store.set(USER_KEY, null); }
  return r;
}

// 進度比較：通關關數（兩種模式取高）→ 人物等級 → 玩過幾局。所有成長都是累積的，數字大的就是進度多的
export const progressOf = (p) => (p ? [Math.max(p.cleared | 0, p.funCleared | 0), p.lv | 0, p.runs | 0] : [-1, -1, -1]);
export function moreProgress(a, b) {
  const x = progressOf(a), y = progressOf(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? a : b;
  return a;
}

// 同一個帳號的同步（這台的進度一定要是這個帳號的，由 main.js 把關）：雲端與這台電腦挑進度多的那份；沒選到的那份留在本機備份（shadow-td-local-backup），不刪
// 回傳 { profile, from: 'cloud'|'local', note }。cloudLoad(p) 負責把雲端的存檔驗證並轉成新格式（profile.js 的 migrate）
export async function syncOnLogin(local, cloudLoad) {
  const r = await call('GET', 'save');
  if (!r.ok) return { profile: local, from: 'local', note: ERR_TEXT[r.error] || '' };
  const cloud = r.save && r.save.profile ? cloudLoad(r.save.profile) : null;
  if (r.save && r.save.cid) setCid(r.save.cid);              // 換電腦登入：排行榜還是同一個人
  const pick = cloud ? moreProgress(cloud, local) : local;
  if (pick === cloud) {
    store.set(BAK_KEY, JSON.stringify(local));
    await pushSave(cloud, true);
    return { profile: cloud, from: 'cloud', note: '已載入雲端進度' };
  }
  if (cloud) store.set(BAK_KEY, JSON.stringify(cloud));
  await pushSave(local, true);
  return { profile: local, from: 'local', note: cloud ? '這台電腦的進度比較多，已存到雲端' : '已把這台電腦的進度存到雲端' };
}

// 上傳存檔：結算、升級、離開頁面時呼叫。雲端比較新（別台電腦玩過）會回 stale，這時由呼叫端決定要不要重新同步
export async function pushSave(profile, force = false) {
  if (!loggedIn()) return { ok: false, error: 'login' };
  return call('POST', 'save', { profile, cid: getCid(), force });
}
