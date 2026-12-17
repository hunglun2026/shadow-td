// GET /api/top  排行榜前 50 名（被檢舉隱藏的不會出現）
import { json, fail, topList } from '../_lib/lb.js';

export async function onRequestGet({ request, env }) {
  try {
    if (!env.SCORES) return fail('server', 500);
    return json({ ok: true, list: await topList(env.SCORES, new URL(request.url).searchParams.get('mode') === 'fun' ? 'f' : 'n') });
  } catch (e) {
    return fail('server', 500);
  }
}

export async function onRequest() {
  return new Response(JSON.stringify({ ok: false, error: 'method' }), {
    status: 405, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Allow: 'GET' },
  });
}
