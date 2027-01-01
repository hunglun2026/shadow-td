// 學習紀錄（規格：筆記/學習系統規格-v1.md）。純函式，不碰畫面，Node 可測。
// 存在玩家存檔 p.learn：{ pick 勾選的題型, grade 選的年級, done 看過並確認過題目設定了嗎, t {題型:[對,錯]}, miss 錯題本[{k,s,a,w,n,ok}], days {日期:題數} }
// 一局裡的紀錄先記在 g.learnLog（隨暫存與結算交給 mergeLearn），娛樂模式不記。
import { TOPICS, TOPIC_BY_ID, DEFAULT_PICK, GRADES, RETIRED } from '../data/topics.js?v=7e9d90de';

const MISS_MAX = 40, MISS_RATE = 0.3, FIX_NEED = 2, DAYS_KEEP = 30;

export const newLearn = () => ({ pick: [...DEFAULT_PICK], grade: '', done: false, t: {}, miss: [], days: {} });

// 舊存檔沒有 learn、或內容壞掉：補成合法的樣子
export function normLearn(l) {
  const n = newLearn();
  if (!l || typeof l !== 'object') return n;
  const pick = Array.isArray(l.pick) ? l.pick.filter((id) => TOPIC_BY_ID[id]) : [];
  n.pick = pick.length ? [...new Set(pick)] : n.pick;
  n.grade = GRADES.some(([name]) => name === l.grade) ? l.grade : '';       // 舊的「三年級」「國中」已經沒有了
  for (const [id, v] of Object.entries(l.t || {})) if ((TOPIC_BY_ID[id] || RETIRED[id]) && Array.isArray(v)) n.t[id] = [v[0] | 0, v[1] | 0];
  n.miss = (Array.isArray(l.miss) ? l.miss : []).filter((m) => m && typeof m.k === 'string' && TOPIC_BY_ID[m.k.split(':')[0]] && typeof m.s === 'string').slice(0, MISS_MAX);
  for (const [d, v] of Object.entries(l.days || {})) if (/^\d{4}-\d\d-\d\d$/.test(d)) n.days[d] = v | 0;
  // 舊存檔沒有 done：答過題、選過年級、或題型不是預設的，就當作已經選過題目，不要再被引導一次
  n.done = !!l.done || Object.keys(n.t).length > 0 || !!l.grade || JSON.stringify([...n.pick].sort()) !== JSON.stringify([...DEFAULT_PICK].sort());
  return n;
}

// 把一題做成畫面要的樣子：三個選項（正解＋兩個不重複的錯答）
function build(q, topic, rng) {
  const right = String(q.a);
  const wrong = [];
  for (const w of rng.shuffle(q.w.map(String))) if (w !== right && !wrong.includes(w) && wrong.length < 2) wrong.push(w);
  for (let d = 2; wrong.length < 2; d++) {                       // 常見錯答不夠就補鄰近的數
    const n = Number(right);
    const v = Number.isFinite(n) ? String(n + (wrong.length ? -d : d)) : right + (wrong.length ? '?' : '!');
    if (v !== right && !wrong.includes(v)) wrong.push(v);
  }
  const options = rng.shuffle([right, ...wrong]);
  return { stem: q.s, options, ans: options.indexOf(right), key: `${topic}:${q.k}`, topic, right, w: wrong, pic: q.pic || '', t: q.t || '', say: q.say || '' };      // pic、t、say：畫面上的大圖、短句、要唸的音檔
}

// 這個題型現在出多難：答對 4 題、八成對就升一級，答對 12 題再升一級；一直錯會降回來。存檔的紀錄加上這一局的（tally）
export function levelOf(learn, id, tally = {}) {
  const a = ((learn && learn.t) || {})[id] || [0, 0], b = tally[id] || [0, 0], r = a[0] + b[0], w = a[1] + b[1];
  if (b[1] >= 2 && b[1] > b[0]) return 0;                          // 這局一直錯：先出簡單的
  return r >= 12 && r >= 4 * w ? 2 : r >= 4 && r >= 3 * w ? 1 : 0;
}
// 出下一題：三成從錯題本（題型有勾的才出），其他從勾選的題型隨機，避開最近 14 題
export function chooseQuestion(learn, rng, recent = [], tally = {}) {
  const ok = ((learn && learn.pick) || []).filter((id) => TOPIC_BY_ID[id]), pick = ok.length ? ok : DEFAULT_PICK;
  const misses = ((learn && learn.miss) || []).filter((m) => pick.includes(m.k.split(':')[0]) && !recent.includes(m.k));
  if (misses.length && rng.next() < MISS_RATE) {
    const m = rng.pick(misses);
    return { ...build({ s: m.s, a: m.a, w: m.w || [], pic: m.pic, t: m.t, say: m.say, k: m.k.split(':').slice(1).join(':') }, m.k.split(':')[0], rng), review: true };
  }
  for (let tries = 0; ; tries++) {                                 // 簡單的都出過了就往上找，不要一直重複同一題
    const id = rng.pick(pick);
    const q = build(TOPIC_BY_ID[id].gen(rng, Math.min(2, levelOf(learn, id, tally) + (tries > 8 ? 1 : 0) + (tries > 14 ? 1 : 0))), id, rng);
    if (!recent.includes(q.key) || tries > 20) return q;
  }
}

// 一局的紀錄
export const newLog = () => ({ t: {}, miss: {}, fix: {}, n: 0 });
export function logAnswer(log, q, ok) {
  log.n++;
  const t = (log.t[q.topic] = log.t[q.topic] || [0, 0]);
  t[ok ? 0 : 1]++;
  if (!ok) { log.miss[q.key] = { s: q.stem, a: q.right, w: q.w, pic: q.pic, t: q.t, say: q.say, n: ((log.miss[q.key] || {}).n || 0) + 1 }; delete log.fix[q.key]; }
  else if (q.review || log.miss[q.key]) log.fix[q.key] = (log.fix[q.key] || 0) + 1;
}

// 結算：把一局的紀錄併進存檔。回傳 { right, wrong, added }（結算頁顯示用）
export function mergeLearn(learn, log, day = '') {
  if (!log || !log.n) return { right: 0, wrong: 0, added: 0, fixed: 0 };
  let right = 0, wrong = 0, added = 0;
  for (const [id, [r, w]] of Object.entries(log.t)) {
    const t = (learn.t[id] = learn.t[id] || [0, 0]);
    t[0] += r; t[1] += w; right += r; wrong += w;
  }
  for (const [k, m] of Object.entries(log.miss)) {
    const old = learn.miss.find((x) => x.k === k);
    if (old) { old.n += m.n; old.ok = 0; } else { learn.miss.unshift({ k, s: m.s, a: m.a, w: m.w, pic: m.pic, t: m.t, say: m.say, n: m.n, ok: 0 }); added++; }
  }
  for (const [k, c] of Object.entries(log.fix)) {
    const m = learn.miss.find((x) => x.k === k);
    if (m && !log.miss[k]) m.ok = (m.ok || 0) + c;
  }
  const before = learn.miss.length;
  learn.miss = learn.miss.filter((m) => (m.ok || 0) < FIX_NEED);                       // 連續答對 2 次就移出錯題本（畢業）
  const fixed = before - learn.miss.length;
  learn.miss = learn.miss.slice(0, MISS_MAX);
  if (day) {
    learn.days[day] = (learn.days[day] || 0) + log.n;
    const keep = Object.keys(learn.days).sort().slice(-DAYS_KEEP);
    for (const d of Object.keys(learn.days)) if (!keep.includes(d)) delete learn.days[d];
  }
  return { right, wrong, added, fixed };
}

export const topicList = () => TOPICS;
