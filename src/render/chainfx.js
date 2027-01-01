// 五行連招的畫面（規則在 core/chain.js）：手牌上方的 5 格計數、連招大字、五行大招演出、第一次看到發亮牌的提示
import { chainNow, chainLeft } from '../core/chain.js?v=18c21ca4';
import { EL_CSS, EL_COLOR } from '../data/spells.js?v=18c21ca4';
import { bar } from './skin.js?v=18c21ca4';
import { castSpread } from './inkfx.js?v=18c21ca4';
import { HERO_POS, WALL_Y } from './layout.js?v=18c21ca4';
import { sfx } from './audio.js?v=18c21ca4';
import { ultNeed } from '../core/arts.js?v=18c21ca4';

const FONT = '"Noto Sans TC", sans-serif', TIP_KEY = 'shadow-td-chain-tip';
const ULT_EL = ['water', 'wood', 'fire', 'earth', 'thunder'];
const seenTip = () => { try { return localStorage.getItem(TIP_KEY) === '1'; } catch (e) { return true; } };

// 連招計數：牌桌上緣右側 5 個石槽，接上一張就嵌進那張牌的元素圖，差一張時最後一格會呼吸發亮；下面一條是還剩多少時間。b＝hud 每幀重畫的 graphics
export function drawChain(hud, b) {
  const g = hud.g, s = hud.scene;
  if (!g.cfg.FUN || g.charms) return;
  const need = g.cfg.CHAIN.need, full = ultNeed(g, need), n = chainNow(g), now = s.time.now, X = (i) => 484 + i * 49, Y = 1024;
  if (!hud.chainT) {
    hud.chainT = s.add.text(392, Y + 2, '', { fontFamily: FONT, fontSize: '26px', fontStyle: '900', color: '#ffd23f', stroke: '#2b1c10', strokeThickness: 5 }).setOrigin(0.5).setDepth(51);
    hud.gems = Array.from({ length: need }, (_, i) => ({ glow: s.add.image(X(i), Y, 'glow').setDepth(48).setBlendMode(Phaser.BlendModes.ADD).setVisible(false), hole: s.add.image(X(i), Y, 'socket').setScale(0.5).setDepth(50), ic: s.add.image(X(i), Y, 'el_fire').setDepth(51).setVisible(false), at: 0 }));
    hud.hist = [];
  }
  if (n < hud.hist.length || (n === hud.hist.length && n && hud.hist[n - 1] !== g.chain.el)) hud.hist.length = Math.max(0, n - 1);      // 斷了或從 1 重來
  while (hud.hist.length < n) { hud.hist.push(g.chain.el); hud.gems[hud.hist.length - 1].at = now; }
  const hide = !!g.ultReady; hud.chainT.setVisible(!hide); hud.gems.forEach((q) => { q.hole.setAlpha(hide ? 0 : 1); q.ic.setAlpha(hide ? 0 : 1); });      // 大招存好了：這一格換成大招按鈕（actview.js）
  const label = g.f ? `大招 ${n}/${full}` : n >= 2 ? `${n} 連` : '';
  if (hud.chainT.text !== label) hud.chainT.setText(label);
  b.fillStyle(0x1c0f05, 0.55).fillRoundedRect(X(0), Y - 4, X(need - 1) - X(0), 8, 4);
  hud.gems.forEach((q, i) => {
    const on = i < n, last = i === full - 1 && n === full - 1, el = hud.hist[i];
    q.hole.setVisible(i < full);
    q.ic.setVisible(on && s.textures.exists(`el_${el}`));
    if (q.ic.visible) { if (q.ic.texture.key !== `el_${el}`) q.ic.setTexture(`el_${el}`); q.ic.setScale((29 / q.ic.frame.height) * (1 + 0.8 * Math.max(0, 1 - (now - q.at) / 200))); }
    q.glow.setVisible(on || last);
    if (on || last) q.glow.setTint(on ? EL_COLOR[el] : 0xffd23f).setAlpha(last ? 0.55 + 0.4 * Math.sin(now / 110) : 0.8).setScale(last ? 0.75 : 0.6);
  });
  if (n) bar(b, X(0) - 20, Y + 25, X(need - 1) - X(0) + 40, 4, chainLeft(g), 0xffc93a);
}

// 回傳 true＝這個事件由這裡處理
export function chainEvent(scene, ev) {
  const fx = scene.fx;
  if (ev.type === 'chain') {
    if (ev.n < ultNeed(scene.g, scene.g.cfg.CHAIN.need)) fx.text(360, HERO_POS.y - 100, `${ev.name}！${ev.n} 連`, EL_CSS[ev.el], 28 + ev.n * 3);
    sfx.merge();
    return true;
  }
  if (ev.type === 'chain_ult') {
    const r = scene.add.rectangle(360, 640, 720, 4000, 0xfff0a0, 0).setDepth(88);
    scene.tweens.add({ targets: r, alpha: { from: 0.4, to: 0 }, duration: 500, onComplete: () => r.destroy() });
    ULT_EL.forEach((el, i) => castSpread(fx, el, 360 + (i % 2 ? 90 : -90), 700 - i * 100, 84, { delay: i * 0.13, lite: i % 2 === 1 }));      // 五種元素一排接一排，從城牆往遠處推過去
    const dim = scene.add.rectangle(360, 640, 720, 4000, 0x1a0d05, 0).setDepth(10.5);                  // 只壓暗背景，怪跟特效都在前面、光芒從字後面放射，焦點集中在大招
    scene.tweens.add({ targets: dim, alpha: 0.45, duration: 140, yoyo: true, hold: 620, onComplete: () => dim.destroy() });
    const cut = scene.make.graphics({ add: false }).fillStyle(0xffffff).fillRect(-200, -600, 1120, 600 + WALL_Y);                // 光芒只照戰場，不蓋到城牆
    const ray = scene.add.image(360, 520, 'ink_rays').setDepth(10.6).setBlendMode('ADD').setDisplaySize(620, 620).setAlpha(0.85).setMask(cut.createGeometryMask());
    scene.tweens.add({ targets: ray, displayWidth: 1200, displayHeight: 1200, rotation: 0.9, alpha: 0, duration: 1300, onComplete: () => { ray.clearMask(true); ray.destroy(); cut.destroy(); } });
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
