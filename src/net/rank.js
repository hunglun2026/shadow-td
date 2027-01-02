// 排行榜網路層：送成績、讀榜、檢舉。連不上就安靜失敗，不影響遊戲。後端規則見 functions/_lib/lb.js。
import { nameProblem } from '../core/names.js?v=9e013b1a';

const CID_KEY = 'shadow-td-cid', PID_KEY = 'shadow-td-pid';
const mem = {};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
};

// 裝置識別碼：第一次產生一組隨機字串。換瀏覽器或清資料就是新玩家（沒有登入）
export function getCid() {
  let c = store.get(CID_KEY);
  if (!c || !/^[A-Za-z0-9_-]{8,40}$/.test(c)) {
    const a = new Uint8Array(18);
    (self.crypto || window.crypto).getRandomValues(a);
    c = [...a].map((x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
    store.set(CID_KEY, c);
  }
  return c;
}
export const myId = () => store.get(PID_KEY) || '';
// 登入雲端帳號時沿用帳號原本的識別碼，換電腦排行榜還是同一個人
export function setCid(c) { if (/^[A-Za-z0-9_-]{8,40}$/.test(c || '') && c !== store.get(CID_KEY)) { store.set(CID_KEY, c); store.set(PID_KEY, ''); } }

export function newCid() { store.set(CID_KEY, ''); store.set(PID_KEY, ''); return getCid(); }
// 這台電腦的識別碼（限制一台最多建 2 個帳號用）：不跟著帳號換
export function devId() { let d = store.get('shadow-td-dev'); if (!d) { d = getCid(); store.set('shadow-td-dev', d); } return d; }

// 逾時訊號：舊瀏覽器沒有 AbortSignal.timeout 就不設逾時
const timeoutSignal = (ms) => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

async function post(path, body) {
  try {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', signal: timeoutSignal(15000) });
    const j = await r.json().catch(() => ({ ok: false, error: 'server' }));
    return j;
  } catch (e) { return { ok: false, error: 'offline' }; }
}

// 榜的種類：'normal' 答題榜、'fun' 完全娛樂榜、'tower' 試煉塔榜（2026-12-18，送的是最高層數）
const VALUE = { normal: (p) => p.cleared, fun: (p) => p.funCleared, tower: (p) => p.towerBest | 0 };
// 送成績：沒有綽號或綽號不合格就不送（回傳 skipped）
export async function submitScore(profile, mode = 'normal') {
  if (/[?&]debug/.test(location.search)) return { ok: false, skipped: true };   // 自動測試（網址帶 debug）不送成績，不然測試的假名字會上正式排行榜
  const cleared = (VALUE[mode] || VALUE.normal)(profile);
  if (!profile.name || nameProblem(profile.name) || !(cleared >= 1)) return { ok: false, skipped: true };
  const r = await post('/api/score', { cid: getCid(), name: profile.name, cleared, ...(mode !== 'normal' ? { mode } : {}) });
  if (r.ok && r.id) store.set(PID_KEY, r.id);
  return r;
}

export async function fetchTop(mode = 'normal') {
  try {
    const r = await fetch(mode !== 'normal' ? `/api/top?mode=${mode}` : '/api/top', { cache: 'no-store', signal: timeoutSignal(15000) });
    const j = await r.json();
    return j.ok ? j.list : null;
  } catch (e) { return null; }
}

export const reportPlayer = (target, why, mode = 'normal') => post('/api/report', { cid: getCid(), target, why, ...(mode !== 'normal' ? { mode } : {}) });

// 錯誤代碼 → 給學生看的白話
export const ERR_TEXT = {
  not_eligible: '要通關 3 關、而且帳號建立滿 1 天，才能檢舉',
  daily_limit: '今天的檢舉次數用完了（一天 3 次）',
  dup: '你已經檢舉過這位了',
  self: '不能檢舉自己',
  not_found: '這位已經不在榜上了',
  report_banned: '你之前的檢舉被判定不實，暫時不能檢舉',
  cleared_before: '這個綽號已經有人看過，沒有問題',
  rate: '操作太快了，等一下再試',
  offline: '連不上網路，晚點再試',
  name: '綽號不能用，換一個才能上榜',
  banned: '這個帳號不能上榜',
};
