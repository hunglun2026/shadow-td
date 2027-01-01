// 圖示對照（美術 v2）：裝備用哪張 assets/art 圖（神通的圖示寫在 data/arts.js）。戰場（Phaser）與 DOM 畫面共用。
// 圖還沒生出來時 hasArt 回 false，畫面各自退回原本的字或色塊。
import { ART, ART_V } from '../../assets/art/list.js?v=031ffcac';

const HAS = new Set(ART);
export const hasArt = (k) => HAS.has(k);
export const artUrl = (k) => `assets/art/${k}.webp?v=${ART_V}`;

export const GEAR_ICON = ['g_bow', 'g_armor', 'g_ring', 'g_talisman', 'g_crown'];   // 依裝備部位 0～3
