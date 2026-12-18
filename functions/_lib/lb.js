// 符咒守護者排行榜（單一榜，依「已通關關數」排名）。綁定：env.SCORES（KV）、env.ADMIN_KEY（管理金鑰，只放環境變數）
//
// KV 資料結構（不掃全表）：
//   board        前 KEEP 名 [{h,n,c,t,x}]：h 玩家雜湊 id、n 綽號、c 已通關關數、t 達到的時間、x=1 代表被檢舉隱藏
//   fboard／pf:<h>  完全娛樂榜（2026-12-17）：結構同 board／p:<h>，各榜互相獨立；綽號檢舉、封鎖、刪帳號所有榜一起處理
//   tboard／pt:<h>  試煉塔榜（2026-12-18）：c 存最高層數（不是關數），上限與防亂送的速度另外算（TOWER_*）
//   p:<h>        玩家 {n,c,t,f,rs,ban}：f 第一次出現時間、rs 亂檢舉警告次數、ban 被管理員封鎖
//   rp:<h>       被檢舉紀錄 {n,by:[{r,ip,why,ts}],hid,ok}：by 每筆是一位檢舉者；ok 是管理員複查後放行的綽號
//   rq           待複查名單（被檢舉過的玩家 id，最多 100 筆）
//   rd:<r>:<h>   檢舉者 r 已經檢舉過 h（擋重複）
//   rc:<r>:<日>  檢舉者每天檢舉次數
//   ri:<ip>      同 IP 最近寫入時間（冷卻）、rh:<h>:<小時> 同玩家每小時寫入次數
// 說明：board 是讀改寫、沒有交易；兩個請求同一瞬間寫入，後寫者可能蓋掉前者，但 p:<h> 才是真相，
//   下一次提交會把玩家補回榜單，所以會自癒。KV 最終一致，榜單落後數十秒是可接受的。
import { cleanName } from '../../src/core/names.js';

export const KEEP = 200;               // 榜單最多保留幾筆
export const TOP_N = 50;               // 對外只給前 50 名
export const MAX_STAGE = 200;
export const FIRST_CAP = 50;           // 第一次上傳最多收到第幾關（舊存檔補登用）
export const SEC_PER_STAGE = 150;      // 每多通關一關，至少要隔這麼多秒（一關實際約 4~5 分鐘）
export const BANK_MAX = 5;             // 最多累積幾關的額度（不能放著不玩一次補上一大堆）
export const TOWER_MAX = 100000;       // 試煉塔最高收幾層
export const TOWER_FIRST_CAP = 150;    // 第一次上傳最多收到第幾層
export const SEC_PER_FLOOR = 12;       // 試煉塔每多一層至少隔幾秒（一層實際 16 秒）
export const TOWER_BANK = 60;          // 試煉塔最多累積幾層的額度
export const REPORT = {
  hideAt: 3,                           // 要幾位不同玩家、不同網路位址檢舉才會自動隱藏
  minCleared: 3,                       // 檢舉者至少通關幾關
  minAgeMs: 24 * 3600 * 1000,          // 檢舉者帳號至少存在多久
  perDay: 3,                           // 每人每天最多檢舉幾次
  strikesMax: 2,                       // 被判亂檢舉幾次後，不能再檢舉
  reasons: ['bad', 'private', 'other'], // 髒話或不雅、個資（電話網址帳號）、其他；只能選，不能自由打字
};

export function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
export const fail = (error, status = 400) => json({ ok: false, error }, status);

export async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export const playerId = async (cid) => (await sha('cid|' + cid)).slice(0, 16);
// 模式：'n' 答題榜（預設）、'f' 完全娛樂榜、't' 試煉塔榜（層數）
export const MODES = ['n', 'f', 't'];
export const modeOf = (v) => (v === 'fun' || v === 'f' ? 'f' : v === 'tower' || v === 't' ? 't' : 'n');
const BK = (m) => ({ f: 'fboard', t: 'tboard' }[m] || 'board');
const PK = (m, h) => ({ f: 'pf:', t: 'pt:' }[m] || 'p:') + h;
const PACE = (m) => (m === 't' ? { first: TOWER_FIRST_CAP, sec: SEC_PER_FLOOR, bank: TOWER_BANK } : { first: FIRST_CAP, sec: SEC_PER_STAGE, bank: BANK_MAX });
// 這位玩家在所有榜的個人紀錄（檢舉資格、封鎖判斷用）
const allRecs = async (kv, h) => (await Promise.all(MODES.map((m) => getJson(kv, PK(m, h), null)))).filter(Boolean);
const isInt = (v) => Number.isInteger(v);
const CID = /^[A-Za-z0-9_-]{8,40}$/;
const PID = /^[0-9a-f]{16}$/;

async function getJson(kv, key, dflt) {
  const v = await kv.get(key, { type: 'json' });
  return v === null || v === undefined ? dflt : v;
}
const putJson = (kv, key, val, opt) => kv.put(key, JSON.stringify(val), opt);

// 同玩家只留一筆；先通關多的在前，同關數先達到的在前
function upsert(board, entry) {
  const i = board.findIndex((e) => e.h === entry.h);
  if (i >= 0) board.splice(i, 1);
  board.push(entry);
  board.sort((a, b) => b.c - a.c || a.t - b.t);
  if (board.length > KEEP) board.length = KEEP;
}
const visible = (board) => board.filter((e) => !e.x);

export function validateScore(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return 'format';
  if (typeof b.cid !== 'string' || !CID.test(b.cid)) return 'format';
  if (typeof b.name !== 'string') return 'format';
  if (b.mode !== undefined && b.mode !== 'fun' && b.mode !== 'normal' && b.mode !== 'tower') return 'format';
  if (!isInt(b.cleared) || b.cleared < 0 || b.cleared > (b.mode === 'tower' ? TOWER_MAX : MAX_STAGE)) return 'range';
  return null;
}

// 送出成績。伺服器自己決定「收到第幾關」：不會一次跳太多（防亂送），綽號不合格就拒絕
export async function recordScore(kv, h, name, cleared, now = Date.now(), mode = 'n') {
  mode = modeOf(mode);
  let p = await getJson(kv, PK(mode, h), null);
  if ((await allRecs(kv, h)).some((x) => x.ban)) return { ok: false, error: 'banned' };   // 任一個榜被封鎖就都不能上
  const first = !p, pace = PACE(mode);
  if (first) p = { n: name, c: 0, t: now, f: now, rs: 0 };
  let c = p.c;
  if (cleared > p.c) {
    if (first) c = Math.min(cleared, pace.first);
    else {
      const bank = Math.min(pace.bank, Math.floor((now - p.t) / (pace.sec * 1000)));
      c = Math.min(cleared, p.c + bank);
    }
  }
  if (c > p.c) { p.t = now; p.c = c; }                        // 這一關是現在通關的
  const renamed = p.n !== name;
  p.n = name;
  await putJson(kv, PK(mode, h), p);

  if (renamed) {                                                  // 改綽號：舊的檢舉不算，從頭來
    const rec = await getJson(kv, 'rp:' + h, null);
    if (rec && rec.n !== name) await kv.delete('rp:' + h);
  }
  const rec = await getJson(kv, 'rp:' + h, null);
  const hidden = !!(rec && rec.hid && rec.n === name);
  const board = await getJson(kv, BK(mode), []);
  upsert(board, { h, n: name, c: p.c, t: p.t, ...(hidden ? { x: 1 } : {}) });
  await putJson(kv, BK(mode), board);
  const vis = visible(board);
  const idx = vis.findIndex((e) => e.h === h);
  return { ok: true, cleared: p.c, accepted: p.c >= cleared, rank: idx >= 0 ? idx + 1 : null, hidden };
}

export async function topList(kv, mode = 'n') {
  const board = await getJson(kv, BK(modeOf(mode)), []);
  return visible(board).slice(0, TOP_N).map((e, i) => ({ rank: i + 1, id: e.h, name: e.n, cleared: e.c }));
}

// 速率限制：回傳 true 表示通過
export async function rateOk(kv, ip, h, now = Date.now()) {
  const ipKey = 'ri:' + (await sha('shadow-td|' + ip)).slice(0, 24);
  const last = Number(await kv.get(ipKey));
  if (last && now - last < 1500) return false;
  const hKey = 'rh:' + h + ':' + Math.floor(now / 3600000);
  const cnt = Number(await kv.get(hKey)) || 0;
  if (cnt >= 30) return false;
  await kv.put(ipKey, String(now), { expirationTtl: 60 });
  await kv.put(hKey, String(cnt + 1), { expirationTtl: 3700 });
  return true;
}

// ---- 檢舉 ----
// 回傳 { ok:true, hidden } 或 { ok:false, error }。檢舉不是隨便按的：要有資格、有次數限制、要多人多網路才生效
export async function reportPlayer(kv, ip, b, now = Date.now()) {
  if (!b || typeof b.cid !== 'string' || !CID.test(b.cid) || typeof b.target !== 'string' || !PID.test(b.target)) return { ok: false, error: 'format' };
  if (!REPORT.reasons.includes(b.why)) return { ok: false, error: 'reason' };
  const r = await playerId(b.cid);
  if (r === b.target) return { ok: false, error: 'self' };

  const mode = modeOf(b.mode);
  const recs = (await Promise.all(['n', 'f'].map((m) => getJson(kv, PK(m, r), null)))).filter(Boolean);   // 資格看答題榜或娛樂榜的通關數（塔的層數不算關數）
  const tw = await getJson(kv, PK('t', r), null);
  const me = recs.length ? { c: Math.max(...recs.map((x) => x.c)), f: Math.min(...recs.map((x) => x.f)), rs: Math.max(...recs.map((x) => x.rs || 0)), ban: recs.some((x) => x.ban) || !!(tw && tw.ban) } : null;
  if (!me) return { ok: false, error: 'not_eligible' };                         // 沒有成績紀錄的人不能檢舉
  if (me.ban || (me.rs || 0) >= REPORT.strikesMax) return { ok: false, error: 'report_banned' };
  if (me.c < REPORT.minCleared || now - me.f < REPORT.minAgeMs) return { ok: false, error: 'not_eligible' };

  const board = await getJson(kv, BK(mode), []);
  const target = board.find((e) => e.h === b.target);
  if (!target || target.x) return { ok: false, error: 'not_found' };            // 只能檢舉榜上看得到的人

  if (await kv.get('rd:' + r + ':' + b.target)) return { ok: false, error: 'dup' };
  const day = Math.floor(now / 86400000);
  const dKey = 'rc:' + r + ':' + day;
  const used = Number(await kv.get(dKey)) || 0;
  if (used >= REPORT.perDay) return { ok: false, error: 'daily_limit' };

  const ipH = (await sha('rip|' + ip)).slice(0, 16);
  let rec = await getJson(kv, 'rp:' + b.target, null);
  if (rec && rec.ok === target.n) return { ok: false, error: 'cleared_before' };  // 管理員看過這個綽號沒問題，不再受理
  if (!rec || rec.n !== target.n) rec = { n: target.n, by: [], hid: false };
  if (rec.by.some((x) => x.ip === ipH)) return { ok: false, error: 'dup' };     // 同一個網路只算一次

  rec.by.push({ r, ip: ipH, why: b.why, ts: now });
  const hid = !rec.hid && rec.by.length >= REPORT.hideAt;
  if (hid) {
    rec.hid = true;
    target.x = 1;
    await putJson(kv, BK(mode), board);
    for (const om of MODES.filter((m) => m !== mode)) {                             // 同一個綽號在其他榜也一起隱藏
      const ob = await getJson(kv, BK(om), []);
      let touched = false;
      for (const e of ob) if (e.h === b.target && e.n === target.n && !e.x) { e.x = 1; touched = true; }
      if (touched) await putJson(kv, BK(om), ob);
    }
  }
  await putJson(kv, 'rp:' + b.target, rec);
  await kv.put('rd:' + r + ':' + b.target, '1', { expirationTtl: 30 * 86400 });
  await kv.put(dKey, String(used + 1), { expirationTtl: 90000 });
  const rq = await getJson(kv, 'rq', []);
  if (!rq.includes(b.target)) { rq.push(b.target); if (rq.length > 100) rq.shift(); await putJson(kv, 'rq', rq); }
  return { ok: true, hidden: rec.hid };
}

// ---- 管理（要 ADMIN_KEY）----
// list：待複查名單；restore：複查後沒問題，放回榜上，並對檢舉者記一次警告（亂檢舉）；delete：確定不當，移出榜並封鎖
// 玩家刪除帳號時，把他在排行榜上的綽號與成績一併抹掉（隱私：當事人可要求刪除）。
// 被管理員封鎖（ban）的玩家保留 p:<h> 封鎖紀錄，不讓「刪帳號」變成解封的後門
export async function eraseFromBoard(kv, h) {
  if (!PID.test(h)) return false;
  for (const m of MODES) {
    const board = await getJson(kv, BK(m), []);
    if (board.some((x) => x.h === h)) await putJson(kv, BK(m), board.filter((x) => x.h !== h));
    const pl = await getJson(kv, PK(m, h), null);
    if (pl && !pl.ban) await kv.delete(PK(m, h));
  }
  await kv.delete('rp:' + h);                                                  // 被檢舉的紀錄（綽號與檢舉者雜湊）也一併刪，不然隱私說明就不成立
  const rq = await getJson(kv, 'rq', []);
  if (rq.includes(h)) await putJson(kv, 'rq', rq.filter((x) => x !== h));
  return true;
}

export async function adminAction(kv, b) {
  if (b.action === 'list') {
    const rq = await getJson(kv, 'rq', []);
    const out = [];
    for (const h of rq) {
      const rec = await getJson(kv, 'rp:' + h, null);
      if (rec) out.push({ id: h, name: rec.n, hidden: rec.hid, reports: rec.by.length, why: rec.by.map((x) => x.why) });
    }
    return { ok: true, list: out };
  }
  if (typeof b.id !== 'string' || !PID.test(b.id)) return { ok: false, error: 'format' };
  const rec = await getJson(kv, 'rp:' + b.id, null);
  const boards = {};
  for (const m of MODES) boards[m] = await getJson(kv, BK(m), []);
  if (b.action === 'restore') {
    if (!rec) return { ok: false, error: 'not_found' };
    for (const x of rec.by) {                                                   // 判定亂檢舉：每位檢舉者記一次警告
      for (const m of MODES) {                                                  // 警告記在檢舉者有成績的那邊（第一個找到的榜）
        const pr = await getJson(kv, PK(m, x.r), null);
        if (pr) { pr.rs = (pr.rs || 0) + 1; await putJson(kv, PK(m, x.r), pr); break; }
      }
    }
    await putJson(kv, 'rp:' + b.id, { n: rec.n, by: [], hid: false, ok: rec.n });
    for (const m of MODES) {
      const e = boards[m].find((x) => x.h === b.id);
      if (e) { delete e.x; await putJson(kv, BK(m), boards[m]); }
    }
    const rq = (await getJson(kv, 'rq', [])).filter((x) => x !== b.id);
    await putJson(kv, 'rq', rq);
    return { ok: true, warned: rec.by.length };
  }
  if (b.action === 'delete') {
    for (const m of MODES) {
      const pl = await getJson(kv, PK(m, b.id), null);
      if (pl) { pl.ban = 1; await putJson(kv, PK(m, b.id), pl); }
      await putJson(kv, BK(m), boards[m].filter((x) => x.h !== b.id));
    }
    const rq = (await getJson(kv, 'rq', [])).filter((x) => x !== b.id);
    await putJson(kv, 'rq', rq);
    return { ok: true };
  }
  return { ok: false, error: 'action' };
}

export { cleanName };
