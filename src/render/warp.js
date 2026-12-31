// 會變形的圖（2026-12-31 Steve：神獸太像圖畫）。把一張圖切成 10x7 的格網，每個格點各自移動：胸口呼吸、尾巴甩、頭點、翅膀拍、衝刺時身體往後拖再彈回。
// 做法跟 2D 動作遊戲的骨架動畫同一個目的，但不用拆部位。改 bend 裡的數字就會動；只有 WebGL 有變形，Canvas 模式照樣畫得出來（不變形）。
const NX = 10, NY = 7, cl = (v) => Math.max(0, Math.min(1, v)), sm = (v) => { const k = cl(v); return k * k * (3 - 2 * k); };

export class WarpSprite extends Phaser.GameObjects.Image {
  constructor(scene, key) {
    super(scene, 0, 0, key, 0);
    this.dir = 1;                                              // 1 朝右（原圖）、-1 朝左
    this.bend = { breath: 0, tail: 0, tailPh: 0, head: 0, lean: 0, flap: 0, long: 0 };
    this._p = new Float32Array((NX + 1) * (NY + 1) * 2);
    scene.add.existing(this);
  }
  // u：0 尾巴、1 頭；v：0 頂、1 底。回傳那一點要偏移多少（圖高的比例）
  _bend(u, v, H, out) {
    const w = this.bend, h = 1 - v, back = cl((0.4 - u) / 0.4), front = sm((u - 0.6) / 0.4), chest = Math.exp(-(((u - 0.62) / 0.24) ** 2));
    const wave = Math.sin(w.tailPh - (0.4 - u) * 5.5), side = Math.abs(u - 0.5) * 2;
    out[0] = H * (w.lean * h ** 1.4 + w.breath * 0.35 * chest * h + w.long * (u - 0.45) + w.tail * 0.35 * back * h * Math.cos(w.tailPh - 1));
    out[1] = H * (-w.breath * h * (0.35 + chest) + w.tail * back ** 1.5 * (0.35 + 0.65 * h) * wave + w.head * front * h + w.flap * side ** 1.6 * sm(h * 1.5));
  }
  renderWebGL(renderer, src, camera, parentMatrix) {
    camera.addToRenderList(src);
    const f = src.frame, W = f.width, H = f.height, pipe = renderer.pipelines.set(src.pipeline, src);
    const m = Phaser.GameObjects.GetCalcMatrix(src, camera, parentMatrix).calc, P = src._p, o = [0, 0];
    for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k += 2) {
      const u = i / NX, v = j / NY; src._bend(u, v, H, o);
      const x = ((u - src.originX) * W + o[0]) * src.dir, y = (v - src.originY) * H + o[1];
      P[k] = m.getX(x, y); P[k + 1] = m.getY(x, y);
    }
    renderer.pipelines.preBatch(src);
    const unit = pipe.setGameObject(src, f), a = camera.alpha * src._alphaTL, tint = Phaser.Renderer.WebGL.Utils.getTintAppendFloatAlpha(src.tintTopLeft, a), row = (NX + 1) * 2, du = (f.u1 - f.u0) / NX, dv = (f.v1 - f.v0) / NY;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const t = j * row + i * 2, b = t + row, u = f.u0 + i * du, v = f.v0 + j * dv;
      pipe.batchQuad(src, P[t], P[t + 1], P[b], P[b + 1], P[b + 2], P[b + 3], P[t + 2], P[t + 3], u, v, u + du, v + dv, tint, tint, tint, tint, src.tintFill, f.glTexture, unit);
    }
    renderer.pipelines.postBatch(src);
  }
  renderCanvas(r, src, camera, parentMatrix) { r.batchSprite(src, src.frame, camera, parentMatrix); }
}
