// ai-feel-ignore-start（這個檔的簡體字與髒話是比對用的過濾表，不是顯示給玩家的文字）
// 綽號規則：前端（輸入時檢查）與排行榜後端（真正把關）共用同一份，純函式不碰畫面。
// 規則：1~8 個字；擋髒話、諧音、注音拼髒話、簡體字、電話、網址、帳號；只收一般文字與少數符號。
import { SIMP_ONLY } from './simp.js?v=5170e5b9';

export const NAME_MAX = 8;

// 保守髒話清單：直接往陣列加字串即可（比對前會轉小寫、去掉空白與符號、全形轉半形、還原常見換字）
export const BAD_SUBSTR = [
  // 繁中
  '幹你娘', '幹你媽', '幹林', '幹您', '幹恁', '幹拎', '幹死', '操你', '操妳', '操死', '肏', '他媽的', '他媽', '媽的', '你媽', '你娘', '三小', '靠北', '靠邀', '靠腰', '靠杯',
  '機掰', '雞掰', '機歪', '雞歪', '雞八', '機八', '基八', '雞巴', '雞雞', '小雞雞', '屌', '去死', '白目仔', '智障', '腦殘', '低能', '婊子', '妓女', '賤人', '賤貨',
  '王八蛋', '混蛋', '馬的', '馬勒', '強姦', '性交', '做愛', '色情', '陰莖', '陰道', '奶子', '支那', '台巴子', '賣淫', '嫖',
  // 諧音（同音或近音的寫法）
  '干你娘', '干林', '干您', '草你', '草妳', '艹', '操你媽', '糙你', '肏你', '三字經', '雞掰', '擠壓雞', '妹妹的洞',
  // 簡體常見（簡體字本來就會被擋，這裡保留是為了拼音混寫）
  '傻逼', '傻b', '妈的', '他妈', '操你妈', '草泥马', '我操', '卧槽', '臥槽', '尼玛', '你妈',
  // 拼音縮寫與英文
  'nmsl', 'cnm', 'wcnm', 'tmd', 'nmd', 'jb', 'fuck', 'fxck', 'fuk', 'shit', 'bitch', 'asshole', 'cunt', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'porn',
  'pussy', 'penis', 'vagina', 'nazi', 'hitler', 'wtf', 'stfu', 'bastard',
];
// 太短、容易誤傷正常字的詞只比對「整個綽號就是它」
export const BAD_EXACT = ['rape', 'cock', 'sex', 'dick', 'ass', 'tit', 'tits', 'gay', 'sb', '2b', '幹', '操', '肏', '屄', '逼', '尻', '懶叫', '懶趴', '87', '白癡', '白痴', '幹話'];

// 控制字元、零寬字元、方向控制字元
const CTRL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g;   // 全部用 \u 寫出來，不把不可見字元直接放進原始碼（Trojan Source 風險）
// 允許：字母、數字、組合記號、表情符號、少數符號
const ALLOWED = /^[\p{L}\p{N}\p{M}\p{Extended_Pictographic}‍️ _\-.!?~*+&()（）！？～、。，：♥♡★☆♪]+$/u;
const BOPOMOFO = /[㄀-ㄯㆠ-ㆿ]/;                          // 注音符號：拿來拼髒話最方便，整個不收
const TLD = '(?:com|net|org|edu|gov|tw|cn|cc|io|me|co|info|biz|xyz|top|app|dev|tv|ly|gg|jp|us|uk|hk|ru|site|online|link|shop)';

// 回傳清理後的綽號，不合格回傳 null
export function cleanName(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.normalize('NFKC').replace(CTRL, '').replace(/\s+/g, ' ').trim();
  const len = [...s].length;
  if (len < 1 || len > NAME_MAX) return null;
  if (!ALLOWED.test(s)) return null;
  if (nameProblem(s)) return null;
  return s;
}

// 不合格的原因（給畫面提示用）；合格回傳 ''
export function nameProblem(raw) {
  if (typeof raw !== 'string') return '格式不對';
  const s = raw.normalize('NFKC').replace(CTRL, '').replace(/\s+/g, ' ').trim();
  const len = [...s].length;
  if (len < 1) return '請取一個綽號';
  if (len > NAME_MAX) return `綽號最多 ${NAME_MAX} 個字`;
  if (!ALLOWED.test(s)) return '綽號只能用文字、數字和少數符號';
  if (BOPOMOFO.test(s)) return '請不要用注音符號';
  for (const ch of s) if (SIMP_ONLY.includes(ch)) return '請用繁體字';
  if (isBadName(s)) return '這個綽號不能用，換一個吧';
  return '';
}

export function isBadName(s) {
  const low = s.toLowerCase();
  if (/https?:|www\.|:\/\/|@/i.test(low)) return true;                                                        // 網址、email
  if (new RegExp('[a-z0-9-]+\\.' + TLD + '(?![a-z])', 'i').test(low)) return true;
  if (/(?:^|[^a-z])(?:line|ig|fb|tg|wechat|微信|賴|加賴)[:：@ ]?\s*[a-z0-9_.-]{4,}/i.test(low) && /\d{3}/.test(low)) return true;   // 社群帳號
  if (/\d{7,}/.test(low.replace(/[\s\-.()_]/g, ''))) return true;                                              // 電話：7 碼以上連續數字（被空白、橫線隔開的也算）
  const flat = low.normalize('NFD').replace(/\p{M}/gu, '').replace(/[\s\-.!?~*+&()（）！？～、。，：_♥♡★☆♪]/g, '');
  const leet = flat.replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/\$/g, 's').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's');
  for (const w of BAD_SUBSTR) {
    const x = w.toLowerCase();
    if (flat.includes(x) || leet.includes(x)) return true;
  }
  for (const w of BAD_EXACT) if (flat === w || leet === w) return true;
  return false;
}
// ai-feel-ignore-end
