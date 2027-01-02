// 一台電腦上的好幾份進度：沒登入的一份、每個帳號各一份，各有主人，絕不互相複製或比大小。
// SAVE_KEY 放「正在玩的那份」，OWNER_KEY 記它是誰的（''＝沒登入、其他＝帳號小寫）；沒在玩的收進 slot。純函式，Node 可測（tools/test_slots.mjs）。
export const OWNER_KEY = 'shadow-td-owner';
export const low = (u) => String(u || '').toLowerCase();
const slotKey = (owner) => 'shadow-td-slot:' + owner;
const EXTRA = ['shadow-td-lost', 'shadow-td-best', 'shadow-td-coach', 'shadow-td-coach-q'];   // 跟著人走的小紀錄：連輸幾次、最快時間、帶路看過沒

// 正在玩的這份是誰的。舊版沒有記主人：那時有登入的就是那個帳號的
export function ownerOf(storage, user) {
  let o = storage.getItem(OWNER_KEY);
  if (o === null || o === undefined) { o = low(user); storage.setItem(OWNER_KEY, o); }
  return o;
}

export function stash(storage, owner, profile, cid) {
  const x = {};
  for (const k of EXTRA) x[k] = storage.getItem(k) || '';
  storage.setItem(slotKey(owner), JSON.stringify({ profile, cid, x }));
}
export function peek(storage, owner) {
  try { const s = JSON.parse(storage.getItem(slotKey(owner)) || 'null'); return s && s.profile ? s : null; } catch (e) { return null; }
}
export const drop = (storage, owner) => storage.setItem(slotKey(owner), '');
export function putExtra(storage, x = {}) { for (const k of EXTRA) storage.setItem(k, x[k] || ''); }
