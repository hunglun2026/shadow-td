// 抓一張圖，在背景解碼好再交出來（畫面不會頓）。首頁備圖 engine.js 與戰鬥中補載 beastview.js 共用
import { ART_V } from '../../assets/art/list.js?v=e5074199';
export async function pull(k) {
  const r = await fetch(`assets/art/${k}.webp?v=${ART_V}`); if (!r.ok) throw new Error(k);
  const b = await r.blob();
  if (window.createImageBitmap) try { return await createImageBitmap(b, { premultiplyAlpha: 'premultiply' }); } catch (e) { /* 舊手機不支援選項：用一般圖片 */ }
  const im = new Image(), u = URL.createObjectURL(b); im.src = u; await im.decode(); URL.revokeObjectURL(u); return im;
}
