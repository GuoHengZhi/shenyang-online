/* ============================================================
 *  沈阳 Online · 中街篇  —— 10 程序化贴图
 *  所有贴图都在运行时用 Canvas 绘制生成，不依赖外部图片
 * ============================================================ */
const FONT_SANS = '"Microsoft YaHei", "PingFang SC", "SimHei", "Noto Sans CJK SC", sans-serif';
const FONT_KAI = '"STKaiti", "KaiTi", "STXingkai", "Microsoft YaHei", serif';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function ctex(canvas, opts) {
  opts = opts || {};
  const t = new THREE.CanvasTexture(canvas);
  if (opts.srgb !== false) t.encoding = THREE.sRGBEncoding;
  if (opts.repeat !== false) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  else { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
  t.anisotropy = 8;
  return t;
}
function grain(c, amp) {
  const x = c.getContext('2d');
  const id = x.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 2 * amp;
    d[i] = clamp(d[i] + n, 0, 255);
    d[i + 1] = clamp(d[i + 1] + n, 0, 255);
    d[i + 2] = clamp(d[i + 2] + n, 0, 255);
  }
  x.putImageData(id, 0, 0);
}
function rrect(x, px, py, w, h, r) {
  x.beginPath();
  x.moveTo(px + r, py);
  x.arcTo(px + w, py, px + w, py + h, r);
  x.arcTo(px + w, py + h, px, py + h, r);
  x.arcTo(px, py + h, px, py, r);
  x.arcTo(px, py, px + w, py, r);
  x.closePath();
}
function blotches(x, w, h, n, colors, aMin, aMax, rMin, rMax) {
  for (let i = 0; i < n; i++) {
    x.globalAlpha = rr(aMin, aMax);
    x.fillStyle = pick(colors);
    const r = rr(rMin, rMax);
    x.beginPath();
    x.ellipse(rr(0, w), rr(0, h), r, r * rr(0.5, 1.4), rr(0, 3), 0, TAU);
    x.fill();
  }
  x.globalAlpha = 1;
}

/* ---------- 地面 / 墙体基础贴图 ---------- */
function texAsphalt() {
  const S = 512, c = makeCanvas(S, S), x = c.getContext('2d');
  if (!photoFill(x, 'asphalt', S, S, S, '#c9c9c9')) { x.fillStyle = '#3a3c40'; x.fillRect(0, 0, S, S); grain(c, 14); }
  return ctex(c);
}

function texPavement() {
  // 中街步行街铺装：Poly Haven 实拍石板（CC0），一块贴图代表 8m x 8m
  const S = 512, c = makeCanvas(S, S), x = c.getContext('2d');
  if (!photoFill(x, 'graniteTiles', S, S, S, '#d4cfc6')) { x.fillStyle = '#8d8780'; x.fillRect(0, 0, S, S); grain(c, 8); }
  return ctex(c);
}

function texSidewalk() {
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  if (!photoFill(x, 'pavers', S, S, S, '#d2cdc4')) { x.fillStyle = '#8f8578'; x.fillRect(0, 0, S, S); grain(c, 9); }
  return ctex(c);
}

function texPalaceGround() {
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  if (!photoFill(x, 'palacePavers', S, S, S, '#9d9a94')) { x.fillStyle = '#5b5e62'; x.fillRect(0, 0, S, S); grain(c, 9); }
  return ctex(c);
}

function texPlasterRed() {
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  if (!photoStretch(x, 'plaster', 256, 256, '#b23a2e', 1)) { x.fillStyle = '#8e231c'; x.fillRect(0, 0, 256, 256); }
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,10,8,0.28)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return ctex(c);
}

function texBrickGrey() {
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  if (!photoFill(x, 'brickTan', S, S, S, '#7f8b98')) { x.fillStyle = '#74787f'; x.fillRect(0, 0, S, S); grain(c, 9); }
  return ctex(c);
}

function texRoofTile(kind) {
  // Poly Haven 实拍灰瓦，再按品种染色（故宫黄琉璃 / 绿琉璃 / 青瓦）
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  const tints = { yellow: ['#ffcf4f', 'rgba(255,200,80,0.22)'], green: ['#2f9e6c', 'rgba(60,200,130,0.16)'], grey: ['#9aa1ab', 'rgba(160,170,185,0.10)'] };
  const t = tints[kind] || tints.grey;
  if (!photoFill(x, 'roofTiles', S, S, S, t[0])) { x.fillStyle = '#777'; x.fillRect(0, 0, S, S); }
  photoScreen(x, S, S, t[1]);
  grain(c, 5);
  return ctex(c);
}

/* 道路贴图：widthM 为路宽(米)，lanes 为该方向车道数(总车道 = lanes*2)，一段贴图长 12 米 */
function texRoad(widthM, lanes) {
  const W = 256, H = 512, c = makeCanvas(W, H), x = c.getContext('2d');
  if (!photoFill(x, 'asphalt', W, H, 256, '#c8c8c8')) {
    x.fillStyle = '#37393e'; x.fillRect(0, 0, W, H);
    blotches(x, W, H, 30, ['#2f3136', '#3f4147'], 0.1, 0.3, 10, 50);
    grain(c, 10);
  }
  // 车道坐标换算
  const m2px = W / widthM;
  const lineW = Math.max(3, 0.16 * m2px);
  x.fillStyle = '#e8e8e2';
  // 边线
  x.fillRect(0.35 * m2px, 0, lineW, H);
  x.fillRect(W - 0.35 * m2px - lineW, 0, lineW, H);
  // 中央双黄线
  x.fillStyle = '#e8b930';
  x.fillRect(W / 2 - 0.22 * m2px, 0, lineW * 0.8, H);
  x.fillRect(W / 2 + 0.22 * m2px, 0, lineW * 0.8, H);
  // 虚线分道线（每方向 lanes-1 条）
  x.fillStyle = '#e8e8e2';
  const laneW = (widthM / 2 - 0.5) / lanes;
  for (let side = 0; side < 2; side++) {
    for (let l = 1; l < lanes; l++) {
      const cx = side === 0 ? W / 2 - l * laneW * m2px : W / 2 + l * laneW * m2px;
      for (let seg = 0; seg < 2; seg++) x.fillRect(cx - lineW / 2, seg * 256 + 48, lineW, 150);
    }
  }
  const t = ctex(c);
  return t;
}

/* ---------- 建筑外立面（4 开间 × 4 层 为一贴图单元） ---------- */
const _facadeCache = {};
function getFacade(style, variant) {
  const key = style + '_' + variant;
  if (!_facadeCache[key]) _facadeCache[key] = buildFacade(style, variant);
  return _facadeCache[key];
}

function buildFacade(style, variant) {
  const S = 512, c = makeCanvas(S, S), e = makeCanvas(S, S);
  const x = c.getContext('2d'), ex = e.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, S, S);
  const bays = 4, floors = 4, bw = S / bays, fh = S / floors;

  const lit = (px, py, w, h, col, a) => {
    ex.fillStyle = col || pick(['#ffd58a', '#ffe4b0', '#ffcf6e', '#ffd9a0', '#fff1cf']);
    ex.globalAlpha = a === undefined ? rr(0.45, 0.85) : a; ex.fillRect(px, py, w, h); ex.globalAlpha = 1;
  };
  const grime = (px, py, w, len, a) => {   // 窗台下的雨水痕 / 污渍
    const g = x.createLinearGradient(0, py, 0, py + len);
    g.addColorStop(0, 'rgba(28,24,20,' + a + ')'); g.addColorStop(1, 'rgba(28,24,20,0)');
    x.fillStyle = g; x.fillRect(px, py, w, len);
  };
  const winGlass = (px, py, w, h) => {      // 写实感玻璃：天空渐变 + 斜向反光 + 室内暗部
    const g = x.createLinearGradient(0, py, 0, py + h);
    g.addColorStop(0, '#87a3b8'); g.addColorStop(0.45, '#4e6c84'); g.addColorStop(1, '#22323f');
    x.fillStyle = g; x.fillRect(px, py, w, h);
    x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip();
    x.fillStyle = 'rgba(235,242,247,0.20)';
    x.beginPath(); x.moveTo(px + w * 0.1, py); x.lineTo(px + w * 0.42, py); x.lineTo(px + w * 0.05, py + h); x.lineTo(px - w * 0.25, py + h); x.fill();
    x.fillStyle = 'rgba(18,24,30,0.30)';
    x.fillRect(px + w * 0.56, py, w * 0.17, h);
    x.fillRect(px + w * 0.02, py + h * 0.55, w * 0.3, h * 0.45);
    x.restore();
  };

  if (style === 'glass') {
    const cols = [
      { top: '#93b8d2', bot: '#274a66', span: '#3a4c5c', mul: '#1b2733' },
      { top: '#8fc0bb', bot: '#1f5551', span: '#2c4a48', mul: '#142a28' },
      { top: '#b9c9d8', bot: '#3b5873', span: '#5d6c7c', mul: '#2a333d' },
      { top: '#c9b594', bot: '#5f4c36', span: '#54483a', mul: '#2c241b' },
    ][variant % 4];
    x.fillStyle = cols.span; x.fillRect(0, 0, S, S);
    for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) {
      const px = b * bw, py = f * fh, gh = fh - 30;
      const g = x.createLinearGradient(0, py, 0, py + gh);
      g.addColorStop(0, cols.top); g.addColorStop(0.6, cols.bot); g.addColorStop(1, cols.bot);
      x.fillStyle = g; x.fillRect(px + 3, py + 3, bw - 6, gh);
      x.save(); x.beginPath(); x.rect(px + 3, py + 3, bw - 6, gh); x.clip();
      x.fillStyle = 'rgba(255,255,255,0.09)';
      x.beginPath(); x.ellipse(px + bw * rr(0.3, 0.7), py + rr(0.2, 0.5) * gh, bw * 0.42, gh * 0.2, 0.3, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.06)';
      x.beginPath(); x.moveTo(px + rr(10, 60), py + 3); x.lineTo(px + rr(50, 100), py + 3); x.lineTo(px + rr(-50, 0), py + gh); x.lineTo(px + rr(-90, -30), py + gh); x.fill();
      x.restore();
      x.fillStyle = cols.mul; x.fillRect(px, py, 4, fh); x.fillRect(px + bw / 2 - 1.5, py, 3, gh);
      x.fillStyle = cols.span; x.fillRect(px, py + gh, bw, 30);
      x.fillStyle = 'rgba(255,255,255,0.09)'; x.fillRect(px, py + gh, bw, 3);
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(px, py + fh - 4, bw, 4);
      if (rand() < 0.34) lit(px + 6, py + 6, bw - 12, gh - 6, pick(['#ffe2ae', '#ffd89a', '#d6e8f8', '#ffeccf']), rr(0.35, 0.75));
    }
  } else if (style === 'mall') {
    const cols = [
      { band: '#9c3b52', band2: '#bf6279', glass1: '#e2d8c4', glass2: '#a98d6e', frame: '#3b2a2e' },
      { band: '#2f5580', band2: '#5c86b0', glass1: '#dbe5ec', glass2: '#7996ae', frame: '#1d2b3a' },
      { band: '#a3662a', band2: '#c99356', glass1: '#e8dec8', glass2: '#af966c', frame: '#43321f' },
      { band: '#4f3a6b', band2: '#8367a3', glass1: '#e2dce9', glass2: '#8a7fa2', frame: '#282036' },
    ][variant % 4];
    x.fillStyle = cols.frame; x.fillRect(0, 0, S, S);
    for (let f = 0; f < floors; f++) {
      const py = f * fh;
      const gb = x.createLinearGradient(0, py, 0, py + 36);
      gb.addColorStop(0, cols.band2); gb.addColorStop(1, cols.band);
      x.fillStyle = gb; x.fillRect(0, py, S, 36);
      x.fillStyle = 'rgba(255,255,255,0.16)'; x.fillRect(0, py + 2, S, 2);
      x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, py + 34, S, 4);
      for (let b = 0; b < bays; b++) {
        const px = b * bw;
        const g = x.createLinearGradient(0, py + 36, 0, py + fh);
        g.addColorStop(0, cols.glass1); g.addColorStop(1, cols.glass2);
        x.fillStyle = g; x.fillRect(px + 6, py + 40, bw - 12, fh - 46);
        x.fillStyle = 'rgba(60,50,40,0.25)'; x.fillRect(px + 8, py + fh - 30, bw - 16, 4);
        if (rand() < 0.7) { x.fillStyle = pick(['rgba(255,255,255,0.42)', 'rgba(230,180,120,0.48)', 'rgba(150,190,220,0.4)', 'rgba(220,120,140,0.38)']); x.fillRect(px + rr(14, 46), py + rr(52, 76), rr(22, 46), rr(22, 40)); }
        x.fillStyle = cols.frame; x.fillRect(px, py + 36, 6, fh - 36); x.fillRect(px + bw / 2 - 2, py + 40, 4, fh - 46);
        ex.fillStyle = pick(['#ffe3b0', '#ffd59a', '#f4ead2', '#cfe4f4']); ex.globalAlpha = rr(0.4, 0.78); ex.fillRect(px + 8, py + 42, bw - 16, fh - 50); ex.globalAlpha = 1;
      }
    }
  } else if (style === 'office') {
    const cols = [
      { wall: '#bdb5a4', wall2: '#a39a87', frame: '#3a3833' },
      { wall: '#9a9d9e', wall2: '#7f8385', frame: '#2f3336' },
      { wall: '#a89a83', wall2: '#8c7e66', frame: '#3c362d' },
      { wall: '#c4bfb2', wall2: '#a9a294', frame: '#45423c' },
    ][variant % 4];
    x.fillStyle = cols.wall; x.fillRect(0, 0, S, S);
    blotches(x, S, S, 40, [cols.wall2, cols.wall, '#8c8374'], 0.05, 0.15, 20, 90);
    x.fillStyle = 'rgba(0,0,0,0.07)';
    for (let yy = 0; yy < S; yy += 22) x.fillRect(0, yy, S, 1.5);
    for (let f = 0; f < floors; f++) {
      const py = f * fh;
      x.fillStyle = cols.wall2; x.fillRect(0, py, S, 7);
      x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, py + fh - 4, S, 4);
      for (let b = 0; b < bays; b++) {
        const px = b * bw;
        const wx = px + 24, wy = py + 20, ww = bw - 48, wh = fh - 50;
        x.fillStyle = cols.frame; x.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        winGlass(wx, wy, ww, wh);
        x.fillStyle = cols.frame; x.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); x.fillRect(wx, wy + wh * 0.42 - 1.5, ww, 3);
        x.fillStyle = cols.wall2; x.fillRect(wx - 9, wy + wh + 4, ww + 18, 5);
        grime(wx - 2, wy + wh + 9, ww + 4, 26, rr(0.10, 0.22).toFixed(2));
        if (rand() < 0.3) { x.fillStyle = '#b5b5ad'; x.fillRect(px + bw - 34, py + fh - 30, 22, 15); x.fillStyle = '#7c7c76'; x.fillRect(px + bw - 30, py + fh - 26, 14, 7); }
        if (rand() < 0.3) lit(wx + 2, wy + 2, ww - 4, wh - 4, null, rr(0.35, 0.7));
      }
    }
    grain(c, 6);
  } else if (style === 'residential') {
    const cols = [
      { wall: '#c3b499', wall2: '#a99a7e', win: '#33495c', winL: '#7f9cb0', rail: '#4e463d' },
      { wall: '#adafa9', wall2: '#90938e', win: '#32485a', winL: '#8198a8', rail: '#41464a' },
      { wall: '#c0a892', wall2: '#a48973', win: '#384c5c', winL: '#8aa2b2', rail: '#54463c' },
      { wall: '#b5b6a2', wall2: '#989a85', win: '#344c56', winL: '#8099a0', rail: '#464b42' },
    ][variant % 4];
    x.fillStyle = cols.wall; x.fillRect(0, 0, S, S);
    blotches(x, S, S, 30, [cols.wall2, cols.wall, '#8b8274'], 0.05, 0.14, 20, 80);
    for (let f = 0; f < floors; f++) {
      const py = f * fh;
      x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(0, py + fh - 8, S, 8);
      for (let b = 0; b < bays; b++) {
        const px = b * bw;
        x.fillStyle = cols.wall2; x.fillRect(px + 12, py + 12, bw - 24, fh - 26);
        x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(px + 12, py + 12, bw - 24, 5);
        const g = x.createLinearGradient(0, py + 20, 0, py + fh - 40);
        g.addColorStop(0, cols.winL); g.addColorStop(1, cols.win);
        x.fillStyle = g; x.fillRect(px + 20, py + 20, bw - 40, fh - 70);
        x.fillStyle = 'rgba(226,218,200,0.5)';
        x.fillRect(px + 20, py + 20, (bw - 40) * rr(0.15, 0.3), fh - 70);
        x.fillRect(px + bw - 20 - (bw - 40) * rr(0.12, 0.26), py + 20, (bw - 40) * 0.2, fh - 70);
        x.fillStyle = 'rgba(20,24,28,0.7)'; x.fillRect(px + 18, py + 20, 3, fh - 70); x.fillRect(px + bw - 21, py + 20, 3, fh - 70);
        x.fillStyle = cols.rail; x.fillRect(px + bw / 2 - 2, py + 20, 4, fh - 70);
        x.fillStyle = cols.rail; x.fillRect(px + 10, py + fh - 50, bw - 20, 4); x.fillRect(px + 10, py + fh - 20, bw - 20, 4);
        for (let k = 0; k < 10; k++) x.fillRect(px + 12 + k * (bw - 24) / 9, py + fh - 50, 2.5, 32);
        grime(px + 14, py + fh - 16, bw - 28, 16, 0.14);
        if (rand() < 0.3) { x.fillStyle = '#b2b2aa'; x.fillRect(px + bw - 36, py + fh - 70, 20, 24); x.fillStyle = '#77776f'; x.fillRect(px + bw - 32, py + fh - 66, 12, 14); }
        if (rand() < 0.34) lit(px + 22, py + 22, bw - 44, fh - 74, pick(['#ffd896', '#ffe8c0', '#ffc978', '#e8f0ff']), rr(0.3, 0.7));
      }
    }
    grain(c, 6);
  } else if (style === 'brickOld') {
    const cols = [
      { brick: ['#6a6e73', '#777b81', '#616569', '#81858b'], mortar: '#3f4246', frame: '#d9d3c4' },
      { brick: ['#7d5142', '#8a5b4b', '#6f4739', '#94634f'], mortar: '#523a33', frame: '#d9cdb8' },
      { brick: ['#85827a', '#928f86', '#78766f', '#9c988e'], mortar: '#55524d', frame: '#ddd7ca' },
    ][variant % 3];
    x.fillStyle = cols.mortar; x.fillRect(0, 0, S, S);
    const bwid = 42, bh = 16;
    for (let j = 0; j < S / bh; j++) for (let i = -1; i < S / bwid + 1; i++) {
      const off = (j % 2) * bwid / 2;
      x.fillStyle = pick(cols.brick); x.fillRect(i * bwid + off + 1, j * bh + 1, bwid - 2, bh - 2);
    }
    blotches(x, S, S, 26, ['#2c2622', '#9a9082', '#4a3f36'], 0.04, 0.11, 30, 110);
    for (let f = 0; f < floors; f++) {
      const py = f * fh;
      x.fillStyle = 'rgba(216,208,192,0.8)'; x.fillRect(0, py + fh - 10, S, 8);
      x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, py + fh - 2, S, 3);
      for (let b = 0; b < bays; b++) {
        const px = b * bw, cx = px + bw / 2, isArch = (variant % 3 === 0);
        const ww = 52, wh = 72, top = py + 26;
        x.fillStyle = cols.frame;
        if (isArch) {
          x.beginPath(); x.moveTo(cx - ww / 2 - 5, top + wh + 8); x.lineTo(cx - ww / 2 - 5, top + ww / 2);
          x.arc(cx, top + ww / 2, ww / 2 + 5, Math.PI, 0); x.lineTo(cx + ww / 2 + 5, top + wh + 8); x.closePath(); x.fill();
        } else x.fillRect(cx - ww / 2 - 5, top - 5, ww + 10, wh + 13);
        x.save();
        if (isArch) {
          x.beginPath(); x.moveTo(cx - ww / 2, top + wh + 3); x.lineTo(cx - ww / 2, top + ww / 2);
          x.arc(cx, top + ww / 2, ww / 2, Math.PI, 0); x.lineTo(cx + ww / 2, top + wh + 3); x.closePath(); x.clip();
        } else { x.beginPath(); x.rect(cx - ww / 2, top, ww, wh); x.clip(); }
        x.drawImage(makeWindowPane(), cx - ww / 2, top - 6, ww, wh + 26);
        x.restore();
        x.fillStyle = cols.frame; x.fillRect(cx - ww / 2 - 6, top + wh + 6, ww + 12, 5);
        grime(cx - ww / 2, top + wh + 11, ww, 20, rr(0.12, 0.24).toFixed(2));
        if (rand() < 0.28) lit(cx - ww / 2 + 2, top + 12, ww - 4, wh - 12, pick(['#ffd890', '#ffe9c0']), rr(0.35, 0.65));
      }
    }
    grain(c, 6);
  } else {
    const wall = ['#3d464f', '#5d4638', '#50555b', '#2f4d56'][variant % 4];
    x.fillStyle = wall; x.fillRect(0, 0, S, S);
    blotches(x, S, S, 24, ['#2c333a', '#6a7480'], 0.08, 0.2, 30, 90);
    for (let f = 0; f < floors; f++) {
      const py = f * fh;
      x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(0, py, S, 2);
      x.fillStyle = 'rgba(0,0,0,0.26)'; x.fillRect(0, py + fh - 6, S, 6);
      for (let b = 0; b < bays; b++) {
        const px = b * bw;
        x.fillStyle = '#14181c'; x.fillRect(px + 8, py + 24, bw - 16, fh - 54);
        winGlass(px + 12, py + 28, bw - 24, fh - 62);
        x.fillStyle = '#14181c'; x.fillRect(px + bw / 2 - 1.5, py + 28, 3, fh - 62);
        x.fillStyle = 'rgba(255,255,255,0.16)'; x.fillRect(px + 6, py + fh - 28, bw - 12, 2);
        if (rand() < 0.3) lit(px + 14, py + 30, bw - 28, fh - 66, null, rr(0.3, 0.65));
      }
    }
    grain(c, 6);
  }
  const f = { map: ctex(c), emis: ctex(e) };
  return f;
}

/* 老建筑窗户玻璃小图（天空反光 + 窗帘 + 白色窗框） */
let _winPane = null;
function makeWindowPane() {
  if (_winPane) return _winPane;
  const w = 128, h = 200, c = makeCanvas(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#86a4ba'); g.addColorStop(0.5, '#4d6a82'); g.addColorStop(1, '#22323f');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(240,246,250,0.16)';
  x.beginPath(); x.moveTo(10, 0); x.lineTo(56, 0); x.lineTo(6, h); x.lineTo(-40, h); x.fill();
  x.beginPath(); x.ellipse(78, 46, 40, 20, 0.3, 0, TAU); x.fill();
  x.fillStyle = 'rgba(226,218,200,0.5)'; x.fillRect(0, 0, 24, h); x.fillRect(w - 20, 0, 20, h);
  x.fillStyle = 'rgba(30,30,30,0.16)'; for (let i = 0; i < 4; i++) x.fillRect(4 + i * 5, 0, 2, h);
  x.fillStyle = '#d8d2c4'; x.fillRect(w / 2 - 3, 0, 6, h); x.fillRect(0, h * 0.42 - 3, w, 6);
  x.strokeStyle = '#cfc8b8'; x.lineWidth = 8; x.strokeRect(0, 0, w, h);
  _winPane = c; return c;
}

/* 获得某栋楼的立面材质（repeat 由尺寸决定） */
const nightMats = [];
/* ---------- 颜色微调（用于玻璃随机明暗） ---------- */
function tint(hex, d) {
  const c = new THREE.Color(hex);
  c.r = clamp(c.r + d / 255, 0, 1); c.g = clamp(c.g + d / 255, 0, 1); c.b = clamp(c.b + d / 255, 0, 1);
  return '#' + c.getHexString();
}

/* ---------- 每栋楼一张“整幅”立面贴图（按真实开间数 × 楼层数绘制，不再平铺重复） ---------- */
const _facadeUniqueCache = {};
function getFacadeUnique(style, variant, bays, floors) {
  const key = style + '_' + variant + '_' + bays + '_' + floors;
  if (!_facadeUniqueCache[key]) _facadeUniqueCache[key] = buildFacadeUnique(style, variant, bays, floors);
  return _facadeUniqueCache[key];
}

function buildFacadeUnique(style, variant, bays, floors) {
  const pxf = clamp(Math.floor(900 / floors), 40, 128);   // 每层像素（逻辑 128；低楼 1:1 不再降采样，否则近看发糊）
  const sc = pxf / 128;
  const W = Math.max(64, Math.round(bays * pxf)), H = Math.max(64, Math.round(floors * pxf));
  const c = makeCanvas(W, H), e = makeCanvas(W, H);
  const x = c.getContext('2d'), ex = e.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  x.setTransform(sc, 0, 0, sc, 0, 0); ex.setTransform(sc, 0, 0, sc, 0, 0);
  const bw = 128, fh = 128, LW = bays * 128, LH = floors * 128;
  const fy = f => LH - (f + 1) * fh;    // 第 f 层（0 = 底层）顶部的逻辑 y 坐标

  const litRect = (px, py, w, h, col, a) => {
    ex.fillStyle = col || pick(['#ffd58a', '#ffe2ac', '#ffcf6e', '#ffe9c4', '#d9e8f6']);
    ex.globalAlpha = a === undefined ? rr(0.5, 0.9) : a; ex.fillRect(px, py, w, h); ex.globalAlpha = 1;
  };
  const grime = (px, py, w, len, a) => {
    const g = x.createLinearGradient(0, py, 0, py + len);
    g.addColorStop(0, 'rgba(30,26,22,' + a + ')'); g.addColorStop(1, 'rgba(30,26,22,0)');
    x.fillStyle = g; x.fillRect(px, py, w, len);
  };
  if (style === 'office') {
    const pal = [
      { wall: '#b5ad9c', wall2: '#968d79', frame: '#3c3a35', trim: '#cbc4b5' },
      { wall: '#9a9d9e', wall2: '#7d8183', frame: '#2f3336', trim: '#b9bdbe' },
      { wall: '#a89a83', wall2: '#87795f', frame: '#3a342c', trim: '#c2b59f' },
      { wall: '#c2bcae', wall2: '#a39c8c', frame: '#45423c', trim: '#d8d2c6' },
    ][variant % 4];
    if (!photoFill(x, (variant % 2 ? 'facadeTiles' : 'plaster'), LW, LH, 168, pal.wall, 0.92)) { x.fillStyle = pal.wall; x.fillRect(0, 0, LW, LH); }
    blotches(x, LW, LH, Math.round(LW * LH / 9000), [pal.wall2, pal.wall, '#8c8374'], 0.04, 0.12, 20, 80);
    x.fillStyle = 'rgba(0,0,0,0.07)';
    for (let yy = 0; yy < LH; yy += 20) x.fillRect(0, yy, LW, 1.5);
    for (let f = 0; f < floors; f++) {
      const y0 = fy(f);
      const first = (f === 0);
      x.fillStyle = 'rgba(0,0,0,0.20)'; x.fillRect(0, y0, LW, 4);
      x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, y0 + 4, LW, 2);
      x.fillStyle = pal.wall2; x.fillRect(0, y0, LW, 6);
      for (let b = 0; b < bays; b++) {
        const bx = b * bw;
        if (first) {
          // 底层：整开间玻璃橱窗 + 暖光店内 + 人影
          const wx = bx + 10, wy = y0 + 16, ww = bw - 20, wh = fh - 30;
          x.fillStyle = '#2a2c2e'; x.fillRect(bx + 2, y0 + 8, bw - 4, fh - 16);
          const g = x.createLinearGradient(0, wy, 0, wy + wh);
          g.addColorStop(0, '#e8dcc2'); g.addColorStop(0.55, '#c9a878'); g.addColorStop(1, '#8a6a48');
          x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
          x.fillStyle = 'rgba(50,36,26,0.32)';
          for (let s = 0; s < 3; s++) x.fillRect(wx + 6, wy + 18 + s * (wh * 0.26), ww - 12, 4);
          for (let s = 0; s < 6; s++) { x.fillStyle = 'rgba(' + ri(70, 190) + ',' + ri(50, 130) + ',' + ri(40, 100) + ',0.4)'; x.fillRect(wx + rr(8, ww - 22), wy + wh * (0.2 + Math.floor(rr(0, 3)) * 0.24), rr(8, 18), rr(12, 22)); }
          x.fillStyle = 'rgba(25,20,18,0.5)';
          const hx = wx + ww * rr(0.3, 0.7);
          x.fillRect(hx - 10, wy + wh * 0.5, 20, wh * 0.5); x.beginPath(); x.arc(hx, wy + wh * 0.44, 8, 0, TAU); x.fill();
          x.fillStyle = '#2a2c2e'; x.fillRect(wx + ww * 0.5 - 2, wy, 4, wh); x.fillRect(wx, wy + wh * 0.4 - 2, ww, 4);
          x.fillStyle = 'rgba(245,248,250,0.14)'; x.beginPath(); x.moveTo(wx + ww * 0.08, wy); x.lineTo(wx + ww * 0.3, wy); x.lineTo(wx + ww * 0.06, wy + wh); x.lineTo(wx - ww * 0.12, wy + wh); x.fill();
          ex.fillStyle = '#ffe0aa'; ex.globalAlpha = 0.5; ex.fillRect(wx + 2, wy + 2, ww - 4, wh - 4); ex.globalAlpha = 1;
        } else {
          const wx = bx + 22, wy = y0 + 18, ww = bw - 44, wh = fh - 46;
          x.fillStyle = pal.frame; x.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
          const g = x.createLinearGradient(0, wy, 0, wy + wh);
          g.addColorStop(0, '#87a3b8'); g.addColorStop(0.5, '#4e6c84'); g.addColorStop(1, '#22323f');
          x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
          x.save(); x.beginPath(); x.rect(wx, wy, ww, wh); x.clip();
          x.fillStyle = 'rgba(235,242,247,0.18)'; x.beginPath(); x.moveTo(wx + ww * 0.05, wy); x.lineTo(wx + ww * 0.45, wy); x.lineTo(wx + ww * 0.1, wy + wh); x.lineTo(wx - ww * 0.3, wy + wh); x.fill();
          if (rand() < 0.45) { x.fillStyle = 'rgba(226,218,200,0.5)'; x.fillRect(wx, wy, ww * rr(0.2, 0.42), wh); }
          if (rand() < 0.25) { x.fillStyle = 'rgba(230,230,225,0.35)'; for (let k = 0; k < 5; k++) x.fillRect(wx, wy + wh * (0.2 + k * 0.1), ww, 2); }
          x.restore();
          x.fillStyle = pal.frame; x.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); x.fillRect(wx, wy + wh * 0.42 - 1.5, ww, 3);
          x.fillStyle = pal.trim; x.fillRect(wx - 9, wy + wh + 4, ww + 18, 5);
          grime(wx - 2, wy + wh + 9, ww + 4, 22, rr(0.10, 0.22).toFixed(2));
          if (rand() < 0.35) {
            x.fillStyle = '#b0b0a8'; x.fillRect(bx + bw - 34, wy + wh - 2, 22, 15);
            x.fillStyle = '#77776f'; x.fillRect(bx + bw - 30, wy + wh + 2, 14, 7);
            x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(bx + bw - 34, wy + wh + 13, 22, 3);
          }
          if (rand() < 0.32) litRect(wx + 2, wy + 2, ww - 4, wh - 4, null, rr(0.35, 0.7));
        }
      }
    }
    x.fillStyle = pal.trim; x.fillRect(0, 0, LW, 10); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 10, LW, 4);
    grain(c, 5);
  } else if (style === 'residential') {
    const pal = [
      { wall: '#c1b196', wall2: '#a5957a', rail: '#4e463d', winL: '#7f9cb0', winD: '#33495c' },
      { wall: '#abada7', wall2: '#8f918c', rail: '#41464a', winL: '#8198a8', winD: '#32485a' },
      { wall: '#bfa791', wall2: '#a28772', rail: '#54463c', winL: '#8aa2b2', winD: '#384c5c' },
      { wall: '#b4b5a1', wall2: '#979984', rail: '#464b42', winL: '#8099a0', winD: '#344c56' },
    ][variant % 4];
    if (!photoFill(x, 'plaster', LW, LH, 172, pal.wall, 0.92)) { x.fillStyle = pal.wall; x.fillRect(0, 0, LW, LH); }
    blotches(x, LW, LH, Math.round(LW * LH / 8000), [pal.wall2, pal.wall, '#8b8274'], 0.04, 0.12, 20, 70);
    for (let f = 0; f < floors; f++) {
      const y0 = fy(f);
      x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(0, y0, LW, 6);
      x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(0, y0 + 6, LW, 2);
      for (let b = 0; b < bays; b++) {
        const bx = b * bw;
        if (f === 0) {
          if (rand() < 0.35) {   // 单元门
            x.fillStyle = '#3d3f42'; x.fillRect(bx + 26, y0 + 14, bw - 52, fh - 14);
            x.fillStyle = '#6a5b48'; x.fillRect(bx + 32, y0 + 20, bw - 64, fh - 26);
            x.fillStyle = '#c9a86a'; x.fillRect(bx + bw - 40, y0 + fh * 0.55, 5, 16);
            x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(bx + 20, y0 + 10, bw - 40, 5);
          } else {               // 卷帘门 / 小窗
            x.fillStyle = '#8e8f8d'; x.fillRect(bx + 14, y0 + 14, bw - 28, fh - 22);
            x.fillStyle = 'rgba(0,0,0,0.26)'; for (let yy = y0 + 18; yy < y0 + fh - 10; yy += 8) x.fillRect(bx + 14, yy, bw - 28, 2.2);
            if (rand() < 0.5) { x.save(); x.translate(bx + bw / 2, y0 + fh * 0.52); x.rotate(Math.PI / 4); x.fillStyle = '#a81e1a'; x.fillRect(-11, -11, 22, 22); x.fillStyle = '#e4bc58'; x.font = '900 16px ' + FONT_KAI; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('福', 0, 1); x.restore(); }
          }
          continue;
        }
        const inset = 10;
        x.fillStyle = pal.wall2; x.fillRect(bx + inset, y0 + 12, bw - inset * 2, fh - 20);
        x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(bx + inset, y0 + 12, bw - inset * 2, 6);
        const wy = y0 + 20, wh = fh - 76;
        const g = x.createLinearGradient(0, wy, 0, wy + wh);
        g.addColorStop(0, pal.winL); g.addColorStop(1, pal.winD);
        x.fillStyle = g; x.fillRect(bx + inset + 8, wy, bw - inset * 2 - 16, wh);
        x.fillStyle = 'rgba(226,218,200,0.55)';
        if (rand() < 0.7) x.fillRect(bx + inset + 8, wy, (bw - inset * 2 - 16) * rr(0.2, 0.45), wh);
        if (rand() < 0.5) x.fillRect(bx + bw - inset - 8 - (bw - inset * 2 - 16) * 0.25, wy, (bw - inset * 2 - 16) * 0.25, wh);
        x.fillStyle = 'rgba(20,24,28,0.7)';
        x.fillRect(bx + inset + 6, wy, 3, wh); x.fillRect(bx + bw - inset - 9, wy, 3, wh);
        x.fillRect(bx + bw / 2 - 2, wy, 4, wh);
        x.fillStyle = pal.rail;
        x.fillRect(bx + 6, wy + wh + 12, bw - 12, 4); x.fillRect(bx + 6, wy + wh + 38, bw - 12, 4);
        for (let k = 0; k < 12; k++) x.fillRect(bx + 8 + k * (bw - 16) / 11, wy + wh + 14, 2.5, 26);
        if (rand() < 0.5) {
          x.fillStyle = '#b2b2aa'; x.fillRect(bx + bw - 36, wy + wh - 14, 20, 24);
          x.fillStyle = '#77776f'; x.fillRect(bx + bw - 32, wy + wh - 10, 12, 14);
        }
        if (rand() < 0.3) {   // 晾衣杆
          x.strokeStyle = '#7a7a74'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx + 12, wy + wh - 8); x.lineTo(bx + bw - 12, wy + wh - 8); x.stroke();
          for (let k = 0; k < 3; k++) { x.fillStyle = pick(['#b34a4a', '#4a6c9c', '#d9d2c4', '#6b8a5a']); const cx = bx + 22 + k * 28 + rr(-4, 4); x.fillRect(cx, wy + wh - 8, rr(12, 18), rr(18, 30)); }
        }
        // 防盗窗（铁栅栏）
        if (rand() < 0.42) {
          x.strokeStyle = 'rgba(214,218,220,0.85)'; x.lineWidth = 2.2;
          x.strokeRect(bx + inset + 3, wy - 3, bw - inset * 2 - 6, wh + 26);
          for (let k = 1; k < 7; k++) { const gx = bx + inset + 3 + k * (bw - inset * 2 - 6) / 7; x.beginPath(); x.moveTo(gx, wy - 3); x.lineTo(gx, wy + wh + 23); x.stroke(); }
          x.beginPath(); x.moveTo(bx + inset + 3, wy + wh * 0.5 + 10); x.lineTo(bx + bw - inset - 3, wy + wh * 0.5 + 10); x.stroke();
        }
        grime(bx + inset + 4, wy + wh + 42, bw - inset * 2 - 8, 14, 0.12);
        if (rand() < 0.34) litRect(bx + inset + 10, wy + 2, bw - inset * 2 - 20, wh - 2, pick(['#ffd896', '#ffe8c0', '#ffc978', '#e8f0ff']), rr(0.3, 0.7));
      }
    }
    x.fillStyle = pal.wall2; x.fillRect(0, 0, LW, 8); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 8, LW, 3);
    grain(c, 5);
  } else if (style === 'brickOld') {
    const pal = [
      { brick: ['#6a6e73', '#777b81', '#616569', '#81858b'], mortar: '#3f4246', frame: '#d6d0c1', arch: true },
      { brick: ['#a85d44', '#b56a4f', '#9a533c', '#bf785a', '#8f4e39'], mortar: '#73503f', frame: '#e2d9c6', arch: false },
      { brick: ['#85827a', '#928f86', '#78766f', '#9c988e'], mortar: '#55524d', frame: '#d8d2c5', arch: true },
    ][variant % 3];
    const bPhoto = ['brickTan', 'brickRed', 'brickMixed'][variant % 3];
    const bTint = ['#93a1b0', '#efc9ad', '#c4beb2'][variant % 3];
    if (!photoFill(x, bPhoto, LW, LH, 175, bTint, 0.92)) {
      x.fillStyle = pal.mortar; x.fillRect(0, 0, LW, LH);
      const bwid = 40, bh = 15;
      for (let j = 0; j < Math.ceil(LH / bh); j++) for (let i = -1; i < Math.ceil(LW / bwid) + 1; i++) {
        const off = (j % 2) * bwid / 2;
        x.fillStyle = pick(pal.brick); x.fillRect(i * bwid + off + 1, j * bh + 1, bwid - 2, bh - 2);
      }
    }
    blotches(x, LW, LH, Math.round(LW * LH / 10000), ['#2c2622', '#9a9082', '#4a3f36'], 0.03, 0.09, 30, 110);
    x.fillStyle = pal.frame; x.fillRect(0, 0, LW, 12); x.fillStyle = 'rgba(0,0,0,0.32)'; x.fillRect(0, 12, LW, 5);
    x.fillStyle = 'rgba(0,0,0,0.2)'; for (let cx2 = 0; cx2 < LW; cx2 += 16) x.fillRect(cx2, 4, 2, 8);
    for (let f = 0; f < floors; f++) {
      const y0 = fy(f);
      if (f > 0) { x.fillStyle = 'rgba(216,208,192,0.85)'; x.fillRect(0, y0 + fh - 10, LW, 8); x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, y0 + fh - 2, LW, 3); }
      for (let b = 0; b < bays; b++) {
        const bx = b * bw, cx2 = bx + bw / 2;
        if (f === 0) {
          // 底层：老字号木格门窗 + 红柱 + 暖光
          x.fillStyle = '#3b2a1e'; x.fillRect(bx + 6, y0 + 12, bw - 12, fh - 12);
          const g = x.createLinearGradient(0, y0 + 18, 0, y0 + fh - 6);
          g.addColorStop(0, '#f0d8a8'); g.addColorStop(1, '#9a7040');
          x.fillStyle = g; x.fillRect(bx + 14, y0 + 20, bw - 28, fh - 30);
          x.fillStyle = 'rgba(50,32,22,0.5)';
          for (let k = 0; k < 4; k++) x.fillRect(bx + 14 + k * (bw - 28) / 4, y0 + 20, 4, fh - 30);
          x.fillRect(bx + 14, y0 + 20, bw - 28, 4);
          x.fillStyle = '#7a1e18'; x.fillRect(bx + 2, y0 + 10, 7, fh - 10); x.fillRect(bx + bw - 9, y0 + 10, 7, fh - 10);
          ex.fillStyle = '#ffd9a0'; ex.globalAlpha = 0.45; ex.fillRect(bx + 14, y0 + 20, bw - 28, fh - 30); ex.globalAlpha = 1;
        } else {
          const ww = 52, wh = 74, top = y0 + 22;
          x.fillStyle = pal.frame;
          if (pal.arch) { x.beginPath(); x.moveTo(cx2 - ww / 2 - 5, top + wh + 8); x.lineTo(cx2 - ww / 2 - 5, top + ww / 2); x.arc(cx2, top + ww / 2, ww / 2 + 5, Math.PI, 0); x.lineTo(cx2 + ww / 2 + 5, top + wh + 8); x.closePath(); x.fill(); }
          else x.fillRect(cx2 - ww / 2 - 5, top - 5, ww + 10, wh + 13);
          x.save();
          if (pal.arch) { x.beginPath(); x.moveTo(cx2 - ww / 2, top + wh + 3); x.lineTo(cx2 - ww / 2, top + ww / 2); x.arc(cx2, top + ww / 2, ww / 2, Math.PI, 0); x.lineTo(cx2 + ww / 2, top + wh + 3); x.closePath(); x.clip(); }
          else { x.beginPath(); x.rect(cx2 - ww / 2, top, ww, wh); x.clip(); }
          x.drawImage(makeWindowPane(), cx2 - ww / 2, top - 6, ww, wh + 26);
          x.restore();
          x.fillStyle = pal.frame; x.fillRect(cx2 - ww / 2 - 6, top + wh + 6, ww + 12, 5);
          grime(cx2 - ww / 2, top + wh + 11, ww, 20, rr(0.10, 0.22).toFixed(2));
          if (rand() < 0.3) litRect(cx2 - ww / 2 + 2, top + 12, ww - 4, wh - 12, pick(['#ffd890', '#ffe9c0']), rr(0.35, 0.65));
        }
      }
    }
    grain(c, 5);
  } else if (style === 'glass') {
    const pal = [
      { top: '#93b8d2', bot: '#274a66', span: '#3a4c5c', mul: '#1b2733' },
      { top: '#8fc0bb', bot: '#1f5551', span: '#2c4a48', mul: '#142a28' },
      { top: '#b9c9d8', bot: '#3b5873', span: '#5d6c7c', mul: '#2a333d' },
      { top: '#c9b594', bot: '#5f4c36', span: '#54483a', mul: '#2c241b' },
    ][variant % 4];
    x.fillStyle = pal.span; x.fillRect(0, 0, LW, LH);
    for (let f = 0; f < floors; f++) {
      const y0 = fy(f), gh = fh - 28;
      for (let b = 0; b < bays; b++) {
        const bx = b * bw;
        const delta = rr(-12, 12);
        const g = x.createLinearGradient(0, y0, 0, y0 + gh);
        g.addColorStop(0, tint(pal.top, delta)); g.addColorStop(0.55, tint(pal.bot, delta)); g.addColorStop(1, tint(pal.bot, delta - 8));
        x.fillStyle = g; x.fillRect(bx + 3, y0 + 3, bw - 6, gh);
        x.save(); x.beginPath(); x.rect(bx + 3, y0 + 3, bw - 6, gh); x.clip();
        if (rand() < 0.5) { x.fillStyle = 'rgba(255,255,255,0.08)'; x.beginPath(); x.ellipse(bx + bw * rr(0.3, 0.7), y0 + rr(0.25, 0.6) * gh, bw * 0.42, gh * 0.22, 0.3, 0, TAU); x.fill(); }
        if (rand() < 0.3) { x.fillStyle = 'rgba(250,252,255,0.16)'; x.beginPath(); x.moveTo(bx + 10, y0); x.lineTo(bx + 44, y0); x.lineTo(bx + 10, y0 + gh); x.lineTo(bx - 16, y0 + gh); x.fill(); }
        if (rand() < 0.12) { x.fillStyle = 'rgba(220,228,235,0.22)'; x.fillRect(bx + 6, y0 + rr(10, 40), bw - 12, rr(20, 44)); }
        x.restore();
        x.fillStyle = pal.mul; x.fillRect(bx, y0, 4, fh); x.fillRect(bx + bw / 2 - 1.5, y0, 3, gh);
        if (rand() < 0.3) litRect(bx + 6, y0 + 6, bw - 12, gh - 6, pick(['#ffe2ae', '#ffd89a', '#d6e8f8', '#ffeccf']), rr(0.35, 0.75));
      }
      x.fillStyle = pal.span; x.fillRect(0, y0 + gh, LW, 28);
      x.fillStyle = 'rgba(255,255,255,0.09)'; x.fillRect(0, y0 + gh, LW, 3);
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, y0 + fh - 4, LW, 4);
    }
    x.fillStyle = pal.mul; x.fillRect(0, 0, LW, 6);
  } else if (style === 'mall') {
    const pal = [
      { band: '#9c3b52', band2: '#bf6279', glass1: '#e2d8c4', glass2: '#a98d6e', frame: '#3b2a2e', accent: ['#b25a68', '#d9b877', '#d9d2c2', '#8aa4bc'] },
      { band: '#2f5580', band2: '#5c86b0', glass1: '#dbe5ec', glass2: '#7996ae', frame: '#1d2b3a', accent: ['#5d86ae', '#d9b877', '#d5dbe0', '#b97a86'] },
      { band: '#a3662a', band2: '#c99356', glass1: '#e8dec8', glass2: '#af966c', frame: '#43321f', accent: ['#c08a4a', '#d9c07a', '#d5cdb8', '#8aa07a'] },
      { band: '#4f3a6b', band2: '#8367a3', glass1: '#e2dce9', glass2: '#8a7fa2', frame: '#282036', accent: ['#8a76ae', '#d9b877', '#d5cfd9', '#7a9eb6'] },
    ][variant % 4];
    x.fillStyle = pal.frame; x.fillRect(0, 0, LW, LH);
    for (let f = 0; f < floors; f++) {
      const y0 = fy(f);
      const gb = x.createLinearGradient(0, y0, 0, y0 + 34);
      gb.addColorStop(0, pal.band2); gb.addColorStop(1, pal.band);
      x.fillStyle = gb; x.fillRect(0, y0, LW, 34);
      x.fillStyle = 'rgba(255,255,255,0.16)'; x.fillRect(0, y0 + 2, LW, 2);
      x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, y0 + 32, LW, 4);
      for (let b = 0; b < bays; b++) {
        const bx = b * bw;
        const g = x.createLinearGradient(0, y0 + 36, 0, y0 + fh);
        g.addColorStop(0, pal.glass1); g.addColorStop(1, pal.glass2);
        x.fillStyle = g; x.fillRect(bx + 6, y0 + 40, bw - 12, fh - 46);
        const rType = rand();
        if (rType < 0.45) {
          x.fillStyle = pick(pal.accent); x.globalAlpha = 0.5; x.fillRect(bx + rr(14, 40), y0 + rr(52, 70), rr(30, 50), rr(34, 52)); x.globalAlpha = 1;
          x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillRect(bx + 30, y0 + 84, 26, 4); x.fillRect(bx + 30, y0 + 94, 18, 3);
        } else if (rType < 0.62) {
          x.fillStyle = pick(pal.accent); x.globalAlpha = 0.55; x.fillRect(bx + bw - 34, y0 + 44, 22, fh - 56); x.globalAlpha = 1;
          x.fillStyle = 'rgba(255,255,255,0.75)'; for (let k = 0; k < 4; k++) x.fillRect(bx + bw - 29, y0 + 54 + k * 16, 12, 8);
        } else if (rType < 0.8) {
          x.fillStyle = 'rgba(255,228,170,0.35)'; x.fillRect(bx + 10, y0 + 44, bw - 20, fh - 56);
          x.fillStyle = 'rgba(60,40,30,0.35)'; for (let k = 0; k < 3; k++) { const hx = bx + rr(22, bw - 22); x.fillRect(hx - 5, y0 + fh - 40, 10, 26); x.beginPath(); x.arc(hx, y0 + fh - 44, 5, 0, TAU); x.fill(); }
        }
        x.fillStyle = pal.frame; x.fillRect(bx, y0 + 34, 6, fh - 34); x.fillRect(bx + bw / 2 - 2, y0 + 40, 4, fh - 46);
        ex.fillStyle = pick(pal.accent); ex.globalAlpha = rr(0.35, 0.75); ex.fillRect(bx + 8, y0 + 42, bw - 16, fh - 50); ex.globalAlpha = 1;
      }
    }
  } else {
    const pal = [
      { wall: '#3d464f', wall2: '#2c333a', glass1: '#9bb4c8', glass2: '#2f4456' },
      { wall: '#5f4a3c', wall2: '#45352b', glass1: '#a8bcc8', glass2: '#33475a' },
      { wall: '#50555b', wall2: '#3a3e43', glass1: '#9db6c4', glass2: '#2c4152' },
      { wall: '#2f4d56', wall2: '#22383f', glass1: '#a4bcc4', glass2: '#2a4450' },
    ][variant % 4];
    if (!photoFill(x, 'concreteWall', LW, LH, 180, pal.wall, 0.95)) { x.fillStyle = pal.wall; x.fillRect(0, 0, LW, LH); }
    blotches(x, LW, LH, Math.round(LW * LH / 9000), ['#2c333a', '#6a7480', pal.wall2], 0.06, 0.16, 30, 90);
    x.fillStyle = 'rgba(0,0,0,0.22)';
    for (let yy = 0; yy < LH; yy += 42) x.fillRect(0, yy, LW, 1.6);
    for (let f = 0; f < floors; f++) {
      const y0 = fy(f);
      x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, y0, LW, 2);
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, y0, LW, 3);
      for (let b = 0; b < bays; b++) {
        const bx = b * bw;
        const wx = bx + 12, wy = y0 + 24, ww = bw - 24, wh = fh - 56;
        x.fillStyle = '#14181c'; x.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        const g = x.createLinearGradient(0, wy, 0, wy + wh);
        g.addColorStop(0, pal.glass1); g.addColorStop(0.5, pal.glass2); g.addColorStop(1, '#1d2c38');
        x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
        x.save(); x.beginPath(); x.rect(wx, wy, ww, wh); x.clip();
        x.fillStyle = 'rgba(240,246,250,0.16)'; x.beginPath(); x.moveTo(wx + ww * 0.1, wy); x.lineTo(wx + ww * 0.4, wy); x.lineTo(wx + ww * 0.12, wy + wh); x.lineTo(wx - ww * 0.2, wy + wh); x.fill();
        x.restore();
        x.fillStyle = '#14181c'; x.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
        x.fillStyle = 'rgba(255,255,255,0.14)'; x.fillRect(wx - 4, wy + wh + 4, ww + 8, 2);
        if (rand() < 0.3) litRect(wx + 2, wy + 2, ww - 4, wh - 4, null, rr(0.3, 0.65));
      }
    }
    grain(c, 5);
  }
  // 整体光影叠加：檐下阴影 / 底部返潮污渍 / 竖向雨水痕（增加照片感）
  {
    const gTop = x.createLinearGradient(0, 0, 0, 26);
    gTop.addColorStop(0, 'rgba(0,0,0,0.30)'); gTop.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gTop; x.fillRect(0, 0, LW, 26);
    const gBot = x.createLinearGradient(0, LH - 48, 0, LH);
    gBot.addColorStop(0, 'rgba(30,26,22,0)'); gBot.addColorStop(1, 'rgba(30,26,22,0.26)');
    x.fillStyle = gBot; x.fillRect(0, LH - 48, LW, 48);
    for (let i = 0; i < Math.round(LW / 60); i++) {
      const sx = rr(0, LW), sw = rr(6, 18), sy = rr(0, LH * 0.5), sl = rr(LH * 0.2, LH * 0.7);
      const gs = x.createLinearGradient(0, sy, 0, sy + sl);
      gs.addColorStop(0, 'rgba(20,18,16,0.10)'); gs.addColorStop(1, 'rgba(20,18,16,0)');
      x.fillStyle = gs; x.fillRect(sx, sy, sw, sl);
    }
  }
  const f = { map: ctex(c, { repeat: false }), emis: ctex(e, { repeat: false }) };
  return f;
}

const _facadeMatCache = {};
function facadeMaterial(style, variant, w, h, opt) {
  opt = opt || {};
  const bayW = opt.bayW || 4.0, floorH = opt.floorH || 3.9;
  const bays = clamp(Math.round(w / bayW), 2, 14);
  const floors = clamp(Math.round(h / floorH), 1, 28);
  const f = getFacadeUnique(style, variant, bays, floors);
  const m = new THREE.MeshStandardMaterial({
    map: f.map, emissiveMap: f.emis, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0,
    roughness: opt.roughness !== undefined ? opt.roughness : (style === 'glass' ? 0.22 : 0.82),
    metalness: opt.metalness !== undefined ? opt.metalness : (style === 'glass' || style === 'mall' ? 0.35 : 0.02),
    envMapIntensity: style === 'glass' || style === 'mall' ? 0.9 : 0.3,
  });
  nightMats.push(m);
  return m;
}

/* ---------- 店铺橱窗（底层） ---------- */
const _shopfrontCache = {};
function getShopfront(variant) {
  const k = variant % 3;
  if (_shopfrontCache[k]) return _shopfrontCache[k];
  const W = 512, H = 256, c = makeCanvas(W, H), x = c.getContext('2d');
  const themes = [
    { wall: '#6b6257', frame: '#3a3d40', bg1: '#f0e0bc', bg2: '#b08049', accent: '#7e1b1b' },
    { wall: '#777065', frame: '#8f9192', bg1: '#e6eef4', bg2: '#88a9c2', accent: '#1d4676' },
    { wall: '#6c5f57', frame: '#322d29', bg1: '#f0d9c4', bg2: '#b98268', accent: '#7e1b1b' },
  ][k];
  // 外墙底（灰砖 / 石材）
  x.fillStyle = themes.wall; x.fillRect(0, 0, W, H);
  for (let yy = 0; yy < H; yy += 16) { x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(0, yy, W, 1.5); }
  const n = 4, bw = W / n, top = 26, bot = H - 26;
  for (let i = 0; i < n; i++) {
    const px = i * bw + 8, w = bw - 16, h = bot - top;
    if (rand() < 0.3) {
      // 卷帘门 + 福字
      const g = x.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, '#9a9b99'); g.addColorStop(0.5, '#878886'); g.addColorStop(1, '#777876');
      x.fillStyle = g; x.fillRect(px, top, w, h);
      x.fillStyle = 'rgba(0,0,0,0.28)'; for (let yy = top + 4; yy < bot; yy += 9) x.fillRect(px, yy, w, 2.4);
      x.fillStyle = 'rgba(255,255,255,0.09)'; for (let yy = top + 7; yy < bot; yy += 9) x.fillRect(px, yy, w, 1.6);
      x.fillStyle = themes.frame; x.fillRect(px - 3, top - 6, w + 6, 8); x.fillRect(px - 3, bot - 2, w + 6, 6);
      if (rand() < 0.8) {
        const fs = Math.min(w, h) * 0.3, fx = px + w * 0.5, fy = top + h * 0.5;
        x.save(); x.translate(fx, fy); x.rotate(Math.PI / 4);
        x.fillStyle = '#a81e1a'; x.fillRect(-fs / 2, -fs / 2, fs, fs);
        x.fillStyle = '#e4bc58'; x.font = '900 ' + (fs * 0.68) + 'px ' + FONT_KAI; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('福', 0, 2);
        x.restore();
      }
    } else {
      // 玻璃橱窗（暖光店内 + 货架 + 反光）
      const g = x.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, themes.bg1); g.addColorStop(1, themes.bg2);
      x.fillStyle = g; x.fillRect(px, top, w, h);
      x.fillStyle = 'rgba(60,42,32,0.25)';
      for (let yy = top + h * 0.3; yy < bot - 8; yy += h * 0.24) x.fillRect(px + 5, yy, w - 10, 4);
      for (let s = 0; s < 12; s++) {
        x.fillStyle = 'rgba(' + ri(90, 210) + ',' + ri(70, 170) + ',' + ri(50, 130) + ',0.35)';
        x.fillRect(px + rr(6, w - 26), top + h * (0.3 + Math.floor(rr(0, 3)) * 0.24) - rr(10, 18), rr(8, 22), rr(10, 18));
      }
      x.save(); x.beginPath(); x.rect(px, top, w, h); x.clip();
      x.fillStyle = 'rgba(240,246,250,0.20)';
      x.beginPath(); x.moveTo(px + w * 0.1, top); x.lineTo(px + w * 0.36, top); x.lineTo(px + w * 0.12, bot); x.lineTo(px - w * 0.14, bot); x.fill();
      x.restore();
      x.fillStyle = themes.frame;
      x.fillRect(px - 3, top, 6, h); x.fillRect(px + w - 3, top, 6, h); x.fillRect(px, top, w, 5); x.fillRect(px, bot - 5, w, 5);
      if (i === 1 || i === 3) {
        x.fillRect(px + w * 0.5 - 4, top, 8, h);
        x.fillStyle = 'rgba(230,235,240,0.55)'; x.fillRect(px + w * 0.5 + 10, top + h * 0.45, 5, 22);
      }
    }
  }
  x.fillStyle = '#484542'; x.fillRect(0, H - 18, W, 18);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, H - 18, W, 2);
  const bar = x.createLinearGradient(0, 0, 0, 22);
  bar.addColorStop(0, themes.accent); bar.addColorStop(1, '#2c1c16');
  x.fillStyle = bar; x.fillRect(0, 0, W, 20);
  grain(c, 5);
  const t = ctex(c);
  _shopfrontCache[k] = t;
  return t;
}

const _shopfrontMats = {};
function shopfrontMaterial(variant, repeatX) {
  const k = (variant % 3) + '_' + repeatX;
  if (_shopfrontMats[k]) return _shopfrontMats[k];
  const map = getShopfront(variant).clone(); map.needsUpdate = true; map.repeat.set(repeatX, 1);
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.35, metalness: 0.1 });
  m.userData.emis = 0.72;
  nightMats.push(m);
  _shopfrontMats[k] = m;
  return m;
}

/* ---------- 招牌 ---------- */
const _signCache = {};
const SIGN_PRESETS = {
  red:    { bg1: '#9c1c1c', bg2: '#5d0e0e', fg: '#fff1d6', border: '#d9b25a', glow: '#ff6a4a' },
  gold:   { bg1: '#4e2a12', bg2: '#2c1608', fg: '#f0cf7a', border: '#caa04e', glow: '#ffb347' },
  black:  { bg1: '#1a1b1d', bg2: '#0c0d0f', fg: '#f2e2b8', border: '#b08f4a', glow: '#ffd070' },
  white:  { bg1: '#e7e3d8', bg2: '#c8c2b2', fg: '#1d2730', border: '#3c4650', glow: '#ffffff' },
  blue:   { bg1: '#1a4476', bg2: '#0e2a4e', fg: '#f0f6fb', border: '#9db8d0', glow: '#4ab3ff' },
  green:  { bg1: '#1f5d3e', bg2: '#103826', fg: '#f2e9bf', border: '#c9b062', glow: '#5fe08a' },
  purple: { bg1: '#3e2858', bg2: '#241536', fg: '#f2e6fa', border: '#b79ad0', glow: '#c07cff' },
  orange: { bg1: '#a34e10', bg2: '#6a3008', fg: '#fbf1dc', border: '#e0b46a', glow: '#ff9a3c' },
  teal:   { bg1: '#0f6f78', bg2: '#084a52', fg: '#f2f7f7', border: '#8fd6dc', glow: '#4fd0e0' },
};

function signTexture(text, style, sub, fontKind) {
  const key = text + '|' + style + '|' + (sub || '') + '|' + (fontKind || '');
  if (_signCache[key]) return _signCache[key];
  const W = 2048, H = 512, c = makeCanvas(W, H), x = c.getContext('2d');   // 2× 分辨率（招牌在场景里宽达 20m+，1024 会糊）
  const p = SIGN_PRESETS[style] || SIGN_PRESETS.red;
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.bg1); g.addColorStop(1, p.bg2);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // 招牌底板纹理（横向拉丝 + 四角暗角）
  x.globalAlpha = 0.06; x.fillStyle = '#000';
  for (let yy = 0; yy < H; yy += 12) x.fillRect(0, yy, W, 3);
  x.globalAlpha = 1;
  const vg = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.30)');
  x.fillStyle = vg; x.fillRect(0, 0, W, H);
  // 边框
  x.strokeStyle = p.border; x.lineWidth = 16; x.strokeRect(20, 20, W - 40, H - 40);
  x.lineWidth = 5; x.globalAlpha = 0.8; x.strokeRect(52, 52, W - 104, H - 104); x.globalAlpha = 1;
  // 文字自适应
  let fs = sub ? 272 : 332;
  const fam = fontKind === 'sans' ? FONT_SANS : (style === 'gold' || style === 'black' ? FONT_KAI : FONT_SANS);
  x.font = '900 ' + fs + 'px ' + fam;
  const tw = x.measureText(text).width;
  if (tw > W - 300) { fs = Math.floor(fs * (W - 300) / tw); x.font = '900 ' + fs + 'px ' + fam; }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const ty = sub ? H / 2 - 52 : H / 2 + 8;
  // 立体字：小投影 → 主体渐变（去掉原来的大外发光，避免字边发虚）→ 细描边
  x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillText(text, W / 2 + 6, ty + 8);
  if (style === 'white') {
    x.fillStyle = p.fg; x.fillText(text, W / 2, ty);
  } else {
    const fg = x.createLinearGradient(0, ty - fs / 2, 0, ty + fs / 2);
    fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.36, p.fg); fg.addColorStop(1, shadeColor(p.fg, 0.72));
    x.fillStyle = fg; x.shadowColor = p.glow; x.shadowBlur = 3;
    x.fillText(text, W / 2, ty);
    x.shadowBlur = 0;
    x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,0.35)'; x.strokeText(text, W / 2, ty);
  }
  if (sub) {
    x.font = '600 88px ' + FONT_SANS;
    x.fillStyle = p.fg; x.globalAlpha = 0.85;
    x.fillText(sub, W / 2, H - 118);
    x.globalAlpha = 1;
  }
  const t = ctex(c, { repeat: false });
  _signCache[key] = t;
  return t;
}


function vSignTexture(text, style) {
  const key = 'V|' + text + '|' + style;
  if (_signCache[key]) return _signCache[key];
  const W = 256, H = 1024, c = makeCanvas(W, H), x = c.getContext('2d');
  const p = SIGN_PRESETS[style] || SIGN_PRESETS.red;
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.bg1); g.addColorStop(1, p.bg2);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = p.border; x.lineWidth = 10; x.strokeRect(10, 10, W - 20, H - 20);
  const chars = text.split('');
  const cell = (H - 80) / chars.length;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = p.fg; x.shadowColor = p.glow; x.shadowBlur = 16;
  for (let i = 0; i < chars.length; i++) {
    const fs = Math.min(cell * 0.82, 190);
    x.font = `900 ${fs}px ${FONT_KAI}`;
    x.fillText(chars[i], W / 2, 40 + cell * (i + 0.5));
  }
  x.shadowBlur = 0;
  const t = ctex(c, { repeat: false });
  _signCache[key] = t;
  return t;
}

function plaqueTexture(text) {
  const key = 'P|' + text;
  if (_signCache[key]) return _signCache[key];
  const W = 1280, H = 440, c = makeCanvas(W, H), x = c.getContext('2d');   // 2× 分辨率
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d3a7a'); g.addColorStop(1, '#0f2148');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#e8b93c'; x.lineWidth = 24; x.strokeRect(20, 20, W - 40, H - 40);
  x.lineWidth = 6; x.strokeRect(56, 56, W - 112, H - 112);
  let fs = 300; x.font = `900 ${fs}px ${FONT_KAI}`;
  const tw = x.measureText(text).width;
  if (tw > W - 220) { fs = Math.floor(fs * (W - 220) / tw); x.font = `900 ${fs}px ${FONT_KAI}`; }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#ffd45a'; x.shadowColor = '#ff9d2e'; x.shadowBlur = 12;
  x.fillText(text, W / 2, H / 2 + 12);
  const t = ctex(c, { repeat: false });
  _signCache[key] = t;
  return t;
}

function billboardTexture(title, sub, c1, c2, fg) {
  const key = 'B|' + title + sub;
  if (_signCache[key]) return _signCache[key];
  const W = 1024, H = 384, c = makeCanvas(W, H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // 光斑
  x.globalAlpha = 0.22; x.fillStyle = '#ffffff';
  x.beginPath(); x.arc(W * 0.82, H * 0.2, 130, 0, TAU); x.fill();
  x.beginPath(); x.arc(W * 0.1, H * 0.95, 180, 0, TAU); x.fill();
  x.globalAlpha = 1;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = fg || '#ffffff';
  let fs = 170; x.font = `900 ${fs}px ${FONT_SANS}`;
  const tw = x.measureText(title).width;
  if (tw > W - 90) { fs = Math.floor(fs * (W - 90) / tw); x.font = `900 ${fs}px ${FONT_SANS}`; }
  x.fillText(title, W / 2, sub ? H / 2 - 44 : H / 2);
  if (sub) { x.font = `600 52px ${FONT_SANS}`; x.globalAlpha = 0.92; x.fillText(sub, W / 2, H / 2 + 88); }
  const t = ctex(c, { repeat: false });
  _signCache[key] = t;
  return t;
}

/* 车牌 */
const _plateMats = [];
function plateTexture(text, green) {
  const W = 256, H = 80, c = makeCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = green ? '#39c04a' : '#1c4fb0'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.strokeRect(4, 4, W - 8, H - 8);
  x.fillStyle = '#ffffff'; x.font = `900 50px ${FONT_SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, W / 2, H / 2 + 3);
  const t = ctex(c, { repeat: false });
  return t;
}

/* 斑马线 */
let _zebraTex = null;
function zebraTexture() {
  if (_zebraTex) return _zebraTex;
  const W = 256, H = 128, c = makeCanvas(W, H), x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  x.fillStyle = 'rgba(235,235,228,0.9)';
  for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 6, 8, 18, H - 16);
  _zebraTex = ctex(c, { repeat: false });
  return _zebraTex;
}

/* ---------- 写实向新贴图：叶簇卡片 / 梧桐树皮 / 云层 ---------- */
let _leafCluster = null, _leafClusterAlphaTex = null;
function leafClusterTexture() {
  if (_leafCluster) return _leafCluster;
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  const ca = makeCanvas(S, S), ax = ca.getContext('2d');
  x.clearRect(0, 0, S, S);
  ax.fillStyle = '#000'; ax.fillRect(0, 0, S, S);
  const R = 118, cx = S / 2, cy = S / 2;
  for (let i = 0; i < 280; i++) {
    const a = rand() * TAU, r = Math.pow(rand(), 0.6) * R * 0.92;
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r * 0.88;
    const depth = r / R;
    const light = (1 - depth) * 0.22 + ((cy - py) / (2 * S)) * 0.55 + rr(-0.08, 0.08);
    const l = clamp(0.16 + light * 0.55, 0.11, 0.48);
    const h = rr(0.22, 0.3), s = rr(0.3, 0.48);
    x.fillStyle = 'hsla(' + Math.round(h * 360) + ',' + Math.round(s * 100) + '%,' + Math.round(l * 100) + '%,1)';
    const ex = rr(9, 17), ey = rr(4.5, 8), rot = rr(0, TAU);
    x.save(); x.translate(px, py); x.rotate(rot);
    x.beginPath(); x.ellipse(0, 0, ex, ey, 0, 0, TAU); x.fill();
    x.restore();
    // 同步绘制 alpha 贴图（白色叶片 / 黑色底），供 alphaTest 与阴影使用
    ax.save(); ax.translate(px, py); ax.rotate(rot); ax.fillStyle = '#fff';
    ax.beginPath(); ax.ellipse(0, 0, ex, ey, 0, 0, TAU); ax.fill();
    ax.restore();
  }
  _leafCluster = ctex(c, { repeat: false });
  _leafClusterAlphaTex = ctex(ca, { repeat: false, srgb: false });
  return _leafCluster;
}
function leafClusterAlpha() { leafClusterTexture(); return _leafClusterAlphaTex; }
function barkTexture() {
  const W = 128, H = 256, c = makeCanvas(W, H), x = c.getContext('2d');
  if (photoStretch(x, 'bark', W, H, '#dcd8cf')) return ctex(c);
  x.fillStyle = '#6e6657'; x.fillRect(0, 0, W, H);
  grain(c, 8);
  return ctex(c);
}
let _cloudTex = null;
function cloudTexture() {
  if (_cloudTex) return _cloudTex;
  const W = 1024, H = 512, c = makeCanvas(W, H), x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  const cluster = (cx, cy, n, sx, sy, alpha) => {
    for (let i = 0; i < n; i++) {
      const px = cx + (rand() + rand() + rand() - 1.5) * sx, py = cy + (rand() + rand() + rand() - 1.5) * sy * 0.5;
      const r = rr(28, 78);
      const g = x.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, 'rgba(255,255,255,' + alpha + ')'); g.addColorStop(0.55, 'rgba(255,255,255,' + (alpha * 0.55) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
    }
  };
  for (let i = 0; i < 16; i++) cluster(rr(0, W), rr(H * 0.06, H * 0.42), 16, 120, 70, rr(0.5, 0.85));
  _cloudTex = ctex(c, { repeat: true });
  return _cloudTex;
}

/* 树木叶子贴图（简易噪点圆） */
let _leafTex = null;
function leafTexture() {
  if (_leafTex) return _leafTex;
  const S = 128, c = makeCanvas(S, S), x = c.getContext('2d');
  x.fillStyle = '#2f6b2a'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {
    x.fillStyle = pick(['#3f8a36', '#57a544', '#2a5a24', '#6cb350', '#458f3a', '#7ec45c']);
    x.globalAlpha = rr(0.5, 1);
    x.beginPath(); x.arc(rr(0, S), rr(0, S), rr(4, 13), 0, TAU); x.fill();
  }
  x.globalAlpha = 1;
  _leafTex = ctex(c);
  return _leafTex;
}

/* ============================================================
 *  真实商场专用贴图（对照实拍照片绘制）：大悦城 LOGO / 新玛特 LOGO 与幕墙 / 久光棋盘格与 LOGO / 皇城恒隆 LOGO / 中街红底匾额
 * ============================================================ */
let _joyLogoTex = null;
function joyLogoTexture() {
  if (_joyLogoTex) return _joyLogoTex;
  const W = 1024, H = 384, c = makeCanvas(W, H), x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  const cx = 200, cy = H / 2;
  const cols = ['#f5c518', '#f28c28', '#e63946', '#e85d9a', '#7b4fd6', '#2aa7e0', '#3fc47a', '#f5c518'];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU - 0.2;
    x.save(); x.translate(cx + Math.cos(a) * 72, cy + Math.sin(a) * 72); x.rotate(a + 0.35);
    x.fillStyle = cols[i];
    x.beginPath(); x.moveTo(-20, 0); x.quadraticCurveTo(0, -74, 64, -46); x.quadraticCurveTo(28, -10, 0, 22); x.closePath(); x.fill();
    x.restore();
  }
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, 22, 0, TAU); x.fill();
  x.textBaseline = 'middle'; x.textAlign = 'left';
  x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 12;
  x.fillStyle = '#ffffff'; x.font = '900 150px ' + FONT_SANS;
  x.fillText('大悦城', 360, cy - 32);
  x.font = '800 62px ' + FONT_SANS; x.fillText('JOY CITY', 366, cy + 104);
  _joyLogoTex = ctex(c, { repeat: false });
  return _joyLogoTex;
}

let _nmLogoTex = null;
function newMartLogoTexture() {
  if (_nmLogoTex) return _nmLogoTex;
  const W = 1024, H = 384, c = makeCanvas(W, H), x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  x.textBaseline = 'middle';
  x.lineWidth = 24; x.lineCap = 'round';
  const wav = ['#28a35a', '#e0447a', '#2a7fd0'];
  for (let i = 0; i < 3; i++) {
    x.strokeStyle = wav[i];
    const y0 = 66 + i * 30;
    x.beginPath(); x.moveTo(90, y0 + 16); x.quadraticCurveTo(170, y0 - 34, 250, y0); x.quadraticCurveTo(330, y0 + 34, 410, y0 - 10); x.quadraticCurveTo(470, y0 - 30, 530, y0 - 6); x.stroke();
  }
  x.fillStyle = '#2a7fd0'; x.font = '900 88px ' + FONT_SANS; x.textAlign = 'left';
  x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 10;
  x.fillText('NEW-MART', 570, 116);
  const cols = ['#e23a6a', '#f0a020', '#28a35a'];
  const txt = '新玛特'; let fx = 130;
  x.font = '900 190px ' + FONT_SANS;
  for (let i = 0; i < txt.length; i++) { x.fillStyle = cols[i % cols.length]; x.fillText(txt[i], fx, 268); fx += 250; }
  _nmLogoTex = ctex(c, { repeat: false });
  return _nmLogoTex;
}

let _nmWall = null;
function newMartWallTexture() {   // 新玛特：白色铝板横带 + 蓝色玻璃横带
  if (_nmWall) return _nmWall;
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  const g0 = x.createLinearGradient(0, 0, 0, 84);
  g0.addColorStop(0, '#eef0f1'); g0.addColorStop(0.5, '#d8dcde'); g0.addColorStop(1, '#bcc3c7');
  x.fillStyle = g0; x.fillRect(0, 0, S, 84);
  x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, 82, S, 4);
  x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(0, 0, S, 3);
  for (let b = 0; b < 4; b++) {
    const bx = b * 64;
    const g = x.createLinearGradient(0, 88, 0, 256);
    g.addColorStop(0, '#84b6d8'); g.addColorStop(0.5, '#3d76a6'); g.addColorStop(1, '#234a70');
    x.fillStyle = g; x.fillRect(bx + 2, 88, 60, 166);
    x.fillStyle = 'rgba(255,255,255,0.16)'; x.beginPath(); x.moveTo(bx + 10, 88); x.lineTo(bx + 30, 88); x.lineTo(bx + 6, 254); x.lineTo(bx - 14, 254); x.fill();
    if (rand() < 0.25) { x.fillStyle = 'rgba(230,240,250,0.3)'; x.fillRect(bx + 6, 92, 52, 30); }
    x.fillStyle = '#c9ced2'; x.fillRect(bx, 88, 4, 168);
  }
  x.fillStyle = '#b9bec2'; x.fillRect(0, 252, S, 4);
  _nmWall = ctex(c);
  return _nmWall;
}

let _jgWall = null;
function jiuguangWallTexture() {   // 久光：棕/米金菱形棋盘格立面
  if (_jgWall) return _jgWall;
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  x.fillStyle = '#46331f'; x.fillRect(0, 0, S, S);
  const d = 64;
  for (let j = -1; j <= S / d + 1; j++) for (let i = -1; i <= S / d + 1; i++) {
    const px = i * d + (Math.abs(j) % 2 ? d / 2 : 0), py = j * d / 2;
    const dark = ((i + j) % 2 + 2) % 2 === 0;
    x.fillStyle = dark ? '#5e4530' : '#bb9766';
    x.beginPath(); x.moveTo(px, py - d / 2); x.lineTo(px + d / 2, py); x.lineTo(px, py + d / 2); x.lineTo(px - d / 2, py); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.moveTo(px, py - d / 2); x.lineTo(px + d / 2, py); x.lineTo(px + d / 2 - 6, py + 4); x.lineTo(px - 4, py - d / 2 + 8); x.closePath(); x.fill();
  }
  grain(c, 7);
  _jgWall = ctex(c);
  return _jgWall;
}

let _jgLogoTex = null;
function jiuguangLogoTex() {
  if (_jgLogoTex) return _jgLogoTex;
  const W = 512, H = 256, c = makeCanvas(W, H), x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 12;
  x.font = '900 150px ' + FONT_KAI; x.fillText('久光', W / 2, H / 2 - 14);
  x.font = '700 40px ' + FONT_SANS; x.fillText('JIU GUANG', W / 2, H - 32);
  _jgLogoTex = ctex(c, { repeat: false });
  return _jgLogoTex;
}

let _p66Tex = null;
function palace66LogoTex() {
  if (_p66Tex) return _p66Tex;
  const W = 1024, H = 220, c = makeCanvas(W, H), x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 12;
  x.textAlign = 'left'; x.font = '900 118px ' + FONT_SANS; x.fillText('皇城恒隆广场', 16, 100);
  x.font = 'italic 700 72px Georgia, serif'; x.fillText('Palace 66', 700, 172);
  _p66Tex = ctex(c, { repeat: false });
  return _p66Tex;
}

let _bronzeTex = null;
function bronzeCheckerTexture() {   // 大悦城转角：金铜色菱格纹
  if (_bronzeTex) return _bronzeTex;
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  x.fillStyle = '#3d2c1a'; x.fillRect(0, 0, S, S);
  const d = 48;
  for (let j = -1; j <= S / d + 1; j++) for (let i = -1; i <= S / d + 1; i++) {
    const px = i * d + (Math.abs(j) % 2 ? d / 2 : 0), py = j * d / 2;
    const dark = ((i + j) % 2 + 2) % 2 === 0;
    x.fillStyle = dark ? '#8a6a3a' : '#d9b272';
    x.beginPath(); x.moveTo(px, py - d / 2); x.lineTo(px + d / 2, py); x.lineTo(px, py + d / 2); x.lineTo(px - d / 2, py); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.16)'; x.beginPath(); x.arc(px - d * 0.1, py - d * 0.1, d * 0.14, 0, TAU); x.fill();
  }
  grain(c, 6);
  _bronzeTex = ctex(c);
  return _bronzeTex;
}

function plaqueRedTexture(text) {
  const key = 'PR|' + text;
  if (_signCache[key]) return _signCache[key];
  const W = 640, H = 220, c = makeCanvas(W, H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#b3221c'); g.addColorStop(1, '#7a120e');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#e8b93c'; x.lineWidth = 14; x.strokeRect(10, 10, W - 20, H - 20);
  x.lineWidth = 3; x.strokeRect(30, 30, W - 60, H - 60);
  let fs = 160; x.font = '900 ' + fs + 'px ' + FONT_KAI;
  const tw = x.measureText(text).width;
  if (tw > W - 110) { fs = Math.floor(fs * (W - 110) / tw); x.font = '900 ' + fs + 'px ' + FONT_KAI; }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#ffd45a'; x.shadowColor = '#ff9d2e'; x.shadowBlur = 14;
  x.fillText(text, W / 2, H / 2 + 6);
  const t = ctex(c, { repeat: false });
  _signCache[key] = t;
  return t;
}

/* ============================================================
 *  沿街老字号专用贴图（对照百度实拍）：朱红中式格扇墙 / 大钟 / 地铁站牌
 * ============================================================ */
let _redCnWall = null;
function redChineseWallTexture() {   // 朱红墙 + 墨绿金格中式窗 + 金线楼层带（老边饺子馆 / 天益堂 / 刘老根大舞台）
  if (_redCnWall) return _redCnWall;
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, '#a12a21'); g.addColorStop(0.5, '#8f231c'); g.addColorStop(1, '#7b1a15');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  blotches(x, S, S, 20, ['#6f1611', '#b23a2a'], 0.06, 0.16, 10, 50);
  x.fillStyle = '#d9a93a'; x.fillRect(0, 0, S, 10);
  x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 10, S, 5);
  x.fillStyle = '#c99a34'; x.fillRect(0, S - 22, S, 4);
  for (let b = 0; b < 2; b++) {
    const bx = 16 + b * 128, wy = 44, ww = 96, wh = 150;
    x.fillStyle = '#d9c8a8'; x.fillRect(bx - 4, wy - 4, ww + 8, wh + 8);
    x.fillStyle = '#173a30'; x.fillRect(bx, wy, ww, wh);
    const wg = x.createLinearGradient(0, wy, 0, wy + wh);
    wg.addColorStop(0, 'rgba(255,214,150,0.38)'); wg.addColorStop(1, 'rgba(255,214,150,0.05)');
    x.fillStyle = wg; x.fillRect(bx + 3, wy + 3, ww - 6, wh - 6);
    x.fillStyle = '#c9a23e';
    for (let k = 0; k <= 4; k++) x.fillRect(bx + k * ww / 4 - 1.5, wy, 3, wh);
    for (let k = 0; k <= 6; k++) x.fillRect(bx, wy + k * wh / 6 - 1.5, ww, 3);
    x.fillStyle = '#d9c8a8'; x.fillRect(bx - 10, wy + wh + 4, ww + 20, 6);
  }
  grain(c, 6);
  _redCnWall = ctex(c);
  return _redCnWall;
}

let _clockTex = null;
function clockTexture() {   // 亨得利钟楼大钟
  if (_clockTex) return _clockTex;
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d');
  x.clearRect(0, 0, S, S);
  x.fillStyle = '#1c1d1f'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill();
  x.fillStyle = '#f2efe6'; x.beginPath(); x.arc(128, 128, 108, 0, TAU); x.fill();
  x.strokeStyle = '#2a2a2a'; x.lineWidth = 5; x.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    const r1 = i % 3 === 0 ? 78 : 88;
    x.beginPath(); x.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); x.lineTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); x.stroke();
  }
  x.lineWidth = 9; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 46, 128 - 26); x.stroke();
  x.lineWidth = 6; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 - 14, 128 - 78); x.stroke();
  x.fillStyle = '#2a2a2a'; x.beginPath(); x.arc(128, 128, 9, 0, TAU); x.fill();
  _clockTex = ctex(c, { repeat: false });
  return _clockTex;
}

let _subwayY = null, _subwayR = null;
function subwayYellowTex() {   // 地铁站黄色「中街」站名灯箱
  if (_subwayY) return _subwayY;
  const W = 512, H = 160, c = makeCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#f2c81c'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#1a1a1a'; x.lineWidth = 8; x.strokeRect(6, 6, W - 12, H - 12);
  x.fillStyle = '#1a1a1a'; x.textBaseline = 'middle';
  x.font = '900 110px ' + FONT_SANS; x.textAlign = 'center'; x.fillText('中  街', W / 2 + 20, H / 2);
  x.font = '800 30px ' + FONT_SANS; x.textAlign = 'left'; x.fillText('←', 22, H / 2);
  _subwayY = ctex(c, { repeat: false });
  return _subwayY;
}
function subwayRedTex() {   // 红色「沈阳地铁」顶带
  if (_subwayR) return _subwayR;
  const W = 512, H = 64, c = makeCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#c8201c'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '900 40px ' + FONT_SANS; x.fillText('沈阳地铁  SHENYANG METRO', W / 2, H / 2 + 2);
  _subwayR = ctex(c, { repeat: false });
  return _subwayR;
}
