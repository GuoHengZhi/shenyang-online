/* ============================================================
 *  沈阳 Online · 中街篇  —— 06 Poly Haven CC0 实拍贴图 + HDRI
 *  贴图来源 polyhaven.com（CC0 公共领域），构建时以 base64 注入：
 *  PHOTO_ASSETS / HDRI_HDR_B64（见 work/build.mjs）
 * ============================================================ */
const PHOTO_IMG = {};
let HDRI_TEX = null;

function loadPhotoAssets(street = STREET_PHOTOS, photos = PHOTO_ASSETS, hdr = HDRI_HDR_B64) {
  const jobs = [];
  for (const [name, url] of Object.entries(street)) {
    jobs.push(new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => { PHOTO_IMG[name] = img; resolve(); };
      img.onerror = () => reject(new Error("街景贴图解码失败 " + name));
      img.src = url;
    }));
  }
  if (typeof PHOTO_ASSETS !== 'undefined') {
    for (const k of Object.keys(photos)) {
      jobs.push(new Promise((res) => {
        const img = new Image();
        img.onload = () => { PHOTO_IMG[k] = img; res(); };
        img.onerror = () => { res(); };
        img.src = 'data:image/jpeg;base64,' + photos[k];
      }));
    }
  }
  if (typeof HDRI_HDR_B64 !== 'undefined' && hdr && typeof THREE.RGBELoader === 'function') {
    jobs.push(new Promise((res) => {
      try {
        const bin = atob(hdr);
        const buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        // r147 的 RGBELoader.parse(buffer) 直接返回 texData（不同步回调）
        const data = new THREE.RGBELoader().parse(buf.buffer);
        if (data && data.data && data.width) {
          const tex = new THREE.DataTexture(data.data, data.width, data.height, THREE.RGBAFormat, data.type || THREE.HalfFloatType);
          tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          tex.mapping = THREE.EquirectangularReflectionMapping;
          tex.needsUpdate = true;
          HDRI_TEX = tex;
        }
        res();
      } catch (e) { console.warn('HDR load fail', e); res(); }
    }));
  }
  return Promise.all(jobs);
}

/* 把实拍贴图按 tilePx（逻辑像素/块）平铺画满 (0,0,W,H)，再用 multiply 染色（tintHex 为 null 时不染） */
function photoFill(ctx, key, W, H, tilePx, tintHex, tintAlpha) {
  const img = PHOTO_IMG[key];
  if (!img) {
    if (tintHex) { ctx.fillStyle = tintHex; ctx.fillRect(0, 0, W, H); }
    return false;
  }
  const p = ctx.createPattern(img, 'repeat');
  const sc = tilePx / img.width;
  if (p.setTransform) p.setTransform(new DOMMatrix([sc, 0, 0, sc, 0, 0]));
  ctx.save(); ctx.fillStyle = p; ctx.fillRect(0, 0, W, H); ctx.restore();
  if (tintHex) {
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = (tintAlpha === undefined ? 1 : tintAlpha);
    ctx.fillStyle = tintHex; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  return true;
}

/* 把实拍贴图拉伸铺满 (0,0,W,H)，再用 multiply 染色 */
function photoStretch(ctx, key, W, H, tintHex, tintAlpha) {
  const img = PHOTO_IMG[key];
  if (!img) return false;
  ctx.drawImage(img, 0, 0, W, H);
  if (tintHex) {
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = (tintAlpha === undefined ? 1 : tintAlpha);
    ctx.fillStyle = tintHex; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  return true;
}

/* 在不透明底色上叠加一层 ‘screen’ 提亮（给屋顶瓦片上色时用） */
function photoScreen(ctx, W, H, cssRgba) {
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = cssRgba; ctx.fillRect(0, 0, W, H); ctx.restore();
}
