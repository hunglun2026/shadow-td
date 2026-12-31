// 分批開放的按鈕：還沒解鎖就顯示條件並且不能按。
import { h } from './dom.js?v=db4f59cf';
import { unlocked } from '../meta/profile.js?v=db4f59cf';
import { UNLOCK } from '../data/progression.js?v=db4f59cf';

export function gate(p, key, label, onOpen, size = '') {
  const cls = `go alt ${size}`.trim();
  return unlocked(p, key)
    ? h('button', { class: cls, onpointerdown: onOpen }, label)
    : h('button', { class: cls + ' locked', disabled: true }, `${label}（第 ${UNLOCK[key]} 關開放）`);
}
