/* 网站版按包下载，离线版直接使用内嵌数据。 */
const packs = window.SY_PACKS;
const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));

function loading(label, done, total, detail) {
  const bar = $('load-progress');
  $('load-label').textContent = label;
  bar.max = total;
  bar.value = done;
  $('load-detail').textContent = detail;
}

function showLoadError(error) {
  $('load-label').textContent = '加载失败';
  $('load-detail').textContent = error.message;
  const retry = document.createElement('button');
  retry.className = 'btn';
  retry.textContent = '重新加载';
  retry.onclick = () => location.reload();
  $('load-detail').after(retry);
}

function backgroundStatus(message) {
  const box = $('district-status');
  box.textContent = message;
  box.hidden = !message;
}

async function readPack(key, report) {
  const {url, size} = packs[key];
  const abort = new AbortController();
  let timeout;
  function resetTimeout() {
    clearTimeout(timeout);
    timeout = setTimeout(() => abort.abort(), 30000);
  }
  resetTimeout();
  try {
    const response = await fetch(url, {signal: abort.signal});
    if (!response.ok) throw new Error(url + ' HTTP ' + response.status);
    const reader = response.body.getReader();
    const buffer = new Uint8Array(size);
    let bytes = 0;
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      resetTimeout();
      buffer.set(value, bytes);
      bytes += value.length;
      report(bytes, size);
    }
    if (bytes !== size) throw new Error('资源包不完整 ' + key);
    const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
    return await new Response(stream).json();
  } finally {
    clearTimeout(timeout);
  }
}

async function loadCenter() {
  if (packs) {
    if (location.protocol === 'file:') throw new Error('请通过网站访问，离线请打开上一级的 index.html');
    const mb = n => (n / 1000000).toFixed(2);
    const data = await readPack('center', (n, total) => {
      loading('下载中街核心区', n, total, mb(n) + ' / ' + mb(total) + ' MB · ' + Math.floor(n * 100 / total) + '%');
    });
    Object.assign(STREET_PHOTOS, data.street);
    Object.assign(PHOTO_ASSETS, data.photos);
    Object.assign(HY3D_ASSETS, data.models);
    Object.assign(SS_ASSETS, data.shapes);
  }
  const jobs = [loadPhotoAssets, loadHunyuanModels];
  if (!packs) jobs.push(initPolyModels);
  let done = 0;
  const progress = () => loading('解码贴图和模型', done, jobs.length, done + ' / ' + jobs.length + ' 组');
  progress();
  await nextPaint();
  await Promise.all(jobs.map(async job => { await job(); done++; progress(); }));
}

async function buildSteps(steps) {
  for (const [i, [name, build]] of steps.entries()) {
    loading('构建' + name, i, steps.length, '已完成 ' + i + ' / ' + steps.length);
    await nextPaint();
    build();
  }
  loading('中街已就绪', steps.length, steps.length, '首帧已渲染');
  await nextPaint();
}

// 店铺细节未到达时保留街廓和碰撞，按对象引用移除临时碰撞体。
const reservations = {east: [], west: []};
function reserveShop(zone, shop, z) {
  const width = shop.x1 - shop.x0, x = (shop.x0 + shop.x1) / 2;
  const shell = new THREE.Mesh(new THREE.BoxGeometry(width, shop.h, 31), MAT.trimLight);
  shell.position.set(x, shop.h / 2, z);
  scene.add(shell);
  addBoxCollider(x, z, width, 31, shop.h);
  reservations[zone].push({shell, collider: COLLIDERS[COLLIDERS.length - 1]});
}

function finishShops(zone) {
  buildShops(zone);
  for (const {shell, collider} of reservations[zone]) {
    scene.remove(shell);
    shell.geometry.dispose();
    const i = COLLIDERS.indexOf(collider);
    if (i !== -1) COLLIDERS.splice(i, 1);
  }
  reservations[zone].length = 0;
}

async function loadDistricts() {
  const failures = [];
  const zones = [
    ['east', '中街东段', () => finishShops('east')],
    ['west', '中街西段', () => finishShops('west')],
    ['palace', '沈阳故宫', buildPalace],
    ['details', '街道设施', () => {
      buildBenches(benchLocations);
      buildCafeTables();
      buildCoveredCars();
      if (packs && HDRI_TEX) buildEnvMap();
    }]
  ];
  // 首个网络请求进行时，穿插构建不依赖下载的街区。
  const local = [buildMalls, buildSouthBlocks, buildHuaiyuanGate, buildMarshalMansion];
  for (const [key, label, build] of zones) {
    const prefix = '后台加载 · ' + label;
    backgroundStatus(prefix);
    const download = packs ? readPack(key, (n, total) =>
      backgroundStatus(prefix + ' ' + Math.floor(n * 100 / total) + '%')
    ).catch(error => ({error})) : null;
    if (key === 'east') {
      for (const task of local) {
        await nextPaint();
        task();
      }
      buildStaticMap();
      collectEnvMats();
    }
    if (packs) {
      const data = await download;
      try {
        if (data.error) throw data.error;
        backgroundStatus('后台解码 · ' + label);
        await nextPaint();
        if (key === 'details') {
          Object.assign(MODEL_ASSETS, data.poly);
          await initPolyModels();
          await loadPhotoAssets({}, {}, data.hdr);
        } else {
          await loadHunyuanModels(data.models, data.shapes);
        }
      } catch (error) {
        console.warn(label, error);
        failures.push(label);
      }
    }
    // 下载失败时，各建筑构造函数自动使用程序化版本。
    await nextPaint();
    build();
    if (key === 'west') buildStreetExtras();
    buildStaticMap();
    collectEnvMats();
  }
  backgroundStatus(failures.length ? failures.join('、') + ' 使用简化场景' : '');
}
