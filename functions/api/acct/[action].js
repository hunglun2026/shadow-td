// /api/acct/<動作>：帳號與雲端存檔。規則與 KV 結構見 functions/_lib/acct.js
//   POST register {username,password}           → {ok, token, username, rescue}  救援碼只在這裡出現一次
//   POST login    {username,password}           → {ok, token, username}
//   POST logout                                 → {ok}
//   GET  save                                   → {ok, save:{profile,cid,updated}|null}
//   POST save     {profile,cid}                 → {ok} 或 {ok:false, error:'stale'}（雲端比較新）
//   POST reset    {username,rescue,password}    → {ok, token, username}  用救援碼重設密碼
//   POST delete   {password}                    → {ok}  刪除帳號、雲端存檔與排行榜上的綽號（當事人可要求刪除）
//   POST admin    {key,username,password}       → {ok}  管理員重設密碼（tools/admin_acct.mjs 呼叫）
// 驗證：header X-Session-Token。錯誤一律 {ok:false, error:代碼}，畫面用代碼換成中文。
import {
  json, fail, answer, ApiError, readBody, normUser, checkPw, makeSecret, matches, newRescue, normRescue,
  issueSession, requireUser, ipOf, regAllowed, devOk, devUsed, guardKeys, guardOk, guardFail, checkSave,
} from '../../_lib/acct.js';
import { sha, playerId, eraseFromBoard } from '../../_lib/lb.js';

const POST = {
  async register(request, kv) {
    const b = await readBody(request);
    const user = normUser(b.username), pw = checkPw(b.password), userLc = user.toLowerCase();
    if (await kv.get('u:' + userLc)) throw new ApiError('taken', 409);
    const cid = String(b.cid || '');
    if (!/^[A-Za-z0-9_-]{8,40}$/.test(cid)) throw new ApiError('format', 400);
    if (!(await devOk(kv, cid))) throw new ApiError('dev_limit', 403);
    if (!(await regAllowed(kv, ipOf(request)))) throw new ApiError('rate', 429);
    const rescue = newRescue();
    const p = await makeSecret(pw), r = await makeSecret(normRescue(rescue));
    const rec = { username: user, salt: p.salt, hash: p.hash, rsalt: r.salt, rhash: r.hash, created: Date.now() };
    await kv.put('u:' + userLc, JSON.stringify(rec));
    await devUsed(kv, cid);
    return { ok: true, token: await issueSession(kv, userLc, rec.created), username: user, rescue };
  },

  async login(request, kv) {
    const b = await readBody(request);
    const userLc = String(b.username || '').trim().toLowerCase().slice(0, 32);
    const keys = guardKeys(userLc, ipOf(request));
    if (!(await guardOk(kv, keys))) throw new ApiError('rate', 429);
    const rec = /^[a-z0-9_]{3,16}$/.test(userLc) ? await kv.get('u:' + userLc, 'json') : null;
    if (!(await matches(String(b.password || ''), rec && rec.salt, rec && rec.hash))) { await guardFail(kv, keys); throw new ApiError('wrong', 401); }
    return { ok: true, token: await issueSession(kv, userLc, rec.created), username: rec.username };
  },

  async logout(request, kv) {
    const t = request.headers.get('X-Session-Token') || '';
    if (/^[0-9a-f]{64}$/.test(t)) await kv.delete('t:' + t);
    return { ok: true };
  },

  async save(request, kv) {
    const { userLc } = await requireUser(request, kv);
    const b = await readBody(request);
    const text = checkSave(b);
    const old = await kv.get('s:' + userLc, 'json');
    if (old && old.profile && b.force !== true && (old.profile.runs | 0) > (b.profile.runs | 0)) return { ok: false, error: 'stale' };
    await kv.put('s:' + userLc, text);
    return { ok: true };
  },

  async reset(request, kv) {
    const b = await readBody(request);
    const user = normUser(b.username), pw = checkPw(b.password), userLc = user.toLowerCase();
    const keys = guardKeys(userLc, ipOf(request));
    if (!(await guardOk(kv, keys))) throw new ApiError('rate', 429);
    const rec = await kv.get('u:' + userLc, 'json');
    if (!(await matches(normRescue(b.rescue), rec && rec.rsalt, rec && rec.rhash))) { await guardFail(kv, keys); throw new ApiError('wrong', 401); }
    const p = await makeSecret(pw);
    const created = Date.now();                                  // 換掉 created：舊裝置上的登入全部失效
    await kv.put('u:' + userLc, JSON.stringify({ ...rec, salt: p.salt, hash: p.hash, created }));
    return { ok: true, token: await issueSession(kv, userLc, created), username: rec.username };
  },

  async delete(request, kv, env) {
    const { userLc, rec, token } = await requireUser(request, kv);
    const b = await readBody(request);
    const keys = guardKeys(userLc, ipOf(request));
    if (!(await guardOk(kv, keys))) throw new ApiError('rate', 429);
    if (!(await matches(String(b.password || ''), rec.salt, rec.hash))) { await guardFail(kv, keys); throw new ApiError('wrong', 401); }
    const save = await kv.get('s:' + userLc, 'json');                  // 先讀存檔：裡面有排行榜用的裝置識別碼
    if (env.SCORES && save && /^[A-Za-z0-9_-]{8,40}$/.test(save.cid || '')) await eraseFromBoard(env.SCORES, await playerId(save.cid));
    await kv.delete('s:' + userLc);
    await kv.delete('t:' + token);
    await kv.delete('u:' + userLc);
    return { ok: true };
  },

  async admin(request, kv, env) {
    const b = await readBody(request);
    if (!env.ADMIN_KEY || typeof b.key !== 'string' || (await sha('k|' + b.key)) !== (await sha('k|' + env.ADMIN_KEY))) throw new ApiError('forbidden', 403);
    const userLc = normUser(b.username).toLowerCase(), pw = checkPw(b.password);
    const rec = await kv.get('u:' + userLc, 'json');
    if (!rec) throw new ApiError('no_user', 404);
    const p = await makeSecret(pw);
    await kv.put('u:' + userLc, JSON.stringify({ ...rec, salt: p.salt, hash: p.hash, created: Date.now() }));
    return { ok: true };
  },
};

export async function onRequest({ request, env, params }) {
  try {
    const kv = env.ACCOUNTS;
    if (!kv) return fail('server', 500);
    const action = params.action;
    if (request.method === 'GET' && action === 'save') {
      const { userLc } = await requireUser(request, kv);
      return json({ ok: true, save: await kv.get('s:' + userLc, 'json') });
    }
    if (request.method === 'POST' && Object.prototype.hasOwnProperty.call(POST, action)) return json(await POST[action](request, kv, env));
    return fail('method', 405);
  } catch (e) {
    return answer(e);
  }
}
