// 冰符的圖示：墨線雪花（水滴看起來不像冰）。戰場的符咒牌、Boss 蓄力提示、圖鑑共用
function draw(c) {
  const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; x.translate(64, 64);
  for (const [w, col] of [[20, '#1f4f80'], [10, '#f2fcff']]) {
    x.lineWidth = w; x.strokeStyle = col;
    for (let i = 0; i < 6; i++) { x.save(); x.rotate((i * Math.PI) / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -50); x.moveTo(-15, -46); x.lineTo(0, -31); x.lineTo(15, -46); x.stroke(); x.restore(); }
  }
}
export function iceIcon(sc) {
  if (!sc.textures.exists('charm_ice')) { const t = sc.textures.createCanvas('charm_ice', 128, 128); draw(t.getSourceImage()); t.refresh(); }
  return 'charm_ice';
}
export function iceCanvas(cls) { const c = document.createElement('canvas'); c.width = c.height = 128; c.className = cls; draw(c); return c; }
