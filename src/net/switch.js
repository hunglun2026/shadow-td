// 換人：登入、登出、刪帳號時，把正在玩的進度換成那個人的。規則（2027-01-02 Steve）：
//   新帳號從頭開始；登入只拿那個帳號自己的進度；登出回到沒登入時的進度。別人的進度不會複製過去，也不拿來比大小。
import { call, moreProgress, pushSave } from './account.js?v=9e013b1a';
import { getCid, setCid, newCid } from './rank.js?v=9e013b1a';
import { newProfile, parseProfile, saveProfile } from '../meta/profile.js?v=9e013b1a';
import { OWNER_KEY, low, stash, peek, drop, putExtra } from '../meta/slots.js?v=9e013b1a';

function seat(storage, owner, profile, cid, x) {
  saveProfile(storage, profile);
  storage.setItem(OWNER_KEY, owner);
  if (cid) setCid(cid); else newCid();                        // 排行榜識別碼也各人一組
  if (x) putExtra(storage, x);
  return profile;
}

// 換成帳號 username 的進度。cur＝{ owner, profile } 現在這份；move＝把沒登入時的進度「搬」過去（搬走就沒了，不是複製；只限全新帳號）
// 讀不到雲端就什麼都不動，回 { ok:false, error }：寧可請他再登入一次，也不要拿錯進度
export async function enterAccount(storage, username, cur, move = false) {
  const r = await call('GET', 'save'), me = low(username);
  if (!r.ok) return r;
  const raw = r.save && r.save.profile, cloud = raw ? parseProfile(raw) : null;
  if (raw && !cloud) return { ok: false, error: 'save_format' };
  const left = peek(storage, me), mine = cur.owner === me ? { profile: cur.profile, cid: getCid() } : left && { ...left, profile: parseProfile(left.profile) };   // 這台留著的「同一個帳號」的進度（上次沒傳上去）
  const local = mine && mine.profile ? mine : null;
  const take = move && cur.owner === '' && !cloud && !local;
  const oldCid = getCid();
  if (take) drop(storage, '');
  else if (cur.owner !== me) stash(storage, cur.owner, cur.profile, oldCid);
  const profile = take ? cur.profile : cloud && local ? moreProgress(cloud, local.profile) : cloud || (local && local.profile) || newProfile();
  const cid = (r.save && r.save.cid) || (take ? oldCid : local && local.cid);
  seat(storage, me, profile, cid, take || cur.owner === me ? null : (left && left.x) || {});
  const up = await pushSave(profile, true);
  if (up.ok) drop(storage, me);
  return { ok: true, profile, owner: me, note: cloud ? '已載入雲端進度' : take ? '進度已經搬進這個帳號' : '從第 1 關開始' };
}

// 離開帳號：回到沒登入時的進度。keep＝最後一次沒傳上雲端，先留在這台，下次登入同一個帳號再補傳
export function leaveAccount(storage, cur, keep) {
  if (cur.owner === '') return cur;
  if (keep) stash(storage, cur.owner, cur.profile, getCid()); else drop(storage, cur.owner);
  const g = peek(storage, ''), p = (g && parseProfile(g.profile)) || newProfile();
  seat(storage, '', p, g && g.cid, (g && g.x) || {});
  drop(storage, '');
  return { owner: '', profile: p };
}
