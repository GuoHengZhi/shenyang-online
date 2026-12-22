/* ============================================================
 *  沈阳 Online · 中街篇  —— 22 沿街商铺 / 商场 / 远景楼群
 *  商业楼 = 底层橱窗 + 上部立面（高楼退台）+ 装饰线条合并批次（勒脚/壁柱/雨棚/檐口/设备间）
 *           + 入口雨棚立柱 + 遮阳棚 + 屋顶招牌 / LED + 老字号坡屋顶与红灯笼
 * ============================================================ */
const mapData = { buildings: [], landmarks: [] };

function emissiveSignMat(tex) {
  const m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, roughness: 0.5, metalness: 0.08 });
  nightMats.push(m);
  return m;
}

function faceInfo(face) {
  // 返回 [nx, nz, rotY]
  if (face === 'z+') return [0, 1, 0];
  if (face === 'z-') return [0, -1, Math.PI];
  if (face === 'x+') return [1, 0, Math.PI / 2];
  return [-1, 0, -Math.PI / 2];
}

const AWNING_COLORS = { red: '#b3211f', gold: '#b98a1e', black: '#23262b', white: '#e9e4d8', blue: '#1f5aa8', green: '#1f7a4a', purple: '#5b2a86', orange: '#e06a12' };
const _awningMats = {};
function awningMat(style) {
  const col = AWNING_COLORS[style] || '#b3211f';
  if (!_awningMats[col]) _awningMats[col] = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 });
  return _awningMats[col];
}

function addBoxBatch(items, mat) {
  if (!items.length) return null;
  const m = new THREE.Mesh(mergeBoxesToGeometry(items), mat);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  return m;
}

/* ---------- 屋顶广告牌 ---------- */
function addBillboard(cx, cz, yBottom, w, h, rotY, title, sub, c1, c2, fg) {
  const tex = billboardTexture(title, sub, c1, c2, fg);
  const mat = emissiveSignMat(tex);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, h + 0.8, 0.5), MAT.metalDark);
  frame.position.set(cx, yBottom + h / 2, cz); frame.rotation.y = rotY; frame.castShadow = true;
  const nx = Math.sin(rotY), nz = Math.cos(rotY);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(cx + nx * 0.3, yBottom + h / 2, cz + nz * 0.3); mesh.rotation.y = rotY;
  const tx = Math.cos(rotY), tz = -Math.sin(rotY);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, h * 0.5 + 0.8, 0.45), MAT.metalDark);
    leg.position.set(cx + tx * s * w * 0.3, yBottom - h * 0.2, cz + tz * s * w * 0.3);
    scene.add(leg);
  }
  scene.add(frame, mesh);
}

/* ---------- 商业楼（底层橱窗 + 上部立面 + 立体装饰 + 招牌） ---------- */
const STYLE_COLORS = { glass: '#6fb7e0', mall: '#e08aa0', office: '#9aa4b0', residential: '#c8b89a', brickOld: '#8a7e74', modern: '#73808c' };

function addCommercial(o) {
  const x0 = o.x0, x1 = o.x1, z0 = o.z0, z1 = o.z1;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, h = o.h;
  const groundH = o.groundH || 4.6;
  const face = o.face || 'z+';
  const [nx, nz, rotY] = faceInfo(face);
  const tx = Math.cos(rotY), tz = -Math.sin(rotY);
  const isZ = (face === 'z+' || face === 'z-');
  const faceLen = isZ ? w : d;
  const frontDist = isZ ? d / 2 : w / 2;
  // 立面坐标：s 沿立面方向，off 为离立面向外的距离
  const P = (s, off) => ({ x: cx + tx * s + nx * (frontDist + off), z: cz + tz * s + nz * (frontDist + off) });
  const dims = (len, depth) => isZ ? [len, depth] : [depth, len];
  const style = o.style, variant = o.variant;
  const grp = new THREE.Group();

  // ---- 底层橱窗 ----
  const repZ = Math.max(1, Math.round(w / 12)), repX = Math.max(1, Math.round(d / 12));
  const sfZ = shopfrontMaterial(variant, repZ), sfX = shopfrontMaterial(variant, repX);
  const gMesh = new THREE.Mesh(new THREE.BoxGeometry(w, groundH, d), [sfX, sfX, MAT.roofDark, MAT.roofDark, sfZ, sfZ]);
  gMesh.position.set(cx, groundH / 2, cz); gMesh.castShadow = true; gMesh.receiveShadow = true; grp.add(gMesh);

  // ---- 上部立面（高楼做退台，形成塔楼 + 裙房轮廓）----
  const hasSetback = h >= 28 && style !== 'mall' && style !== 'brickOld' && !o.noSetback;
  const h1 = hasSetback ? Math.round((h * 0.68) / 3.9) * 3.9 : h;
  const upH1 = Math.max(1.2, h1 - groundH);
  const opt = { bayW: o.bayW, floorH: o.floorH };
  const mX = facadeMaterial(style, variant, d, upH1, opt), mZ = facadeMaterial(style, variant, w, upH1, opt);
  const uMesh = new THREE.Mesh(new THREE.BoxGeometry(w, upH1, d), [mX, mX, MAT.roofDark, MAT.roofDark, mZ, mZ]);
  uMesh.position.set(cx, groundH + upH1 / 2, cz); uMesh.castShadow = true; uMesh.receiveShadow = true; grp.add(uMesh);
  let topH = h1, topW = w, topD = d;
  if (hasSetback) {
    const ins = 2.4, w2 = w - ins * 2, d2 = d - ins * 2, h2 = h - h1, upH2 = Math.max(1.2, h2 - 1.6);
    const mX2 = facadeMaterial(style, variant, d2, upH2, opt), mZ2 = facadeMaterial(style, variant, w2, upH2, opt);
    const tMesh = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), [mX2, mX2, MAT.roofDark, MAT.roofDark, mZ2, mZ2]);
    tMesh.position.set(cx, h1 + h2 / 2, cz); tMesh.castShadow = true; tMesh.receiveShadow = true; grp.add(tMesh);
    topH = h; topW = w2; topD = d2;
  }

  // ---- 装饰线条批次（同一材质 → 合并成 1 个 mesh）----
  const trimMat = style === 'brickOld' ? MAT.trimStone : (style === 'glass' || style === 'modern') ? MAT.trimMetal : style === 'mall' ? MAT.trimLight : style === 'residential' ? MAT.trimWarm : MAT.trimStone;
  const T = [];
  // 勒脚
  T.push({ x: cx, y: 0.22, z: cz, w: w + 0.34, h: 0.44, d: d + 0.34 });
  // 底层顶部挑檐线脚
  { const p = P(0, 0.48), dm = dims(faceLen + 0.2, 1.2); T.push({ x: p.x, y: groundH + 0.06, z: p.z, w: dm[0], h: 0.3, d: dm[1] }); }
  // 入口雨棚 + 两根立柱
  const cw = Math.min(faceLen * 0.34, 11);
  {
    const p = P(0, 1.05), dm = dims(cw, 2.3);
    T.push({ x: p.x, y: groundH - 0.5, z: p.z, w: dm[0], h: 0.32, d: dm[1] });
    for (const s of [-1, 1]) {
      const q = P(s * (cw / 2 - 0.4), 1.9), dm2 = dims(0.42, 0.42);
      T.push({ x: q.x, y: (groundH - 0.6) / 2, z: q.z, w: dm2[0], h: groundH - 0.6, d: dm2[1] });
    }
  }
  // 壁柱 / 竖向装饰肋（玻璃与摩登风格用细金属肋）
  const thin = (style === 'glass' || style === 'modern');
  const nP = clamp(Math.round(faceLen / (thin ? 5.5 : 7.5)), 2, 10);
  const pilW = thin ? 0.2 : 0.52, pilD = thin ? 0.55 : 0.34;
  for (let i = 0; i <= nP; i++) {
    const s = -faceLen / 2 + i * (faceLen / nP);
    const p = P(s, pilD / 2 - 0.02), dm = dims(pilW, pilD);
    const yb = groundH + 0.35, yt = h1 - 0.28;
    T.push({ x: p.x, y: (yb + yt) / 2, z: p.z, w: dm[0], h: yt - yb, d: dm[1] });
  }
  // 立面中部腰线
  if (!thin && style !== 'mall') {
    const p = P(0, 0.07), dm = dims(faceLen + 0.2, 0.16);
    T.push({ x: p.x, y: groundH + upH1 * 0.52, z: p.z, w: dm[0], h: 0.2, d: dm[1] });
  }
  // 檐口大线脚 / 退台线脚
  if (hasSetback) T.push({ x: cx, y: h1, z: cz, w: w + 1.0, h: 0.55, d: d + 1.0 });
  else T.push({ x: cx, y: h - 0.05, z: cz, w: w + 0.95, h: 0.5, d: d + 0.95 });
  // 顶部压顶
  T.push({ x: cx, y: topH + 0.62, z: cz, w: topW + 0.95, h: 0.22, d: topD + 0.95 });
  // 屋顶设备间 + 空调外机
  if (style !== 'brickOld') {
    T.push({ x: cx, y: topH + 2.0, z: cz, w: topW * 0.3, h: 2.6, d: topD * 0.3 });
    const nAC = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < nAC; i++) {
      const s = rr(-faceLen * 0.4, faceLen * 0.4);
      const p = P(s, 0.34), dm = dims(0.95, 0.56);
      T.push({ x: p.x, y: groundH + rr(2.2, Math.max(2.6, upH1 - 2.0)), z: p.z, w: dm[0], h: 0.62, d: dm[1] });
    }
  }
  addBoxBatch(T, trimMat);

  // ---- 遮阳棚（彩色，增加沿街烟火气）----
  if (style === 'brickOld' || style === 'office' || style === 'modern') {
    const A = [];
    const nAw = faceLen > 26 ? 2 : 1;
    for (let i = 0; i < nAw; i++) {
      const s = (i === 0 ? -1 : 1) * Math.min(faceLen * 0.3, 9);
      const p = P(s, 0.75), dm = dims(5.2, 1.3);
      A.push({ x: p.x, y: groundH - 0.12, z: p.z, w: dm[0], h: 0.16, d: dm[1] });
    }
    addBoxBatch(A, awningMat(o.signStyle));
  }

  // ---- 屋顶女儿墙 ----
  const paraMat = new THREE.MeshStandardMaterial({ color: 0x34383e, roughness: 0.9 });
  const para = new THREE.Mesh(new THREE.BoxGeometry(topW + 0.5, 0.7, topD + 0.5), paraMat);
  para.position.set(cx, topH + 0.25, cz); grp.add(para);
  // 屋顶设备
  if (h > 22) {
    for (let i = 0; i < 2; i++) {
      const eq = new THREE.Mesh(new THREE.BoxGeometry(rr(3, 6), rr(1.5, 3), rr(3, 5)), new THREE.MeshStandardMaterial({ color: 0x777c82, roughness: 0.7, metalness: 0.3 }));
      eq.position.set(cx + rr(-topW * 0.28, topW * 0.28), topH + 1.5, cz + rr(-topD * 0.25, topD * 0.25));
      eq.castShadow = true; grp.add(eq);
    }
  }

  // ---- 老字号：加一坡青瓦/绿琉璃瓦屋檐 + 檐下彩画枋 + 红灯笼 ----
  if (style === 'brickOld' && !o.noEave) {
    const tile = (variant % 3 === 1) ? MAT.roofGreen : MAT.roofGrey;
    const eave = makeHipRoof(w + 2.6, d + 2.6, 2.1, 0.82, tile, { ridgeMat: MAT.gold });
    eave.position.set(cx, h + 0.45, cz); scene.add(eave);
    const pb = P(0, 0.32), dmB = dims(faceLen + 2.0, 0.36);
    const band = new THREE.Mesh(new THREE.BoxGeometry(dmB[0], 0.36, dmB[1]), MAT.pillarDark);
    band.position.set(pb.x, h + 0.32, pb.z); band.castShadow = true; scene.add(band);
    const gb = P(0, 0.52), dmG = dims(faceLen + 2.0, 0.06);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(dmG[0], 0.1, dmG[1]), MAT.gold);
    goldBand.position.set(gb.x, h + 0.32, gb.z); scene.add(goldBand);
    const sList = faceLen >= 34 ? [-0.33, -0.19, 0.19, 0.33] : [-0.28, 0.28];
    for (const k of sList) {
      const lp = P(k * faceLen, 0.86);
      LANTERNS.push([lp.x, groundH - 0.64, lp.z]);
    }
  }

  // ---- 招牌 ----
  let signW = clamp(faceLen * 0.78, 5, 22), signH = signW / 4;
  if (signH > upH1 * 0.45) { signH = upH1 * 0.45; signW = signH * 4; }
  const sy = groundH + signH / 2 + 0.3;
  const sx = cx + nx * (isZ ? 0 : (face === 'x+' ? w / 2 : -w / 2));
  const sz = cz + nz * (isZ ? d / 2 : 0);
  const signTex = signTexture(o.name, o.signStyle || 'red', o.sub || '');
  const sMat = emissiveSignMat(signTex);
  const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), sMat);
  sMesh.position.set(sx + nx * 0.16, sy, sz + nz * 0.16); sMesh.rotation.y = rotY; grp.add(sMesh);
  const back = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.35, signH + 0.35, 0.25), MAT.plaqueBack);
  back.position.set(sx + nx * 0.02, sy, sz + nz * 0.02); back.rotation.y = rotY; grp.add(back);

  // 竖招
  if (o.vsign) {
    const vh = Math.min(9, upH1 * 0.75), vw = vh / 4;
    const vTex = vSignTexture(o.name.replace(/·.*/, ''), o.signStyle || 'red');
    const vMesh = new THREE.Mesh(new THREE.PlaneGeometry(vw, vh), emissiveSignMat(vTex));
    const ox = faceLen / 2 - vw / 2 - 0.7;
    const tX = Math.cos(rotY), tZ = -Math.sin(rotY);
    vMesh.position.set(sx + nx * 0.32 + (isZ ? tX * ox : 0), groundH + 0.5 + vh / 2, sz + nz * 0.32 + (isZ ? 0 : tZ * ox));
    vMesh.rotation.y = rotY; grp.add(vMesh);
  }

  // ---- 夜间轮廓灯带（商场 / 玻璃 / 摩登风格的檐口下）----
  if (style === 'mall' || style === 'glass' || style === 'modern') {
    const neonColors = { red: 0xff4a3a, gold: 0xffc24a, black: 0xffe0a0, white: 0xeaf4ff, blue: 0x4ab8ff, green: 0x55e08a, purple: 0xc07cff, orange: 0xff9a3c };
    const nm = new THREE.MeshStandardMaterial({ color: 0x1c1f24, emissive: neonColors[o.signStyle] || 0xffffff, emissiveIntensity: 0, roughness: 0.4 });
    nm.userData.emis = 1.6;
    nightMats.push(nm);
    const np = P(0, 0.16), ndm = dims(faceLen + 0.2, 0.14);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(ndm[0], 0.16, ndm[1]), nm);
    strip.position.set(np.x, h1 - 0.48, np.z); scene.add(strip);
  }

  // ---- 悬挑立招（刀旗式小招牌，双面有字）----
  if ((style === 'brickOld' || style === 'modern' || style === 'office') && rand() < 0.8) {
    const bw2 = 0.85, bh2 = 3.3;
    const bs = -(faceLen / 2 - 1.7);
    const bp = P(bs, 0.78);
    const bTex = vSignTexture(o.name.replace(/·.*/, ''), o.signStyle || 'red');
    const bMat = emissiveSignMat(bTex);
    for (const side of [-1, 1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(bw2, bh2), bMat);
      pl.position.set(bp.x + tx * side * 0.06, groundH + 2.5, bp.z + tz * side * 0.06);
      pl.rotation.y = rotY + side * Math.PI / 2;
      scene.add(pl);
    }
    const armP = P(bs, 0.55), armDm = dims(0.08, 1.1);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(armDm[0], 0.08, armDm[1]), MAT.metalDark);
    arm.position.set(armP.x, groundH + 4.25, armP.z); scene.add(arm);
  }

  // 屋顶广告牌
  if (o.billboard) {
    const b = o.billboard;
    const bw = Math.min(w * 0.62, 30), bh = bw * 0.375;
    const bz = (face === 'z+') ? z1 - 2.2 : z0 + 2.2;
    addBillboard(cx, bz, h + 0.8, bw, bh, face === 'z+' ? 0 : Math.PI, b.title, b.sub, b.c1, b.c2, b.fg);
  }
  // LED 大屏
  if (o.led && faceLen >= 34) {
    const lw = Math.min(13, faceLen * 0.3), lh = lw * 0.25;
    const ly = Math.min(h - 1.2, groundH + 0.5 + signW / 8 + lh + 0.8);
    const lz = (face === 'z+' ? z1 + 0.22 : z0 - 0.22);
    makeLedScreen(face === 'z+' ? cx + (faceLen / 2 - lw / 2 - 0.8) : cx - (faceLen / 2 - lw / 2 - 0.8), ly, lz, lw, lh, rotY,
      o.ledMessages || ['欢迎来到沈阳中街', '沈阳Online', '中街大果', '老边饺子', '沈阳故宫']);
  }

  scene.add(grp);
  addBoxCollider(cx, cz, w, d, h);
  mapData.buildings.push({ x: cx, z: cz, w, d, color: STYLE_COLORS[o.style] || '#8a8f98', name: o.name, major: o.major !== false });
}

/* ---------- 圆柱形玻璃塔楼（中街恒隆广场） ---------- */
function addRoundTower(cx, cz, r, h, style, variant) {
  const f = getFacade(style, variant);
  const rx = Math.max(1, Math.round((TAU * r) / 4 / 4)), ry = Math.max(1, Math.round(h / 3.9 / 4));
  const map = f.map.clone(); map.needsUpdate = true; map.repeat.set(rx, ry);
  const emis = f.emis.clone(); emis.needsUpdate = true; emis.repeat.set(rx, ry);
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emis, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.2, metalness: 0.42, envMapIntensity: 0.95 });
  nightMats.push(mat);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36, 1, true), mat);
  body.position.set(cx, h / 2, cz); body.castShadow = true; body.receiveShadow = true; scene.add(body);
  // 顶盖
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.99, r * 0.99, 5, 36), MAT.metalDark);
  cap.position.set(cx, h + 2.5, cz); cap.castShadow = true; scene.add(cap);
  // 金属腰环
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xa9b3bd, metalness: 0.72, roughness: 0.32, envMapIntensity: 1.1 });
  for (let y = 14; y < h - 4; y += 12) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.4, r + 0.4, 0.75, 36, 1, true), ringMat);
    ring.position.set(cx, y, cz); scene.add(ring);
  }
  // 顶部皇冠 + 桅杆
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.98, 9, 36, 1, true), ringMat);
  crown.position.set(cx, h + 5 + 4.5, cz); crown.castShadow = true; scene.add(crown);
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.8, 36), MAT.metalDark);
  crownCap.position.set(cx, h + 14.4, cz); scene.add(crownCap);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.5, 12, 8), ringMat);
  mast.position.set(cx, h + 15 + 6, cz); scene.add(mast);
  addCircleCollider(cx, cz, r + 0.6);
  mapData.buildings.push({ x: cx, z: cz, w: r * 1.8, d: r * 1.8, color: '#6fb7e0', name: '恒隆广场塔楼', major: true });
}

/* ---------- 无底层橱窗的楼（远景 / 住宅 / 塔楼） ---------- */
function addRawTower(cx, cz, w, d, h, style, variant, opt) {
  opt = opt || {};
  const mX = facadeMaterial(style, variant, d, h, { floorH: opt.floorH, bayW: opt.bayW });
  const mZ = facadeMaterial(style, variant, w, h, { floorH: opt.floorH, bayW: opt.bayW });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mX, mX, MAT.roofDark, MAT.roofDark, mZ, mZ]);
  mesh.position.set(cx, h / 2, cz);
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  if (opt.collide !== false) addBoxCollider(cx, cz, w, d, h);
  if (opt.parapet) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.8, d + 0.6), new THREE.MeshStandardMaterial({ color: 0x3a3e45, roughness: 0.9 }));
    p.position.set(cx, h + 0.3, cz); scene.add(p);
  }
  if (opt.roofBox) {
    const eq = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3, opt.roofBox, d * 0.32), MAT.roofDark);
    eq.position.set(cx, h + opt.roofBox / 2, cz); scene.add(eq);
  }
  mapData.buildings.push({ x: cx, z: cz, w, d, color: STYLE_COLORS[style] || '#8a8f98', name: opt.name || '', major: !!opt.major });
}

/* ============================================================
 *  中街两侧商铺
 * ============================================================ */
function buildShops() {
  const N = [ // 北侧（面向 +z）
    { x0: -302, x1: -252, name: '中街商业城', sub: 'SHENYANG COMMERCIAL CITY', h: 30, style: 'office', variant: 3, signStyle: 'red', vsign: true, led: true, major: true },
    { x0: -252, x1: -214, name: '萃华金店', sub: '始创于1895年', h: 20, style: 'modern', variant: 1, signStyle: 'gold' },
    { x0: -214, x1: -176, name: '沈阳春天百货', sub: 'SPRING DEPARTMENT STORE', h: 34, style: 'mall', variant: 0, signStyle: 'red', major: true },
    { x0: -176, x1: -137, name: '大商新玛特', sub: 'NEW MART', h: 32, style: 'mall', variant: 1, signStyle: 'blue', billboard: { title: '大商新玛特', sub: '购物 · 餐饮 · 娱乐', c1: '#0d4ea8', c2: '#39a7f0' }, major: true },
    { x0: -113, x1: -74, name: '天益堂药房', sub: '始创于1824年', h: 19, style: 'brickOld', variant: 2, signStyle: 'green' },
    { x0: -74, x1: -40, name: '亨得利钟表', sub: 'HENGDELI', h: 22, style: 'office', variant: 2, signStyle: 'black' },
    { x0: -40, x1: -2, name: '中街冰点城', sub: '中街1946 · 沈阳老味道', h: 17, style: 'modern', variant: 0, signStyle: 'red', vsign: true, major: true },
    { x0: 26, x1: 68, name: '老边饺子馆', sub: '始创于1829年', h: 20, style: 'brickOld', variant: 1, signStyle: 'gold', major: true },
    { x0: 68, x1: 100, name: '马家烧麦', sub: '清嘉庆年间', h: 18, style: 'brickOld', variant: 0, signStyle: 'red' },
    { x0: 100, x1: 140, name: '荟华楼金店', sub: '', h: 24, style: 'modern', variant: 3, signStyle: 'gold' },
    { x0: 140, x1: 180, name: '中和福茶庄', sub: '', h: 17, style: 'brickOld', variant: 2, signStyle: 'green' },
    { x0: 180, x1: 222, name: '盛京百货', sub: '', h: 28, style: 'mall', variant: 2, signStyle: 'orange' },
    { x0: 222, x1: 262, name: '玫瑰大酒店', sub: 'ROSE HOTEL', h: 32, style: 'office', variant: 0, signStyle: 'red', vsign: true },
    { x0: 262, x1: 310, name: '胡魁章笔墨庄', sub: '', h: 16, style: 'brickOld', variant: 1, signStyle: 'black' },
  ];
  for (const s of N) addCommercial(Object.assign({ z0: -45, z1: -14, face: 'z+' }, s));

  const S = [ // 南侧（面向 -z）
    { x0: -302, x1: -254, name: '沈阳饭店', sub: '', h: 26, style: 'office', variant: 2, signStyle: 'red', major: true },
    { x0: -254, x1: -214, name: '老凤祥银楼', sub: '', h: 20, style: 'modern', variant: 2, signStyle: 'gold' },
    { x0: -214, x1: -176, name: '鸡架大王', sub: '烤鸡架 · 烤冷面 · 老雪', h: 16, style: 'brickOld', variant: 1, signStyle: 'orange', major: true },
    { x0: -176, x1: -137, name: '新华书店', sub: '', h: 24, style: 'office', variant: 1, signStyle: 'red' },
    { x0: -113, x1: -72, name: '东北大药房', sub: '', h: 18, style: 'modern', variant: 0, signStyle: 'green' },
    { x0: -72, x1: -38, name: '西塔大冷面', sub: '', h: 16, style: 'brickOld', variant: 2, signStyle: 'blue' },
    { x0: -38, x1: -2, name: '刘老根大舞台', sub: '东北二人转', h: 22, style: 'brickOld', variant: 1, signStyle: 'red', vsign: true, major: true },
    { x0: 26, x1: 66, name: '故宫文创', sub: '沈阳故宫', h: 15, style: 'brickOld', variant: 0, signStyle: 'red' },
    { x0: 66, x1: 104, name: '老山记馅饼', sub: '', h: 17, style: 'brickOld', variant: 1, signStyle: 'gold' },
    { x0: 104, x1: 142, name: '周大福珠宝', sub: 'CHOW TAI FOOK', h: 22, style: 'modern', variant: 3, signStyle: 'red' },
    { x0: 142, x1: 182, name: '李连贵熏肉大饼', sub: '', h: 17, style: 'brickOld', variant: 2, signStyle: 'gold' },
    { x0: 182, x1: 224, name: '中街大果旗舰店', sub: '', h: 16, style: 'modern', variant: 0, signStyle: 'white' },
    { x0: 224, x1: 268, name: '久光百货', sub: 'JIU GUANG', h: 30, style: 'mall', variant: 3, signStyle: 'purple', vsign: true, major: true },
    { x0: 268, x1: 310, name: '中街地铁站', sub: '地铁1号线', h: 13, style: 'glass', variant: 2, signStyle: 'blue', major: true },
  ];
  for (const s of S) addCommercial(Object.assign({ z0: 14, z1: 45, face: 'z-' }, s));
}

/* ============================================================
 *  北侧大型商场（北中街路以北）
 * ============================================================ */
function buildMalls() {
  // 恒隆广场：裙楼 + 圆柱形玻璃塔楼（带金属腰环与顶部皇冠）
  addCommercial({ x0: -302, x1: -210, z0: -128, z1: -68, face: 'z+', name: '中街恒隆广场', sub: 'FORUM 66', h: 26, style: 'mall', variant: 3, signStyle: 'purple', vsign: true, major: true });
  addRoundTower(-256, -104, 20, 86, 'glass', 2);
  addCommercial({ x0: -200, x1: -140, z0: -128, z1: -68, face: 'z+', name: '新世界百货', sub: 'NEW WORLD', h: 36, style: 'office', variant: 3, signStyle: 'red', major: true });
  makeLedScreen(-163, 33.5, -67.6, 15, 3.8, 0, ['新世界百货', '周年庆', '全场折扣', '沈阳中街']);

  // 兴隆大家庭：屋顶玻璃穹顶
  addCommercial({ x0: -113, x1: -2, z0: -128, z1: -68, face: 'z+', name: '兴隆大家庭', sub: 'XINGLONG FAMILY', h: 40, style: 'mall', variant: 2, signStyle: 'orange', vsign: true, led: true, billboard: { title: '兴隆大家庭', sub: '天天低价 · 满意到家', c1: '#c2470a', c2: '#ffb347' }, major: true });
  {
    const cx = -57.5, cz = -98;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.4, 2.2, 28), MAT.trimLight);
    drum.position.set(cx, 41.6, cz); drum.castShadow = true; scene.add(drum);
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x9fd0e8, metalness: 0.65, roughness: 0.12, envMapIntensity: 1.3, transparent: true, opacity: 0.86 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 28, 12, 0, TAU, 0, Math.PI / 2), domeMat);
    dome.position.set(cx, 42.7, cz); dome.castShadow = true; scene.add(dome);
    // 穹顶金色顶饰
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), MAT.gold);
    fin.position.set(cx, 52.9, cz); scene.add(fin);
  }

  // 茂业百货
  addCommercial({ x0: 26, x1: 112, z0: -128, z1: -68, face: 'z+', name: '茂业百货', sub: 'MAOYE', h: 38, style: 'glass', variant: 0, signStyle: 'blue', vsign: true, major: true });
  makeLedScreen(83, 35.5, -67.6, 14, 3.6, 0, ['茂业百货', '沈阳中街', '沈阳Online', '欢迎光临']);

  // 大悦城
  addCommercial({ x0: 112, x1: 310, z0: -128, z1: -68, face: 'z+', name: '沈阳大悦城', sub: 'JOY CITY', h: 42, style: 'mall', variant: 0, signStyle: 'red', vsign: true, led: true, billboard: { title: 'JOY CITY 大悦城', sub: '年轻 · 时尚 · 潮流', c1: '#d81e5b', c2: '#ff7eb3' }, major: true });
  // 大悦城·弧形玻璃中庭（打破方正盒子感）
  {
    const f = getFacade('glass', 0);
    const rx = 6, ry = Math.max(1, Math.round(38 / 3.9 / 4));
    const map = f.map.clone(); map.needsUpdate = true; map.repeat.set(rx, ry);
    const emis = f.emis.clone(); emis.needsUpdate = true; emis.repeat.set(rx, ry);
    const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emis, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.2, metalness: 0.45, envMapIntensity: 1.0 });
    nightMats.push(mat);
    const rot = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 40, 28, 1, true), mat);
    rot.position.set(122, 20, -72.5); rot.castShadow = true; rot.receiveShadow = true; scene.add(rot);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(7.85, 7.85, 1.3, 28), MAT.metalDark); rim.position.set(122, 39.6, -72.5); scene.add(rim);
    addCircleCollider(122, -72.5, 8.0);
  }
  makeLedScreen(250, 46.5, -70.2, 26, 6.5, 0, ['大悦城 JOY CITY', '沈阳中街欢迎您', '沈阳Online', '中街大果 · 老边饺子']);

  // 中街恒隆广场侧面大屏
  makeLedScreen(-256, 31.5, -67.6, 22, 5.5, 0, ['中街恒隆广场', 'FORUM 66', '沈阳中街', 'SHENYANG']);
}

/* ============================================================
 *  南侧：故宫以西 / 以东的街区 + 远景楼群
 * ============================================================ */
function buildSouthBlocks() {
  // 正阳街与朝阳街之间（x -113..-2, z 82..265）
  addRawTower(-84, 124, 44, 36, 48, 'residential', 0, { parapet: true, name: '帅府花园小区', major: true });
  addRawTower(-52, 190, 48, 42, 56, 'residential', 2, { parapet: true, name: '中街嘉园' });
  addCommercial({ x0: -96, x1: -18, z0: 222, z1: 258, face: 'z-', name: '帅府食府', sub: '东北菜', h: 15, style: 'brickOld', variant: 1, signStyle: 'gold' });
  addCommercial({ x0: -16, x1: -3, z0: 96, z1: 132, face: 'x-', name: '沈阳金融博物馆', sub: '', h: 13, style: 'brickOld', variant: 0, signStyle: 'black' });

  // 故宫以东（x 254..310, z 82..265）
  addCommercial({ x0: 256, x1: 308, z0: 86, z1: 128, face: 'z-', name: '东华门市场', sub: '', h: 14, style: 'brickOld', variant: 2, signStyle: 'red' });
  addRawTower(282, 186, 46, 44, 40, 'residential', 3, { parapet: true });
  addCommercial({ x0: 256, x1: 308, z0: 224, z1: 262, face: 'z-', name: '盛京老菜馆', sub: '', h: 16, style: 'brickOld', variant: 1, signStyle: 'gold' });

  // 南侧远景住宅楼
  const southTowers = [[-292, 322, 44, 36, 58, 'residential', 1], [-238, 318, 40, 34, 46, 'office', 2], [-182, 326, 42, 38, 66, 'residential', 0], [-128, 336, 44, 40, 52, 'residential', 2], [-72, 318, 40, 32, 44, 'office', 3], [-18, 330, 44, 38, 62, 'residential', 1], [40, 324, 42, 36, 72, 'glass', 1], [98, 334, 46, 38, 54, 'residential', 0], [158, 322, 42, 36, 60, 'residential', 3], [218, 332, 46, 38, 68, 'glass', 3], [278, 325, 44, 36, 56, 'residential', 2]];
  for (const t of southTowers) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], { parapet: true, roofBox: 3 });
  for (const t of [[-250, 400, 52, 40, 88, 'glass', 0], [-140, 405, 50, 40, 76, 'office', 1], [-30, 400, 52, 42, 96, 'residential', 2], [80, 408, 50, 40, 84, 'glass', 2], [190, 402, 52, 40, 92, 'residential', 0], [300, 408, 50, 40, 78, 'office', 0]]) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], {});

  // 北侧远景（北顺城路以北）
  const northTowers = [[-292, -172, 46, 38, 72, 'glass', 0], [-232, -200, 44, 36, 54, 'office', 2], [-174, -214, 48, 38, 84, 'residential', 1], [-116, -196, 42, 36, 48, 'office', 1], [-58, -208, 46, 38, 78, 'residential', 2], [2, -196, 44, 36, 64, 'glass', 3], [62, -212, 48, 38, 88, 'residential', 0], [124, -198, 42, 36, 56, 'office', 0], [184, -210, 46, 38, 76, 'glass', 2], [244, -198, 44, 36, 60, 'residential', 3], [300, -214, 46, 38, 82, 'office', 2]];
  for (const t of northTowers) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], { parapet: true });
  for (const t of [[-260, -265, 52, 40, 96, 'glass', 1], [-160, -270, 50, 40, 82, 'residential', 0], [-60, -262, 52, 40, 104, 'glass', 3], [40, -270, 50, 40, 88, 'office', 2], [140, -262, 52, 40, 98, 'residential', 1], [240, -270, 50, 40, 86, 'glass', 0], [320, -262, 46, 40, 74, 'office', 3]]) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], {});

  // 西侧 / 东侧远景（西侧让出沈阳路—怀远门通道）
  for (const t of [[-442, -90, 40, 44, 58, 'residential', 0], [-448, 0, 42, 46, 74, 'glass', 3], [-444, 190, 42, 46, 66, 'residential', 2], [-446, 330, 42, 44, 60, 'office', 0], [-478, 90, 44, 46, 64, 'glass', 1]]) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], {});
  for (const t of [[366, -90, 40, 44, 64, 'office', 2], [368, 0, 42, 46, 80, 'glass', 1], [364, 90, 40, 44, 56, 'residential', 3], [368, 190, 42, 46, 70, 'residential', 1], [366, 330, 42, 44, 62, 'glass', 0]]) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], {});
}
