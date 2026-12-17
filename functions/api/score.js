// POST /api/score  送出成績 { cid, name, cleared }。伺服器自己決定收到第幾關。
import { json, fail, cleanName, validateScore, playerId, rateOk, recordScore } from '../_lib/lb.js';

export async function onRequestPost({ request, env }) {
  try {
    if (!env.SCORES) return fail('server', 500);
    if (!(request.headers.get('content-type') || '').includes('json')) return fail('format');
    const text = await request.text();
    if (text.length > 1024) return fail('format');
    let b;
    try { b = JSON.parse(text); } catch (e) { return fail('format'); }
    const bad = validateScore(b);
    if (bad) return fail(bad);
    const name = cleanName(b.name);
    if (name === null) return fail('name');
    const h = await playerId(b.cid);
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!(await rateOk(env.SCORES, ip, h))) return fail('rate', 429);
    const r = await recordScore(env.SCORES, h, name, b.cleared, Date.now(), b.mode === 'fun' ? 'f' : 'n');
    return r.ok ? json({ ...r, id: h }) : fail(r.error, 403);
  } catch (e) {
    return fail('server', 500);                                   // 不洩漏堆疊
  }
}

export async function onRequest() {
  return new Response(JSON.stringify({ ok: false, error: 'method' }), {
    status: 405, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Allow: 'POST' },
  });
}
