// 符咒守護者帳號與雲端存檔（Steve 2026-12-10 定案：帳號＋密碼、不登入也能玩、救援碼＋管理員重設、登入時用進度多的那份）
// 綁定：env.ACCOUNTS（KV，跟排行榜的 SCORES 分開）、env.ADMIN_KEY（管理金鑰，只放環境變數）
// 做法沿用 9x9game 的 mul99-api：PBKDF2-SHA256 加鹽、隨機登入憑證、KV 計次擋猜密碼。不收 email 等個資。
//
// KV 資料：
//   u:<帳號小寫>   {username, salt, hash, rsalt, rhash, created}：hash 是密碼、rhash 是救援碼（都只存雜湊）
//   t:<憑證>       "<帳號小寫>|<created>"（30 天自動過期；帳號刪掉重建後舊憑證對不上就失效）
//   s:<帳號小寫>   雲端存檔 {profile, cid, updated}：profile 是整份玩家存檔、cid 是排行榜玩家 id
//   rl:*           計次（自動過期）
import { json, fail } from './lb.js';

const SESSION_TTL = 60 * 60 * 24 * 30;
const ITER = 100000;
const MAX_SAVE = 32 * 1024;                 // 一份存檔實際約 2KB，留很多餘裕
const RL = { regMax: 60, regWin: 3600, loginMax: 8, loginWin: 600, ipFailMax: 120, ipFailWin: 3600, acctFailMax: 50, acctFailWin: 86400 };
const RESCUE_ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // 救援碼不用 0 1 O I L，抄寫不會看錯

export { json, fail };
export class ApiError extends Error { constructor(code, status = 400) { super(code); this.code = code; this.status = status; } }
export const answer = (e) => (e instanceof ApiError ? fail(e.code, e.status) : fail('server', 500));   // 錯誤只回代碼，不洩漏堆疊

export async function readBody(request) {
  if (!(request.headers.get('content-type') || '').includes('json')) throw new ApiError('format');
  const text = await request.text();
  if (text.length > MAX_SAVE + 1024) throw new ApiError('too_big', 413);
  try { const b = JSON.parse(text); if (b && typeof b === 'object') return b; } catch (e) { /* 落到下面 */ }
  throw new ApiError('format');
}

export function normUser(raw) {
  const u = String(raw || '').trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(u)) throw new ApiError('user_format');
  return u;
}
export function checkPw(raw) {
  const pw = String(raw || '');
  if (pw.length < 4 || pw.length > 64) throw new ApiError('pw_format');
  return pw;
}

// ---- 雜湊 ----
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function pbkdf2(text, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(text), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, key, 256));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
export async function makeSecret(text) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: b64(salt), hash: b64(await pbkdf2(text, salt)) };
}
export async function matches(text, salt, hash) {
  const got = await pbkdf2(text, salt ? unb64(salt) : new Uint8Array(16));   // 帳號不存在也照算一次，回應時間差不多，不給人探測
  return !!hash && same(got, unb64(hash));
}
export function newRescue() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  const s = [...b].map((x) => RESCUE_ALPHA[x % RESCUE_ALPHA.length]).join('');
  return s.match(/.{4}/g).join('-');                       // 例：K7QM-3PXA-9TRE
}
export const normRescue = (s) => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');

// ---- 登入憑證 ----
export async function issueSession(kv, userLc, created) {
  const t = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, '0')).join('');
  await kv.put('t:' + t, userLc + '|' + created, { expirationTtl: SESSION_TTL });
  return t;
}
export async function requireUser(request, kv) {
  const token = request.headers.get('X-Session-Token') || '';
  if (!/^[0-9a-f]{64}$/.test(token)) throw new ApiError('login', 401);
  const v = await kv.get('t:' + token);
  if (!v) throw new ApiError('login', 401);
  const [userLc, created] = v.split('|');
  const rec = await kv.get('u:' + userLc, 'json');
  if (!rec || String(rec.created) !== created) throw new ApiError('login', 401);
  return { userLc, rec, token };
}

// ---- 計次（KV 最終一致，只求擋暴力猜測與灌帳號）----
export const ipOf = (request) => request.headers.get('CF-Connecting-IP') || 'unknown';
const count = async (kv, k) => parseInt(await kv.get(k), 10) || 0;
const hit = async (kv, k, ttl) => kv.put(k, String((await count(kv, k)) + 1), { expirationTtl: Math.max(60, ttl) });
// 每台裝置（cid）最多建 2 個帳號：計數永久保留，刪帳號不會多出名額。清瀏覽器資料可以繞過，這裡擋的是「小朋友一直建」，不是防駭
export const DEV_MAX = 2;
export const devOk = async (kv, cid) => (await count(kv, 'dev:' + cid)) < DEV_MAX;
export const devUsed = async (kv, cid) => kv.put('dev:' + cid, String((await count(kv, 'dev:' + cid)) + 1));
export async function regAllowed(kv, ip) {
  const k = 'rl:reg:' + ip;
  if (await count(kv, k) >= RL.regMax) return false;
  await hit(kv, k, RL.regWin);
  return true;
}
// 猜密碼（登入或救援碼）：同帳號同 IP 8 次鎖 10 分鐘、同 IP 一小時 120 次、同帳號一天 50 次
export function guardKeys(userLc, ip) {
  return [['rl:login:' + userLc.slice(0, 32) + ':' + ip, RL.loginMax, RL.loginWin], ['rl:ipfail:' + ip, RL.ipFailMax, RL.ipFailWin], ['rl:acct:' + userLc.slice(0, 32), RL.acctFailMax, RL.acctFailWin]];
}
export async function guardOk(kv, keys) {
  for (const [k, max] of keys) if (await count(kv, k) >= max) return false;
  return true;
}
export async function guardFail(kv, keys) { for (const [k, , ttl] of keys) await hit(kv, k, ttl); }

// ---- 雲端存檔 ----
// 進度只會增加（所有成長永久累積），所以「玩過幾局」比較少的就是舊裝置傳來的，拒收，不讓它蓋掉新進度
export function checkSave(b) {
  const p = b && b.profile;
  if (!p || typeof p !== 'object' || !(p.v >= 1) || !(p.runs >= 0)) throw new ApiError('save_format');
  const cid = typeof b.cid === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(b.cid) ? b.cid : '';   // 跟 src/net/rank.js 的 getCid 同格式
  const text = JSON.stringify({ profile: p, cid, updated: Date.now() });
  if (text.length > MAX_SAVE) throw new ApiError('too_big', 413);
  return text;
}
