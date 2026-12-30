/* ============================================================
 *  沈阳 Online · 中街篇  —— 40 人物：建模 / 步行动画 / 玩家 / NPC 行人
 * ============================================================ */

// 罗曼城角色。前后两层网格共用轮廓，按角色缓存几何体和图集。
const romanModels = new Map();
const FUTA = 2; // 03_福塔_futa
let romanFabric;
const plushSphere = new THREE.SphereGeometry(1,12,9);
const plushColors = new Map();
function plushPart(parent,color,x,y,z,w,h,d) {
  if (!plushColors.has(color)) plushColors.set(color,new THREE.MeshStandardMaterial({color,roughness:.92}));
  const part=new THREE.Mesh(plushSphere,plushColors.get(color));
  part.position.set(x,y,z); part.scale.set(w,h,d); parent.add(part);
  return part;
}
function romanShape(kind) {
  if (romanModels.has(kind)) return romanModels.get(kind);
  const m=ROMAN_MODELS[kind], pos=[], uv=[], index=[];
  const unit=Math.min(1.46/m.h,1.58/m.w);
  for (const side of [1,-1]) {
    const offset=pos.length/3;
    for(let i=0;i<m.v.length;i+=3) {
      const x=m.v[i], y=m.v[i+1], depth=m.v[i+2];
      pos.push((x-m.cx)*unit,(m.h+10-y)*unit-.105,side*depth*unit);
      uv.push((kind%6*320+x)/1920,1-(Math.floor(kind/6)*384+y)/1536);
    }
    for(let i=0;i<m.t.length;i+=3) {
      const a=m.t[i], b=m.t[i+1], c=m.t[i+2];
      index.push(offset+a,offset+(side===1?c:b),offset+(side===1?b:c));
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.addGroup(0,m.t.length,0); geo.addGroup(m.t.length,m.t.length,1);
  geo.computeVertexNormals();
  romanModels.set(kind,geo);
  return geo;
}
function createHuman({kind,scale=1}) {
  const m=ROMAN_MODELS[kind];
  if (!romanFabric) romanFabric=['romanFront','romanBack'].map(key=>{
    const map=ctex(PHOTO_IMG[key],{repeat:false});
    return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0x777777,roughness:1});
  });
  const root=new THREE.Group(), body=new THREE.Group(), torso=new THREE.Group();
  root.name=m.name; root.scale.setScalar(scale); root.add(body); body.add(torso);
  torso.position.y=.51;
  const coat=new THREE.Mesh(romanShape(kind),romanFabric);
  torso.add(coat);
  function limb(side) {
    const leg=new THREE.Group(),knee=new THREE.Group();
    body.add(leg); leg.position.set(side*.152,.51,0);
    leg.add(knee); knee.position.y=-.21;
    plushPart(leg,m.leg,0,-.072,0,.122,.212,.132);
    plushPart(knee,m.leg,0,-.062,0,.116,.161,.126);
    const boot=plushPart(knee,m.shoe,side*.016,-.192,.057,.151,.112,.216);
    boot.rotation.y=side*.11;
    if (kind===3 || kind===4 || kind===21)
      plushPart(knee,kind===21?0xfff3c9:0x241728,0,-.112,0,.131,.055,.14);
    return {leg,knee};
  }
  const left=limb(-1),right=limb(1);
  return {kind,root,body,torso,phase:0,scale,legL:left.leg,legR:right.leg,kneeL:left.knee,kneeR:right.knee};
}

/* ---------- 步行动画 ---------- */
function animateHuman(h, dt, speed, opts) {
  opts = opts || {};
  const moving = speed > 0.15;
  h.phase += dt * (moving ? (2.2 + speed * 1.75) : 1.5);
  const s = Math.sin(h.phase);
  const amp = clamp(speed / 3.2, 0, 1.5);
  let lL, lR, kL, kR, lean, bob;
  if (opts.air) {
    lL = -0.6; lR = 0.32; kL = 0.95; kR = 0.5; lean = 0.14; bob = 0;
  } else if (moving) {
    lL = s * 0.72 * amp; lR = -s * 0.72 * amp;
    kL = Math.max(0, Math.sin(h.phase + 1.15)) * 1.12 * amp;
    kR = Math.max(0, Math.sin(h.phase + 1.15 + Math.PI)) * 1.12 * amp;
    lean = 0.05 + 0.1 * Math.max(0, amp - 0.65);
    bob = Math.abs(Math.sin(h.phase)) * 0.05 * amp;
  } else {
    lL = 0; lR = 0; kL = 0.02; kR = 0.02;
    lean = .015 + Math.sin(h.phase*.8)*.01; bob = Math.sin(h.phase*1.5)*.008;
  }
  if (opts.punch) {
    const p = Math.sin(clamp(opts.punch, 0, 1) * Math.PI);
    lean = lerp(lean, 0.22, p);
    h.torso.rotation.y = lerp(s * 0.07 * amp, -0.35, p);
  } else {
    h.torso.rotation.y = moving ? s * 0.075 * amp : 0;
  }

  h.legL.rotation.x = lL; h.legR.rotation.x = lR;
  h.kneeL.rotation.x = kL; h.kneeR.rotation.x = kR;
  h.torso.rotation.x = lean;
  h.body.position.y = bob;
  h.torso.rotation.z = .032*s*(moving?1:.45);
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
  player.human = createHuman({kind:FUTA});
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
// 伞的原点固定在囧囧囧伸出的手上，花朵沿椭球面的切线展开。
function dressBalloonVisitor(h) {
  const umbrella=new THREE.Group();
  umbrella.name='花朵气球伞';
  umbrella.position.set(.68,.59,.048);
  h.torso.add(umbrella);
  const radius=1.26, rise=.9, base=1.13, edge=1.4;
  const point=(t,a)=>new THREE.Vector3(radius*Math.sin(t)*Math.cos(a),base+rise*Math.cos(t),radius*Math.sin(t)*Math.sin(a));
  const canopy=new THREE.Mesh(new THREE.SphereGeometry(1,64,18,0,TAU,0,edge),
    new THREE.MeshPhongMaterial({color:0xd9f4ff,transparent:true,opacity:.17,depthWrite:false,side:THREE.DoubleSide,shininess:90}));
  canopy.position.y=base; canopy.scale.set(radius,rise,radius); umbrella.add(canopy);
  const black=new THREE.MeshStandardMaterial({color:0x21182c,roughness:.42});
  const white=new THREE.MeshStandardMaterial({color:0xfff6fb,roughness:.25});
  function tube(points,r,mat,steps=12) {
    const path=new THREE.CatmullRomCurve3(points);
    umbrella.add(new THREE.Mesh(new THREE.TubeGeometry(path,steps,r,7,false),mat));
  }
  const axis=y=>new THREE.Vector3(0,y,0);
  tube([axis(-.09),axis(2.08)],.017,black,2);
  const hook=[axis(.07),axis(-.18)];
  for(let i=1;i<=12;i++) hook.push(new THREE.Vector3(.095*(1-Math.cos(i*Math.PI/12)),-.18-.095*Math.sin(i*Math.PI/12),0));
  tube(hook,.032,white,24);
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    tube(Array.from({length:12},(_,j)=>point(edge*j/11,a)),.008,black);
    tube([axis(1.49),point(.78,a)],.007,black,2);
  }
  const palette=[0xff4077,0xffbb25,0x86cfff,0xff80c6,0xa975ff,0xc9ffae,0xff7044,0xffc9ae];
  const parts=[];
  function balloon(center,dir,length,width,color) {
    const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
    parts.push([new THREE.Matrix4().compose(center,rotation,new THREE.Vector3(width,length,width)),new THREE.Color(color)]);
  }
  for(let i=0;i<88;i++){
    const a=i*TAU/88;
    balloon(point(edge,a),new THREE.Vector3(-Math.sin(a),0,Math.cos(a)),.049,.041,0xfff6fc);
  }
  for(const [row,count,t,size] of [[0,1,0,.27],[1,7,.407,.279],[2,12,.80,.276],[3,16,1.196,.259]]){
    for(let i=0;i<count;i++){
      const a=(i+row*.45)*TAU/count, center=point(t,a);
      const u=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));
      const v=new THREE.Vector3(radius*Math.cos(t)*Math.cos(a),-rise*Math.sin(t),radius*Math.cos(t)*Math.sin(a)).normalize();
      const normal=new THREE.Vector3().crossVectors(u,v);
      center.addScaledVector(normal,.052);
      const color=palette[(i*3+row*5)%palette.length];
      for(let k=0;k<5;k++){
        const angle=k*TAU/5+i*2.37+row;
        const dir=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
        balloon(center.clone().addScaledVector(dir,size*.525),dir,size*.526,size*.293,color);
      }
      balloon(center.clone().addScaledVector(normal,.042),normal,.047,.058,color);
    }
  }
  const petals=new THREE.InstancedMesh(new THREE.SphereGeometry(1,14,10),
    new THREE.MeshStandardMaterial({roughness:.31,metalness:.02,emissive:0x271729}),parts.length);
  parts.forEach(([matrix,color],i)=>{petals.setMatrixAt(i,matrix);petals.setColorAt(i,color);});
  umbrella.add(petals);
  return time=>{
    umbrella.rotation.z=.19+.035*Math.sin(time*1.46);
    umbrella.rotation.x=-.12+.035*Math.sin(time*.97)-h.torso.rotation.x;
  };
}

function spawnNPCs() {
  for (let i = 0; i < 150; i++) {
    const visitor = i === 0;
    const child = i === 5 || i === 17;
    const scale = child ? 0.72 : rr(0.95, 1.05);
    const human = createHuman({kind:(i+1) % ROMAN_MODELS.length, scale});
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
      vel: new THREE.Vector3(), fall: 0, spinV: 0, name: human.root.name, hitCool: 0, knockedByPlayer: false,
    };
    if (visitor) {
      npc.yaw=3.18; npc.state='idle';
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
