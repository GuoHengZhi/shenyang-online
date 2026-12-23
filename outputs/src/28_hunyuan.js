/* ============================================================
 *  沈阳 Online · 中街篇  —— 28 腾讯混元生3D 模型（OBJ，内嵌 gzip + 贴图）
 *  由「腾讯混元生3D」API (SubmitHunyuanTo3DRapidJob) 生成：paifang（牌楼）/ shopfront（老字号店面）/ palace（宫殿殿宇）
 * ============================================================ */
const HY3D = {};

async function gunzipBase64ToText(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (typeof DecompressionStream === 'function') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return await new Response(stream).text();
  }
  return new TextDecoder().decode(bytes);
}

function loadHunyuanModels(models = HY3D_ASSETS, shapes = SS_ASSETS) {
  if (typeof HY3D_ASSETS === 'undefined' || typeof THREE.OBJLoader !== 'function') return Promise.resolve();
  const jobs = [];
  for (const name of Object.keys(models)) {
    jobs.push((async () => {
      try {
        const a = models[name];
        const text = a.gz ? await gunzipBase64ToText(a.obj) : new TextDecoder().decode(Uint8Array.from(atob(a.obj), c => c.charCodeAt(0)));
        const group = new THREE.OBJLoader().parse(text);
        const tex = await new Promise((res) => {
          const img = new Image();
          img.onload = () => { const t = new THREE.Texture(img); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true; res(t); };
          img.onerror = () => res(null);
          img.src = 'data:' + (a.mime || 'image/png') + ';base64,' + a.png;
        });
        const mat = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.78, metalness: 0.06, envMapIntensity: 0.55 });
        group.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = true; o.receiveShadow = true; } });
        group.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(group);
        const size = new THREE.Vector3(); box.getSize(size);
        HY3D[name] = { root: group, box, size };
      } catch (e) { console.warn('Hunyuan3D model load fail: ' + name, e); }
    })());
  }
  return Promise.all(jobs).then(() => (typeof loadShapeStudioModels === 'function' ? loadShapeStudioModels(shapes) : null));
}

/* ============================================================
 *  Presidium Shape Studio (TripoSR 图生3D) 模型：自定义二进制 SSM1 → BufferGeometry（顶点色）
 *  资产在 29_ss_assets.js（var SS_ASSETS = {key: gzip+base64}）；加载后与混元模型一样放进 HY3D
 *  SSM1 格式(小端): 'SSM1' | u32 nV | u32 nF | f32 mn[3] | f32 sp[3] | i16 pos[3*nV] | u8 col[3*nV] | (u16|u32) idx[3*nF]
 * ============================================================ */
async function gunzipBase64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (typeof DecompressionStream === 'function') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return bytes;
}

function ssParseGeometry(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (dv.getUint32(0, true) !== 0x314d5353) throw new Error('bad ssm magic');
  const nV = dv.getUint32(4, true), nF = dv.getUint32(8, true);
  const mn = [dv.getFloat32(12, true), dv.getFloat32(16, true), dv.getFloat32(20, true)];
  const sp = [dv.getFloat32(24, true), dv.getFloat32(28, true), dv.getFloat32(32, true)];
  let o = 36;
  const pos = new Float32Array(nV * 3);
  for (let i = 0; i < nV * 3; i++) pos[i] = mn[i % 3] + (dv.getInt16(o + i * 2, true) + 32768) / 65535 * sp[i % 3];
  o += nV * 6;
  const colU8 = new Uint8Array(u8.buffer, u8.byteOffset + o, nV * 3).slice();
  o += nV * 3;
  // 顶点色是 sRGB（来自照片），转成线性再进 MeshStandardMaterial（否则发白）
  const col = new Float32Array(nV * 3);
  for (let i = 0; i < nV * 3; i++) {
    let v = colU8[i] / 255;
    v = Math.min(1, Math.max(0, (v - 0.5) * 1.22 + 0.5));   // 顶点色平均后泛灰，适度拉对比
    col[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }
  const wide = nV > 65535;
  const idx = wide ? new Uint32Array(nF * 3) : new Uint16Array(nF * 3);
  for (let i = 0; i < nF * 3; i++) idx[i] = wide ? dv.getUint32(o + i * 4, true) : dv.getUint16(o + i * 2, true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  // TripoSR 输出：Z-up、正面朝 +x；rotateX(-90°) 再 rotateY(-90°) → three.js 的 Y-up，正面朝 +z
  // (x, y, z) -> (y, z, x)
  geo.rotateX(-Math.PI / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}

// 经游戏内逐个截图核对：这些 key 的图生3D模型效果不好（残片/变形/太模糊），回退到程序化建筑
const SS_SKIP = new Set(['bingdian', 'chuntian', 'dongbei', 'gugong', 'lengmian', 'shangyecheng', 'tianyitang', 'xinhua', 'zhoufd', 'rose', 'shenyangfandian', 'liliegui', 'laobian', 'huihuilou', 'shengjing', 'laoshanji', 'daguo', 'liulaogen']);

async function loadShapeStudioModels(shapes) {
  if (typeof SS_ASSETS === 'undefined') return;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.02, envMapIntensity: 0.45, side: THREE.DoubleSide, color: new THREE.Color(0.85, 0.85, 0.85) });
  for (const name of Object.keys(shapes)) {
    if (SS_SKIP.has(name)) continue;
    try {
      const u8 = await gunzipBase64ToBytes(shapes[name]);
      const geo = ssParseGeometry(u8);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      const group = new THREE.Group(); group.add(mesh);
      group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(group);
      const size = new THREE.Vector3(); box.getSize(size);
      if (!HY3D[name]) HY3D[name] = { root: group, box, size, ss: true };   // 同名混元模型优先
    } catch (e) { console.warn('ShapeStudio model load fail: ' + name, e); }
  }
}

function hyClone(name) {
  const s = HY3D[name];
  if (!s) return null;
  const g = s.root.clone(true);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { g, box: s.box, size: s.size };
}

/* 用混元生3D 的牌楼模型替换中街牌坊（沿 Z 方向横跨步行街） */
function buildHunyuanArch(x) {
  const h = hyClone('paifang');
  if (!h) return false;
  const { g, box, size } = h;
  const sc = Math.min(20.5 / size.x, 15.0 / size.y);
  g.scale.setScalar(sc);
  g.rotation.y = Math.PI / 2;              // 门面宽度沿 Z（横跨中街）
  g.position.set(x, -box.min.y * sc, 0);
  scene.add(g);
  const halfW = size.x * sc / 2;
  for (const f of [-0.82, -0.34, 0.34, 0.82]) addCircleCollider(x, f * halfW, 1.0);
  mapData.landmarks.push({ type: 'dot', x, z: 0, color: '#ffd166', label: '中街牌坊' });
  return true;
}

/* 用混元生3D 的老字号店面模型替换“马家烧麦”地块（x 68..100，正面朝 +z 面向中街） */
function buildHunyuanShop() {
  const h = hyClone('shopfront');
  if (!h) return false;
  const { g, box, size } = h;
  const cx = 84, frontZ = -13.8;
  const sc = Math.min(32 / size.x, 26 / size.y, 30 / size.z);
  g.scale.setScalar(sc);
  g.position.set(cx, -box.min.y * sc, frontZ - box.max.z * sc);
  scene.add(g);
  const wz = size.z * sc, wx = size.x * sc;
  addBoxCollider(cx, frontZ - wz / 2, wx * 0.9, wz * 0.92, size.y * sc);
  mapData.buildings.push({ x: cx, z: frontZ - wz / 2, w: wx, d: wz, color: '#b06a4a', name: '老字号', major: true });
  return true;
}

/* 把混元生3D 的宫殿殿宇模型放进沈阳故宫（替代东侧配殿） */
function buildHunyuanPalace(cx, cz) {
  const h = hyClone('palace');
  if (!h) return false;
  const { g, box, size } = h;
  const sc = Math.min(24 / size.x, 17 / size.y);
  g.scale.setScalar(sc);
  g.position.set(cx, 0.05 - box.min.y * sc, cz);
  scene.add(g);
  addBoxCollider(cx, cz, size.x * sc * 0.82, size.z * sc * 0.82, size.y * sc);
  mapData.landmarks.push({ type: 'dot', x: cx, z: cz, color: '#ffcc33', label: '宫殿' });
  return true;
}

/* ============================================================
 *  中街沿街建筑：用混元生3D模型整栋替换程序化立面（模型存在时生效，否则回退程序化）
 * ============================================================ */
const HY_BUILDINGS = {
  shangyecheng:    { name: '中街商业城', style: 'red', sub: 'SHENYANG COMMERCIAL CITY', maxH: 32 },
  cuihua:          { name: '萃华金店', style: 'gold', maxH: 24 },
  chuntian:        { name: '沈阳春天百货', style: 'red', sub: 'SPRING DEPARTMENT STORE', maxH: 32 },
  tianyitang:      { name: '天益堂药房', style: 'gold', maxH: 24 },
  hengdeli:        { name: '亨得利钟表', style: 'gold', sub: '钟表 · 眼镜', maxH: 26 },
  bingdian:        { name: '中街冰点', style: 'red', sub: '中街1946 · 沈阳老味道', maxH: 20 },
  laobian:         { name: '老边饺子馆', style: 'gold', maxH: 24 },
  huihuilou:       { name: '荟华楼金店', style: 'gold', maxH: 26 },
  zhonghefu:       { name: '中和福茶庄', style: 'red', maxH: 20 },
  shengjing:       { name: '盛京百货', style: 'orange', maxH: 28 },
  rose:            { name: '玫瑰大酒店', style: 'red', sub: 'ROSE HOTEL', maxH: 46 },
  hukuizhang:      { name: '胡魁章笔墨庄', style: 'black', maxH: 20 },
  shenyangfandian: { name: '沈阳饭店', style: 'red', maxH: 28 },
  laofengxiang:    { name: '老凤祥银楼', style: 'gold', maxH: 24 },
  jijia:           { name: '鸡架大王', style: 'orange', sub: '烤鸡架 · 烤冷面 · 老雪', maxH: 20 },
  xinhua:          { name: '新华书店', style: 'red', sub: 'XINHUA BOOKSTORE', maxH: 26 },
  dongbei:         { name: '东北大药房', style: 'green', maxH: 22 },
  lengmian:        { name: '西塔大冷面', style: 'red', maxH: 22 },
  liulaogen:       { name: '刘老根大舞台', style: 'gold', sub: '东北二人转', maxH: 24 },
  gugong:          { name: '故宫文创', style: 'red', sub: '沈阳故宫', maxH: 18 },
  laoshanji:       { name: '老山记馅饼', style: 'gold', maxH: 20 },
  zhoufd:          { name: '周大福珠宝', style: 'red', sub: 'CHOW TAI FOOK', maxH: 24 },
  liliegui:        { name: '李连贵熏肉大饼', style: 'gold', maxH: 20 },
  daguo:           { name: '中街大果旗舰店', style: 'gold', sub: '中街1946', maxH: 20 },
};

function buildHunyuanBuilding(key, x0, x1, z0, z1, face) {
  const cfg = HY_BUILDINGS[key];
  const h = hyClone(key);
  if (!h || !cfg) return false;
  const { g, box, size } = h;
  const slotW = x1 - x0, slotD = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const maxH = cfg.maxH || 26;
  let scx, scy, scz;
  if (HY3D[key].ss) {
    // 图生3D（TripoSR）：保持模型原有宽高比等比缩放（不拉宽变形），高度不超过 maxH
    const sc = Math.min((slotW * 0.97) / size.x, maxH / size.y, (slotD * 0.97) / Math.max(size.z, 1e-3));
    scx = scy = scz = sc;
  } else {
    scx = (slotW * 0.97) / size.x;
    scy = scx;
    if (size.y * scx > maxH) scy = maxH / size.y;         // 超高时只压一点高度
    // 进深不能超过地块（图生3D模型很深，按地块进深单独缩）
    scz = Math.min(scx, (slotD * 0.97) / Math.max(size.z, 1e-3));
  }
  g.scale.set(scx, scy, scz);
  const flip = face === 'z-';
  g.rotation.y = flip ? Math.PI : 0;
  const frontZ = face === 'z+' ? z1 : z0;
  const cxLocal = (box.min.x + box.max.x) / 2;
  let px, pz;
  if (!flip) { px = cx - cxLocal * scx; pz = frontZ - box.max.z * scz; }
  else { px = cx + cxLocal * scx; pz = frontZ + box.max.z * scz; }
  g.position.set(px, 0.03 - box.min.y * scy, pz);
  scene.add(g);
  addBoxColliderRect(x0, x1, z0, z1, Math.min(size.y * scy, maxH));
  const H = size.y * scy;
  mapData.buildings.push({ x: cx, z: cz, w: slotW, d: slotD, color: '#b08a6a', name: cfg.name, major: true });
  // Shape Studio 模型（实拍照片重建）自带真实门头招牌，不再叠程序化招牌
  if (HY3D[key].ss) return true;
  // 在模型正面叠一块写对字的招牌（AI 生成的匾额文字是乱码纹理）
  const sW = clamp(slotW * 0.42, 6, 13), sH = sW / 4;
  const sMat = emissiveSignMat(signTexture(cfg.name, cfg.style || 'red', cfg.sub || ''));
  sMat.userData.emis = 1.35;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(sW, sH), sMat);
  sign.position.set(cx, Math.min(H * 0.42, 6.6), frontZ + (flip ? -0.5 : 0.5));
  sign.rotation.y = flip ? Math.PI : 0;
  scene.add(sign);
  return true;
}

/* 混元“大政殿”替换沈阳故宫大政殿 */
function buildHunyuanDazheng(x, z) {
  const h = hyClone('dazheng');
  if (!h) return false;
  const { g, box, size } = h;
  const sc = Math.min(31 / size.x, 27 / size.y, 31 / size.z);
  g.scale.setScalar(sc);
  g.position.set(x, 0.05 - box.min.y * sc, z);
  scene.add(g);
  addCircleCollider(x, z, Math.max(6, size.x * sc * 0.42));
  return true;
}

/* 混元“宫门”替换大清门 */
function buildHunyuanPalaceGate(x, z) {
  const h = hyClone('palacegate');
  if (!h) return false;
  const { g, box, size } = h;
  const sc = Math.min(27 / size.x, 12.5 / size.y, 14 / size.z);
  g.scale.setScalar(sc);
  const czLocal = (box.min.z + box.max.z) / 2;
  g.position.set(x, 0.03 - box.min.y * sc, z - czLocal * sc);
  scene.add(g);
  addBoxCollider(x, z, size.x * sc * 0.95, size.z * sc * 0.95, size.y * sc);
  return true;
}

/* 混元“仿古路灯”（铜杆 + 宫灯 + 红灯笼流苏）：替换中街中央段的路灯，灯臂（模型局部 -x 方向）朝街心 */
function buildHunyuanLamps(spots) {
  if (!HY3D['lamp']) return;
  const probe = hyClone('lamp');
  if (!probe) return;
  const sc = 7.0 / probe.size.y;                 // 总高约 7m
  const poleLX = 0.21;                           // 模型灯杆轴线在局部 +x≈0.21
  for (const [x, z] of spots) {
    const m = hyClone('lamp');
    if (!m) continue;
    // z<0（北侧）：灯臂朝 +z 街心 → rotY=+90°；z>0（南侧）：灯臂朝 -z → rotY=-90°
    const rot = z < 0 ? Math.PI / 2 : -Math.PI / 2;
    m.g.scale.setScalar(sc);
    m.g.rotation.y = rot;
    m.g.position.set(x, 0.03 - probe.box.min.y * sc, z + poleLX * sc * Math.sin(rot));
    scene.add(m.g);
    addCircleCollider(x, z, 0.55);
    // 灯笼暖光源（仅点光池里加 4 盏，控制在街心）
    if (Math.abs(x) < 25) {
      const arm = new THREE.PointLight(0xffb060, 0.9, 16, 2);
      arm.position.set(x, 5.6, z + (z < 0 ? 1.9 : -1.9));
      scene.add(arm);
    }
  }
}

/* 混元“中街大果雕塑”替换原来的程序化雪糕雕塑 */
function buildHunyuanStatue(x, z) {
  const h = hyClone('statue');
  if (!h) return false;
  const { g, box, size } = h;
  const sc = 4.8 / size.y;
  g.scale.setScalar(sc);
  g.position.set(x, 0.03 - box.min.y * sc, z);
  g.rotation.y = Math.PI;
  scene.add(g);
  addBoxCollider(x, z, Math.max(2.2, size.x * sc * 0.7), Math.max(2.2, size.z * sc * 0.7), 5);
  return true;
}

/* 混元“轿车 / 面包车”作为车身（车轮不单独旋转） */
function createHunyuanCar(type, color, opt) {
  const spec = CAR_SPECS[type];
  const h = hyClone(opt.hyModel);
  if (!h) return null;
  const g = new THREE.Group();
  const mg = h.g, box = h.box, size = h.size;
  const isSS = !!(HY3D[opt.hyModel] && HY3D[opt.hyModel].ss);   // 图生3D 车模：车长在 z 轴、车头朝 +z
  const alongX = !isSS && size.x >= size.z;
  const sc = spec.L / (isSS ? size.z : (alongX ? size.x : size.z));
  mg.scale.setScalar(sc);
  mg.rotation.y = (isSS ? 0 : (alongX ? -Math.PI / 2 : 0)) + (opt.hyRot || 0);
  mg.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(mg);
  const c = b2.getCenter(new THREE.Vector3());
  mg.position.set(-c.x, -b2.min.y, -c.z);
  g.add(mg);
  g.position.set(opt.x || 0, 0, opt.z || 0);
  g.rotation.y = opt.yaw || 0;
  return {
    type, spec, group: g, paint: new THREE.MeshStandardMaterial({ color: new THREE.Color(color || '#cccccc') }),
    plate: opt.plate || randomPlate(),
    pos: new THREE.Vector3(opt.x || 0, 0, opt.z || 0), yaw: opt.yaw || 0,
    vel: new THREE.Vector2(), speed: 0, vLong: 0, steer: 0, steerAngle: 0, wheelSpin: 0,
    health: 100, wrecked: false, isAI: !!opt.ai, parked: !opt.ai, loop: null, wp: 0, cruise: rr(10.5, 13.5),
    wheels: [], headMat: new THREE.MeshStandardMaterial(), tailMat: new THREE.MeshStandardMaterial(), brake: false,
    color, taxi: !!spec.taxi, name: opt.name || '', aiStuck: 0, spot: null, hyCloned: true,
  };
}

/* 混元“户外弧形 LED 大屏”（弧面屏体 + 钢架 + 立柱）——落地摆放，屏幕正面叠一块动态字幕 LED 平面
 * 模型局部：屏幕宽≈0.93(x)、屏幕带 y≈-0.10..0.42（中心 +0.16）、立柱 y≈-0.42..-0.10；屏幕面朝局部 +z */
function buildHunyuanLed(cx, cz, rotY, screenW) {
  const h = hyClone('ledscreen');
  if (!h) return false;
  const { g, box, size } = h;
  const sc = screenW / 0.93;
  const lcx = (box.min.x + box.max.x) / 2, lcz = (box.min.z + box.max.z) / 2;
  g.scale.setScalar(sc);
  g.rotation.y = rotY;
  const baseY = 0.03 - box.min.y * sc;
  g.position.set(cx - lcx * sc, baseY, cz);
  scene.add(g);
  // 屏幕面最前凸出处（局部 +z 方向）→ 往前再推 0.12 放动态字幕屏
  const off = ((box.max.z - lcz) + 0.12) * sc;
  const dx = Math.sin(rotY), dz = Math.cos(rotY);
  const screenY = baseY + 0.16 * sc;
  makeLedScreen(cx + dx * off, screenY, cz + dz * off, screenW * 0.9, 0.52 * sc * 0.88, rotY,
    ['沈阳中街 · 中街大屏', '沈阳 Online', '中街大果 · 老边饺子', '欢迎来到沈阳中街'], ['#33d6ff', '#ffcc33', '#ff5ad0', '#7cff6b']);
  addCircleCollider(cx, cz, 1.1);
  mapData.landmarks.push({ type: 'dot', x: cx, z: cz, color: '#33d6ff', label: '中街大屏' });
  return true;
}

/* 混元“地铁站出入口”（玻璃雨棚 + 深色钢架 + 台阶 + 顶部灯箱）替换程序化地铁口 */
function buildHunyuanSubway(x, z) {
  const h = hyClone('subway');
  if (!h) return false;
  const { g, box, size } = h;
  const sc = Math.min(6.0 / size.x, 4.6 / size.y, 5.6 / size.z);
  const lcx = (box.min.x + box.max.x) / 2, lcz = (box.min.z + box.max.z) / 2;
  g.scale.setScalar(sc);
  g.rotation.y = Math.PI;                       // 台阶朝街道（-z，中街方向）
  g.position.set(x + lcx * sc, 0.03 - box.min.y * sc, z + lcz * sc);
  scene.add(g);
  const w = size.x * sc, d = size.z * sc, H = size.y * sc;
  addBoxCollider(x, z + 0.9, w * 0.96, d * 0.72, H);
  // 模型顶部灯箱是英文乱码 → 在正面雨棚下叠中文「中街」黄灯箱 + 「沈阳地铁」红条
  const yM = emissiveSignMat(subwayYellowTex()); yM.userData.emis = 1.6;
  const yb = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.82), yM);
  yb.position.set(x, H * 0.62, z - d / 2 - 0.06); yb.rotation.y = Math.PI; scene.add(yb);
  mapData.landmarks.push({ type: 'dot', x, z, color: '#ffd166', label: '地铁中街站' });
  return true;
}
