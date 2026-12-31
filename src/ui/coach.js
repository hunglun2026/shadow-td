// 新手帶路（2026-12-17，對標 Brotato、Survivor.io：做完一步才出現下一步，不用先讀一整面字）。只在第一局顯示。
// 提示是浮在畫面上的小氣泡（不擋操作），靠輪詢遊戲狀態判斷玩家做完沒：g.nCast（手動施放次數）、g.nMerge（合成次數）。
import { h } from './dom.js?v=caebc897';

export function startCoach(g, fun, onDone) {
  if (/[?&]debug/.test(location.search) && !/[?&]coach/.test(location.search)) return () => {};   // 自動測試不顯示
  const bubble = h('div', { class: 'coach', role: 'status', 'aria-live': 'polite' });
  const msg = h('span', {});
  const skip = h('button', { class: 'coachskip', onpointerdown: () => finish() }, '略過引導');      // 不想看的人隨時可以關掉，之後也不再出現
  bubble.append(msg, skip);
  document.body.append(bubble);
  const say = (txt) => { msg.textContent = txt; bubble.classList.toggle('show', !!txt); };
  const t0 = performance.now(), age = () => (performance.now() - t0) / 1000;
  let step = 0, stepAt = 0, done = false, chainDone = false;
  const next = () => { step++; stepAt = age(); };
  const tick = () => {
    if (g.over) return finish();
    const a = age() - stepAt;
    if (step === 0) {                                    // 等第一張牌出現，教施放
      if (age() < 2) return say('');
      if (g.hand.length === 0) return say(fun ? '符咒牌會定時自動補給，看下面的倒數條' : '答對下面的算式，就能抽到符咒牌');
      if ((g.nCast | 0) > 0) return next();
      return say('▼ 點一下下面的符咒牌，就會施放');
    }
    if (step === 1) {                                    // 施放後教合成（最多講 12 秒）
      if ((g.nMerge | 0) > 0 || a > (fun ? 5 : 12)) return next();
      return say(a < 1.5 ? '打中了！' : '三張一樣的牌會自動合成，階數越高越強');
    }
    if (step === 2 && fun && !chainDone) {               // 娛樂模式：教五行連招（放出 3 連或講滿 25 秒）
      if (g.chain.max >= 3 || a > 25) { chainDone = true; stepAt = age(); return; }
      return say('點「發亮」的牌可以接連招，越接越痛，連 5 張放大招！');
    }
    if (step === 2) {                                    // 再教一個省力的功能（講 8 秒）
      if (a > 8) return next();
      return say(fun ? '右上角「自動出牌」打開，就能放鬆看，但不會接連招' : '連續答對 5 題會「超載」：多補一張牌，下一張免費升 2 階');
    }
    if (step === 3) { say(g.pick ? '' : fun ? '打倒怪會出現「神通」三選一，同一種拿三次最強' : '擊敗怪會升級，升級時選一個強化，選的會永遠留著'); if (a > 6 || g.pick) return next(); return; }
    finish();
  };
  const timer = setInterval(tick, 300);
  function finish() { if (done) return; done = true; clearInterval(timer); bubble.remove(); onDone(); }
  return () => { done = true; clearInterval(timer); bubble.remove(); };
}
