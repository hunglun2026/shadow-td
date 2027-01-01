// 語言切換（2026-12-31）：原本的程式照寫中文，顯示前才查字典換成英文，所以畫面程式不用一行行改。
// 語言：網址 ?lang=en 或 zh ＞ 上次選的 ＞ 瀏覽器語言（中文系列用中文，其他用英文）。英文版只有完全娛樂模式。
const KEY = 'shadow-td-lang', q = new URLSearchParams(globalThis.location ? location.search : '').get('lang');
const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const put = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* 存不了就只有這次 */ } };
if (q === 'en' || q === 'zh') put(q);
export const LANG = q === 'en' || q === 'zh' ? q : get() || (globalThis.navigator && !/^zh/i.test(navigator.language || 'zh') ? 'en' : 'zh');
export const EN = LANG === 'en';
export function switchLang() { put(EN ? 'zh' : 'en'); const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.href; }

const CJK = /[\u3400-\u9fff]/;
const PUNCT = { '，': ', ', '。': '.', '、': ', ', '：': ': ', '；': '; ', '！': '!', '？': '?', '（': ' (', '）': ')', '「': '"', '」': '"', '　': '  ', '～': '-', '・': ' · ', '＝': ' = ', '＋': ' + ', '／': '/' };
export function makeTr(text, miss = null) {
  const exact = new Map(), pats = [], cache = new Map();
  for (const line of text.split('\n')) {
    const i = line.indexOf('|'); if (i < 0) continue;
    const zh = line.slice(0, i), en = line.slice(i + 1);
    if (zh.includes('{}')) pats.push({ re: new RegExp('^' + zh.split('{}').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)') + '$'), en, w: zh.replace(/\{\}/g, '').length });
    else exact.set(zh, en);
  }
  pats.sort((a, b) => b.w - a.w);                                         // 固定字越多的越先比，避免被「{}系」這種寬的搶走
  const words = [...exact.keys()].filter((k) => k.length > 1).sort((a, b) => b.length - a.length);
  const wan = (s) => s.replace(/([\d.]+) ?萬/g, (_, n) => `${Math.round(n * 100) / 10}K`);
  function tr(s, deep = 0) {
    if (!CJK.test(s)) return s.replace(/[，。、：；！？（）「」　～・＝＋／]/g, (c) => PUNCT[c]);
    const hit = cache.get(s); if (hit !== undefined) return hit;
    let out = exact.get(s);
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = s.trim();
    if (out === undefined && exact.has(core)) out = lead + exact.get(core) + trail;
    if (out === undefined && deep < 6) for (const p of pats) {
      const m = p.re.exec(s) || (core !== s && p.re.exec(core)); if (!m) continue;
      if (p.w <= 2 && m.slice(1).some((x) => x.length > 12)) continue;
      let k = 0; out = (lead && p.re.exec(s) === null ? ' ' : '') + p.en.replace(/\{(\d?)\}/g, (_, n) => tr(m[n ? +n : ++k] || '', deep + 1)); break;
    }
    if (out === undefined && /[火水土風雷木]\d/.test(s)) out = tr(s.replace(/([火水土風雷木])(\d)/g, (_, a, n) => `${exact.get(a)} ${n}`), deep + 1);      // 「土2」
    if (out === undefined && /[\d.] ?萬/.test(s)) out = tr(wan(s), deep + 1);
    if (out === undefined && deep < 6) {                                  // 都沒對到：照標點切開各翻各的，最後才逐詞替換
      const parts = s.split(/ → /.test(s) ? /( → )/ : /([　、；\n]|（|）| x(?=\d))/);
      if (parts.length > 1) out = parts.map((x, i) => (i % 2 ? PUNCT[x] || x : tr(x, deep + 1))).join('');
      else { out = s; for (const w of words) if (out.includes(w)) out = out.split(w).join(` ${exact.get(w)} `); out = out.replace(/ {2,}/g, ' ').trim(); if (CJK.test(out)) { if (exact.has(out)) out = exact.get(out); else if (miss) miss(s); } }
    }
    if (cache.size > 4000) cache.clear();
    if (out === undefined) out = s;
    cache.set(s, out);
    return out;
  }
  return (s) => tr(String(s));
}

let trFn = (s) => s;
export const T = (s) => trFn(s);                                          // 畫在 canvas 上的字（戰績圖）自己呼叫
export async function initLang() {
  document.documentElement.lang = EN ? 'en' : 'zh-Hant';
  if (!EN) return;
  const miss = globalThis.__miss = new Set();
  trFn = makeTr((await import('./en.js?v=90b5a3bf')).default, (s) => miss.add(s));
  document.title = 'Talisman Guardian';
  const ATTR = ['placeholder', 'title', 'aria-label', 'alt'];
  const raw = (el) => el && el.closest && el.closest('[data-raw]');       // 玩家自己打的綽號不翻
  const fix = (n) => {
    if (n.nodeType === 3) { if (CJK.test(n.data) && !raw(n.parentElement)) { const t = trFn(n.data); if (t !== n.data) n.data = t; } return; }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
    for (const a of ATTR) { const v = n.getAttribute(a); if (v && CJK.test(v)) n.setAttribute(a, trFn(v)); }
    n.childNodes.forEach(fix);
  };
  fix(document.body);
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'childList') m.addedNodes.forEach(fix); else fix(m.type === 'characterData' ? m.target : m.target); } }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  const P = Phaser.GameObjects.Text.prototype, set = P.setText;           // 戰場上的字
  P.setText = function (v) { return set.call(this, typeof v === 'string' ? trFn(v) : v); };
}
