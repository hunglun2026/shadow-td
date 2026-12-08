// POST /api/admin  管理員專用 { key, action: list|restore|delete, id }。金鑰只放環境變數 ADMIN_KEY，不進程式。
import { json, fail, adminAction } from '../_lib/lb.js';

// 固定時間比對，避免從回應時間猜金鑰
function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.SCORES || !env.ADMIN_KEY) return fail('server', 500);
    let b;
    try { b = JSON.parse(await request.text()); } catch (e) { return fail('format'); }
    if (!same(b && b.key, env.ADMIN_KEY)) return fail('auth', 403);
    const r = await adminAction(env.SCORES, b);
    return r.ok ? json(r) : fail(r.error);
  } catch (e) {
    return fail('server', 500);
  }
}

export async function onRequest() {
  return new Response(JSON.stringify({ ok: false, error: 'method' }), {
    status: 405, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Allow: 'POST' },
  });
}
