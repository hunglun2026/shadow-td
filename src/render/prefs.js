// 畫面偏好（跟聲音設定放同一頁）：目前只有「畫面震動」開關。怕暈或不喜歡晃的人可以關掉。存在 localStorage，讀不到就預設開。
const KEY = 'shadow-td-shake';
let on = true;
try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* 沒有儲存空間就用預設 */ }
export const shakeOn = () => on;
export function setShake(v) {
  on = !!v;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* 這次有效就好 */ }
}
