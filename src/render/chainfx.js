// 五行連招的畫面（規則在 core/chain.js）：手牌上方的 5 格計數、連招大字、五行大招演出、第一次看到發亮牌的提示
import { chainNow, chainLeft } from '../core/chain.js?v=17b249c1';
import { EL_CSS } from '../data/spells.js?v=17b249c1';
import { HERO_POS } from './layout.js?v=17b249c1';
import { sfx } from './audio.js?v=17b249c1';

const FONT = '"Noto Sans TC", sans-serif', TIP_KEY = 'shadow-td-chain-tip';
const ULT_EL = ['water', 'wood', 'fire', 'earth', 'thunder'];
const seenTip = () => { try { return localStorage.getItem(TIP_KEY) === '1'; } catch (e) { return true; } };

// 計數：畫在「下一張符咒」倒數條的左右兩側（左邊寫幾連、右邊 5 顆點，外圈底線是還剩多少時間）。b＝hud 每幀重畫的 graphics
export function drawChain(hud, b) {
  const g = hud.g;
  if (!g.cfg.FUN) return;
  if (!hud.chainT) hud.chainT = hud.scene.add.text(66, 1007, '', { fontFamily: FONT, fontSize: '26px', fontStyle: '900', color: '#ffd23f', stroke: '#2b2622', strokeThickness: 5 }).setOrigin(0.5).setDepth(51);
  const n = chainNow(g), need = g.cfg.CHAIN.need;
  hud.chainT.setText(n >= 2 ? `${n} 連` : '');
  for (let i = 0; i < need; i++) {
    const x = 612 + i * 22;
    b.fillStyle(0x2b2622, 0.6).fillCircle(x, 1003, 9);
    if (i < n) b.fillStyle(n >= need - 1 ? 0xff7a45 : 0xffd23f, 1).fillCircle(x, 1003, 7);
  }
  if (n) b.fillStyle(0x2b2622, 0.45).fillRect(603, 1016, 106, 5).fillStyle(0xffd23f, 1).fillRect(603, 1016, 106 * Math.max(0, Math.min(1, chainLeft(g))), 5);
}

// 回傳 true＝這個事件由這裡處理
export function chainEvent(scene, ev) {
  const fx = scene.fx;
  if (ev.type === 'chain') {
    if (ev.n < scene.g.cfg.CHAIN.need) fx.text(360, HERO_POS.y - 100, `${ev.name}！${ev.n} 連`, EL_CSS[ev.el], 28 + ev.n * 3);
    sfx.merge();
    return true;
  }
  if (ev.type === 'chain_ult') {
    const r = scene.add.rectangle(360, 640, 720, 4000, 0xfff0a0, 0).setDepth(88);
    scene.tweens.add({ targets: r, alpha: { from: 0.4, to: 0 }, duration: 500, onComplete: () => r.destroy() });
    ULT_EL.forEach((el, i) => scene.time.delayedCall(i * 90, () => { fx.boom(el, 90 + i * 135, 330 + (i % 2) * 190, 300); }));      // 五種元素由左到右依序炸開
    const t = scene.add.text(360, 560, '五行大招！', { fontFamily: FONT, fontSize: '84px', fontStyle: '900', color: '#ffd23f', stroke: '#7a1f0f', strokeThickness: 12 }).setOrigin(0.5).setDepth(89).setScale(0.3);
    scene.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Back.easeOut' });      // 先彈出來，停一下再往上淡出（一般飄字 0.7 秒就沒了，來不及看）
    scene.tweens.add({ targets: t, alpha: 0, y: 500, delay: 900, duration: 350, onComplete: () => t.destroy() });
    scene._shake(420, 0.008); scene.hitstop = Math.max(scene.hitstop, 0.14);
    sfx.level(); sfx.react();
    return true;
  }
  if (ev.type === 'early') { fx.text(360, 330, `提早清場！金幣 +${ev.v}`, '#ffd23f', 30); fx.coins(360, 300, 5); return true; }
  return false;
}

// 手上第一次出現發亮的牌：提示一次就好（新玩家另外有 ui/coach.js 帶）
export function chainTip(scene) {
  if (scene._chainTip || seenTip()) { scene._chainTip = true; return; }
  scene._chainTip = true;
  scene.fx.text(360, HERO_POS.y - 160, '點發亮的牌接連招，5 連放大招！', '#fff0a0', 32);
  try { localStorage.setItem(TIP_KEY, '1'); } catch (e) { /* 存不了就下次再提示 */ }
}
