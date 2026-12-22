/* ============================================================
 *  沈阳 Online · 中街篇  —— 00 工具函数
 * ============================================================ */
const TAU = Math.PI * 2;

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function damp(a, b, lambda, dt) { return lerp(a, b, 1 - Math.exp(-lambda * dt)); }
function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function angleDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
function dampAngle(a, b, lambda, dt) { return a + angleDiff(a, b) * (1 - Math.exp(-lambda * dt)); }

/* 可复现的伪随机数，保证每次打开城市布局一致 */
let _seed = 20261221;
function srand(s) { _seed = s >>> 0; }
function rand() {
  _seed = (_seed * 1664525 + 1013904223) >>> 0;
  return _seed / 4294967296;
}
function rr(a, b) { return a + (b - a) * rand(); }
function ri(a, b) { return Math.floor(rr(a, b + 1)); }
function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }

/* 颜色工具 */
function cssColor(hex) { return '#' + ('000000' + (hex >>> 0).toString(16)).slice(-6); }
function shadeColor(hex, f) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return '#' + c.getHexString();
}

/* 几何辅助：合并一组顶点数据为一个 BufferGeometry（非索引） */
function buildGeometryFromTris(tris, uvs) {
  // tris: [[ax,ay,az,bx,by,bz,cx,cy,cz], ...]
  const pos = new Float32Array(tris.length * 9);
  const uv = new Float32Array(tris.length * 6);
  for (let i = 0; i < tris.length; i++) {
    pos.set(tris[i], i * 9);
    if (uvs) uv.set(uvs[i], i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/* AABB 碰撞体集合 */
const COLLIDERS = [];      // {minX,maxX,minZ,maxZ, h}
const CIRCLES = [];        // {x,z,r}
function addBoxCollider(cx, cz, w, d, h) {
  COLLIDERS.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, h: h || 10 });
}
function addBoxColliderRect(minX, maxX, minZ, maxZ, h) {
  COLLIDERS.push({ minX, maxX, minZ, maxZ, h: h || 10 });
}
function addCircleCollider(x, z, r) { CIRCLES.push({ x, z, r }); }

/* 圆与 AABB 推出：返回是否碰撞，并修改 pos {x,z} */
function resolveCircleAABB(pos, radius) {
  let hit = false;
  for (let i = 0; i < COLLIDERS.length; i++) {
    const c = COLLIDERS[i];
    if (pos.x < c.minX - radius || pos.x > c.maxX + radius || pos.z < c.minZ - radius || pos.z > c.maxZ + radius) continue;
    const nx = clamp(pos.x, c.minX, c.maxX);
    const nz = clamp(pos.z, c.minZ, c.maxZ);
    let dx = pos.x - nx, dz = pos.z - nz;
    const d2 = dx * dx + dz * dz;
    if (d2 < radius * radius) {
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        const push = radius - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      } else {
        // 圆心在盒内：沿最浅方向推出
        const dl = pos.x - c.minX, dr = c.maxX - pos.x, dt = pos.z - c.minZ, db = c.maxZ - pos.z;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) pos.x = c.minX - radius;
        else if (m === dr) pos.x = c.maxX + radius;
        else if (m === dt) pos.z = c.minZ - radius;
        else pos.z = c.maxZ + radius;
      }
      hit = true;
    }
  }
  for (let i = 0; i < CIRCLES.length; i++) {
    const c = CIRCLES[i];
    const dx = pos.x - c.x, dz = pos.z - c.z;
    const rr2 = radius + c.r;
    const d2 = dx * dx + dz * dz;
    if (d2 < rr2 * rr2 && d2 > 1e-8) {
      const d = Math.sqrt(d2);
      pos.x += (dx / d) * (rr2 - d);
      pos.z += (dz / d) * (rr2 - d);
      hit = true;
    }
  }
  return hit;
}

/* 点是否在某个碰撞体内（用于相机） */
function pointBlocked(x, z, pad) {
  const p = pad || 0;
  for (let i = 0; i < COLLIDERS.length; i++) {
    const c = COLLIDERS[i];
    if (c.h < 2.2) continue;
    if (x > c.minX - p && x < c.maxX + p && z > c.minZ - p && z < c.maxZ + p) return true;
  }
  return false;
}

/* 3D 文本精灵（不依赖字体文件） */
function makeTextSprite(text, opts) {
  opts = opts || {};
  const fs = opts.fontSize || 64;
  const pad = 16;
  const c = makeCanvas(8, 8);
  const ctx = c.getContext('2d');
  ctx.font = `bold ${fs}px ${opts.font || '"Microsoft YaHei", "SimHei", sans-serif'}`;
  const w = Math.ceil(ctx.measureText(text).width) + pad * 2;
  c.width = w; c.height = fs + pad * 2;
  const x = c.getContext('2d');
  x.font = `bold ${fs}px ${opts.font || '"Microsoft YaHei", "SimHei", sans-serif'}`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = opts.color || '#ffffff';
  if (opts.stroke) { x.lineWidth = 8; x.strokeStyle = opts.stroke; x.strokeText(text, c.width / 2, c.height / 2); }
  x.fillText(text, c.width / 2, c.height / 2);
  const tex = ctex(c, { repeat: false });
  const mat = new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true });
  const sp = new THREE.Sprite(mat);
  const sc = opts.scale || 1;
  sp.scale.set((c.width / c.height) * 1.4 * sc, 1.4 * sc, 1);
  return sp;
}
