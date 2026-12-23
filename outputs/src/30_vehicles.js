/* ============================================================
 *  沈阳 Online · 中街篇  —— 30 车辆系统：建模 / 驾驶物理 / AI 车流
 * ============================================================ */

const vehicles = [];
const CAR_COLORS = ['#d5d3cc', '#1a1c1f', '#8f1b1b', '#22364f', '#e8e6e0', '#3f4a44', '#9a8a62', '#5c6068', '#6b4a33', '#2b2f36'];
const AI_COLOR_POOL = ['#d5d3cc', '#1a1c1f', '#8f1b1b', '#22364f', '#e8e6e0', '#5c6068', '#3f4a44', '#9a8a62', '#6b4a33', '#6d7379', '#3b4654', '#c9c4b6', '#7e6a5a'];

/* ---------- 各车型尺寸与轮廓 ---------- */
const CAR_SPECS = {
  sedan: {
    L: 4.66, W: 1.84, H: 1.46, wb: 2.72, r: 0.33, frontZ: 2.32, rearZ: -2.33, belt: 0.99, cabW: 0.84,
    top: 36, accel: 9.8, mass: 1.0,
    lower: () => polyShape([[-2.30, 0.34], [-2.34, 0.55], [-2.32, 0.78], [-2.10, 0.93], [-1.50, 0.98], [1.05, 0.98], [1.70, 0.93], [2.18, 0.88], [2.32, 0.76], [2.34, 0.5], [2.26, 0.34], [1.9, 0.28], [-1.9, 0.28]]),
    cabin: () => polyShape([[-1.55, 0.96], [-1.42, 1.25], [-1.02, 1.41], [0.30, 1.43], [0.72, 1.33], [1.02, 0.96]]),
    roof: { y: 1.455, z: -0.36, len: 1.32 }, pillars: [[-1.0, 0.98, 1.4, 0.42, 0.1], [-0.32, 0.98, 1.43, 0.46, 0.1], [0.35, 0.98, 1.4, 0.42, 0.1]],
    headY: 0.8, tailY: 0.84, plateY: 0.52,
  },
  suv: {
    L: 4.8, W: 1.96, H: 1.86, wb: 2.86, r: 0.39, frontZ: 2.38, rearZ: -2.40, belt: 1.16, cabW: 0.86,
    top: 33, accel: 9.2, mass: 1.25,
    lower: () => polyShape([[-2.36, 0.36], [-2.40, 0.7], [-2.36, 1.05], [-2.15, 1.15], [1.05, 1.15], [1.75, 1.10], [2.25, 1.05], [2.38, 0.88], [2.38, 0.52], [2.28, 0.36], [1.9, 0.30], [-1.9, 0.30]]),
    cabin: () => polyShape([[-2.12, 1.13], [-2.10, 1.60], [-1.92, 1.74], [0.30, 1.80], [0.82, 1.70], [1.22, 1.13]]),
    roof: { y: 1.82, z: -0.86, len: 1.95 }, pillars: [[-1.55, 1.15, 1.76, 0.5, 0.1], [-0.78, 1.15, 1.81, 0.52, 0.1], [-0.05, 1.15, 1.81, 0.52, 0.1], [0.45, 1.15, 1.75, 0.48, 0.1]],
    headY: 1.0, tailY: 1.02, plateY: 0.62,
  },
  sports: {
    L: 4.54, W: 1.92, H: 1.28, wb: 2.62, r: 0.33, frontZ: 2.28, rearZ: -2.25, belt: 0.9, cabW: 0.82,
    top: 48, accel: 14.2, mass: 0.9,
    lower: () => polyShape([[-2.18, 0.28], [-2.24, 0.55], [-2.16, 0.76], [-1.85, 0.84], [-1.2, 0.88], [1.0, 0.88], [1.75, 0.82], [2.2, 0.72], [2.28, 0.55], [2.22, 0.3], [1.9, 0.22], [-1.9, 0.22]]),
    cabin: () => polyShape([[-1.25, 0.86], [-0.78, 1.14], [-0.5, 1.22], [0.18, 1.24], [0.65, 1.12], [0.98, 0.86]]),
    roof: { y: 1.265, z: -0.2, len: 0.74 }, pillars: [[-0.62, 0.88, 1.2, 0.4, 0.1], [0.2, 0.88, 1.24, 0.42, 0.1]], spoiler: true,
    headY: 0.68, tailY: 0.74, plateY: 0.45,
  },
  van: {
    L: 4.52, W: 1.74, H: 1.96, wb: 2.8, r: 0.31, frontZ: 2.26, rearZ: -2.28, belt: 1.15, cabW: 0.9,
    top: 30, accel: 9.2, mass: 1.1,
    lower: () => polyShape([[-2.24, 0.32], [-2.28, 0.8], [-2.24, 1.08], [-2.05, 1.14], [1.2, 1.14], [1.85, 1.08], [2.18, 0.98], [2.26, 0.6], [2.22, 0.32], [1.9, 0.26], [-1.9, 0.26]]),
    cabin: () => polyShape([[-2.18, 1.12], [-2.16, 1.72], [-2.0, 1.86], [0.55, 1.90], [1.02, 1.80], [1.42, 1.12]]),
    roof: { y: 1.925, z: -0.82, len: 2.5 }, pillars: [[-1.5, 1.14, 1.85, 0.52, 0.1], [-0.6, 1.14, 1.9, 0.56, 0.1], [0.3, 1.14, 1.88, 0.52, 0.1]],
    headY: 0.9, tailY: 0.95, plateY: 0.58,
  },
};
CAR_SPECS.taxi = Object.assign({}, CAR_SPECS.sedan, { taxi: true });

function polyShape(pts) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  return s;
}

const _plateChars = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
function randomPlate() {
  let s = '辽A·';
  for (let i = 0; i < 5; i++) s += _plateChars[Math.floor(Math.random() * _plateChars.length)];
  return s;
}

let _taxiSignTex = null;
function taxiSignTex() {
  if (!_taxiSignTex) _taxiSignTex = signTexture('出租', 'orange', 'TAXI');
  return _taxiSignTex;
}

function createCar(type, color, opt) {
  opt = opt || {};
  // 若指定了混元生3D 模型且已加载，用 AI 模型作车身（否则用程序化车模）
  if (opt.hyModel && typeof HY3D !== 'undefined' && HY3D[opt.hyModel] && typeof createHunyuanCar === 'function') {
    try { const hy = createHunyuanCar(type, color, opt); if (hy) return hy; } catch (e) { console.warn('hunyuan car fail', e); }
  }
  const spec = CAR_SPECS[type];
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), metalness: 0.7, roughness: 0.3, envMapIntensity: 1.25 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0e161e, metalness: 0.92, roughness: 0.07, envMapIntensity: 1.7 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6, metalness: 0.4 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.2, metalness: 0.95, envMapIntensity: 1.4 });

  // 车身下部
  const bodyGeo = new THREE.ExtrudeGeometry(spec.lower(), { depth: spec.W - 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 10 });
  bodyGeo.translate(0, 0, -(spec.W - 0.12) / 2);
  bodyGeo.rotateY(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, paint); body.castShadow = true; body.receiveShadow = true; g.add(body);
  // 座舱（玻璃）
  const cw = spec.W * spec.cabW;
  const cabGeo = new THREE.ExtrudeGeometry(spec.cabin(), { depth: cw, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2, curveSegments: 10 });
  cabGeo.translate(0, 0, -cw / 2);
  cabGeo.rotateY(-Math.PI / 2);
  const cabin = new THREE.Mesh(cabGeo, glass); cabin.castShadow = true; g.add(cabin);
  // 车顶
  if (spec.roof) {
    const rf = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.08, 0.07, spec.roof.len), paint);
    rf.position.set(0, spec.roof.y, spec.roof.z); rf.castShadow = true; g.add(rf);
  }
  // B 柱 / C 柱
  for (const p of spec.pillars) {
    for (const s of [-1, 1]) {
      const pl = new THREE.Mesh(new THREE.BoxGeometry(0.05, p[3], p[4]), paint);
      pl.position.set(s * (cw / 2 - 0.005), p[1] + p[3] / 2, p[0]); g.add(pl);
    }
  }
  // 跑车尾翼
  if (spec.spoiler) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(spec.W * 0.82, 0.06, 0.34), paint);
    sp.position.set(0, 1.0, spec.rearZ + 0.32); sp.castShadow = true; g.add(sp);
    for (const s of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.1), trim);
      st.position.set(s * spec.W * 0.3, 0.92, spec.rearZ + 0.32); g.add(st);
    }
  }
  // 前格栅 + 前后保险杠饰条
  const grille = new THREE.Mesh(new THREE.BoxGeometry(spec.W * 0.42, 0.16, 0.06), trim);
  grille.position.set(0, spec.headY - 0.12, spec.frontZ + 0.04); g.add(grille);
  const bumpF = new THREE.Mesh(new THREE.BoxGeometry(spec.W * 0.9, 0.1, 0.1), trim);
  bumpF.position.set(0, 0.36, spec.frontZ + 0.03); g.add(bumpF);
  const bumpR = new THREE.Mesh(new THREE.BoxGeometry(spec.W * 0.9, 0.1, 0.1), trim);
  bumpR.position.set(0, 0.38, spec.rearZ - 0.03); g.add(bumpR);

  // 大灯 / 尾灯
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xfff0c0, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xa81410, emissive: 0xff2014, emissiveIntensity: 0.4, roughness: 0.35, metalness: 0.1 });
  const roundTail = (opt.roundTail !== undefined) ? opt.roundTail : (type === 'van');
  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.08), headMat);
    hl.position.set(s * (spec.W / 2 - 0.28), spec.headY, spec.frontZ + 0.075); g.add(hl);
    if (roundTail) {
      // 圆形尾灯（五菱宏光风格）
      const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16), tailMat);
      tl.rotation.x = Math.PI / 2; tl.position.set(s * (spec.W / 2 - 0.27), spec.tailY - 0.04, spec.rearZ - 0.075); g.add(tl);
      const tlRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 6, 18), tailMat);
      tlRing.position.set(s * (spec.W / 2 - 0.27), spec.tailY - 0.04, spec.rearZ - 0.118); g.add(tlRing);
    } else {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.08), tailMat);
      tl.position.set(s * (spec.W / 2 - 0.28), spec.tailY, spec.rearZ - 0.075); g.add(tl);
    }
    // 后视镜
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.08), paint);
    mir.position.set(s * (spec.W / 2 + 0.08), spec.belt + 0.05, 0.85); g.add(mir);
  }
  // 面包车细节：车顶行李架 / 尾门车标 / 后雨刮
  if (type === 'van') {
    const railMat = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.5, metalness: 0.6 });
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 2.3), railMat);
      rail.position.set(s * (spec.W / 2 - 0.26), spec.H + 0.075, -0.82); g.add(rail);
      for (const zz of [-1.75, 0.1]) { const foot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.1), railMat); foot.position.set(s * (spec.W / 2 - 0.26), spec.H + 0.035, zz); g.add(foot); }
    }
    const logo = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14), chrome);
    logo.rotation.x = Math.PI / 2; logo.position.set(0, spec.tailY - 0.05, spec.rearZ - 0.1); g.add(logo);
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.02), trim);
    wiper.position.set(0.04, 1.36, -2.2); g.add(wiper);
  }
  // 车牌
  const plate = opt.plate || randomPlate();
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTexture(plate, false), roughness: 0.5 });
  const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.16), plateMat);
  pf.position.set(0, spec.plateY, spec.frontZ + 0.115); g.add(pf);
  const pr = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.16), plateMat);
  pr.position.set(0, spec.plateY + 0.04, spec.rearZ - 0.115); pr.rotation.y = Math.PI; g.add(pr);

  // 出租车顶灯
  if (spec.taxi) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.24), new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc040, emissiveIntensity: 0.9, roughness: 0.4 }));
    base.position.set(0, spec.H + 0.08, -0.35); g.add(base);
    const tMat = emissiveSignMat(taxiSignTex());
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.145), tMat);
      p.position.set(s * 0.125, spec.H + 0.08, -0.35); p.rotation.y = s * Math.PI / 2; g.add(p);
    }
  }

  // 车轮
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.92, metalness: 0.0 });
  const wheels = [];
  const tireGeo = new THREE.CylinderGeometry(spec.r, spec.r, 0.25, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(spec.r * 0.62, spec.r * 0.62, 0.262, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.268, spec.r * 0.98, 0.07);
  const track = spec.W / 2 - 0.085;
  for (const fz of [1, -1]) for (const sx of [-1, 1]) {
    const wg = new THREE.Group();
    const spin = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat); tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chrome);
    spin.add(tire, rim);
    for (let k = 0; k < 2; k++) { const sp = new THREE.Mesh(spokeGeo, chrome); sp.rotation.x = k * Math.PI / 2; spin.add(sp); }
    wg.add(spin);
    wg.position.set(sx * track, spec.r, fz * spec.wb / 2);
    g.add(wg);
    wheels.push({ group: wg, spin, front: fz > 0 });
  }

  g.position.set(opt.x || 0, 0, opt.z || 0);
  g.rotation.y = opt.yaw || 0;

  const car = {
    type, spec, group: g, paint, plate,
    pos: new THREE.Vector3(opt.x || 0, 0, opt.z || 0), yaw: opt.yaw || 0,
    vel: new THREE.Vector2(), speed: 0, vLong: 0, steer: 0, steerAngle: 0, wheelSpin: 0,
    health: 100, wrecked: false, isAI: !!opt.ai, parked: !opt.ai, loop: null, wp: 0,
    cruise: rr(10.5, 13.5), wheels, headMat, tailMat, brake: false, color, taxi: !!spec.taxi,
    name: opt.name || '', aiStuck: 0, spot: null,
  };
  return car;
}

function addVehicle(car) {
  vehicles.push(car);
  scene.add(car.group);
  return car;
}

/* ---------- 让车辆在场景里同步显示 ---------- */
function syncCarMesh(car) {
  car.group.position.set(car.pos.x, 0, car.pos.z);
  car.group.rotation.y = car.yaw;
  const r = car.spec.r;
  for (const w of car.wheels) {
    w.spin.rotation.x = car.wheelSpin;
    if (w.front) w.group.rotation.y = car.steer;
  }
}

/* ---------- 车辆与静态世界的碰撞（车头 / 车尾 / 车身 三个圆） ---------- */
const _tmpP = { x: 0, z: 0 };
function collideVehicleWithWorld(car) {
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  const rad = car.spec.W * 0.5 * 0.94;
  const off = car.spec.L * 0.5 - rad - 0.25;
  const pts = [[off, rad], [0, rad], [-off, rad]];
  let hit = false, nx = 0, nz = 0, depth = 0;
  for (const p of pts) {
    const bx = car.pos.x + fx * p[0], bz = car.pos.z + fz * p[0];
    _tmpP.x = bx; _tmpP.z = bz;
    if (resolveCircleAABB(_tmpP, p[1])) {
      const dx = _tmpP.x - bx, dz = _tmpP.z - bz;
      const d = Math.hypot(dx, dz);
      if (d > 1e-6) { car.pos.x += dx; car.pos.z += dz; nx += dx / d; nz += dz / d; depth = Math.max(depth, d); hit = true; }
    }
  }
  if (hit) {
    const nl = Math.hypot(nx, nz) || 1;
    nx /= nl; nz /= nl;
    const vn = car.vel.x * nx + car.vel.y * nz;
    if (vn < 0) {
      const impact = -vn;
      car.vel.x -= nx * vn * 1.25; car.vel.y -= nz * vn * 1.25;
      car.vLong = car.vel.x * fx + car.vel.y * fz;
      if (impact > 2.5) {
        car.health -= impact * 1.6;
        if (typeof onCarImpact === 'function') onCarImpact(car, impact);
      }
    }
    return true;
  }
  return false;
}

/* ============================================================
 *  玩家驾驶（自行车模型 + 侧向抓地 / 手刹漂移）
 * ============================================================ */
function updatePlayerCar(car, ctrl, dt) {
  const spec = car.spec;
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  const rx = -Math.cos(car.yaw), rz = Math.sin(car.yaw); // 车身右侧
  let vLong = car.vel.x * fx + car.vel.y * fz;
  let vLat = car.vel.x * rx + car.vel.y * rz;
  const throttle = car.wrecked ? 0 : ctrl.throttle;
  const steerIn = ctrl.steer;
  const handbrake = ctrl.handbrake && !car.wrecked;

  // 转向
  const speedAbs = Math.abs(vLong);
  const maxSteer = lerp(0.62, 0.15, clamp(speedAbs / 34, 0, 1));
  car.steer = damp(car.steer, steerIn, 7.5, dt);
  car.steerAngle = car.steer * maxSteer;

  // 纵向动力
  const top = spec.top;
  if (throttle > 0) {
    if (vLong < -0.8) vLong += 24 * dt;
    else vLong += spec.accel * throttle * dt * (1 - clamp(vLong / top, 0, 1) * 0.78);
  } else if (throttle < 0) {
    if (vLong > 0.8) vLong -= 24 * dt;
    else vLong += spec.accel * 0.62 * throttle * dt * (1 - clamp(-vLong / 11, 0, 1) * 0.85);
  }
  // 手刹
  if (handbrake) vLong = damp(vLong, 0, 2.6, dt);
  // 滚动阻力 + 风阻
  vLong -= vLong * 0.13 * dt;
  if (throttle === 0) vLong = damp(vLong, 0, 0.55, dt);
  vLong = clamp(vLong, -11, top);

  // 侧向抓地
  const grip = handbrake ? 1.55 : 7.2;
  vLat *= Math.exp(-grip * dt);
  vLat = clamp(vLat, -22, 22);

  // 偏航（正 steer = 向右，yaw 减小）
  const yawRate = -(vLong / spec.wb) * Math.tan(car.steerAngle);
  car.yaw += yawRate * dt * (handbrake ? 1.22 : 1.0);

  // 合成速度
  car.vel.x = fx * vLong + rx * vLat;
  car.vel.y = fz * vLong + rz * vLat;
  car.pos.x += car.vel.x * dt;
  car.pos.z += car.vel.y * dt;
  car.vLong = vLong;
  car.speed = Math.hypot(car.vel.x, car.vel.y);
  car.brake = throttle < 0 && vLong > 0.5 || handbrake;
  car.wheelSpin += (vLong / spec.r) * dt;

  collideVehicleWithWorld(car);

  // 与 AI / 停放车辆碰撞（圆-圆）
  for (const o of vehicles) {
    if (o === car) continue;
    const dx = car.pos.x - o.pos.x, dz = car.pos.z - o.pos.z;
    const minD = 2.35;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD * minD && d2 > 1e-6) {
      const d = Math.sqrt(d2), push = minD - d;
      const ux = dx / d, uz = dz / d;
      car.pos.x += ux * push; car.pos.z += uz * push;
      const rel = (car.vel.x - o.vel.x) * ux + (car.vel.y - o.vel.y) * uz;
      if (rel < 0) {
        car.vel.x -= ux * rel * 1.15; car.vel.y -= uz * rel * 1.15;
        if (o.isAI) { o.speed = Math.max(0, o.speed + rel * 0.5); o.aiStuck = 1.2; }
        car.health -= Math.max(0, -rel) * 1.2;
        if (typeof onCarImpact === 'function' && -rel > 3) onCarImpact(car, -rel * 0.7);
      }
    }
  }
}

/* ============================================================
 *  AI 车流
 * ============================================================ */
function makeLoops() {
  const oNS = 4.15, oNSb = 5.15;
  const wbS = -140 + 5.15, sbS = 275 - 5.15;
  const wbX = -310 + oNS, ebX = 318 - oNS;
  const zyX = -125 + oNS, cyX = 12 - oNS;
  const bzjZ = -60 + 3.15, syZ = 75 + 3.65;
  return [
    { name: '外环', pts: [[wbX, 268], [wbX, wbS], [ebX, wbS], [ebX, sbS]], n: 3 },
    { name: '正阳-朝阳', pts: [[zyX, sbS], [zyX, wbS], [cyX, wbS], [cyX, sbS]], n: 2 },
    { name: '北中街环', pts: [[wbX, bzjZ], [ebX, bzjZ], [ebX, sbS], [wbX, sbS]], n: 2 },
    { name: '沈阳路环', pts: [[zyX, syZ], [ebX, syZ], [ebX, sbS], [zyX, sbS]], n: 2 },
  ];
}

function spawnTraffic() {
  const loops = makeLoops();
  const types = ['sedan', 'sedan', 'suv', 'taxi', 'sedan', 'van', 'taxi', 'suv', 'sports', 'sedan', 'taxi', 'suv'];
  let ti = 0;
  for (const loop of loops) {
    const pts = loop.pts;
    for (let k = 0; k < loop.n; k++) {
      // 沿环线等距取起点
      const frac = (k + rr(0.1, 0.5)) / loop.n;
      const edgeF = frac * pts.length;
      const ei = Math.floor(edgeF) % pts.length;
      const t = edgeF - Math.floor(edgeF);
      const a = pts[ei], b = pts[(ei + 1) % pts.length];
      const x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t);
      const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
      const type = types[ti % types.length]; ti++;
      const color = type === 'taxi' ? '#1e8e84' : pick(AI_COLOR_POOL);
      const car = createCar(type, color, { x, z, yaw, ai: true });
      car.loop = pts; car.wp = (ei + 1) % pts.length; car.cruise = rr(10.5, 14);
      addVehicle(car);
    }
  }
}

function updateAI(car, dt) {
  if (car.wrecked) { car.speed = damp(car.speed, 0, 3, dt); return; }
  car.aiStuck = Math.max(0, car.aiStuck - dt);
  const pts = car.loop;
  if (!pts || car.aiStuck > 0) {
    car.speed = damp(car.speed, 0, 4, dt);
    car.vel.set(Math.sin(car.yaw) * car.speed, Math.cos(car.yaw) * car.speed);
    car.pos.x += car.vel.x * dt; car.pos.z += car.vel.y * dt;
    car.wheelSpin += car.speed * dt / car.spec.r;
    collideVehicleWithWorld(car);
    return;
  }
  let target = pts[car.wp];
  let dx = target[0] - car.pos.x, dz = target[1] - car.pos.z;
  let dist = Math.hypot(dx, dz);
  if (dist < 5.2) { car.wp = (car.wp + 1) % pts.length; target = pts[car.wp]; dx = target[0] - car.pos.x; dz = target[1] - car.pos.z; dist = Math.hypot(dx, dz); }
  const desiredYaw = Math.atan2(dx, dz);
  const dy = angleDiff(car.yaw, desiredYaw);
  const maxTurn = 1.75;
  car.yaw += clamp(dy, -maxTurn * dt, maxTurn * dt);

  let targetSpeed = car.cruise;
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  const rx = -Math.cos(car.yaw), rz = Math.sin(car.yaw);
  if (Math.abs(dy) > 0.22) targetSpeed = 4.6;
  else if (dist < 15) targetSpeed = Math.min(targetSpeed, 7.5);

  // 前方障碍（车 / 人）
  const look = Math.max(8, car.speed * 1.15);
  let blocked = false;
  for (const o of vehicles) {
    if (o === car) continue;
    const ox = o.pos.x - car.pos.x, oz = o.pos.z - car.pos.z;
    const ahead = ox * fx + oz * fz;
    const side = Math.abs(ox * rx + oz * rz);
    if (ahead > 0.5 && ahead < look + 3 && side < 2.05) { blocked = true; break; }
  }
  if (!blocked && typeof npcs !== 'undefined') {
    for (const n of npcs) {
      if (n.state !== 'walk' && n.state !== 'idle') continue;
      const ox = n.pos.x - car.pos.x, oz = n.pos.z - car.pos.z;
      const ahead = ox * fx + oz * fz;
      if (ahead > 0.5 && ahead < 6.8) {
        const side = Math.abs(ox * rx + oz * rz);
        if (side < 1.5) { blocked = true; break; }
      }
    }
  }
  if (blocked) targetSpeed = 0;
  car.speed = damp(car.speed, targetSpeed, targetSpeed < car.speed ? 5.0 : 1.5, dt);
  car.vel.set(fx * car.speed, fz * car.speed);
  car.pos.x += fx * car.speed * dt;
  car.pos.z += fz * car.speed * dt;
  car.steer = damp(car.steer, clamp(-dy * 1.3, -0.55, 0.55), 8, dt);
  car.brake = targetSpeed < car.speed - 0.5;
  car.wheelSpin += car.speed * dt / car.spec.r;
  collideVehicleWithWorld(car);
}

/* ---------- 路边停放车辆 + 主角的“五菱宏光” ---------- */
function spawnParkedCars() {
  const park = [
    // 北中街路北侧
    ['sedan', '#c9ced3', -250, -63.4, Math.PI / 2, 'sedan'], ['suv', '#16191d', -180, -63.4, Math.PI / 2],
    ['taxi', '#1e8e84', -78, -63.4, Math.PI / 2], ['van', '#ecebe4', 64, -63.4, Math.PI / 2, 'van'],
    ['sedan', '#1f4e9e', 150, -63.4, Math.PI / 2], ['sports', '#b3211f', 236, -63.4, Math.PI / 2],
    // 沈阳路南侧
    ['sedan', '#6a6f75', -60, 71.6, -Math.PI / 2], ['suv', '#25405f', 88, 71.6, -Math.PI / 2],
    ['taxi', '#1e8e84', 208, 71.6, -Math.PI / 2],
    // 北顺城路南侧
    ['sedan', '#e0a428', -40, -131.2, Math.PI / 2], ['suv', '#c9ced3', 120, -131.2, Math.PI / 2],
  ];
  for (const p of park) {
    const car = createCar(p[0], p[1], { x: p[2], z: p[3], yaw: p[4], hyModel: p[5] });
    car.parked = true;
    addVehicle(car);
  }
  // 主角的轿车（混元生3D 模型；若模型缺失自动回退程序化轿车）
  const wl = createCar('sedan', '#e9e8e3', { x: -10, z: 5.6, yaw: Math.PI / 2, plate: '辽A·9K521', name: '轿车', hyModel: 'sedan' });
  wl.parked = true;
  wl.isPlayerStart = true;
  addVehicle(wl);
}

/* ---------- 车灯随昼夜变化 ---------- */
function updateVehicleLights(car, night) {
  car.headMat.emissiveIntensity = 0.3 + night * 3.3;
  car.tailMat.emissiveIntensity = car.brake ? 3.0 : (0.22 + night * 2.0);
}

/* 给玩家当前车辆装前照灯（夜间开启） */
function attachSpotlights(car) {
  if (car.spot) return;
  const sp = [];
  for (const s of [-1, 1]) {
    const l = new THREE.SpotLight(0xfff1cc, 0, 72, 0.55, 0.65, 1.25);
    l.position.set(s * 0.55, car.spec.headY, car.spec.frontZ - 0.1);
    l.target.position.set(s * 0.9, 0.1, car.spec.frontZ + 18);
    car.group.add(l, l.target);
    sp.push(l);
  }
  car.spot = sp;
}
