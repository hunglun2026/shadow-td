// 戰場的區域效果畫面（2026-12-18 從 scene.js 拆出來）：地面效果、龍捲風（著色器或光點版）、召喚獸，以及龍捲風吸怪的畫面位置。只畫，不改規則。
// scene.js 每幀呼叫 sync()；畫怪時呼叫 suckPos() 取被捲起後的位置；怪消失時呼叫 forget()。
import { W, PX_PER, distY, laneX, LANES, GROUND_Y, WALL_Y } from './layout.js?v=221fb83f';
import { EL_COLOR } from '../data/spells.js?v=221fb83f';
import { tierOf } from '../data/buffs.js?v=221fb83f';
import { fitArt } from './textures.js?v=221fb83f';
import { canShader, makeTornado, updateTornado, releaseTornado } from './tornado.js?v=221fb83f';
import { COMBO_BY_ID } from '../data/combos.js?v=221fb83f';
import { CLUMPS, SPREAD_V } from './inkfx.js?v=221fb83f';
import { FH, GY, NF } from './toon.js?v=221fb83f';

const PATCH = { fire: 'toon_zfire', water: 'toon_zwater', wood: 'toon_wood' }, CARD_WAIT = 0.5;      // 逐格動畫的地面效果；符咒的要等黃符飛到（0.45 秒）才長出來

// 被龍捲風捲起的怪：id → 畫面位置。scene.js 的 P() 優先用這裡，所以箭、命中、擊殺特效都打得到捲起後的位置
export const SUCKED = new Map();

export class ZoneView {
  constructor(scene, g) {
    this.sc = scene; this.g = g;
    this.zoneSprites = new Map();                         // 區域物件 -> 圖
    this.sumSprites = new Map();
    this.beastHit = new Map();                            // 召喚獸出手時間（以 x 為鍵），畫面換攻擊圖用
    this.st = new Map();                                  // 被龍捲風捲起的怪：id → { w 捲起程度 0~1, ax, ay 龍捲風位置 }
    SUCKED.clear();
  }

  // 目前畫面上的龍捲風（規則區域＋畫面位置），吸怪用
  tornadoes() {
    const out = [];
    for (const [z, c] of this.zoneSprites) if (z.src === 'tornado' && c.roam) out.push({ z, x: c.x, y: c.y });
    return out;
  }

  forget(id) { SUCKED.delete(id); this.st.delete(id); }

  // 龍捲風吸怪（只改畫面，2026-12-18 Steve：吸怪不明顯）：規則裡在龍捲風範圍內的怪，慢慢被拉到龍捲風身邊、繞著轉、捲上半空；
  // 離開範圍或龍捲風消失就落回原本站位。Boss 與不會被擊退的怪不捲。回傳畫面位置（同時記進 SUCKED 讓特效打得到），沒被捲回傳 null
  suckPos(e, q, gt, torn, dt) {
    let st = this.st.get(e.id);
    const t = e.def.noKnock || e.def.boss ? null : torn.find((o) => Math.abs(e.x - o.z.x) <= o.z.r);
    if (!st && !t) return null;
    if (!st) { st = { w: 0, ax: t.x, ay: t.y }; this.st.set(e.id, st); }
    if (t) { st.ax = t.x; st.ay = t.y; }
    st.w += ((t ? 1 : 0) - st.w) * Math.min(1, dt * (t ? 3 : 2.2));                 // 捲起約 0.5 秒、落回約 0.7 秒
    if (!t && st.w < 0.02) { this.st.delete(e.id); SUCKED.delete(e.id); return null; }
    const w = st.w, ang = gt * 4.2 + e.id * 1.7, R = 46 + 30 * (1 - w), sn = Math.sin(ang);
    const ox = st.ax + Math.cos(ang) * R, oy = st.ay - 18 + sn * R * 0.3;           // 繞龍捲風轉的橢圓軌道
    const lift = w * (60 + 30 * Math.sin(gt * 2.6 + e.id));                         // 捲到半空、上下飄
    const out = { x: q.x + (ox - q.x) * w, y: q.y + (oy - q.y) * w - lift, spin: w * (gt * 7 + e.id), depth: sn < 0 && w > 0.5 ? 10.9 : 11 + q.y / 1000 };   // 轉到後半圈時躲到龍捲風後面
    SUCKED.set(e.id, out);
    return out;
  }

  sync() {
    const g = this.g;
    this._syncSet(g.zones, this.zoneSprites, (z) => this._art(z), (z, s) => {
      if (!s.art) { s.setAlpha(0.18 + 0.1 * Math.sin(g.t * 6)); return; }
      const t = g.t, fade = Math.min(1, (z.until - t) / 0.6);                        // 快結束時淡出
      if (s.roam) {                                                                  // 位置：縱向跟著規則裡的 z.x（底部不低於 330，頭不衝進資訊列），橫向左右大幅擺盪掃過全寬
        const wx = 360 + Math.sin(t * 1.15 + s.phase) * 250 + Math.sin(t * 2.3 + s.phase * 2) * 50;
        s.setPosition(wx, Math.min(WALL_Y - 48, Math.max(distY(z.x) + 60, 520)));
        s.setDepth(11 + wx * 0.0001);
      }
      if (s.sh) {                                                                    // 寫實龍捲風（著色器）：位置跟著容器，移動方向決定前傾
        const lean = Math.max(-1, Math.min(1, (s.x - (s.px ?? s.x)) * 0.05)); s.px = s.x;
        s.lean = (s.lean || 0) * 0.9 + lean * 0.1;
        updateTornado(s.sh, s.x, s.y + 48, s.depth, t, s.lean, Math.min(1, fade + 0.15) * Math.min(1, (z.dur - (z.until - t)) / 0.5 + 0.05));
        return;
      }
      if (s.roam) {                                                                  // 龍捲風的旋轉：每條風絲沿橢圓繞柱子；角速度隨高度變慢（下面轉得快）、前後深度決定大小與亮度
        const H = s.tallH, u = H / 480, vis = Math.min(1, fade + 0.15), lean = Math.max(-1, Math.min(1, (s.x - (s.px ?? s.x)) * 0.05)); s.px = s.x;
        s.core.setScale(1.1 * u, H / 110).setAlpha(0.5 * vis);
        for (const st of s.streaks) {
          const hh = st.hh, R = (10 + 120 * Math.pow(hh, 1.2)) * u, w = 8.5 - 5.2 * hh;                   // w：角速度（弧度／秒）
          const a = st.a0 + t * w, cs = Math.cos(a), sn = Math.sin(a), depth = (sn + 1) / 2;               // depth 0 在後面、1 在前面
          const bend = Math.sin(t * 2.2 + hh * 5 + st.wob * 0.2) * 14 * hh * u + lean * 60 * hh * u;      // 柱子像蛇一樣晃、移動時往前傾
          const stretch = 0.45 + 1.05 * Math.abs(sn);                                                    // 在正面與背面橫掃時最長，轉到兩側（朝向或遠離鏡頭）縮短
          st.sp.setPosition(cs * R + bend, -hh * H + sn * R * 0.2)
            .setScale((0.55 + 0.45 * depth) * (0.55 + 0.9 * (1 - hh * 0.5)) * stretch * 1.25 * u + 0.05, (0.55 + 0.45 * depth) * 0.2 * u + 0.04)
            .setRotation(-cs * 0.35 * Math.sign(sn || 1)).setAlpha(vis * (0.2 + 0.8 * depth) * (0.7 + 0.3 * (1 - hh)));
        }
        s.debris.forEach((d, i) => {                                                                     // 大碎屑：軌道更大、轉得慢，一邊轉一邊被捲上去
          const hh = (t * 0.45 + i * 0.0714) % 1, R = (30 + 150 * Math.pow(hh, 1.1)) * u, a = t * (4.4 - 2.6 * hh) + i * 1.9, sn = Math.sin(a), depth = (sn + 1) / 2;
          d.setPosition(Math.cos(a) * R + Math.sin(t * 2.2 + hh * 5) * 14 * hh * u, -hh * H + sn * R * 0.2).setScale((0.05 + (i % 3) * 0.025) * (0.6 + 0.8 * depth) * u + 0.02).setAlpha(vis * (0.25 + 0.7 * depth) * (1 - hh * 0.6));
        });
        s.ground.setPosition(0, 4).setScale(1.7 * u + 0.4 * Math.sin(t * 10) * 0.1, 0.4 * u).setAlpha(0.5 * vis);
        return;
      }
      if (s.patch) {                                                                 // 一叢一叢散在地上：各自先後長出來、各自縮回去
        const age = (z.dur || 4) - (z.until - t), left = z.until - t, wood = s.patch === 'toon_wood';
        s.under.setAlpha(Math.max(0, Math.min(1, (age - s.wait) / 0.3, left / 0.5)) * 0.5);
        for (const im of s.clumps) {
          const a = age - s.wait - im.lag, k = Math.min(1, a / 0.26), go = Math.min(1, left / (0.22 + im.lag * 0.6)); im.setVisible(a > 0 && go > 0.05); if (a <= 0) continue;
          const pop = 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
          im.setFrame(im.v * NF + (wood ? (go < 1 ? NF - 1 - Math.floor(go * 3) : Math.min(4 + Math.floor(t * 4 + im.lag * 20) % 3, Math.floor(a * 14))) : Math.floor(t * 13 + im.lag * 40) % NF));
          im.setScale(im.k * (wood || s.patch === 'toon_zfire' ? 1 : pop * go), im.k * (wood ? 1 : Math.max(0.05, pop * go)));
        }
        return;
      }
      if (s.seqSk) {                                                                 // 15 格動畫：龍捲風 14 格／秒循環；荊棘 1 秒長出（1~8）、中間搖擺（8~10）、最後 1 秒枯萎（11~15）
        const age = (z.dur || 4) - (z.until - t), left = z.until - t;
        let n;
        if (s.seqSk === 'tornado') n = 1 + (Math.floor(t * 14 + z.x) % 15 + 15) % 15;
        else if (left < 1) n = 11 + Math.min(4, Math.floor((1 - left) * 5));
        else if (age < 1) n = 1 + Math.min(7, Math.floor(age * 8));
        else n = 8 + Math.floor(t * 3) % 3;
        const k = `fxs_${s.seqSk}_${String(n).padStart(2, '0')}`;
        s.list.forEach((im) => { if (im.texture.key !== k) im.setTexture(k); });
        s.setAlpha(Math.min(1, fade + 0.15));
        return;
      }
      const gk = Math.min(1, ((z.dur || 4) - (z.until - t)) / 0.35), grow = Math.max(0.05, 1 + 2.7 * Math.pow(gk - 1, 3) + 1.7 * Math.pow(gk - 1, 2));      // 從地上長出來（回彈），不是突然出現
      s.list.forEach((im, i) => {
        if (s.tornado) im.setRotation(Math.sin(t * 7 + i) * 0.12).setScale(im.base * (0.6 + 0.4 * grow) * (1 + 0.05 * Math.sin(t * 11 + i)), im.base * grow * (1 + 0.05 * Math.sin(t * 11 + i)));
        else im.setScale(im.base * grow * (1 + 0.04 * Math.sin(t * 4 + i)), im.baseY * grow * (1 + 0.04 * Math.sin(t * 4 + i)));
      });
      s.setAlpha(0.9 * fade);
    });
    this._syncSet(g.summons, this.sumSprites,
      (u) => (u.team ? this._beast(u) : null) || fitArt(this.sc.add.image(laneX(g.summons.indexOf(u)), distY(u.x), 'beast').setOrigin(0.5, 1).setDepth(10).setTint(EL_COLOR[u.el]), 'beast'),
      (u, s) => {                                     // 召喚獸：待機輕輕起伏，出手那一刻換攻擊圖、往前撲一下
        const t = this.sc.time.now, hit = t - (this.beastHit.get(u.x) || -1e4), atk = hit < 220;
        if (s.pet) {                                  // 召喚師的靈獸：跳出來、待機起伏、撲咬、時間到縮小離開
          const age = u.dur - (u.until - g.t), pop = Math.min(1, age / 0.25), out = Math.min(1, Math.max(0, u.until - g.t) / 0.3), z = s.petBase * pop * out, m = s.pet;
          m.setTexture(atk ? 'beast_attack' : 'beast');
          m.setPosition(atk ? 16 * Math.sin(hit / 220 * Math.PI) : 0, -Math.abs(Math.sin(t / 210 + s.x)) * 5 - (1 - pop) * 60);
          m.setScale(z * (1 + 0.03 * Math.sin(t / 160 + s.x)), z * (1 + 0.04 * Math.cos(t / 130 + s.x)));
          s.ring.setScale(pop * out);
          return;
        }
        const key = atk ? 'beast_attack' : 'beast';
        if (this.sc.textures.exists(key) && s.texture.key !== key) s.setTexture(key);
        const b = s.base || 1, k = atk ? 1 + 0.22 * Math.sin(hit / 220 * Math.PI) : 1;
        s.setScale(b * (1 + 0.04 * Math.sin(t / 160 + u.x)) * k, b * (1 + 0.05 * Math.cos(t / 130 + u.x)) * (atk ? 2 - k : 1));
      });
  }

  // 召喚師的靈獸：保留原本的白色，元素用腳下的色圈表示（整隻染色會跟怪混在一起），站在那排怪的前面
  _beast(u) {
    const n = (this.beastN = (this.beastN || 0) + 1), y = Math.max(250, Math.min(WALL_Y - 8, distY(u.x) + 34)), c = EL_COLOR[u.el];
    const ring = this.sc.add.ellipse(0, -6, 104, 34, c, 0.4).setStrokeStyle(4, c, 1), pet = this.sc.add.image(0, 0, 'beast').setOrigin(0.5, 1);
    const box = this.sc.add.container(80 + (n * 0.618 % 1) * 560, y, [ring, pet]).setDepth(11 + y / 1000);
    box.ring = ring; box.pet = pet; box.petBase = 104 / pet.frame.height;
    return box;
  }

  // 地面效果（美術 v2）：三條路各放一張；風是站著的龍捲風，其他是貼地的效果
  _art(z) {
    const y = distY(z.x), ry = Math.max(30, z.r * PX_PER);
    const tier = z.src && this.g.skills[z.src] ? tierOf(this.g.skills[z.src]) : 1;
    const sk = { tornado: 'tornado', thorn: 'thorn' }[z.src], seqOn = !!sk && this.sc.textures.exists(`fxs_${sk}_15`);      // 15 格動畫：龍捲風循環、荊棘長出→搖擺→枯萎
    if (z.src !== 'tornado' && PATCH[z.el] && this.sc.textures.exists(PATCH[z.el])) return this._patch(z, y, ry, tier);
    const evo = { tornado: 'fx_tornado_big', thorn: 'fx_vine_big' }[z.src];
    const key = seqOn ? `fxs_${sk}_01` : tier === 3 && evo && this.sc.textures.exists(evo) ? evo : `fx_zone_${z.el}`;
    if (this.zoneSprites.size >= 8) return this.sc.add.container(0, 0);   // 防卡頓：同時最多畫 8 個地面效果，其餘不畫（規則照算）
    if (!this.sc.textures.exists(key)) return this.sc.add.image(W / 2, y, 'disc').setDepth(5).setTint(EL_COLOR[z.el]).setAlpha(0.28).setScale(340 / 126, Math.max(0.1, z.r * PX_PER / 126));
    const c = this.sc.add.container(0, 0).setDepth(z.el === 'wind' ? 12 : 5);
    c.art = true; c.tornado = seqOn || z.el === 'wind' || key === 'fx_vine_big'; c.seqSk = seqOn ? sk : null;      // 站著的（龍捲風、進化巨藤）
    const tall = [150, 185, 240][tier - 1] * (sk === 'tornado' ? 3.1 : seqOn ? 1.7 : 1), flatK = [1, 1.2, 1.2][tier - 1];
    const roam = sk === 'tornado';                                   // 龍捲風：只畫一隻大的，隨核心裡的位置在整片場地遊走（不再是固定三隻）
    c.roam = roam; c.phase = Math.random() * 6.28;
    if (roam) c.setPosition(W / 2, y);
    if (roam && canShader(this.sc)) {                                             // WebGL：著色器版（tornado.js）；容器只負責位置，容器拆掉時把著色器收回池子
      c.sh = makeTornado(this.sc, Math.min(tall, 560) * 1.15, tier, COMBO_BY_ID[z.combo]);
      c.once('destroy', () => releaseTornado(this.sc, c.sh));
      return c;
    }
    if (roam) {                                                                // 真的在「轉」：程式畫的漏斗。30 層由下往上變寬，每層 3 條風絲沿橢圓繞圈（半徑越小轉越快；前半圈放大變亮、後半圈縮小變暗）＋環繞碎屑＋地面塵圈
      const COL = [0xfff8e8, 0x6a5238, 0x8fa6b8, 0x3f3226];                                  // 白、深褐、灰藍、近黑：在草地上要有對比才看得出旋轉
      c.core = this.sc.add.image(0, 0, 'glow').setTint(0x4a3a2a).setOrigin(0.5, 1).setAlpha(0.45); c.add(c.core);      // 漏斗深色底，讓白色風絲看得出來
      c.ground = this.sc.add.image(0, 0, 'glow').setTint(0xb08a5a).setAlpha(0.55); c.add(c.ground);
      c.rows = 30; c.streaks = [];
      for (let r = 0; r < c.rows; r++) for (let k = 0; k < 3; k++) {
        const sp = this.sc.add.image(0, 0, 'glow').setTint(COL[(r + k * 2) % 4]); c.add(sp);
        c.streaks.push({ sp, hh: r / (c.rows - 1), a0: (k / 3) * 6.283 + r * 0.7, wob: Math.random() * 6.28 });
      }
      c.debris = Array.from({ length: 14 }, (_, i) => { const d = this.sc.add.image(0, 0, 'glow').setTint([0xcdb48a, 0x8fbf6a, 0xf2ead8, 0xa98a5c][i % 4]); c.add(d); return d; });
      c.tallH = Math.min(tall, 560); return c;
    }
    for (const x of LANES) {
      const im = this.sc.add.image(roam ? 0 : x, roam ? 0 : (c.tornado ? Math.min(WALL_Y, Math.max(y + 30, 300)) : y) + (seqOn ? tall * 0.08 : 0), key).setOrigin(0.5, c.tornado ? 1 : 0.5);   // 站著的效果底部不低於 300，不然頭會衝進頂部資訊列
      if (c.tornado) { im.base = tall / im.frame.height; im.setScale(im.base); }
      else { im.base = 200 * flatK / im.frame.width; im.baseY = Math.min(1.4, (ry * 1.6) / im.frame.height); im.setScale(im.base, im.baseY); }
      if (z.combo === 'fire_thorn') im.setTint(0xffa060);                     // 荊棘火海：荊棘染成火色
      c.add(im);
    }
    return c;
  }

  // 地面效果：10 叢左右散在這條帶上，大小與前後不一；底下墊一片淡淡的焦痕或水痕把它們連成一片。站得比較前面的蓋住怪的腳
  _patch(z, y, ry, tier) {
    y = Math.min(WALL_Y - 46, Math.max(GROUND_Y, y));
    const c = this.sc.add.container(0, 0).setDepth(3.6), el = z.el, water = el === 'water', c0 = 360, f = Math.random() < 0.5 ? -1 : 1, dy = Math.min(1.7, ry / 34);
    c.art = true; c.patch = PATCH[el]; c.wait = z.src ? 0 : CARD_WAIT; c.clumps = []; c.list = [];
    c.under = this.sc.add.image(W / 2, y + 8, 'ink_stain').setTint(el === 'fire' ? 0x3a2012 : water ? 0x4f93b8 : 0x4c5a2a).setDisplaySize(820, Math.min((WALL_Y - y - 8) * 2, Math.max(90, ry * 3))).setAlpha(0); c.add(c.under);
    const base = (water ? 0.92 : el === 'wood' ? 0.8 : 0.84) * [1, 1.15, 1.4][tier - 1];
    for (const [ox, oy, k] of CLUMPS) {
      const x = c0 + ox * f + (Math.random() - 0.5) * 34; if (x < 10 || x > 710) continue;
      const py = Math.min(WALL_Y - (water ? 40 : 14), y + oy * dy + (Math.random() - 0.5) * 12), im = this.sc.add.image(x, py + (water ? 26 : 12), PATCH[el]).setOrigin(0.5, GY / FH).setFlipX(Math.random() < 0.5).setVisible(false);
      im.k = base * k * (0.9 + Math.random() * 0.2); im.v = Math.floor(Math.random() * 2); im.lag = Math.abs(ox) / SPREAD_V;
      if (z.combo === 'fire_thorn') im.setTint(0xffb080);                     // 荊棘火海：荊棘染成火色
      if (water) c.add(im); else im.setDepth(11 + im.y / 1000);               // 水窪貼地在怪腳下；火與藤蔓跟怪一起排前後
      c.clumps.push(im);
    }
    if (!water) c.once('destroy', () => c.clumps.forEach((im) => im.destroy()));
    return c;
  }

  _syncSet(list, map, make, upd) {
    for (const o of list) {
      let s = map.get(o);
      if (!s) { s = make(o); map.set(o, s); }
      upd(o, s);
    }
    for (const [o, s] of map) if (!list.includes(o)) { s.destroy(); map.delete(o); }
  }
}
