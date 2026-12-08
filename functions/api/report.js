// POST /api/report  檢舉榜上的綽號 { cid, target, why }。規則見 _lib/lb.js 的 REPORT
import { json, fail, rateOk, playerId, reportPlayer } from '../_lib/lb.js';

export async function onRequestPost({ request, env }) {
  try {
    if (!env.SCORES) return fail('server', 500);
    if (!(request.headers.get('content-type') || '').includes('json')) return fail('format');
    const text = await request.text();
    if (text.length > 512) return fail('format');
    let b;
    try { b = JSON.parse(text); } catch (e) { return fail('format'); }
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (typeof b?.cid === 'string' && !(await rateOk(env.SCORES, ip, await playerId(b.cid)))) return fail('rate', 429);
    const r = await reportPlayer(env.SCORES, ip, b);
    return r.ok ? json(r) : fail(r.error, 403);
  } catch (e) {
    return fail('server', 500);
  }
}

export async function onRequest() {
  return new Response(JSON.stringify({ ok: false, error: 'method' }), {
    status: 405, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Allow: 'POST' },
  });
}
