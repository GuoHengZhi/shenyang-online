/* ============================================================
 *  沈阳 Online · 中街篇  —— 50 主程序：输入 / 相机 / 任务 / HUD / 小地图 / 音效 / 主循环
 * ============================================================ */
const $ = (id) => document.getElementById(id);

const ui = {};
const input = { f: false, b: false, l: false, r: false, sprint: false, space: false, jumpEdge: false };
let gameState = 'loading';   // loading | menu | playing | paused
const spawnPitch = -0.20, walkPitch = 0.18;
let framingScreen = true, spawnLift = 1.24;
let camYaw = screenYaw, camPitch = spawnPitch, camDist = 6.6, camDistCur = 6.6;
let lookYaw = 0, lookPitch = 0, mouseIdle = 9, dragging = false, lastMouse = { x: 0, y: 0 };
let elapsed = 0, shake = 0, wasLocked = false;
let beacon = null;
let camOverride = null;

/* ============================================================
 *  音效（WebAudio 实时合成，不依赖音频文件）
 * ============================================================ */
const audio = {
  ctx: null, master: null, ready: false,
  init() {
    if (this.ready) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
      this.engFilter = this.ctx.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.frequency.value = 400;
      this.engGain = this.ctx.createGain(); this.engGain.gain.value = 0;
      this.engOsc = this.ctx.createOscillator(); this.engOsc.type = 'sawtooth'; this.engOsc.frequency.value = 50;
      this.engOsc2 = this.ctx.createOscillator(); this.engOsc2.type = 'triangle'; this.engOsc2.frequency.value = 25;
      this.engOsc.connect(this.engFilter); this.engOsc2.connect(this.engFilter); this.engFilter.connect(this.engGain); this.engGain.connect(this.master);
      this.engOsc.start(); this.engOsc2.start();
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      // 城市环境底噪
      const amb = this.ctx.createBufferSource(); amb.buffer = buf; amb.loop = true;
      const af = this.ctx.createBiquadFilter(); af.type = 'lowpass'; af.frequency.value = 240;
      const ag = this.ctx.createGain(); ag.gain.value = 0.03;
      amb.connect(af); af.connect(ag); ag.connect(this.master); amb.start();
      this.ready = true;
    } catch (e) { console.warn('audio init failed', e); }
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  updateEngine(ratio, on) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const f = 44 + ratio * 150;
    this.engOsc.frequency.setTargetAtTime(f, t, 0.08);
    this.engOsc2.frequency.setTargetAtTime(f * 0.5, t, 0.08);
    this.engFilter.frequency.setTargetAtTime(360 + ratio * 1500, t, 0.1);
    this.engGain.gain.setTargetAtTime(on ? 0.045 + ratio * 0.075 : 0, t, 0.12);
  },
  burst(dur, freq, gain, type) {
    if (!this.ready) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); const t = this.ctx.currentTime;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.05);
  },
  tone(freq, dur, gain, type, delay, slideTo) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  horn() { this.tone(392, 0.42, 0.15, 'square'); this.tone(494, 0.42, 0.11, 'square'); },
  thud(power) { this.burst(0.28, 220, clamp(power * 0.02, 0.08, 0.6), 'lowpass'); this.tone(72, 0.2, clamp(power * 0.014, 0.04, 0.35), 'sine', 0, 40); },
  chime() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.35, 0.12, 'sine', i * 0.09)); },
  boom() { this.burst(1.3, 160, 0.85, 'lowpass'); this.tone(90, 0.9, 0.45, 'sawtooth', 0, 28); },
  door() { this.tone(180, 0.08, 0.11, 'square', 0, 90); this.burst(0.1, 900, 0.1, 'bandpass'); },
  punch() { this.burst(0.12, 1200, 0.2, 'bandpass'); this.tone(140, 0.1, 0.16, 'sine', 0, 60); },
  step() { this.burst(0.05, 700, 0.045, 'lowpass'); },
};

/* 供其它模块调用的回调 */
function playFootstep() { audio.step(); }
function playPunchHit() { audio.punch(); }
function onCarImpact(car, impact) { addShake(clamp(impact * 0.05, 0, 0.9)); audio.thud(impact); }
function onNpcKnocked(npc, power) { audio.punch(); }
function onPlayerHurt(amount) { }
function addShake(v) { shake = Math.max(shake, v); }

/* ============================================================
 *  任务系统
 * ============================================================ */
const missions = [
  { title: '中街大果', desc: '沿中街向西走，到中街冰点城门口买一根“中街大果”', x: -21, z: 4.0, r: 4.8, reward: 80, onDone() { toast('中街大果：沈阳人的童年味道，奶香浓郁！'); } },
  { title: '故宫打卡', desc: '去沈阳故宫大政殿前打卡（可从北门“后宰门”进入）', x: 202, z: 172, r: 6.8, reward: 200, onDone() { toast('大政殿：清太宗皇太极所建，八角重檐攒尖顶，盛京地标。'); } },
  { title: '少帅府', desc: '去张氏帅府，到大青楼门前看看当年“老虎厅”所在', x: -220, z: 157, r: 5.8, reward: 300, onDone() { toast('大青楼：张作霖、张学良父子办公起居之地，因青砖建造而得名。'); } },
  {
    title: '出租司机', desc: '开车到中街地铁站口接一位乘客（需要开车）', reward: 500,
    stages: [
      { x: 289, z: 10.5, r: 5.8, needCar: true, tip: '乘客已上车！把他送到大悦城门口（北中街路）' },
      { x: 211, z: -62.5, r: 6.8, needCar: true },
    ],
  },
  { title: '老边饺子', desc: '去老边饺子馆吃一顿（MINISO 旁），顺便回满血', x: 36, z: 10.5, r: 5.4, reward: 120, onDone() { player.health = player.maxHealth; toast('老边饺子：始创于1829年，汤煸馅饺子是一绝。生命值已回满！'); } },
  { title: '鸡架大王', desc: '沈阳人的灵魂宵夜：去“鸡架大王”门口报到', x: -195, z: 10.5, r: 5.4, reward: 100, onDone() { toast('没有一只鸡能活着离开沈阳……'); } },
  { title: '自由模式', free: true, desc: '中街是你的了：随便逛、随便开。试试沿沈阳路一路向西、开车穿过怀远门出城，按 T 切换时间看夜景' },
];
const missionState = { idx: 0, stage: 0, completed: 0 };

function currentTarget() {
  const m = missions[missionState.idx];
  if (!m || m.free) return null;
  if (m.stages) return m.stages[Math.min(missionState.stage, m.stages.length - 1)];
  return m;
}

function ensureBeacon() {
  if (beacon) return beacon;
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 90, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffc233, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  beam.position.y = 45; g.add(beam);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd24a, fog: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.11, 8, 40), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.22; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.055, 8, 44),
    new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.6, fog: false }));
  ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.2; g.add(ring2);
  const dia = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), new THREE.MeshBasicMaterial({ color: 0xffe27a, fog: false }));
  dia.position.y = 4.4; g.add(dia);
  g.visible = false;
  scene.add(g);
  beacon = { group: g, ring, ring2, dia, beam };
  return beacon;
}

function updateMissions(dt) {
  const b = ensureBeacon();
  const m = missions[missionState.idx];
  const tg = currentTarget();
  if (!tg) { b.group.visible = false; return; }
  b.group.visible = true;
  b.group.position.set(tg.x, 0.05, tg.z);
  const tt = elapsed;
  b.ring.rotation.z = tt * 0.9;
  b.ring2.rotation.z = -tt * 0.5;
  b.dia.position.y = 4.4 + Math.sin(tt * 2.2) * 0.4;
  b.dia.rotation.y = tt * 1.8;
  const s = 1 + Math.sin(tt * 3.4) * 0.07;
  b.ring.scale.set(s, s, s);
  const dx = player.pos.x - tg.x, dz = player.pos.z - tg.z;
  if (Math.hypot(dx, dz) < tg.r) {
    if (tg.needCar && player.state !== 'car') return;
    completeMissionStep();
  }
}

function completeMissionStep() {
  const m = missions[missionState.idx];
  if (!m || m.free) return;
  audio.chime();
  if (m.stages && missionState.stage < m.stages.length - 1) {
    const done = m.stages[missionState.stage];
    missionState.stage++;
    if (done.tip) toast(done.tip, 3200);
    return;
  }
  const reward = m.reward || 0;
  player.money += reward;
  missionState.completed++;
  if (m.onDone) m.onDone();
  toast(`任务完成：${m.title}  +¥${reward}`, 3200);
  missionState.idx++;
  missionState.stage = 0;
  if (missionState.idx < missions.length) showMissionStart();
  else setTimeout(() => toast('全部任务完成！中街是你的了，随便玩吧。', 4200), 1500);
}

function showMissionStart() {
  const m = missions[Math.min(missionState.idx, missions.length - 1)];
  if (!m) return;
  if (m.free) { toast('新任务：自由模式', 2800); setTimeout(() => toast(m.desc, 5200), 1400); }
  else toast(`新任务：${m.title}`, 2800);
}

/* ============================================================
 *  上下车 / 车辆操作
 * ============================================================ */
const CAR_TYPE_NAMES = { sedan: '轿车', suv: 'SUV', sports: '跑车', van: '面包车', taxi: '出租车' };
function carDisplayName(car) { return car.name || CAR_TYPE_NAMES[car.type] || '车辆'; }

function nearestVehicle(maxDist) {
  let best = null, bd = maxDist;
  for (const c of vehicles) {
    const d = Math.hypot(c.pos.x - player.pos.x, c.pos.z - player.pos.z) - c.spec.L * 0.32;
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

function attachSpotlightsFor(car) { attachSpotlights(car); }

function enterCar(c) {
  if (c.isAI) toast('借车成功：' + carDisplayName(c) + '（原车主：？？？）', 2400);
  else if (c.isPlayerStart) toast('轿车：系好安全带，出发！', 2400);
  else toast('已上车：' + carDisplayName(c), 1800);
  c.isAI = false; c.parked = false; c.aiStuck = 0;
  player.car = c; player.state = 'car';
  player.human.root.visible = false;
  player.vel.set(0, 0, 0); player.vy = 0; player.pos.y = 0;
  attachSpotlights(c);
  c.steer = 0;
  lookYaw = 0; lookPitch = 0; mouseIdle = 9; camDistCur = 9.0;
  camYaw = c.yaw; camPitch = 0.22;
  audio.door();
}

function exitCar(force) {
  const c = player.car;
  if (!c) return;
  c.vel.multiplyScalar(0.15); c.speed = 0; c.vLong = 0; c.brake = true; c.parked = true;
  if (c.spot) for (const l of c.spot) l.intensity = 0;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = -Math.cos(c.yaw), rz = Math.sin(c.yaw);
  const offs = [[rx * 2.0 + fx * 0.4, rz * 2.0 + fz * 0.4], [-rx * 2.0 + fx * 0.4, -rz * 2.0 + fz * 0.4], [-fx * 3.5, -fz * 3.5], [fx * 3.5, fz * 3.5]];
  let placed = false;
  for (const o of offs) {
    const px = c.pos.x + o[0], pz = c.pos.z + o[1];
    if (pointBlocked(px, pz, 0.45)) continue;
    const t = { x: px, z: pz };
    resolveCircleAABB(t, 0.42);
    if (Math.hypot(t.x - px, t.z - pz) < 0.9) { player.pos.set(t.x, 0, t.z); placed = true; break; }
  }
  if (!placed) player.pos.set(c.pos.x + fx * 3.6, 0, c.pos.z + fz * 3.6);
  player.pos.y = 0; player.vy = 0; player.knockT = 0;
  player.state = 'foot'; player.car = null;
  player.human.root.visible = true;
  player.yaw = c.yaw; camYaw = c.yaw; camPitch = walkPitch; camDistCur = 6.6; mouseIdle = 9;
  player.vel.set(rx * 1.2, 0, rz * 1.2);
  if (!force) audio.door();
}

function toggleVehicle() {
  if (gameState !== 'playing') return;
  if (player.state === 'car') { exitCar(false); return; }
  const c = nearestVehicle(3.2);
  if (!c) return;
  if (c.wrecked) { toast('这辆车已经报废了……', 1800); return; }
  enterCar(c);
}

function tryPunch() {
  if (gameState !== 'playing' || player.state !== 'foot') return;
  if (player.punchCd > 0) return;
  player.punchCd = 0.42; player.punchT = 0.36; player.punchHit = false;
}

function resetPlayerCar() {
  const c = player.car;
  if (!c) return;
  let best = null, bd = 1e9;
  for (const r of L.roadsEW) { const d = Math.abs(c.pos.z - r.z); if (d < bd) { bd = d; best = r; } }
  const x = clamp(c.pos.x, best.x0 + 8, best.x1 - 8);
  const lane = best.w * 0.26;
  c.pos.set(x, 0, best.z + (best.z < 0 ? lane : -lane));
  c.yaw = best.z < 0 ? Math.PI / 2 : -Math.PI / 2;
  c.vel.set(0, 0, 0); c.vLong = 0; c.speed = 0; c.steer = 0;
  c.health = Math.max(c.health, 40);
  camYaw = c.yaw;
  toast('车辆已复位到 ' + best.name, 1800);
}

/* ============================================================
 *  爆炸 / 特效
 * ============================================================ */
const effects = [];
function spawnExplosion(x, y, z) {
  const grp = new THREE.Group(); grp.position.set(x, y, z);
  const parts = [];
  const cols = [0xffd257, 0xff8a2a, 0xff5722, 0xfff0a8];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.MeshBasicMaterial({ color: cols[i % 4], transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const s = new THREE.Mesh(new THREE.SphereGeometry(rr(0.32, 0.7), 8, 6), m);
    s.position.set(0, 0.7, 0); grp.add(s);
    const dir = new THREE.Vector3(rr(-1, 1), rr(0.25, 1.5), rr(-1, 1)).normalize().multiplyScalar(rr(3, 9));
    parts.push({ mesh: s, vel: dir, life: rr(0.5, 1.25), maxLife: 1.25, grow: rr(1.6, 3.2), mat: m, kind: 'fire' });
  }
  for (let i = 0; i < 9; i++) {
    const m = new THREE.MeshBasicMaterial({ color: 0x1c1c1c, transparent: true, opacity: 0.5, depthWrite: false, fog: false });
    const s = new THREE.Mesh(new THREE.SphereGeometry(rr(0.55, 0.95), 7, 6), m);
    s.position.set(rr(-0.9, 0.9), rr(0.5, 1.5), rr(-0.9, 0.9)); grp.add(s);
    parts.push({ mesh: s, vel: new THREE.Vector3(rr(-1, 1), rr(2.2, 4.4), rr(-1, 1)), life: rr(1.5, 2.7), maxLife: 2.7, grow: rr(1.8, 3), mat: m, kind: 'smoke' });
  }
  const light = new THREE.PointLight(0xff9a3c, 8, 45, 2); light.position.set(0, 2.6, 0); grp.add(light);
  scene.add(grp);
  effects.push({ grp, parts, light, t: 0, dur: 2.9 });
}

function updateEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const ef = effects[i]; ef.t += dt;
    for (const p of ef.parts) {
      p.life -= dt;
      p.vel.y -= (p.kind === 'fire' ? 3.5 : -1.4) * dt;
      p.vel.multiplyScalar(Math.exp(-1.2 * dt));
      p.mesh.position.addScaledVector(p.vel, dt);
      const k = clamp(p.life / p.maxLife, 0, 1);
      p.mesh.scale.setScalar(1 + (1 - k) * p.grow);
      p.mat.opacity = (p.kind === 'fire' ? 1 : 0.5) * k;
    }
    ef.light.intensity = Math.max(0, 8 * (1 - ef.t / 0.8));
    if (ef.t > ef.dur) { scene.remove(ef.grp); effects.splice(i, 1); }
  }
}

function destroyCar(car) {
  if (car.wrecked) return;
  car.wrecked = true; car.health = 0; car.speed = 0; car.vel.set(0, 0, 0);
  car.paint.color.multiplyScalar(0.09); car.paint.roughness = 0.95; car.paint.metalness = 0.1;
  if (car.hyCloned) {
    const burnt = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.92, metalness: 0.1 });
    car.group.traverse(o => { if (o.isMesh) o.material = burnt; });
  }
  car.headMat.emissiveIntensity = 0; car.tailMat.emissiveIntensity = 0;
  if (car.spot) for (const l of car.spot) l.intensity = 0;
  spawnExplosion(car.pos.x, 0.5, car.pos.z);
  audio.boom(); addShake(1.0);
  if (player.car === car) { exitCar(true); damagePlayer(42); toast('车炸了！！', 2400); }
  else {
    const d = Math.hypot(player.pos.x - car.pos.x, player.pos.z - car.pos.z);
    if (d < 13) { damagePlayer((13 - d) * 2.5); addShake(clamp((13 - d) * 0.06, 0, 0.7)); }
  }
}

function respawnPlayer() {
  if (player.car) exitCar(true);
  player.health = player.maxHealth;
  const fee = Math.min(player.money, 50);
  player.money -= fee;
  player.pos.copy(screenSpawn); player.vel.set(0, 0, 0); player.vy = 0; player.yaw = screenYaw;
  player.speed = 0; player.onGround = true; player.air = false;
  framingScreen = true; spawnLift = 1.24; camYaw = screenYaw; camPitch = spawnPitch; camDist = camDistCur = 6.6; player.knockT = 0;
  player.human.root.position.copy(player.pos); player.human.root.rotation.set(0, player.yaw, 0);
  toast(`你在中街倒下了……在以纯大屏前醒来，医药费 ¥${fee}`, 3600);
  flashScreen();
}

function flashScreen() {
  if (!ui.fade) return;
  ui.fade.style.transition = 'none'; ui.fade.style.opacity = '1';
  requestAnimationFrame(() => { ui.fade.style.transition = 'opacity 0.9s ease'; ui.fade.style.opacity = '0'; });
}

/* ============================================================
 *  相机
 * ============================================================ */
function updateCamera(dt) {
  if (camOverride) {
    camera.position.set(camOverride[0], camOverride[1], camOverride[2]);
    camera.lookAt(camOverride[3], camOverride[4], camOverride[5]);
    return;
  }
  mouseIdle += dt;
  // 起步后平滑恢复跟随视角，手动转动镜头时立即交还控制。
  if (framingScreen && player.state === 'car') framingScreen = false;
  if (framingScreen && (player.speed > 0.1 || camPitch > spawnPitch)) {
    camPitch = damp(camPitch, walkPitch, 3, dt);
    if (camPitch > walkPitch - 0.001) framingScreen = false;
  }
  if (player.state === 'car' && player.car) {
    const car = player.car;
    if (mouseIdle > 0.9) { lookYaw = damp(lookYaw, 0, 2.2, dt); lookPitch = damp(lookPitch, 0, 2.2, dt); }
    const yaw = car.yaw + lookYaw;
    const pitch = clamp(0.21 + lookPitch, -0.05, 0.95);
    const dist = 8.6 + clamp(car.speed * 0.07, 0, 3.4) - lookPitch * 1.5;
    const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    const ahead = 1.2 + car.speed * 0.045;
    const tx = car.pos.x + fx * ahead, ty = 1.55, tz = car.pos.z + fz * ahead;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const dx = Math.sin(yaw) * cp, dy = -sp, dz = Math.cos(yaw) * cp;
    let d = dist;
    for (let t = 1.0; t <= dist; t += 0.4) {
      const px = tx - dx * t, py = ty - dy * t, pz = tz - dz * t;
      if (py < 0.5 || pointBlocked(px, pz, 0.4)) { d = Math.max(1.6, t - 0.4); break; }
    }
    camDistCur = damp(camDistCur, d, d < camDistCur ? 20 : 6, dt);
    camera.position.set(tx - dx * camDistCur, ty - dy * camDistCur, tz - dz * camDistCur);
    camera.lookAt(tx, ty + 0.4, tz);
  } else {
    if (mouseIdle > 1.8 && player.speed > 1.2 && player.knockT <= 0) camYaw = dampAngle(camYaw, player.yaw, 1.4, dt);
    if (!framingScreen || camPitch > spawnPitch) spawnLift = damp(spawnLift,0,5,dt);
    const tx = player.pos.x, ty = player.pos.y + 1.55 + spawnLift, tz = player.pos.z;
    const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    const dx = Math.sin(camYaw) * cp, dy = -sp, dz = Math.cos(camYaw) * cp;
    let d = camDist;
    for (let t = 0.6; t <= camDist; t += 0.35) {
      const px = tx - dx * t, py = ty - dy * t, pz = tz - dz * t;
      if (py < 0.32 || pointBlocked(px, pz, 0.32)) { d = Math.max(0.8, t - 0.35); break; }
    }
    camDistCur = damp(camDistCur, d, d < camDistCur ? 24 : 6, dt);
    camera.position.set(tx - dx * camDistCur, ty - dy * camDistCur, tz - dz * camDistCur);
    camera.lookAt(tx, ty + 0.22, tz);
  }
  if (shake > 0.002) {
    camera.position.x += (Math.random() - 0.5) * shake * 0.55;
    camera.position.y += (Math.random() - 0.5) * shake * 0.45;
    camera.position.z += (Math.random() - 0.5) * shake * 0.55;
    shake = damp(shake, 0, 6, dt);
  }
}

function menuCamera(dt) {
  const s = elapsed * 0.085;
  const x = -128 + (Math.sin(s) * 0.5 + 0.5) * 170;
  const z = Math.sin(elapsed * 0.11) * 6.0;
  camera.position.set(x, 8.2 + Math.sin(elapsed * 0.3) * 1.4, z);
  camera.lookAt(x + 34, 5.2, 0);
  sunTargetObj.position.set(x + 14, 0, 0);
}

/* ============================================================
 *  小地图
 * ============================================================ */
const MM = { stat: null, scale: 3, x0: -432, z0: -300, w: 790, h: 740 };
function buildStaticMap() {
  const c = makeCanvas(MM.w * MM.scale, MM.h * MM.scale), x = c.getContext('2d');
  const X = wx => (wx - MM.x0) * MM.scale, Z = wz => (wz - MM.z0) * MM.scale;
  MM.X = X; MM.Z = Z;
  x.fillStyle = '#0c1218'; x.fillRect(0, 0, c.width, c.height);
  // 街区（人行道）
  x.fillStyle = '#1b2531';
  for (const r of L.SIDEWALKS) x.fillRect(X(r[0]), Z(r[2]), (r[1] - r[0]) * MM.scale, (r[3] - r[2]) * MM.scale);
  // 道路
  x.fillStyle = '#3d4c5e';
  for (const r of L.roadsEW) x.fillRect(X(r.x0), Z(r.z - r.w / 2), (r.x1 - r.x0) * MM.scale, r.w * MM.scale);
  for (const r of L.roadsNS) for (const s of L.nsSegs) x.fillRect(X(r.x - r.w / 2), Z(s[0]), r.w * MM.scale, (s[1] - s[0]) * MM.scale);
  // 中街
  x.fillStyle = '#c89a3c'; x.fillRect(X(-300), Z(-13), 600 * MM.scale, 26 * MM.scale);
  x.strokeStyle = '#ffe08a'; x.lineWidth = 3; x.strokeRect(X(-300), Z(-13), 600 * MM.scale, 26 * MM.scale);
  // 建筑
  for (const b of mapData.buildings) {
    x.fillStyle = b.color; x.globalAlpha = b.major ? 0.95 : 0.55;
    x.fillRect(X(b.x - b.w / 2), Z(b.z - b.d / 2), b.w * MM.scale, b.d * MM.scale);
  }
  x.globalAlpha = 1;
  // 地标
  for (const lm of mapData.landmarks) {
    if (lm.type === 'rect') {
      x.fillStyle = lm.color; x.globalAlpha = 0.92;
      x.fillRect(X(lm.x - lm.w / 2), Z(lm.z - lm.d / 2), lm.w * MM.scale, lm.d * MM.scale);
      x.globalAlpha = 1;
      x.strokeStyle = '#ffe08a'; x.lineWidth = 3;
      x.strokeRect(X(lm.x - lm.w / 2), Z(lm.z - lm.d / 2), lm.w * MM.scale, lm.d * MM.scale);
    } else {
      x.fillStyle = lm.color; x.beginPath(); x.arc(X(lm.x), Z(lm.z), 7, 0, TAU); x.fill();
    }
  }
  // 文字
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = 'rgba(0,0,0,0.9)'; x.shadowBlur = 8;
  const label = (t, wx, wz, size, color) => { x.font = `900 ${size}px ${FONT_SANS}`; x.fillStyle = color; x.fillText(t, X(wx), Z(wz)); };
  label('中 街 步 行 街', -40, 0, 46, '#5a3c08');
  label('沈阳故宫', 142, 190, 56, '#fff1c8');
  label('大帅府', -216, 210, 48, '#e8f6ff');
  label('北顺城路', -40, -140, 30, '#9fb2c6');
  label('南顺城路', -40, 275, 30, '#9fb2c6');
  label('北中街路', -40, -60, 24, '#9fb2c6');
  label('沈阳路', 170, 75, 26, '#9fb2c6');
  label('正阳街', -125, 60, 24, '#9fb2c6');
  label('朝阳街', 12, 110, 24, '#9fb2c6');
  label('西顺城街', -310, 30, 24, '#9fb2c6');
  label('东顺城街', 318, 30, 24, '#9fb2c6');
  label('大悦城', 210, -98, 40, '#ffe1ea');
  label('恒隆广场', -256, -98, 36, '#ecdcff');
  x.shadowBlur = 0;
  MM.stat = c;
}

function drawMinimap() {
  const cv = ui.minimap; if (!cv || !MM.stat) return;
  const x = cv.getContext('2d');
  const W = cv.width, H = cv.height;      // 480 x 400
  const pxm = 2.0;                        // 每米 2 设备像素 → 视野 240m x 200m
  let fx, fz, heading;
  if (player.state === 'car' && player.car) { fx = player.car.pos.x; fz = player.car.pos.z; heading = player.car.yaw; }
  else { fx = player.pos.x; fz = player.pos.z; heading = player.yaw; }
  const srcW = (W / pxm) * MM.scale, srcH = (H / pxm) * MM.scale;
  let sx = MM.X(fx) - srcW / 2, sy = MM.Z(fz) - srcH / 2;
  sx = clamp(sx, 0, MM.stat.width - srcW); sy = clamp(sy, 0, MM.stat.height - srcH);
  x.clearRect(0, 0, W, H);
  x.drawImage(MM.stat, sx, sy, srcW, srcH, 0, 0, W, H);
  // 视野中心对应的世界坐标（因为图像可能被世界边界夹紧）
  const viewCx = MM.x0 + (sx + srcW / 2) / MM.scale, viewCz = MM.z0 + (sy + srcH / 2) / MM.scale;
  const m2p = (wx, wz) => [W / 2 + (wx - viewCx) * pxm, H / 2 + (wz - viewCz) * pxm];

  // 车辆
  for (const c of vehicles) {
    if (c === player.car) continue;
    const [mx, my] = m2p(c.pos.x, c.pos.z);
    if (mx < -6 || mx > W + 6 || my < -6 || my > H + 6) continue;
    x.fillStyle = c.wrecked ? '#555' : (c.isAI ? (c.taxi ? '#47e0c8' : '#ff6b6b') : '#9fb4c8');
    x.beginPath(); x.arc(mx, my, 4.2, 0, TAU); x.fill();
  }
  // NPC 小点
  x.fillStyle = 'rgba(240,240,230,0.55)';
  for (const n of npcs) {
    const [mx, my] = m2p(n.pos.x, n.pos.z);
    if (mx < 0 || mx > W || my < 0 || my > H) continue;
    x.fillRect(mx - 1.6, my - 1.6, 3.2, 3.2);
  }
  // 任务目标
  const tg = currentTarget();
  if (tg) {
    let [mx, my] = m2p(tg.x, tg.z);
    const pad = 26;
    let clamped = false;
    if (mx < pad) { mx = pad; clamped = true; } if (mx > W - pad) { mx = W - pad; clamped = true; }
    if (my < pad) { my = pad; clamped = true; } if (my > H - pad) { my = H - pad; clamped = true; }
    const pulse = 1 + Math.sin(elapsed * 6) * 0.25;
    x.save(); x.translate(mx, my);
    x.strokeStyle = '#ffd24a'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 13 * pulse, 0, TAU); x.stroke();
    x.fillStyle = '#ffb62e'; x.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 === 0 ? 12 : 5.5; const a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    x.closePath(); x.fill();
    x.restore();
  }
  // 玩家箭头
  const [px, py] = m2p(fx, fz);
  x.save(); x.translate(px, py); x.rotate(Math.PI - heading);
  x.fillStyle = '#ffffff'; x.strokeStyle = '#ff5a36'; x.lineWidth = 4;
  x.beginPath(); x.moveTo(0, -16); x.lineTo(11, 12); x.lineTo(0, 6); x.lineTo(-11, 12); x.closePath();
  x.fill(); x.stroke();
  x.restore();
  // N 指北
  x.fillStyle = 'rgba(10,14,20,0.7)'; x.beginPath(); x.arc(26, 26, 18, 0, TAU); x.fill();
  x.fillStyle = '#ffd24a'; x.font = `900 24px ${FONT_SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('N', 26, 27);
}

/* ============================================================
 *  大地图查看（M 键）：可缩放、拖动、回到玩家位置
 * ============================================================ */
let mapOpen = false, mapDragging = false, mapLastMouse = { x: 0, y: 0 };
const mv = { cx: 0, cz: 0, scale: 2.0, dpr: 1, w: 0, h: 0 };

function openMap() {
  if (gameState !== 'playing' || mapOpen) return;
  mapOpen = true;
  input.f = input.b = input.l = input.r = input.sprint = input.space = false;
  dragging = false;
  const focus = (player.state === 'car' && player.car) ? player.car.pos : player.pos;
  mv.cx = focus.x; mv.cz = focus.z; mv.scale = 2.0;
  ui.mapOverlay.classList.remove('hidden');
  resizeBigMap(); bigMapClamp(); drawBigMap();
}
function closeMap() {
  if (!mapOpen) return;
  mapOpen = false; mapDragging = false;
  ui.mapOverlay.classList.add('hidden');
  ui.bigmap.classList.remove('dragging');
}
function toggleMap() { if (mapOpen) closeMap(); else openMap(); }
function resizeBigMap() {
  const cv = ui.bigmap;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  mv.w = w; mv.h = h; mv.dpr = dpr;
}
function bigMapClamp() {
  const halfW = mv.w / 2 / mv.scale, halfH = mv.h / 2 / mv.scale;
  if (halfW * 2 >= MM.w) mv.cx = MM.x0 + MM.w / 2;
  else mv.cx = clamp(mv.cx, MM.x0 + halfW, MM.x0 + MM.w - halfW);
  if (halfH * 2 >= MM.h) mv.cz = MM.z0 + MM.h / 2;
  else mv.cz = clamp(mv.cz, MM.z0 + halfH, MM.z0 + MM.h - halfH);
}
function zoomBigMap(deltaY, px, py) {
  const old = mv.scale;
  const ns = clamp(old * (deltaY < 0 ? 1.15 : 1 / 1.15), 0.75, 8);
  if (ns === old) return;
  if (px !== undefined) {
    const wx = mv.cx + (px - mv.w / 2) / old, wz = mv.cz + (py - mv.h / 2) / old;
    mv.scale = ns;
    mv.cx = wx - (px - mv.w / 2) / ns; mv.cz = wz - (py - mv.h / 2) / ns;
  } else mv.scale = ns;
  bigMapClamp();
}
function panBigMap(dx, dy) {
  mv.cx -= dx / mv.scale; mv.cz -= dy / mv.scale;
  bigMapClamp();
}
function centerBigMapOnPlayer() {
  const focus = (player.state === 'car' && player.car) ? player.car.pos : player.pos;
  mv.cx = focus.x; mv.cz = focus.z; bigMapClamp();
}
function drawBigMap() {
  if (!mapOpen || !MM.stat) return;
  resizeBigMap(); bigMapClamp();
  const x = ui.bigmap.getContext('2d');
  const W = mv.w, H = mv.h, s = mv.scale, dpr = mv.dpr;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = '#070b10'; x.fillRect(0, 0, W, H);
  // 静态底图（和右下角小地图同一份数据）
  const wx0 = mv.cx - W / 2 / s, wz0 = mv.cz - H / 2 / s;
  const sx = MM.X(wx0), sy = MM.Z(wz0), sw = (W / s) * MM.scale, sh = (H / s) * MM.scale;
  x.imageSmoothingEnabled = true;
  x.drawImage(MM.stat, sx, sy, sw, sh, 0, 0, W, H);
  const M2 = (wx, wz) => [(wx - mv.cx) * s + W / 2, (wz - mv.cz) * s + H / 2];
  // 主要建筑名称
  if (s >= 1.15) {
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 3; x.strokeStyle = 'rgba(4,8,12,0.85)'; x.fillStyle = '#fff2cf';
    const baseFs = Math.round(clamp(11 + (s - 1.15) * 1.6, 11, 15));
    for (const b of mapData.buildings) {
      if (!b.major || !b.name) continue;
      if (b.name.indexOf('恒隆') >= 0 || b.name.indexOf('大悦城') >= 0) continue;  // 底图上已有大字标注
      const [mx, my] = M2(b.x, b.z);
      if (mx < -60 || mx > W + 60 || my < -30 || my > H + 30) continue;
      const avail = b.w * s - 8;
      if (avail < 34) continue;
      x.font = `700 ${baseFs}px ${FONT_SANS}`;
      const tw = x.measureText(b.name).width;
      let fs = baseFs;
      if (tw > avail) { fs = Math.floor(baseFs * avail / tw); if (fs < 9) continue; x.font = `700 ${fs}px ${FONT_SANS}`; }
      x.strokeText(b.name, mx, my); x.fillText(b.name, mx, my);
    }
  }
  // 车辆
  for (const c of vehicles) {
    if (c === player.car) continue;
    const [mx, my] = M2(c.pos.x, c.pos.z);
    if (mx < -10 || mx > W + 10 || my < -10 || my > H + 10) continue;
    x.fillStyle = c.wrecked ? '#555' : (c.isAI ? (c.taxi ? '#3fe0c8' : '#ff6b6b') : '#9fb4c8');
    x.beginPath(); x.arc(mx, my, 4.4, 0, TAU); x.fill();
  }
  // 任务目标
  const tg = currentTarget();
  if (tg) {
    const [mx, my] = M2(tg.x, tg.z);
    const pulse = 1 + Math.sin(performance.now() / 1000 * 5) * 0.22;
    x.save(); x.translate(mx, my);
    x.strokeStyle = '#ffd24a'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 15 * pulse, 0, TAU); x.stroke();
    x.fillStyle = '#ffb62e'; x.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 === 0 ? 13 : 6; const a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    x.closePath(); x.fill();
    x.restore();
    const m = missions[missionState.idx];
    if (m) { x.font = `700 13px ${FONT_SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeStyle = 'rgba(4,8,12,0.9)'; x.fillStyle = '#ffe9a8'; x.strokeText('目标 · ' + m.title, mx, my - 26); x.fillText('目标 · ' + m.title, mx, my - 26); }
  }
  // 玩家箭头 + 光晕
  let fx, fz, heading;
  if (player.state === 'car' && player.car) { fx = player.car.pos.x; fz = player.car.pos.z; heading = player.car.yaw; }
  else { fx = player.pos.x; fz = player.pos.z; heading = player.yaw; }
  const [px, py] = M2(fx, fz);
  const rg = x.createRadialGradient(px, py, 0, px, py, 48);
  rg.addColorStop(0, 'rgba(255,214,90,0.5)'); rg.addColorStop(1, 'rgba(255,214,90,0)');
  x.fillStyle = rg; x.beginPath(); x.arc(px, py, 48, 0, TAU); x.fill();
  x.save(); x.translate(px, py); x.rotate(Math.PI - heading);
  x.fillStyle = '#ffffff'; x.strokeStyle = '#ff5a36'; x.lineWidth = 4;
  x.beginPath(); x.moveTo(0, -20); x.lineTo(13, 14); x.lineTo(0, 7); x.lineTo(-13, 14); x.closePath();
  x.fill(); x.stroke();
  x.restore();
  // 比例尺
  const barM = 100, barPx = barM * s;
  x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(W - 40 - barPx, H - 76, barPx, 4);
  x.font = `600 12px ${FONT_SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#dfe7ef';
  x.fillText(barM + ' 米', W - 40 - barPx / 2, H - 86);
  // 边框
  x.strokeStyle = 'rgba(255,210,74,0.35)'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
}

/* ============================================================
 *  HUD
 * ============================================================ */
let hudAcc = 1;
function locationName() {
  const x = player.pos.x, z = player.pos.z;
  if (x > 34 && x < 250 && z > 92 && z < 250) return '沈阳故宫';
  if (x > -282 && x < -150 && z > 95 && z < 237) return '张氏帅府';
  if (Math.abs(z) <= 13.5 && x >= -300 && x <= 300) return '中街步行街';
  if (Math.abs(z + 60) <= 6) return '北中街路';
  if (Math.abs(z - 75) <= 7) return '沈阳路';
  if (Math.abs(z + 140) <= 10) return '北顺城路';
  if (Math.abs(z - 275) <= 10) return '南顺城路';
  return '沈阳 · 中街';
}

function computePrompt() {
  if (player.state === 'car') return '[F] 下车   [空格] 手刹漂移   [H] 鸣笛   [R] 车辆复位';
  const c = nearestVehicle(3.2);
  if (c) return c.wrecked ? '这辆车已报废' : `[F] 上车 · ${carDisplayName(c)}`;
  const tg = currentTarget();
  if (tg && tg.needCar && Math.hypot(player.pos.x - tg.x, player.pos.z - tg.z) < tg.r + 4) return '任务需要开车前来：找一辆车按 [F] 上车';
  return '';
}

function updateHUD(dt) {
  ui.hpFill.style.width = clamp(player.health, 0, 100) + '%';
  ui.hpFill.style.background = player.health > 35 ? 'linear-gradient(90deg,#3fd97a,#a6f06e)' : 'linear-gradient(90deg,#ff3d2e,#ff8a4b)';
  ui.hitflash.style.opacity = (clamp(player.hitFlash, 0, 1) * 0.45).toFixed(3);
  player.hitFlash = damp(player.hitFlash, 0, 4, dt);
  if (player.state === 'car' && player.car) {
    ui.speedo.classList.remove('hidden');
    ui.speed.textContent = Math.round(Math.abs(player.car.vLong) * 3.6);
    ui.gear.textContent = player.car.vLong < -0.5 ? 'R' : (Math.abs(player.car.vLong) < 0.4 ? 'N' : 'D');
  } else ui.speedo.classList.add('hidden');

  hudAcc += dt;
  if (hudAcc > 0.14) {
    hudAcc = 0;
    const hours = envState.time * 24; const hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60);
    ui.clock.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    ui.daynight.textContent = envState.night > 0.5 ? '夜' : (envState.dusk > 0.5 ? '暮' : '昼');
    ui.money.textContent = '¥ ' + player.money;
    ui.loc.textContent = locationName();
    const ptxt = computePrompt();
    ui.prompt.textContent = ptxt;
    ui.prompt.style.opacity = ptxt ? '1' : '0';
    const m = missions[missionState.idx];
    const tg = currentTarget();
    if (m && !m.free && tg) {
      ui.mTitle.textContent = m.title + (m.stages ? `（${missionState.stage + 1}/${m.stages.length}）` : '');
      const need = tg.needCar && player.state !== 'car';
      ui.mDesc.textContent = m.desc + (need ? '  · 需要开车前来' : '');
      const d = Math.hypot(player.pos.x - tg.x, player.pos.z - tg.z);
      ui.mDist.textContent = `目标距离 ${Math.round(d)} m`;
    } else if (m) {
      ui.mTitle.textContent = m.title;
      ui.mDesc.textContent = m.desc || '';
      ui.mDist.textContent = `已完成任务 ${missionState.completed} 个`;
    }
  }
  drawMinimap();
}

function toast(msg, dur) {
  if (!ui.toasts) return;
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  ui.toasts.appendChild(el);
  while (ui.toasts.children.length > 4) ui.toasts.removeChild(ui.toasts.firstChild);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, dur || 2600);
}

/* ============================================================
 *  输入
 * ============================================================ */
function setupInput() {
  const canvas = ui.game;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    if (gameState !== 'playing') return;
    if (e.code === 'KeyM') { toggleMap(); return; }
    if (mapOpen) return;
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': input.f = true; break;
      case 'KeyS': case 'ArrowDown': input.b = true; break;
      case 'KeyA': case 'ArrowLeft': input.l = true; break;
      case 'KeyD': case 'ArrowRight': input.r = true; break;
      case 'ShiftLeft': case 'ShiftRight': input.sprint = true; break;
      case 'Space':
        input.space = true;
        if (player.state === 'foot') input.jumpEdge = true;
        break;
      case 'KeyF': toggleVehicle(); break;
      case 'KeyH': if (player.state === 'car') audio.horn(); break;
      case 'KeyE': tryPunch(); break;
      case 'KeyT': envState.time = (envState.time + 0.045) % 1; toast('时间已推进', 1200); break;
      case 'KeyR': resetPlayerCar(); break;
      case 'BracketLeft': mouseSens = clamp(mouseSens - 0.1, 0.3, 2.0); toast('鼠标灵敏度：' + Math.round(mouseSens * 100) + '%', 1400); break;
      case 'BracketRight': mouseSens = clamp(mouseSens + 0.1, 0.3, 2.0); toast('鼠标灵敏度：' + Math.round(mouseSens * 100) + '%', 1400); break;
    }
  });
  window.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': input.f = false; break;
      case 'KeyS': case 'ArrowDown': input.b = false; break;
      case 'KeyA': case 'ArrowLeft': input.l = false; break;
      case 'KeyD': case 'ArrowRight': input.r = false; break;
      case 'ShiftLeft': case 'ShiftRight': input.sprint = false; break;
      case 'Space': input.space = false; break;
    }
  });
  window.addEventListener('blur', () => { input.f = input.b = input.l = input.r = input.sprint = input.space = false; });

  canvas.addEventListener('mousedown', (e) => {
    if (gameState !== 'playing') return;
    if (document.pointerLockElement !== canvas) {
      if (e.button === 0) {
        // 尝试锁定鼠标；若浏览器不支持，则进入拖拽视角模式
        try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (err) { }
        dragging = true; lastMouse = { x: e.clientX, y: e.clientY };
      }
    }
  });
  window.addEventListener('mouseup', () => { dragging = false; });
  document.addEventListener('mousemove', (e) => {
    if (mapOpen) {
      let dx = 0, dy = 0;
      if (document.pointerLockElement === canvas) { dx = e.movementX || 0; dy = e.movementY || 0; }
      else if (mapDragging) { dx = e.clientX - mapLastMouse.x; dy = e.clientY - mapLastMouse.y; mapLastMouse = { x: e.clientX, y: e.clientY }; }
      if (dx || dy) panBigMap(dx, dy);
      return;
    }
    if (gameState !== 'playing') return;
    let dx = 0, dy = 0;
    if (document.pointerLockElement === canvas) { dx = e.movementX || 0; dy = e.movementY || 0; }
    else if (dragging) { dx = e.clientX - lastMouse.x; dy = e.clientY - lastMouse.y; lastMouse = { x: e.clientX, y: e.clientY }; }
    else return;
    if (!dx && !dy) return;
    applyLook(dx, dy);
  });
  canvas.addEventListener('wheel', (e) => {
    if (gameState !== 'playing') return;
    if (mapOpen) { zoomBigMap(e.deltaY, mv.w / 2, mv.h / 2); e.preventDefault(); return; }
    if (player.state !== 'car') camDist = clamp(camDist - e.deltaY * 0.0032, 2.8, 14);
    e.preventDefault();
  }, { passive: false });

  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      wasLocked = true;
      if (gameState === 'paused') resumeGame();
    } else if (gameState === 'playing' && wasLocked) {
      if (mapOpen) { closeMap(); return; }
      pauseGame();
    }
  });

  // 大地图交互：拖动平移 / 滚轮缩放 / 双击回到玩家
  ui.bigmap.addEventListener('mousedown', (e) => { if (!mapOpen) return; mapDragging = true; mapLastMouse = { x: e.clientX, y: e.clientY }; ui.bigmap.classList.add('dragging'); e.preventDefault(); });
  window.addEventListener('mouseup', () => { mapDragging = false; if (ui.bigmap) ui.bigmap.classList.remove('dragging'); });
  ui.bigmap.addEventListener('wheel', (e) => { if (!mapOpen) return; zoomBigMap(e.deltaY, e.clientX, e.clientY); e.preventDefault(); }, { passive: false });
  ui.bigmap.addEventListener('dblclick', () => { if (mapOpen) centerBigMapOnPlayer(); });
  $('map-close').addEventListener('click', () => closeMap());
  // 点击右下角小地图也可以打开大地图
  ui.minimap.addEventListener('click', () => { if (gameState === 'playing' && !mapOpen) openMap(); });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

let mouseSens = 1;   // 鼠标灵敏度倍率，可用 [ / ] 键调整
function applyLook(dx, dy) {
  // 鼠标灵敏度（弧度 / 像素）：已调低，避免视角飞转
  const sens = 0.0010 * mouseSens;
  if (player.state === 'car') {
    lookYaw = clamp(lookYaw - dx * sens * 1.05, -2.8, 2.8);
    lookPitch = clamp(lookPitch + dy * 0.0008, -0.25, 0.7);
  } else {
    camYaw -= dx * sens;
    camPitch = clamp(camPitch + dy * 0.00078, -0.22, 1.15);
  }
  framingScreen = false;
  mouseIdle = 0;
}

/* ============================================================
 *  开始 / 暂停界面
 * ============================================================ */
const CONTROLS_HTML = `
  <div class="ctrl-grid">
    <div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>移动 / 驾驶</span></div>
    <div><kbd>鼠标</kbd><span>转动视角（点击画面锁定鼠标）</span></div>
    <div><kbd>Shift</kbd><span>奔跑</span></div>
    <div><kbd>空格</kbd><span>跳跃 / 手刹漂移</span></div>
    <div><kbd>F</kbd><span>上车 / 下车（可抢车）</span></div>
    <div><kbd>E</kbd><span>挥拳</span></div>
    <div><kbd>H</kbd><span>鸣笛</span></div>
    <div><kbd>R</kbd><span>车辆复位</span></div>
    <div><kbd>T</kbd><span>推进时间（看夜景）</span></div>
    <div><kbd>滚轮</kbd><span>拉近 / 拉远镜头</span></div>
    <div><kbd>[</kbd><kbd>]</kbd><span>降低 / 提高鼠标灵敏度</span></div>
    <div><kbd>M</kbd><span>查看大地图（可缩放 / 拖动）</span></div>
  </div>`;

function showStartOverlay() {
  ui.overlay.classList.remove('hidden');
  ui.overlay.innerHTML = `
    <div class="panel start-panel">
      <div class="logo-cn">沈阳</div>
      <div class="logo-en">ONLINE</div>
      <div class="tag">中街篇 · 开放世界沙盒</div>
      <p class="intro">从西顺城街到东顺城街，逛中街、开轿车兜风、抢出租车、打卡沈阳故宫与大帅府。<br>这里没有规则——只有 3.6 平方公里的盛京烟火气。</p>
      ${CONTROLS_HTML}
      <button id="btn-start" class="btn">进入中街</button>
      <div class="foot">点击后鼠标将被锁定用于控制视角 · 按 ESC 可暂停</div>
    </div>`;
  $('btn-start').addEventListener('click', startGame);
}

function startGame() {
  audio.init(); audio.resume();
  gameState = 'playing';
  if (screen3D) {
    screen3D.video.play().catch(() => {});
  }
  ui.overlay.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  showMissionStart();
  setTimeout(() => toast('欢迎来到沈阳中街！按 F 可以上任何一辆车', 3600), 600);
  try { const p = ui.game.requestPointerLock && ui.game.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
}

function pauseGame() {
  if (gameState !== 'playing') return;
  gameState = 'paused';
  if (screen3D) screen3D.video.pause();
  input.f = input.b = input.l = input.r = input.sprint = input.space = false;
  dragging = false;
  ui.overlay.classList.remove('hidden');
  ui.overlay.innerHTML = `
    <div class="panel pause-panel">
      <div class="logo-cn small">已暂停</div>
      <div class="tag">沈阳 · 中街</div>
      ${CONTROLS_HTML}
      <button id="btn-resume" class="btn">继续游戏</button>
      <div class="foot">按 ESC 或点击按钮继续</div>
    </div>`;
  $('btn-resume').addEventListener('click', () => { resumeGame(); try { ui.game.requestPointerLock && ui.game.requestPointerLock(); } catch (e) { } });
}

function resumeGame() {
  if (gameState !== 'paused') return;
  gameState = 'playing';
  if (screen3D) screen3D.video.play().catch(() => {});
  ui.overlay.classList.add('hidden');
  ui.overlay.innerHTML = '';
}

/* ============================================================
 *  主循环
 * ============================================================ */
function simulate(dt) {
  updateEnvironment(dt);
  // 玩家
  if (player.state === 'car' && player.car) {
    const car = player.car;
    const ctrl = {
      throttle: (input.f ? 1 : 0) - (input.b ? 1 : 0),
      steer: (input.r ? 1 : 0) - (input.l ? 1 : 0),
      handbrake: input.space,
    };
    updatePlayerCar(car, ctrl, dt);
    // 人在车上时，让 player.pos 跟随车辆（任务判定 / 位置显示 / 小地图共用）
    player.pos.x = car.pos.x; player.pos.z = car.pos.z;
    if (car.health <= 0) destroyCar(car);
    audio.updateEngine(clamp(Math.abs(car.vLong) / car.spec.top, 0, 1), true);
  } else {
    updatePlayerOnFoot(dt, input, camYaw);
    audio.updateEngine(0, false);
    if (player.onGround && player.speed > 1.2) {
      player.stepAcc = (player.stepAcc || 0) + player.speed * dt;
      if (player.stepAcc > 1.55) { player.stepAcc = 0; audio.step(); }
    }
  }
  // 其它车辆
  for (const c of vehicles) {
    if (c === player.car) continue;
    if (c.isAI) updateAI(c, dt);
    else if (!c.parked && !c.wrecked && c.speed > 0.05) {
      c.vel.multiplyScalar(Math.exp(-2.4 * dt));
      c.speed = c.vel.length();
      c.pos.x += c.vel.x * dt; c.pos.z += c.vel.y * dt;
      collideVehicleWithWorld(c);
      if (c.speed < 0.25) { c.speed = 0; c.vel.set(0, 0, 0); }
    }
  }
  handleVehiclePedestrians();
  handleCarsHitPlayer(dt);
  for (const n of npcs) updateNPC(n, dt);
  for (const c of vehicles) {
    updateVehicleLights(c, envState.night);
    if (c === player.car && c.spot) { for (const l of c.spot) l.intensity = envState.night * 1.5; }
    else if (c.spot) { for (const l of c.spot) l.intensity = 0; }
    syncCarMesh(c);
  }
  updateEffects(dt);
  updateMissions(dt);
  updateCamera(dt);
  const focus = player.state === 'car' && player.car ? player.car.pos : player.pos;
  updateEnvFocus(focus, dt);
  // 生命恢复 / 倒下
  const nowS = performance.now() / 1000;
  if (nowS - player.lastHurt > 6 && player.health > 0) player.health = Math.min(player.maxHealth, player.health + 7 * dt);
  if (player.health <= 0) {
    player.deadT = (player.deadT || 0) + dt;
    if (player.deadT > 1.1) { player.deadT = 0; respawnPlayer(); }
  } else player.deadT = 0;
  updateHUD(dt);
}

function renderStreet(dt) {
  updateSnowfall(dt);
  updateFireworks(dt);
  render3DScreen();
  renderer.render(scene, camera);
}

let lastT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const t = now / 1000;
  let dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
  if (dt <= 0) dt = 0.016;
  const weatherDt = lastT ? clamp(t - lastT, 0, 0.25) : dt;
  lastT = t;
  elapsed += dt;
  if (gameState === 'menu' || gameState === 'loading') {
    updateEnvironment(dt);
    menuCamera(dt);
    renderStreet(weatherDt);
    return;
  }
  if (gameState === 'paused') { renderer.render(scene, camera); return; }
  if (mapOpen) { drawBigMap(); return; }   // 看地图时暂停世界，只画地图
  simulate(dt);
  renderStreet(weatherDt);
}

/* ============================================================
 *  启动
 * ============================================================ */
async function boot() {
  ui.game = $('game'); ui.hud = $('hud'); ui.overlay = $('overlay');
  ui.clock = $('clock'); ui.daynight = $('daynight'); ui.money = $('money'); ui.loc = $('loc');
  ui.prompt = $('prompt'); ui.toasts = $('toasts'); ui.hitflash = $('hitflash');
  ui.hpFill = $('hp-fill'); ui.speedo = $('speedo'); ui.speed = $('speed'); ui.gear = $('gear');
  ui.minimap = $('minimap'); ui.fade = $('fade');
  ui.bigmap = $('bigmap'); ui.mapOverlay = $('map-overlay');
  ui.mTitle = $('m-title'); ui.mDesc = $('m-desc'); ui.mDist = $('m-dist');

  await buildSteps([
    ['街道路面', () => { initEngine(ui.game); initSharedMaterials(); buildGround(); buildSnowfall(); updateFireworks=buildFireworks(); buildRoads(); }],
    ['以纯大屏与圣诞树', build3DScreen],
    ['中街核心商铺', () => buildShops('center')],
    ['路灯与牌坊', () => { buildFurniture(); buildStreetArches(); buildLanterns(); }],
    ['人物与车辆', () => { initPlayer(); spawnNPCs(); spawnTraffic(); spawnParkedCars(); }],
    ['地图与首帧', () => {
      buildStaticMap(); ensureBeacon(); collectEnvMats(); setupInput();
      updateEnvironment(0); menuCamera(0); renderStreet(0);
    }]
  ]);

  updateEnvironment(0.001);
  // 调试 / 自动化测试钩子（也方便玩家在控制台里玩）
  window.__SY = {
    POLY_MODELS, PHOTO_IMG, HY3D, getHDRI: () => HDRI_TEX,
    player, vehicles, npcs, envState, missions, missionState, renderer, scene, camera, input, L, COLLIDERS, CIRCLES,
    toggleVehicle, enterCar, exitCar, knockNPC, damagePlayer, spawnExplosion, destroyCar, resetPlayerCar, tryPunch,
    openMap, closeMap, toggleMap, drawBigMap, zoomBigMap, panBigMap, centerBigMapOnPlayer, mv, isMapOpen: () => mapOpen,
    setTime(t) { envState.time = t; },
    render3DScreen, getScreen3D: () => screen3D,
    getSens() { return mouseSens; },
    setSens(v) { mouseSens = clamp(v, 0.3, 2.0); },
    setCamOverride(x, y, z, tx, ty, tz) { camOverride = [x, y, z, tx, ty, tz]; },
    clearCamOverride() { camOverride = null; },
    step(dt, n) { for (let i = 0; i < (n || 1); i++) simulate(dt || 0.016); },
    setCam(y, p, d) { framingScreen = false; camYaw = y; if (p !== undefined) camPitch = p; if (d !== undefined) { camDist = d; camDistCur = d; } mouseIdle = -999; },
    getCam() { return { camYaw, camPitch, camDist, camDistCur, lookYaw, lookPitch }; },
    getState() { return { gameState, px: player.pos.x, py: player.pos.y, pz: player.pos.z, state: player.state, health: player.health, money: player.money, mission: missionState.idx, stage: missionState.stage, time: envState.time, day: envState.day }; },
  };
  gameState = 'menu';
  showStartOverlay();
  ui.overlay.classList.remove('loading');
  requestAnimationFrame(loop);
}

window.addEventListener('DOMContentLoaded', async () => {
  try {
    await loadCenter();
    await boot();
  } catch (error) {
    console.error(error);
    showLoadError(error);
    return;
  }
  await nextPaint();
  loadDistricts().catch(error => {
    console.error(error);
    backgroundStatus('部分街区加载失败，请刷新重试');
  });
});
