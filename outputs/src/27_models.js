/* ============================================================
 *  沈阳 Online · 中街篇  —— 27 Poly Haven CC0 实拍模型（glTF）
 *  内嵌的模型：painted_wooden_bench（长椅）/ outdoor_table_chair_set_01（户外桌椅）/
 *             covered_car（蒙着车衣的汽车）——来自 polyhaven.com（CC0 公共领域）
 * ============================================================ */
const POLY_MODELS = {};

function initPolyModels() {
  return new Promise((resolve) => {
    if (typeof THREE.GLTFLoader !== 'function' || typeof MODEL_ASSETS === 'undefined' || typeof MODEL_MANIFEST === 'undefined') { resolve(); return; }
    const manager = new THREE.LoadingManager();
    manager.setURLModifier((url) => {
      const key = String(url).replace(/^polyhaven:\/\//, '');
      const a = MODEL_ASSETS[key];
      return a ? ('data:' + a.m + ';base64,' + a.b) : url;
    });
    const loader = new THREE.GLTFLoader(manager);
    const ids = Object.keys(MODEL_MANIFEST);
    if (!ids.length) { resolve(); return; }
    let left = ids.length;
    const done = () => { if (--left <= 0) resolve(); };
    for (const id of ids) {
      try {
        const main = MODEL_ASSETS[id + '/' + MODEL_MANIFEST[id]];
        if (!main) { done(); continue; }
        const json = atob(main.b);
        loader.parse(json, 'polyhaven://' + id + '/', (gltf) => {
          POLY_MODELS[id] = gltf.scene;
          done();
        }, (err) => { console.warn('PolyHaven model parse failed: ' + id, err); done(); });
      } catch (e) { console.warn('PolyHaven model error: ' + id, e); done(); }
    }
  });
}

function polyClone(id) {
  const src = POLY_MODELS[id];
  if (!src) return null;
  const c = src.clone(true);
  c.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      if (o.material && o.material.isMeshStandardMaterial) { o.material.envMapIntensity = 0.75; }
    }
  });
  return c;
}

function polyBBox(obj) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3(); box.getSize(size);
  return { box, size };
}

/* 中街上的户外咖啡桌椅（Poly Haven: outdoor_table_chair_set_01） */
function buildCafeTables() {
  if (!POLY_MODELS['outdoor_table_chair_set_01']) return;
  const bb = polyBBox(POLY_MODELS['outdoor_table_chair_set_01']);
  const horiz = Math.max(bb.size.x, bb.size.z);
  if (!(horiz > 0)) return;
  const sc = 1.95 / horiz;
  const spots = [[-110, -8.6, 0.25], [-8, 8.6, Math.PI - 0.2], [58, -8.6, 0.1], [128, 8.6, Math.PI + 0.15], [196, -8.6, -0.15], [252, 8.6, Math.PI + 0.25]];
  for (const [x, z, ry] of spots) {
    const m = polyClone('outdoor_table_chair_set_01');
    if (!m) continue;
    m.scale.setScalar(sc);
    m.position.set(x, -bb.box.min.y * sc, z);
    m.rotation.y = ry;
    scene.add(m);
    addCircleCollider(x, z, 0.9);
  }
}

/* 路边罩着车衣的汽车（Poly Haven: covered_car） */
function buildCoveredCars() {
  if (!POLY_MODELS['covered_car']) return;
  const bb = polyBBox(POLY_MODELS['covered_car']);
  const len = Math.max(bb.size.x, bb.size.z);
  if (!(len > 0)) return;
  const sc = 4.3 / len;
  const alongX = bb.size.x >= bb.size.z;   // 模型车长是否沿 X
  const baseRot = alongX ? 0 : Math.PI / 2; // 统一成车长沿 X（东西向道路）
  // 北中街路北侧（112 处）与沈阳路南侧（26 处）
  const list = [[112, -63.5, 0], [26, 71.3, Math.PI]];
  for (const [x, z, flip] of list) {
    const m = polyClone('covered_car');
    if (!m) continue;
    m.scale.setScalar(sc);
    m.position.set(x, -bb.box.min.y * sc, z);
    m.rotation.y = baseRot + flip;
    scene.add(m);
    addBoxCollider(x, z, 4.5, 2.0, 1.6);
  }
}
