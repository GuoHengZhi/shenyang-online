/* ============================================================
 *  沈阳 Online · 中街篇  —— 40 人物：建模 / 步行动画 / 玩家 / NPC 行人
 * ============================================================ */

const _matCache = {};
function cmat(hex, rough, metal) {
  const k = hex + '_' + (rough === undefined ? 0.8 : rough) + '_' + (metal || 0);
  if (!_matCache[k]) _matCache[k] = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0 });
  return _matCache[k];
}

/* ---------- 人物建模：由多个关节组成，可以摆姿势 / 走路动画 ---------- */
function createHuman(o) {
  o = o || {};
  const scale = o.scale || 1;
  const skin = cmat(o.skin || '#e0b28c', 0.78);
  const hair = cmat(o.hair || '#1c1613', 0.92);
  const topM = cmat(o.top || '#2a3442', 0.85);
  const bottomM = cmat(o.bottom || '#23262d', 0.9);
  const shoeM = cmat(o.shoes || '#e6e3dc', 0.62);
  const dark = cmat('#15171a', 0.6);
  const whiteM = cmat('#e3e9f3', 0.8);
  const shoulderM = o.tracksuit ? whiteM : topM;
  const foreM = o.tracksuit ? whiteM : topM;

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.98; body.add(hips);

  function makeLeg(side) {
    const leg = new THREE.Group(); leg.position.set(side * 0.098, 0, 0); hips.add(leg);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.32, 4, 10), bottomM); thigh.position.y = -0.235; thigh.scale.set(1, 1, 1.06); leg.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.45; leg.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.32, 4, 10), bottomM); shin.position.y = -0.2; knee.add(shin);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), shoeM); foot.scale.set(1.05, 0.58, 2.05); foot.position.set(0, -0.474, 0.055); knee.add(foot);
    return { leg, knee };
  }
  const L = makeLeg(-1), R = makeLeg(1);

  const torso = new THREE.Group(); torso.position.y = 0.98; body.add(torso);
  // 躯干：圆台 + 肩部球体（不再是方块）
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.168, 0.52, 16), topM); chest.scale.set(1, 1, 0.62); chest.position.y = 0.3; torso.add(chest);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.225, 16, 10), shoulderM); shoulders.scale.set(1.05, 0.44, 0.6); shoulders.position.y = 0.515; torso.add(shoulders);
  // 拉链 / 内搭
  const zipM = cmat(o.tracksuit ? '#eef2f8' : o.inner || '#e8ded0', 0.8);
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.4, 0.012), zipM); zip.position.set(0, 0.3, 0.122); torso.add(zip);
  if (o.tracksuit) {
    // 校服：胸前浅色拼块 + 深色拉链线
    const panel = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), whiteM); panel.scale.set(0.95, 1.15, 0.34); panel.position.set(0, 0.4, 0.085); torso.add(panel);
    const zip2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.44, 0.014), cmat('#1c2c52', 0.7)); zip2.position.set(0, 0.3, 0.142); torso.add(zip2);
  }
  if (o.hoodie) {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 8), topM); hood.scale.set(1.15, 0.62, 0.7); hood.position.set(0, 0.565, -0.1); torso.add(hood);
  }
  if (o.backpack) {
    const bpM = cmat(o.backpack, 0.85);
    const bp = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.16, 4, 12), bpM); bp.scale.set(1.02, 1.0, 0.58); bp.position.set(0, 0.31, -0.185); torso.add(bp);
    const pocket = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), cmat(shadeHex(o.backpack, 0.82), 0.85)); pocket.scale.set(1.1, 0.9, 0.5); pocket.position.set(0, 0.24, -0.27); torso.add(pocket);
    for (const s of [-1, 1]) { const strap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.02), bpM); strap.position.set(s * 0.125, 0.42, 0.115); strap.rotation.z = s * 0.12; torso.add(strap); }
  }

  function makeArm(side) {
    const arm = new THREE.Group(); arm.position.set(side * 0.268, 0.5, 0); torso.add(arm);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 10), topM); upper.position.y = -0.15; arm.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.3; arm.add(elbow);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.2, 4, 10), foreM); fore.position.y = -0.145; elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), skin); hand.scale.set(0.8, 1.15, 0.95); hand.position.y = -0.315; elbow.add(hand);
    return { arm, elbow };
  }
  const AL = makeArm(-1), AR = makeArm(1);
  AL.arm.rotation.z = -0.08; AR.arm.rotation.z = 0.08;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.1, 10), skin); neck.position.y = 0.585; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.61; torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), skin); skull.scale.set(0.92, 1.15, 1.0); skull.position.y = 0.105; head.add(skull);
  // 五官
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 8, 6), dark); eye.scale.set(1, 0.8, 0.5); eye.position.set(s * 0.041, 0.112, 0.102); eye.userData.noShadow = true; head.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.01, 0.012), hair); brow.position.set(s * 0.042, 0.148, 0.104); brow.userData.noShadow = true; head.add(brow);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), skin); ear.scale.set(0.45, 1, 0.8); ear.position.set(s * 0.106, 0.1, 0.005); ear.userData.noShadow = true; head.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), cmat(o.skin ? shadeHex(o.skin, 0.9) : '#cfa07c', 0.8)); nose.scale.set(0.8, 1.1, 1.0); nose.position.set(0, 0.08, 0.112); nose.userData.noShadow = true; head.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.011, 0.01), cmat('#8c4a40', 0.8)); mouth.position.set(0, 0.036, 0.104); mouth.userData.noShadow = true; head.add(mouth);
  // 头发（发盖 + 后脑）
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.121, 18, 12, 0, TAU, 0, Math.PI * 0.52), hair); hairCap.scale.set(0.95, 1.16, 1.04); hairCap.position.set(0, 0.112, -0.004); hairCap.rotation.x = -0.2; head.add(hairCap);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), hair); hairBack.scale.set(0.96, 0.86, 0.62); hairBack.position.set(0, 0.085, -0.05); head.add(hairBack);
  if (o.female) {
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.14, 4, 12), hair); tail.scale.set(1.05, 1, 0.55); tail.position.set(0, -0.03, -0.075); head.add(tail);
  }
  if (o.glasses) {
    for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.006, 6, 14), dark); ring.position.set(s * 0.043, 0.112, 0.113); ring.userData.noShadow = true; head.add(ring); }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.007, 0.008), dark); bridge.position.set(0, 0.114, 0.115); bridge.userData.noShadow = true; head.add(bridge);
  }
  if (o.cap) {
    const capM = cmat(o.cap, 0.82);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 10, 0, TAU, 0, Math.PI * 0.5), capM); dome.scale.set(0.98, 0.88, 1.03); dome.position.set(0, 0.175, 0); head.add(dome);
    const brim = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 6), capM); brim.scale.set(1.0, 0.1, 1.35); brim.position.set(0, 0.178, 0.13); head.add(brim);
  }

  root.traverse(n => { if (n.isMesh && !n.userData.noShadow) { n.castShadow = true; } });
  root.scale.setScalar(scale);

  return {
    root, body, torso, head,
    legL: L.leg, legR: R.leg, kneeL: L.knee, kneeR: R.knee,
    armL: AL.arm, armR: AR.arm, elbowL: AL.elbow, elbowR: AR.elbow,
    phase: 0, scale,
  };
}

function shadeHex(hex, f) {
  const c = new THREE.Color(hex); c.multiplyScalar(f);
  return '#' + c.getHexString();
}

/* ---------- 步行动画 ---------- */
function animateHuman(h, dt, speed, opts) {
  opts = opts || {};
  const moving = speed > 0.15;
  h.phase += dt * (moving ? (2.2 + speed * 1.75) : 1.5);
  const s = Math.sin(h.phase);
  const amp = clamp(speed / 3.2, 0, 1.5);
  let lL, lR, kL, kR, aL, aR, eL, eR, lean, bob;
  if (opts.air) {
    lL = -0.6; lR = 0.32; kL = 0.95; kR = 0.5; aL = -0.7; aR = -0.45; eL = -0.8; eR = -0.8; lean = 0.14; bob = 0;
  } else if (moving) {
    lL = s * 0.72 * amp; lR = -s * 0.72 * amp;
    kL = Math.max(0, Math.sin(h.phase + 1.15)) * 1.12 * amp;
    kR = Math.max(0, Math.sin(h.phase + 1.15 + Math.PI)) * 1.12 * amp;
    aL = -s * 0.58 * amp; aR = s * 0.58 * amp;
    eL = -0.22 - 0.62 * amp; eR = -0.22 - 0.62 * amp;
    lean = 0.05 + 0.1 * Math.max(0, amp - 0.65);
    bob = Math.abs(Math.sin(h.phase)) * 0.05 * amp;
  } else {
    lL = 0; lR = 0; kL = 0.02; kR = 0.02;
    aL = Math.sin(h.phase * 0.9) * 0.035; aR = -Math.sin(h.phase * 0.9) * 0.035;
    eL = -0.16; eR = -0.16; lean = 0.015 + Math.sin(h.phase * 0.8) * 0.01; bob = Math.sin(h.phase * 1.5) * 0.008;
  }
  if (opts.punch) {
    const p = Math.sin(clamp(opts.punch, 0, 1) * Math.PI);
    aR = lerp(aR, -1.58, p); eR = lerp(eR, -0.06, p); lean = lerp(lean, 0.22, p);
    h.torso.rotation.y = lerp(s * 0.07 * amp, -0.35, p);
  } else {
    h.torso.rotation.y = moving ? s * 0.075 * amp : 0;
  }
  if (opts.jab) {
    const p = Math.sin(clamp(opts.jab, 0, 1) * Math.PI);
    aR = lerp(aR, -1.35, p); eR = lerp(eR, -0.5 + p * 0.45, p);
  }
  h.legL.rotation.x = lL; h.legR.rotation.x = lR;
  h.kneeL.rotation.x = kL; h.kneeR.rotation.x = kR;
  h.armL.rotation.x = aL; h.armR.rotation.x = aR;
  h.elbowL.rotation.x = eL; h.elbowR.rotation.x = eR;
  h.torso.rotation.x = lean;
  h.body.position.y = bob;
  h.head.rotation.y = moving ? 0 : Math.sin(h.phase * 0.4) * 0.2;
}

/* ============================================================
 *  玩家
 * ============================================================ */
// 朝阳街东侧步行区，面向以纯弧形屏。
const screenSpawn = new THREE.Vector3(23, 0, 1);
const screenYaw = Math.atan2(yishionCorner.x - screenSpawn.x, yishionCorner.z - screenSpawn.z);
const player = {
  pos: screenSpawn.clone(),
  yaw: screenYaw,
  vel: new THREE.Vector3(),
  vy: 0, onGround: true,
  human: null,
  state: 'foot',   // 'foot' | 'car'
  car: null,
  health: 100, maxHealth: 100, money: 200,
  speed: 0, punchT: 0, punchCd: 0, punchHit: false,
  knockT: 0, air: false, lastHurt: -100, hitFlash: 0,
};

function initPlayer() {
  player.human = createHuman({
    top: '#2c4c8e', tracksuit: true, bottom: '#262d3d', shoes: '#e9e7e2', skin: '#e3b48e', hair: '#15110e',
    backpack: '#6b4a3c', scale: 1.0,
  });
  scene.add(player.human.root);
  player.human.root.position.copy(player.pos);
  player.human.root.rotation.y = player.yaw;
}

function damagePlayer(amount) {
  if (player.state === 'car' && player.car && !player.car.wrecked) {
    // 在车里受伤减半
    amount *= 0.5;
  }
  player.health = Math.max(0, player.health - amount);
  player.lastHurt = performance.now() / 1000;
  player.hitFlash = 1;
  if (typeof onPlayerHurt === 'function') onPlayerHurt(amount);
}

/* 玩家步行更新：需要相机朝向 camYaw 与输入 */
function updatePlayerOnFoot(dt, input, camYaw) {
  const h = player.human;
  const fwdX = Math.sin(camYaw), fwdZ = Math.cos(camYaw);
  const rightX = -Math.cos(camYaw), rightZ = Math.sin(camYaw);
  let ix = 0, iz = 0;
  if (player.knockT <= 0) {
    iz = (input.f ? 1 : 0) - (input.b ? 1 : 0);
    ix = (input.r ? 1 : 0) - (input.l ? 1 : 0);
  }
  const len = Math.hypot(ix, iz);
  const sprint = input.sprint && len > 0;
  const maxSpd = sprint ? 6.6 : 4.0;
  if (len > 0) {
    ix /= len; iz /= len;
    const tx = (fwdX * iz + rightX * ix) * maxSpd;
    const tz = (fwdZ * iz + rightZ * ix) * maxSpd;
    const ctrl = player.knockT > 0 ? 0 : (player.air ? 0.45 : 1);
    player.vel.x = damp(player.vel.x, tx, 16 * ctrl, dt);
    player.vel.z = damp(player.vel.z, tz, 16 * ctrl, dt);
    player.yaw = dampAngle(player.yaw, Math.atan2(player.vel.x, player.vel.z), 12, dt);
  } else {
    const dec = player.knockT > 0 ? 4.5 : 18;
    player.vel.x = damp(player.vel.x, 0, dec, dt);
    player.vel.z = damp(player.vel.z, 0, dec, dt);
  }
  // 跳跃
  if (input.jump && player.onGround && player.knockT <= 0) {
    player.vy = 5.6; player.onGround = false;
    if (typeof playFootstep === 'function') playFootstep(1.4);
  }
  if (input.jumpEdge) input.jumpEdge = false;

  player.pos.x += player.vel.x * dt;
  player.pos.z += player.vel.z * dt;
  resolveCircleAABB(player.pos, 0.42);

  // 与车辆碰撞（不能穿过车）
  for (const c of vehicles) {
    const dx = player.pos.x - c.pos.x, dz = player.pos.z - c.pos.z;
    const minD = 1.55;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD * minD && d2 > 1e-6) {
      const d = Math.sqrt(d2), push = minD - d;
      player.pos.x += dx / d * push; player.pos.z += dz / d * push;
    }
  }

  // 竖直
  player.vy -= 16 * dt;
  player.pos.y += player.vy * dt;
  if (player.pos.y <= 0) { player.pos.y = 0; player.vy = 0; player.onGround = true; }
  player.air = !player.onGround;
  player.speed = Math.hypot(player.vel.x, player.vel.z);
  if (player.knockT > 0) player.knockT -= dt;

  // 出拳
  if (player.punchT > 0) {
    player.punchT -= dt;
    // 命中判定：一次
    if (!player.punchHit && player.punchT < 0.26) {
      player.punchHit = true;
      const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
      for (const n of npcs) {
        if (n.state !== 'walk' && n.state !== 'idle') continue;
        const dx = n.pos.x - player.pos.x, dz = n.pos.z - player.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.7 && (dx * fx + dz * fz) / (d || 1) > 0.45) {
          knockNPC(n, dx / (d || 1), dz / (d || 1), 6.2);
          if (typeof playPunchHit === 'function') playPunchHit();
        }
      }
    }
  }
  if (player.punchCd > 0) player.punchCd -= dt;

  // 同步模型
  h.root.position.copy(player.pos);
  h.root.rotation.y = player.yaw;
  animateHuman(h, dt, player.speed, {
    air: player.air,
    punch: player.punchT > 0 ? clamp(1 - player.punchT / 0.36, 0, 1) : 0,
  });
}

/* ============================================================
 *  NPC 行人
 * ============================================================ */
const npcs = [];
const NPC_NAMES = ['小明', '大壮', '二丫', '老王', '翠花', '铁柱', '晓峰', '丽丽', '强子', '桂芬', '东子', '雨婷', '大勇', '秀兰', '胖虎', '佳琪', '老李', '鹏鹏', '婷婷', '三炮', '小沈阳', '大果', '老雪'];
const NPC_PALETTES = [
  { top: '#2c4c8e', tracksuit: true, bottom: '#262d3d', shoes: '#e9e7e2', hair: '#15110e', skin: '#e3b48e', backpack: '#5d6b7d' },
  { top: '#22242a', bottom: '#2a2d33', shoes: '#d9d6cf', hair: '#17120f', skin: '#e4b690', hoodie: true },
  { top: '#6e2a24', bottom: '#25282e', shoes: '#1a1b1e', hair: '#1c1613', skin: '#e0b08a', inner: '#e6dcc8' },
  { top: '#9b8b6e', bottom: '#3a4a63', shoes: '#5a4030', hair: '#2a1d14', skin: '#e8bd9a', female: true },
  { top: '#3c5a4a', bottom: '#2c2f36', shoes: '#c9c6bf', hair: '#141414', skin: '#dfb08c' },
  { top: '#3e5c86', bottom: '#23262d', shoes: '#e6e3dc', hair: '#1c1613', skin: '#e5b892', backpack: '#7a4a35' },
  { top: '#b58a3a', bottom: '#2b2d33', shoes: '#1a1b1e', hair: '#201812', skin: '#e2b48e', cap: '#22242a' },
  { top: '#b07c8e', bottom: '#d9d2c4', shoes: '#e6e3dc', hair: '#3a2418', skin: '#f0c8a8', female: true },
  { top: '#55595f', bottom: '#2f3238', shoes: '#1a1b1e', hair: '#9a9a98', skin: '#dcae8c', glasses: true },
  { top: '#dcd8cf', bottom: '#3a3e48', shoes: '#8f1b1b', hair: '#1c1613', skin: '#e6b993', hoodie: true },
  { top: '#5d4468', bottom: '#23262d', shoes: '#e6e3dc', hair: '#1a1310', skin: '#e4b690', female: true },
  { top: '#8a5a30', bottom: '#2c3a52', shoes: '#c9c6bf', hair: '#17120f', skin: '#dfb08c' },
  { top: '#2c3e56', bottom: '#3b3f47', shoes: '#e6e3dc', hair: '#15110e', skin: '#e2b48e', backpack: '#3f5a44' },
  { top: '#2c4c8e', tracksuit: true, bottom: '#262d3d', shoes: '#e9e7e2', hair: '#15110e', skin: '#e3b48e', backpack: '#6b4a3c' },
  { top: '#8c3a30', bottom: '#2b2d33', shoes: '#d9d6cf', hair: '#1c1613', skin: '#e5b892', hoodie: true },
  { top: '#a89a80', bottom: '#4a5a70', shoes: '#e6e3dc', hair: '#2a1d14', skin: '#f0c8a8', female: true },
];


// 参考街拍的粉色冬装和蝴蝶结猫咪气球。正反两面共用印花。
function dressBalloonVisitor(h) {
  h.root.name='气球女孩';
  const wool=cmat('#ffb5ca'), trim=cmat('#fff1df'), scarf=cmat('#dc537b');
  const sphere=new THREE.SphereGeometry(1,20,16);
  function puff(parent,mat,x,y,z,w,height,d) {
    const m=new THREE.Mesh(sphere,mat);
    m.position.set(x,y,z); m.scale.set(w,height,d); parent.add(m);
  }
  for(let i=0;i<5;i++) puff(h.torso,wool,0,.46-i*.128,0,.25,.136,.176);
  for(const arm of [h.armL,h.armR,h.elbowL,h.elbowR]) puff(arm,wool,0,-.14,0,.095,.2,.096);
  puff(h.head,wool,0,.2,0,.146,.117,.146);
  puff(h.head,trim,0,.177,0,.154,.046,.15);
  puff(h.head,trim,0,.332,0,.06,.06,.06);
  puff(h.torso,scarf,0,.564,0,.2,.078,.18);
  puff(h.torso,scarf,-.11,.288,.17,.059,.31,.034);
  const skirt=new THREE.Mesh(new THREE.CylinderGeometry(.19,.278,.26,24),trim);
  skirt.position.y=-.23; h.torso.add(skirt);
  for(const leg of [h.kneeL,h.kneeR]) puff(leg,trim,0,-.365,0,.093,.066,.102);
  const bunch=new THREE.Group(); bunch.name='粉色气球束'; h.torso.add(bunch);
  const grip=new THREE.Vector3();
  const canvas=makeCanvas(256,256), c=canvas.getContext('2d');
  c.strokeStyle='#59273b'; c.lineWidth=5; c.lineJoin='round';
  function oval(x,y,w,r,color) {
    c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,r,0,0,TAU); c.fill(); c.stroke();
  }
  c.fillStyle='#fffaf4'; c.beginPath(); c.moveTo(39,113);
  c.quadraticCurveTo(29,45,87,86); c.quadraticCurveTo(128,75,166,86);
  c.quadraticCurveTo(228,45,217,118); c.bezierCurveTo(259,231,0,228,39,113);
  c.fill(); c.stroke();
  for(const side of [-1,1]) {
    oval(128+side*48,145,5,8,'#502637');
    for(let i=-1;i<=1;i++) {
      c.beginPath(); c.moveTo(128+side*78,154+i*12); c.lineTo(128+side*111,155+i*20); c.stroke();
    }
    oval(182+side*20,92+side*5,19,23,'#f23971');
  }
  oval(182,92,12,12,'#ff749c'); oval(128,157,10,6,'#ffcc48');

  function foil(color) {
    const bg=makeCanvas(256,256), b=bg.getContext('2d');
    b.fillStyle=color; b.fillRect(0,0,256,256);
    b.drawImage(canvas,20,10,216,216);
    b.fillStyle='#fff8f8'; b.font='italic bold 17px Georgia'; b.textAlign='center';
    b.fillText('Shenyang',128,202);
    const map=ctex(bg,{repeat:false});
    return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.38,roughness:.22,metalness:.2});
  }
  const colors=['#f34587','#ff95ba','#ffe4b6'].map(foil);
  const cords=[];
  function balloonGeometry(heart) {
    const geo=new THREE.SphereGeometry(1,36,24), p=geo.attributes.position, uv=geo.attributes.uv;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i);
      const u=heart?x*(.8+.38*y):x;
      const v=heart?y*.9+.34*Math.abs(x)-.28*Math.exp(-20*x*x)*Math.max(0,y):y;
      p.setXYZ(i,u,v,p.getZ(i)*.66);
      uv.setXY(i,.5+u*.54,.5+v*.54);
    }
    geo.computeVertexNormals(); return geo;
  }
  const shapes=[balloonGeometry(false),balloonGeometry(true)];
  const layout=[[-.6,1.34,0],[0,1.25,.12],[.58,1.35,0],[-.89,1.88,-.1],[-.32,1.91,.25],
    [.32,1.91,.3],[.91,1.92,-.05],[-.57,2.48,.04],[.05,2.56,-.04],[.65,2.48,.05],
    [-.35,1.59,-.46],[.36,1.65,-.46],[0,2.17,-.48]];
  layout.forEach(([x,y,z],i)=>{
    const round=i===2 || i===4 || i===9;
    const m=new THREE.Mesh(shapes[round?0:1],colors[round?2:i%2]);
    m.position.set(x+.24,y,z); m.rotation.z=-x*.28; m.rotation.y=x*.32;
    m.scale.setScalar(round?.32:.395); bunch.add(m);
    cords.push(0,0,0,x+.24,y,z);
  });
  const lines=new THREE.BufferGeometry();
  lines.setAttribute('position',new THREE.Float32BufferAttribute(cords,3));
  bunch.add(new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:0xffc5d9})));
  return time=>{
    h.armR.rotation.x=-.58; h.elbowR.rotation.x=-1.55;
    h.elbowR.updateMatrix();
    grip.set(0,-.315,0).applyMatrix4(h.elbowR.matrix);
    h.armR.updateMatrix(); bunch.position.copy(grip.applyMatrix4(h.armR.matrix));
    bunch.rotation.z=.065*Math.sin(time*1.46);
    bunch.rotation.x=.048*Math.sin(time*.97)-h.torso.rotation.x;
  };
}

function spawnNPCs() {
  for (let i = 0; i < 150; i++) {
    const visitor = i === 0;
    const pal = visitor ? {female:true,top:"#ffb5ca",bottom:"#fff4e7",shoes:"#9b593e"} : NPC_PALETTES[i % NPC_PALETTES.length];
    const child = i === 5 || i === 17;
    const scale = child ? 0.72 : rr(0.95, 1.05);
    const human = createHuman(Object.assign({}, pal, { scale }));
    // 新增行人分散在全街和大屏商圈，避开出生点、圣诞树及街心店铺。
    let x, z;
    if (visitor) {
      x=23.6; z=9.8;
    } else {
      do {
        x = i < 117 ? rr(-270, 285) : rr(-70, 84);
        z = rr(-10.8, 10.8);
      } while (Math.hypot(x-screenSpawn.x,z-screenSpawn.z)<7 ||
               Math.hypot(x+20,z-5.5)<6 || (Math.abs(x-teaStoreX)<8 && Math.abs(z)<8) ||
               (Math.abs(x-84)<6 && Math.abs(z)<5.6) ||
               npcs.some(n=>Math.hypot(x-n.pos.x,z-n.pos.z)<1.5));
    }
    const npc = {
      human, pos: new THREE.Vector3(x, 0, z), yaw: rr(0, TAU), state: i % 6 === 0 ? 'idle' : 'walk',
      timer: rr(1, 5), speed: 0, walkSpeed: (child ? 0.85 : rr(1.05, 1.65)), tx: x, tz: z,
      vel: new THREE.Vector3(), fall: 0, spinV: 0, name: NPC_NAMES[i % NPC_NAMES.length], hitCool: 0, knockedByPlayer: false,
    };
    if (visitor) {
      npc.name='气球女孩'; npc.yaw=3.18; npc.state='idle';
      npc.balloonPose=dressBalloonVisitor(human);
      npc.balloonPose(0);
    }
    scene.add(human.root);
    npcs.push(npc);
    if (npc.state === 'walk') pickNpcTarget(npc);
    placeNPC(npc);
  }
}

function pickNpcTarget(npc) {
  let tx = clamp(npc.pos.x + rr(-60, 60), -286, 288);
  if (Math.abs(tx - npc.pos.x) < 12) tx = clamp(npc.pos.x + (Math.random() < 0.5 ? -1 : 1) * rr(18, 36), -286, 288);
  npc.tx = tx;
  npc.tz = rr(-11.0, 11.0);
}

function placeNPC(npc) {
  const r = npc.human.root;
  r.position.set(npc.pos.x, npc.pos.y + npc.fall * 0.12, npc.pos.z);
  r.rotation.set(-npc.fall * Math.PI / 2 * 0.97, npc.yaw, 0);
}

function knockNPC(npc, dx, dz, power) {
  if (npc.state === 'knock' || npc.state === 'down' || npc.state === 'getup') return;
  npc.state = 'knock';
  npc.vel.set(dx * power, power * 0.42, dz * power);
  npc.spinV = rr(-5, 5);
  npc.speed = 0;
  npc.timer = 0;
  if (typeof onNpcKnocked === 'function') onNpcKnocked(npc, power);
}

function updateNPC(npc, dt) {
  if (npc.hitCool > 0) npc.hitCool -= dt;
  if (npc.state === 'walk') {
    const dx = npc.tx - npc.pos.x, dz = npc.tz - npc.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.9) {
      npc.state = Math.random() < 0.42 ? 'idle' : 'walk';
      npc.timer = rr(1.5, 5.5);
      if (npc.state === 'walk') pickNpcTarget(npc);
    } else {
      npc.yaw = dampAngle(npc.yaw, Math.atan2(dx, dz), 6, dt);
      npc.speed = damp(npc.speed, npc.walkSpeed, 4, dt);
      npc.pos.x += Math.sin(npc.yaw) * npc.speed * dt;
      npc.pos.z += Math.cos(npc.yaw) * npc.speed * dt;
      // 别走出步行街
      npc.pos.z = clamp(npc.pos.z, -11.6, 11.6);
      npc.pos.x = clamp(npc.pos.x, -290, 292);
      if ((Math.abs(npc.pos.x-84)<6 || Math.abs(npc.pos.x-teaStoreX)<7) && Math.abs(npc.pos.z)<6) resolveCircleAABB(npc.pos,.35);
    }
    npc.human.root.position.set(npc.pos.x, npc.pos.y, npc.pos.z);
    npc.human.root.rotation.set(0, npc.yaw, 0);
    animateHuman(npc.human, dt, npc.speed, {});
  } else if (npc.state === 'idle') {
    npc.speed = damp(npc.speed, 0, 6, dt);
    if (npc.balloonPose) {
      npc.yaw=3.18+.14*Math.sin(elapsed*.66);
    } else {
      npc.timer -= dt;
      npc.yaw += dt * 0.25 * Math.sin(npc.timer * 0.7);
    }
    npc.human.root.position.set(npc.pos.x, npc.pos.y, npc.pos.z);
    npc.human.root.rotation.set(0, npc.yaw, 0);
    animateHuman(npc.human, dt, npc.speed, {});
    if (!npc.balloonPose && npc.timer <= 0) { npc.state = 'walk'; pickNpcTarget(npc); }
  } else if (npc.state === 'knock') {
    npc.vel.y -= 20 * dt;
    npc.pos.x += npc.vel.x * dt; npc.pos.z += npc.vel.z * dt; npc.pos.y += npc.vel.y * dt;
    resolveCircleAABB(npc.pos, 0.4);
    npc.yaw += npc.spinV * dt;
    npc.fall = damp(npc.fall, 1, 10, dt);
    placeNPC(npc);
    animateHuman(npc.human, dt, 0, { air: true });
    if (npc.pos.y <= 0) {
      npc.pos.y = 0;
      if (npc.vel.y < -3.2) { npc.vel.y = -npc.vel.y * 0.3; npc.vel.x *= 0.5; npc.vel.z *= 0.5; }
      else { npc.vel.set(0, 0, 0); npc.state = 'down'; npc.timer = rr(1.5, 2.8); npc.spinV = 0; }
    }
  } else if (npc.state === 'down') {
    npc.timer -= dt;
    npc.fall = damp(npc.fall, 1, 12, dt);
    placeNPC(npc);
    if (npc.timer <= 0) { npc.state = 'getup'; npc.timer = 0.65; npc.yaw = rr(0, TAU); }
  } else if (npc.state === 'getup') {
    npc.timer -= dt;
    npc.fall = damp(npc.fall, 0, 9, dt);
    placeNPC(npc);
    animateHuman(npc.human, dt, 0, {});
    if (npc.timer <= 0) { npc.fall = 0; npc.state = npc.balloonPose ? 'idle' : 'walk'; if (!npc.balloonPose) pickNpcTarget(npc); }
  }
  if (npc.balloonPose) npc.balloonPose(elapsed);
}

/* 车辆撞到行人 */
function handleVehiclePedestrians() {
  for (const car of vehicles) {
    if (car.speed < 2.2) continue;
    const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    for (const npc of npcs) {
      if (npc.state !== 'walk' && npc.state !== 'idle') continue;
      const dx = npc.pos.x - car.pos.x, dz = npc.pos.z - car.pos.z;
      if (dx * dx + dz * dz < 2.6 * 2.6) {
        const d = Math.hypot(dx, dz) || 1;
        knockNPC(npc, (dx / d) * 0.65 + fx * 0.55, (dz / d) * 0.65 + fz * 0.55, clamp(car.speed * 0.5, 4, 15));
        car.speed *= 0.85;
        car.vel.multiplyScalar(0.9);
        if (car === player.car && typeof damagePlayer === 'function') player.lastHurt = performance.now() / 1000;
      }
    }
  }
}

/* 行驶中的车撞到步行的玩家 */
function handleCarsHitPlayer(dt) {
  if (player.state !== 'foot' || player.knockT > 0) return;
  for (const car of vehicles) {
    if (car.speed < 2.8) continue;
    const dx = player.pos.x - car.pos.x, dz = player.pos.z - car.pos.z;
    if (dx * dx + dz * dz < 1.85 * 1.85) {
      const d = Math.hypot(dx, dz) || 1;
      const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
      player.vel.set(car.vel.x * 0.75 + (dx / d) * 2.5, 0, car.vel.y * 0.75 + (dz / d) * 2.5);
      player.vy = 3.8; player.onGround = false; player.knockT = 0.9;
      damagePlayer(clamp(car.speed * 1.6, 8, 30));
      car.speed *= 0.6; car.vel.multiplyScalar(0.6);
      if (typeof onCarImpact === 'function') onCarImpact(car, 4);
      break;
    }
  }
}
