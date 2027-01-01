// 關於與隱私：遊戲收集什麼、不收集什麼、怎麼刪除，以及美術音樂音效字型的來源與授權。
// 這裡寫的每一句都要跟程式實際做的一樣：改了後端存什麼、留多久，要回來改這頁（對照 functions/_lib/acct.js、lb.js）。
import { h, mount } from './dom.js?v=86d4fad8';
import { VERSION } from '../version.js?v=86d4fad8';

const P = (t) => h('p', { class: 'abtext' }, t);
const LI = (...kids) => h('li', {}, ...kids);

export function renderAbout(root, ctx) {
  mount(root, h('div', { class: 'card wide about' },
    h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回')),
    h('h1', {}, '關於與隱私'),
    P(`符咒守護者　版本 v${VERSION}`),
    P('鴻綸科技製作。施放符咒、答題變強，守住村子的大門。'),

    h('h2', {}, '我們收集什麼'),
    h('ul', { class: 'ablist' },
      LI('不登入也能玩：進度只存在你這台裝置的瀏覽器裡，我們收不到。'),
      LI('排行榜：只公開「綽號」和「通關關數」（試煉塔榜是「最高層數」）。綽號請不要放真名、電話、網址或帳號。綽號建好之後不能修改。'),
      LI('建立帳號：會存帳號名稱、加密後的密碼、加密後的救援碼，和你的遊戲進度。密碼與救援碼我們自己也看不到原文。'),
      LI('裝置識別碼：一組隨機字串，存在瀏覽器裡，讓排行榜認得同一台裝置，也用來限制每台電腦最多建 2 個帳號。裡面沒有任何個人資料。'),
      LI('防止亂來：為了擋亂猜密碼和亂建帳號，伺服器會短時間記下連線位址的次數，最久一小時就自動消失。排行榜的檢舉只留下連線位址「單向轉換」後的代碼，看不出原本的位址，用來避免同一個網路重複檢舉。')),

    h('h2', {}, '我們不收集什麼'),
    h('ul', { class: 'ablist' },
      LI('不收真名、電子郵件、電話、學校、班級、位置。'),
      LI('沒有廣告、沒有行為追蹤，也不會賣資料。'),
      LI('字型、圖片、音樂都放在我們自己的網站上，不會向 Google 等其他公司載入東西。'),
      LI('網站由 Cloudflare 提供。它的流量統計只看頁面瀏覽與速度，依 Cloudflare 官方說明不收集訪客的個人資料；連線紀錄由該公司依其規定處理。')),

    h('h2', {}, '怎麼刪除'),
    h('ul', { class: 'ablist' },
      LI('有建帳號：到首頁的「帳號」，登入後按「刪除帳號」。雲端進度和排行榜上的綽號會一起刪掉。'),
      LI('只在這台裝置玩：清除瀏覽器的網站資料，進度就沒了。進度很重要的話，請先登入帳號，進度會存在雲端。')),

    h('h2', {}, '內容來源與授權'),
    h('ul', { class: 'ablist' },
      LI('美術：用 AI（Google Gemini）生成，再由我們挑選整理。'),
      LI('背景音樂：用 AI（Google Lyria）生成。'),
      LI('音效：一部分是我們自己合成的，一部分使用 CC0（公眾領域，可商用）的錄音：Kenney（kenney.nl）的 RPG Audio 與 Impact Sounds，以及 OpenGameArt.org 上 remaxim、supergamez2014、joaquinton、HaelDB 分享的音效包。謝謝他們。'),
      LI('注音符號的發音：教育部《國語注音符號手冊》真人發音，採創用 CC 姓名標示 4.0 授權（我們只剪掉前後空白並調整音量）。題目唸的句子是電腦語音，事先錄好放在我們網站上，遊玩時不會連到別的公司。'),
      LI('遊戲引擎：Phaser 3（MIT 授權）。'),
      LI('字型：Noto Sans TC（SIL Open Font License 1.1）。')),

    h('h2', {}, '遇到問題'),
    P('請先告訴你的老師，或到 hunglun.com 找我們。回報時請附上上面的版本號。')));
}
