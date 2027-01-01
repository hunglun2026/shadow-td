// 戰績圖（2026-12-31）：結算頁按「分享戰績」就在瀏覽器裡畫一張 1080x1350 的圖，手機跳出系統分享，電腦直接下載。
// 圖只在玩家自己的裝置上產生，不上傳；玩家自己決定要不要傳給別人。
import { artUrl, hasArt } from '../data/icons.js?v=0d8cae63';
import { HARD } from '../core/boss.js?v=0d8cae63';
import { stageInfo } from '../data/stages.js?v=0d8cae63';
import { T } from '../i18n/index.js?v=0d8cae63';

const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const W = 1080, H = 1350, F = (px) => `900 ${px}px "Noto Sans TC", sans-serif`;

export async function drawCard(g, name = '') {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), art = (k) => (hasArt(k) ? load(artUrl(k)) : null);
  const [bg, hero, ribbon, boss] = await Promise.all([art(`bg_${g.look ? g.look.theme : (g.stage - 1) % 4}`), art(g.who === 'archer' ? 'hero_cheer' : g.who + '_cheer'), art('ui_ribbon'), art(g.stage < 25 ? 'e_general' : g.stage < 60 ? 'e_summoner' : 'e_warlord')]);
  x.fillStyle = '#54603f'; x.fillRect(0, 0, W, H);
  if (bg) { const k = Math.max(W / bg.width, H / bg.height); x.drawImage(bg, (W - bg.width * k) / 2, (H - bg.height * k) / 2, bg.width * k, bg.height * k); }
  const put = (im, cx, by, h) => { if (im) { const w = im.width * h / im.height; x.drawImage(im, cx - w / 2, by - h, w, h); } };
  const text = (s, y, px, color, stroke = '#34180a', cx = W / 2, max = 960) => { s = T(s); x.font = F(px); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = px * 0.22; if (stroke) { x.strokeStyle = stroke; x.strokeText(s, cx, y, max); } x.fillStyle = color; x.fillText(s, cx, y, max); };
  put(boss, 770, 860, 470); put(hero || await art('hero'), 330, 880, 400);
  text('符咒守護者', 105, 104, '#ffd23f');
  if (ribbon) x.drawImage(ribbon, 130, 190, 820, 210);
  const i = stageInfo(g.stage), hard = HARD[g.cfg.HARD | 0];
  text(g.cfg.TOWER ? `試煉塔第 ${g.wave} 層` : g.cfg.DAILY ? '每日挑戰' : `第 ${g.stage} 關 ${g.won ? '通關' : `第 ${g.wave} 波`}`, 285, 66, '#fff3d6', '#5a140a', W / 2, 560);
  x.fillStyle = 'rgba(248,240,220,.96)'; x.strokeStyle = '#34241a'; x.lineWidth = 8; x.beginPath(); x.rect(70, 900, 940, 290); x.fill(); x.stroke();
  const cell = (k, v, n) => { const cx = 190 + n * 233; text(String(v), 1010, 72, '#a3280f', '', cx, 215); text(k, 1088, 34, '#5a4c3e', '', cx, 215); };
  text(`${name ? name + '　' : ''}${g.cfg.TOWER || g.cfg.DAILY ? i.region : `${i.region}・${hard.name}難度`}`, 946, 36, '#34241a', '', W / 2, 880);
  cell('擊敗', g.kills, 0); cell('放符咒', g.nCast | 0, 1); cell('最高連殺', g.maxStreak | 0, 2); cell('打斷 Boss', g.breaks | 0, 3);
  text(g.won ? '你過得了這關嗎？' : '換你來守看看', 1150, 38, '#2f5d3a', '');
  text('shadow.hunglun.com', 1270, 60, '#ffffff');
  return c;
}

// 回傳給玩家看的結果文字
export async function shareResult(g, name) {
  const c = await drawCard(g, name), blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  const file = new File([blob], T('符咒守護者戰績.jpg'), { type: 'image/jpeg' });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [file], text: `${T('符咒守護者')} https://shadow.hunglun.com` }); return '分享完成'; } catch (e) { if (e.name === 'AbortError') return ''; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return '戰績圖已經存到下載資料夾';
}
