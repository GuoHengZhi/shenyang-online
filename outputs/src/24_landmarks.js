/* ============================================================
 *  沈阳 Online · 中街篇  —— 24 地标：沈阳故宫 / 大帅府 / 中街牌坊
 * ============================================================ */

function addPlaque(text, x, y, z, w, rotY) {
  const h = w * 0.34;
  const tex = plaqueTexture(text);
  const mat = emissiveSignMat(tex);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  const nx = Math.sin(rotY), nz = Math.cos(rotY);
  mesh.position.set(x + nx * 0.14, y, z + nz * 0.14); mesh.rotation.y = rotY;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, h + 0.35, 0.2), MAT.plaqueBack);
  back.position.set(x, y, z); back.rotation.y = rotY;
  scene.add(mesh, back);
}

/* ---------- 宫墙（红墙 + 黄琉璃瓦帽） ---------- */
function addPalaceWall(x1, x2, z1, z2, h) {
  const w = x2 - x1, d = z2 - z1;
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MAT.palaceWall);
  m.position.set(cx, h / 2, cz); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.5, d + 0.7), MAT.roofCapYellow);
  cap.position.set(cx, h + 0.25, cz); cap.castShadow = true; scene.add(cap);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w > d ? w + 0.9 : 0.34, 0.24, d >= w ? d + 0.9 : 0.34), MAT.gold);
  ridge.position.set(cx, h + 0.6, cz); scene.add(ridge);
  addBoxColliderRect(x1, x2, z1, z2, h + 0.6);
}

/* ---------- 青砖墙（大帅府） ---------- */
function addBrickWall(x1, x2, z1, z2, h) {
  const w = x2 - x1, d = z2 - z1;
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MAT.brickGrey);
  m.position.set(cx, h / 2, cz); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.4, d + 0.5), MAT.roofCapGrey);
  cap.position.set(cx, h + 0.2, cz); cap.castShadow = true; scene.add(cap);
  addBoxColliderRect(x1, x2, z1, z2, h + 0.4);
}

/* ---------- 十王亭（四角攒尖小亭） ---------- */
function buildPavilion(x, z) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, 6), MAT.stoneWhite);
  base.position.y = 0.25; base.receiveShadow = true; g.add(base);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 3.6, 8), MAT.pillarRed);
    post.position.set(sx * 2.2, 0.5 + 1.8, sz * 2.2); post.castShadow = true; g.add(post);
  }
  const core = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.7, 3.2), MAT.doorRed);
  core.position.y = 0.5 + 1.35; core.castShadow = true; g.add(core);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 5.2), new THREE.MeshStandardMaterial({ color: 0x214c5e, roughness: 0.6 }));
  lintel.position.y = 0.5 + 3.55; g.add(lintel);
  const roof = new THREE.Mesh(makeLatheRoofGeometry(5.2, 0.3, 3.1, 4, 0.82), MAT.roofYellow);
  roof.rotation.y = Math.PI / 4; roof.position.y = 0.5 + 3.7; roof.castShadow = true; g.add(roof);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), MAT.gold);
  tip.position.y = 0.5 + 3.7 + 3.15; g.add(tip);
  g.position.set(x, 0, z);
  scene.add(g);
  addCircleCollider(x, z, 3.5);
}

/* ---------- 大政殿（八角重檐攒尖顶） ---------- */
function buildDazhengHall(x, z) {
  const g = new THREE.Group();
  // 三层汉白玉须弥座
  const radii = [15.8, 14.2, 12.8];
  let y = 0;
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(radii[i], radii[i] + 0.25, 1.0, 8), MAT.stoneWhite);
    p.position.y = y + 0.5; p.castShadow = true; p.receiveShadow = true; g.add(p);
    y += 1.0;
  }
  const platTop = y; // 3.0
  // 南侧台阶
  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(6.5 - i * 0.5, 0.5, 2.0), MAT.stoneWhite);
    st.position.set(0, 0.25 + i * 1.0, 12.6 + (2 - i) * 0.9 + 1.0);
    st.castShadow = true; st.receiveShadow = true; g.add(st);
  }
  // 殿身：八角红墙
  const body = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.5, 8.4, 8), MAT.palaceWall);
  body.position.y = platTop + 4.2; body.castShadow = true; g.add(body);
  // 檐柱
  for (let k = 0; k < 8; k++) {
    const a = k * TAU / 8;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 8.4, 10), MAT.pillarRed);
    col.position.set(Math.cos(a) * 9.9, platTop + 4.2, Math.sin(a) * 9.9);
    col.castShadow = true; g.add(col);
  }
  // 额枋彩画
  const band = new THREE.Mesh(new THREE.CylinderGeometry(9.9, 9.9, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x1f4f66, roughness: 0.55 }));
  band.position.y = platTop + 8.0; g.add(band);
  // 下檐（举折曲面，八边形）
  const roof1 = new THREE.Mesh(makeLatheRoofGeometry(14.9, 7.6, 2.6, 8, 0.82), MAT.roofYellow);
  roof1.position.y = platTop + 8.4; roof1.castShadow = true; g.add(roof1);
  const eave1 = new THREE.Mesh(new THREE.TorusGeometry(14.85, 0.2, 6, 40), MAT.gold);
  eave1.rotation.x = Math.PI / 2; eave1.position.y = platTop + 8.5; g.add(eave1);
  // 中层鼓座
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.7, 6.9, 2.4, 8), MAT.palaceWall);
  drum.position.y = platTop + 10.9 + 1.2; drum.castShadow = true; g.add(drum);
  // 上檐攒尖顶（举折曲面）
  const roof2 = new THREE.Mesh(makeLatheRoofGeometry(10.9, 0.5, 6.7, 8, 0.82), MAT.roofYellow);
  roof2.position.y = platTop + 13.25; roof2.castShadow = true; g.add(roof2);
  const eave2 = new THREE.Mesh(new THREE.TorusGeometry(10.85, 0.18, 6, 36), MAT.gold);
  eave2.rotation.x = Math.PI / 2; eave2.position.y = platTop + 13.35; g.add(eave2);
  // 宝顶
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 1.0, 10), MAT.gold);
  neck.position.y = platTop + 19.5 + 0.5; g.add(neck);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), MAT.gold);
  pearl.position.y = platTop + 20.6 + 0.7; pearl.castShadow = true; g.add(pearl);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.0, 10), MAT.gold);
  spike.position.y = platTop + 22.1 + 0.9; g.add(spike);

  g.position.set(x, 0, z);
  scene.add(g);
  addPlaque('大政殿', x, platTop + 7.15, z + 9.15, 5.0, 0);
  addPlaque('大政殿', x, platTop + 7.15, z - 9.15, 5.0, Math.PI);
  addCircleCollider(x, z, 14.2);
}

/* ---------- 沈阳故宫 ---------- */
function buildPalace() {
  const X0 = 34, X1 = 250, Z0 = 92, Z1 = 250;
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  // 院内地面
  const gt = texPalaceGround(); gt.repeat.set((X1 - X0) / 4, (Z1 - Z0) / 4);
  const gmat = new THREE.MeshStandardMaterial({ map: gt, roughness: 0.88, color: 0xb4aea4 });
  scene.add(groundPlane(X1 - X0, Z1 - Z0, gmat, cx, 0.045, cz));
  mapData.landmarks.push({ type: 'rect', x: cx, z: cz, w: X1 - X0, d: Z1 - Z0, color: '#b3402f', label: '沈阳故宫' });

  const WH = 4.0, TH = 2.2;
  // 北墙：留北门（后宰门）x 134..150
  addPalaceWall(X0 - 1, 134, Z0 - TH / 2, Z0 + TH / 2, WH);
  addPalaceWall(150, X1 + 1, Z0 - TH / 2, Z0 + TH / 2, WH);
  // 南墙：留大清门 x 130..154
  addPalaceWall(X0 - 1, 130, Z1 - TH / 2, Z1 + TH / 2, WH);
  addPalaceWall(154, X1 + 1, Z1 - TH / 2, Z1 + TH / 2, WH);
  // 东西墙
  addPalaceWall(X0 - TH / 2, X0 + TH / 2, Z0, Z1, WH);
  addPalaceWall(X1 - TH / 2, X1 + TH / 2, Z0, Z1, WH);

  // 角楼（四座小亭楼）
  for (const [px, pz] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(6.4, 6.6, 6.4), MAT.palaceWall);
    b.position.set(px, 3.3, pz); b.castShadow = true; scene.add(b);
    const r = makeHipRoof(8.4, 8.4, 2.8, 0.0, MAT.roofYellow);
    r.position.set(px, 6.6, pz); scene.add(r);
  }

  // 北门（后宰门）
  for (const px of [135.6, 148.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 6.8, 10), MAT.pillarRed);
    col.position.set(px, 3.4, Z0); col.castShadow = true; scene.add(col);
    addCircleCollider(px, Z0, 0.9);
  }
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.9, 1.3), new THREE.MeshStandardMaterial({ color: 0x1f4f66, roughness: 0.55 }));
  gateBeam.position.set(142, 6.5, Z0); scene.add(gateBeam);
  const gateRoof = makeHipRoof(19.5, 4.8, 2.0, 0.72, MAT.roofYellow);
  gateRoof.position.set(142, 7.0, Z0); scene.add(gateRoof);
  addPlaque('后宰门', 142, 5.35, Z0 - 0.72, 3.6, Math.PI);
  addPlaque('后宰门', 142, 5.35, Z0 + 0.72, 3.6, 0);

  // 大清门（南门，可穿行）
  for (const [a, b] of [[130, 139], [145, 154]]) {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(9, 7.4, 8), MAT.palaceWall);
    blk.position.set((a + b) / 2, 3.7, Z1); blk.castShadow = true; blk.receiveShadow = true; scene.add(blk);
    addBoxColliderRect(a, b, Z1 - 4, Z1 + 4, 7.4);
  }
  const dqmRoof = makeHipRoof(28, 11.5, 3.5, 0.72, MAT.roofYellow);
  dqmRoof.position.set(142, 7.4, Z1); scene.add(dqmRoof);
  addPlaque('大清门', 142, 6.4, Z1 + 4.3, 4.2, 0);
  addPlaque('大清门', 142, 6.4, Z1 - 4.3, 4.2, Math.PI);

  // 崇政殿
  {
    const px = 96, pz = 162;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(32, 1.3, 20), MAT.stoneWhite);
    plat.position.set(px, 0.65, pz); plat.castShadow = true; plat.receiveShadow = true; scene.add(plat);
    for (const s of [-1, 1]) { // 南北台阶
      const st = new THREE.Mesh(new THREE.BoxGeometry(8, 0.65, 2.2), MAT.stoneWhite);
      st.position.set(px, 0.33, pz + s * 11); st.receiveShadow = true; scene.add(st);
    }
    const body = new THREE.Mesh(new THREE.BoxGeometry(26, 7.8, 13), MAT.palaceWall);
    body.position.set(px, 1.3 + 3.9, pz); body.castShadow = true; body.receiveShadow = true; scene.add(body);
    for (let i = 0; i < 6; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 7.8, 10), MAT.pillarRed);
      col.position.set(px - 11 + i * 4.4, 1.3 + 3.9, pz + 6.9); col.castShadow = true; scene.add(col);
    }
    const band = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.55, 13.4), new THREE.MeshStandardMaterial({ color: 0x1f4f66, roughness: 0.55 }));
    band.position.set(px, 9.0, pz); scene.add(band);
    const roof = makeHipRoof(32, 19, 5.6, 0.74, MAT.roofYellow);
    roof.position.set(px, 9.2, pz); scene.add(roof);
    addPlaque('崇政殿', px, 7.9, pz + 6.62, 4.0, 0);
    addPlaque('崇政殿', px, 7.9, pz - 6.62, 4.0, Math.PI);
    addBoxCollider(px, pz, 32, 20, 10);
  }

  // 凤凰楼（三层楼阁）
  {
    const px = 96, pz = 124;
    const specs = [[20, 14, 6.5, 0], [17, 11, 4.5, 6.5], [14, 9, 4.0, 11.0]];
    for (const s of specs) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(s[0], s[2], s[1]), MAT.palaceWall);
      b.position.set(px, s[3] + s[2] / 2, pz); b.castShadow = true; b.receiveShadow = true; scene.add(b);
    }
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.5, 14.5), new THREE.MeshStandardMaterial({ color: 0x1f4f66, roughness: 0.55 }));
    t1.position.set(px, 6.35, pz); scene.add(t1);
    const r1 = makeHipRoof(22.5, 16.5, 2.4, 0.72, MAT.roofYellow); r1.position.set(px, 6.6, pz); scene.add(r1);
    const r2 = makeHipRoof(19.5, 13.5, 2.3, 0.72, MAT.roofYellow); r2.position.set(px, 11.0, pz); scene.add(r2);
    const r3 = makeHipRoof(16.8, 11.8, 4.0, 0.6, MAT.roofYellow); r3.position.set(px, 15.0, pz); scene.add(r3);
    addPlaque('凤凰楼', px, 9.2, pz + 5.65, 3.6, 0);
    addPlaque('凤凰楼', px, 9.2, pz - 5.65, 3.6, Math.PI);
    addBoxCollider(px, pz, 20, 14, 15);
  }

  // 文溯阁（绿琉璃瓦）
  {
    const px = 58, pz = 162;
    const body = new THREE.Mesh(new THREE.BoxGeometry(15, 10.5, 11), MAT.brickGrey);
    body.position.set(px, 5.25, pz); body.castShadow = true; body.receiveShadow = true; scene.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.45, 11.6), MAT.stoneWhite);
    band.position.set(px, 5.4, pz); scene.add(band);
    const roof = makeHipRoof(19.5, 15, 3.6, 0.62, MAT.roofGreen); roof.position.set(px, 10.5, pz); scene.add(roof);
    addPlaque('文溯阁', px, 8.4, pz + 5.6, 3.4, 0);
    addBoxCollider(px, pz, 15, 11, 14);
  }

  // 东西配殿
  for (const [px, pz, w, d] of [[142, 118, 16, 8], [142, 198, 18, 8]]) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 5.6, d), MAT.palaceWall);
    body.position.set(px, 2.8, pz); body.castShadow = true; body.receiveShadow = true; scene.add(body);
    const roof = makeHipRoof(w + 3.5, d + 3.5, 2.8, 0.7, MAT.roofYellow); roof.position.set(px, 5.6, pz); scene.add(roof);
    addBoxCollider(px, pz, w, d, 8);
  }

  // 大政殿 + 十王亭
  buildDazhengHall(202, 150);
  for (const px of [176, 228]) for (const pz of [122, 136, 164, 178]) buildPavilion(px, pz);
}

/* ---------- 大帅府 ---------- */
function buildMarshalMansion() {
  const X0 = -282, X1 = -150, Z0 = 95, Z1 = 237;
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  const gt = texPalaceGround(); gt.repeat.set((X1 - X0) / 4, (Z1 - Z0) / 4);
  const gmat = new THREE.MeshStandardMaterial({ map: gt, roughness: 0.9, color: 0xb6ae9f });
  scene.add(groundPlane(X1 - X0, Z1 - Z0, gmat, cx, 0.045, cz));
  mapData.landmarks.push({ type: 'rect', x: cx, z: cz, w: X1 - X0, d: Z1 - Z0, color: '#6b8794', label: '大帅府' });

  const WH = 3.2, TH = 1.8;
  addBrickWall(X0 - TH / 2, X1 + TH / 2, Z0 - TH / 2, Z0 + TH / 2, WH);   // 北
  addBrickWall(X0 - TH / 2, X1 + TH / 2, Z1 - TH / 2, Z1 + TH / 2, WH);   // 南
  addBrickWall(X0 - TH / 2, X0 + TH / 2, Z0, Z1, WH);                     // 西
  addBrickWall(X1 - TH / 2, X1 + TH / 2, Z0, 122, WH);                    // 东（北段）
  addBrickWall(X1 - TH / 2, X1 + TH / 2, 138, Z1, WH);                    // 东（南段）

  // 门楼（东墙，面向正阳街）
  for (const pz of [123.4, 136.6]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.6, 2.6), MAT.brickGrey);
    pier.position.set(X1, 3.3, pz); pier.castShadow = true; scene.add(pier);
    addBoxCollider(X1, pz, 2.6, 2.6, 6.6);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.0, 16.5), new THREE.MeshStandardMaterial({ color: 0x5a1410, roughness: 0.6 }));
  lintel.position.set(X1, 6.9, 130); scene.add(lintel);
  const gateRoof = makeHipRoof(19.5, 5.6, 2.1, 0.72, MAT.roofGrey);
  gateRoof.rotation.y = Math.PI / 2; gateRoof.position.set(X1, 7.4, 130); scene.add(gateRoof);
  addPlaque('大帅府', X1 + 1.62, 5.9, 130, 4.6, Math.PI / 2);
  addPlaque('大帅府', X1 - 1.62, 5.9, 130, 4.6, -Math.PI / 2);

  // 大青楼
  {
    const bx = -220, bz = 138, w = 30, d = 16, h = 15;
    const mX = facadeMaterial('brickOld', 0, d, h, { bayW: 5.0, floorH: 5.0 });
    const mZ = facadeMaterial('brickOld', 0, w, h, { bayW: 5.0, floorH: 5.0 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mX, mX, MAT.roofDark, MAT.roofDark, mZ, mZ]);
    body.position.set(bx, h / 2, bz); body.castShadow = true; body.receiveShadow = true; scene.add(body);
    for (const yy of [5.1, 10.1, 15.2]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, yy > 15 ? 0.9 : 0.35, d + 0.5), MAT.stoneWhite);
      band.position.set(bx, yy, bz); band.castShadow = true; scene.add(band);
    }
    // 门廊
    const slab = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.4, 5.6), MAT.stoneWhite);
    slab.position.set(bx, 5.0, bz + 8 + 2.6); slab.castShadow = true; scene.add(slab);
    for (const px of [bx - 5.4, bx - 1.8, bx + 1.8, bx + 5.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 9.8, 12), MAT.stoneWhite);
      col.position.set(px, 4.9, bz + 8 + 4.6); col.castShadow = true; scene.add(col);
      addCircleCollider(px, bz + 8 + 4.6, 0.62);
    }
    const ped = makeHipRoof(15.5, 6.6, 2.0, 0.72, MAT.stoneWhite, { ridgeMat: MAT.stoneWhite });
    ped.position.set(bx, 9.8, bz + 8 + 2.8); scene.add(ped);
    const steps = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 2.4), MAT.stoneWhite);
    steps.position.set(bx, 0.25, bz + 8 + 6.6); steps.receiveShadow = true; scene.add(steps);
    addPlaque('大青楼', bx, 12.6, bz + d / 2 + 0.32, 3.4, 0);
    addBoxCollider(bx, bz + 0.4, 31, 17.6, 16);
  }

  // 小青楼
  {
    const bx = -246, bz = 186, w = 18, d = 11, h = 9.2;
    const mX = facadeMaterial('brickOld', 1, d, h, { bayW: 4.5, floorH: 4.6 });
    const mZ = facadeMaterial('brickOld', 1, w, h, { bayW: 4.5, floorH: 4.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mX, mX, MAT.roofDark, MAT.roofDark, mZ, mZ]);
    body.position.set(bx, h / 2, bz); body.castShadow = true; body.receiveShadow = true; scene.add(body);
    for (const yy of [4.6, 9.2]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, yy > 9 ? 0.8 : 0.3, d + 0.5), MAT.stoneWhite);
      band.position.set(bx, yy, bz); scene.add(band);
    }
    const balc = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.25, 1.6), MAT.stoneWhite);
    balc.position.set(bx, 4.8, bz + d / 2 + 0.8); balc.castShadow = true; scene.add(balc);
    const roof = makeHipRoof(21.5, 14.2, 3.2, 0.56, MAT.roofGrey);
    roof.position.set(bx, 9.5, bz); scene.add(roof);
    addPlaque('小青楼', bx, 7.0, bz + d / 2 + 0.3, 2.8, 0);
    addBoxCollider(bx, bz, w, d, 13);
  }

  // 赵一荻故居
  {
    const bx = -184, bz = 208, w = 14, d = 10, h = 7.4;
    const mX = facadeMaterial('brickOld', 2, d, h, { bayW: 4.6, floorH: 4.4 });
    const mZ = facadeMaterial('brickOld', 2, w, h, { bayW: 4.6, floorH: 4.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mX, mX, MAT.roofDark, MAT.roofDark, mZ, mZ]);
    body.position.set(bx, h / 2, bz); body.castShadow = true; body.receiveShadow = true; scene.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5), MAT.stoneWhite);
    band.position.set(bx, h + 0.1, bz); scene.add(band);
    const roof = makeHipRoof(17.5, 13, 2.9, 0.56, MAT.roofGrey);
    roof.position.set(bx, h + 0.4, bz); scene.add(roof);
    addPlaque('赵一荻故居', bx, 6.0, bz - d / 2 - 0.3, 3.2, Math.PI);
    addBoxCollider(bx, bz, w, d, 10);
  }

  // 影壁
  {
    const px = -176, pz = 152;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.9, 6.5), MAT.brickGrey);
    wall.position.set(px, 1.45, pz); wall.castShadow = true; scene.add(wall);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 7.3), MAT.roofCapGrey);
    cap.position.set(px, 3.1, pz); scene.add(cap);
    addBoxCollider(px, pz, 0.9, 6.5, 3);
  }
}

/* ---------- 中街牌坊 ---------- */
function buildArch(x) {
  const g = new THREE.Group();
  const zs = [-10.2, -3.6, 3.6, 10.2];
  for (const z of zs) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 1.3, 8), MAT.stoneWhite);
    base.position.set(x, 0.65, z); base.castShadow = true; base.receiveShadow = true; g.add(base);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.52, 9.6, 12), MAT.pillarRed);
    col.position.set(x, 1.3 + 4.8, z); col.castShadow = true; g.add(col);
    addCircleCollider(x, z, 1.15);
  }
  const paint = new THREE.MeshStandardMaterial({ color: 0x1f4f66, roughness: 0.5, metalness: 0.1 });
  const beam1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 23.6), paint);
  beam1.position.set(x, 7.7, 0); beam1.castShadow = true; g.add(beam1);
  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.7, 23.6), paint);
  beam2.position.set(x, 9.15, 0); beam2.castShadow = true; g.add(beam2);
  // 彩画金线
  for (const yy of [7.2, 8.2, 8.85, 9.45]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 23.7), MAT.gold);
    strip.position.set(x, yy, 0); g.add(strip);
  }
  // 侧间雀替横梁
  for (const zz of [-6.9, 6.9]) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 6.4), paint);
    tie.position.set(x, 6.1, zz); g.add(tie);
    const gold = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 6.5), MAT.gold);
    gold.position.set(x, 6.1, zz); g.add(gold);
  }
  // 三重楼顶
  const rMid = makeHipRoof(11.2, 3.2, 1.9, 0.72, MAT.roofGreen); rMid.rotation.y = Math.PI / 2; rMid.position.set(x, 9.55, 0); g.add(rMid);
  for (const zz of [-6.9, 6.9]) {
    const rSide = makeHipRoof(7.4, 2.6, 1.45, 0.72, MAT.roofGreen); rSide.rotation.y = Math.PI / 2; rSide.position.set(x, 9.55, zz); g.add(rSide);
  }
  // 匾额
  const bk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 4.9), MAT.plaqueBack);
  bk.position.set(x, 8.42, 0); g.add(bk);
  addPlaque('中街', x + 0.56, 8.42, 0, 4.4, Math.PI / 2);
  addPlaque('中街', x - 0.56, 8.42, 0, 4.4, -Math.PI / 2);
  scene.add(g);
  mapData.landmarks.push({ type: 'dot', x, z: 0, color: '#ffd166', label: '中街牌坊' });
}

/* ---------- 怀远门（盛京古城西门，沈阳路西端） ---------- */
function buildHuaiyuanGate() {
  const gx = -388, gz = 75;
  const mk = (x1, x2, z1, z2, y1, y2, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), mat);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  };
  // 城台（中间留 10.4m 宽车行拱洞，z 70..80）
  mk(-400, -376, 52, 70, 0, 13, MAT.brickGrey);
  mk(-400, -376, 80, 98, 0, 13, MAT.brickGrey);
  addBoxColliderRect(-400, -376, 52, 70, 13);
  addBoxColliderRect(-400, -376, 80, 98, 13);
  // 拱顶（半圆筒，从洞内看得到拱形天花）
  const vaultMat = new THREE.MeshStandardMaterial({ map: MAT.brickGrey.map, color: 0xa8a8a8, roughness: 0.95, side: THREE.DoubleSide });
  const vg = new THREE.CylinderGeometry(5.0, 5.0, 24, 26, 1, true, 0, Math.PI);
  vg.rotateZ(Math.PI / 2);
  const vault = new THREE.Mesh(vg, vaultMat);
  vault.position.set(gx, 8.2, gz); scene.add(vault);
  // 拱形门脸（矩形减半圆，左右各一片）
  const spShape = new THREE.Shape();
  spShape.moveTo(-5, 8.2); spShape.lineTo(-5, 13.2); spShape.lineTo(5, 13.2); spShape.lineTo(5, 8.2);
  spShape.absarc(0, 8.2, 5, 0, Math.PI, false);
  const spGeo = new THREE.ShapeGeometry(spShape, 20);
  { const uv = spGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 6, uv.getY(i) / 6); }
  for (const [fx, ry] of [[-375.94, Math.PI / 2], [-400.06, -Math.PI / 2]]) {
    const sp = new THREE.Mesh(spGeo, MAT.brickGrey);
    sp.position.set(fx, 0, gz); sp.rotation.y = ry; sp.castShadow = true; scene.add(sp);
  }
  // 拱券石边 + 门柱
  const archMat = new THREE.MeshStandardMaterial({ color: 0x8c8c88, roughness: 0.9 });
  for (const [ax, ry] of [[-375.75, Math.PI / 2], [-400.25, -Math.PI / 2]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.25, 0.42, 8, 28, Math.PI), archMat);
    ring.position.set(ax, 8.2, gz); ring.rotation.y = ry; ring.castShadow = true; scene.add(ring);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.2, 1.2), archMat);
      p.position.set(ax, 4.1, gz + s * 5.5); p.castShadow = true; scene.add(p);
    }
  }
  // 城台顶檐口与女墙
  mk(-400.8, -375.2, 51.2, 98.8, 13.0, 13.8, MAT.stoneDark);
  mk(-400.6, -375.4, 51.4, 52.6, 13.8, 15.0, MAT.brickGrey);
  mk(-400.6, -375.4, 97.4, 98.6, 13.8, 15.0, MAT.brickGrey);
  mk(-400.6, -399.4, 52.6, 97.4, 13.8, 15.0, MAT.brickGrey);
  mk(-376.6, -375.4, 52.6, 97.4, 13.8, 15.0, MAT.brickGrey);
  // 城楼（重檐歇山式门楼，长边沿南北）
  const ty = 13.8;
  mk(-394, -382, 63, 87, ty, ty + 5.6, MAT.palaceWall);
  for (let i = 0; i < 6; i++) for (const sx of [-394.7, -381.3]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 5.6, 10), MAT.pillarRed);
    col.position.set(sx, ty + 2.8, 64.2 + i * 4.36); col.castShadow = true; scene.add(col);
  }
  const paint = new THREE.MeshStandardMaterial({ color: 0x1f4f66, roughness: 0.55 });
  mk(-395.0, -381.0, 62.2, 87.8, ty + 5.15, ty + 5.85, paint);
  const roof = makeHipRoof(27, 15.8, 4.6, 0.66, MAT.roofYellow);
  roof.rotation.y = Math.PI / 2; roof.position.set(gx, ty + 5.85, gz); scene.add(roof);
  addPlaque('怀远门', -381.65, ty + 4.15, gz, 5.4, Math.PI / 2);
  addPlaque('怀远门', -394.35, ty + 4.15, gz, 5.4, -Math.PI / 2);
  // 城楼檐下挂一排红灯笼（对应视频里怀远门上的红灯笼）
  for (const dz of [-9, -4.5, 0, 4.5, 9]) {
    LANTERNS.push([-380.9, ty + 5.12, gz + dz]);
    LANTERNS.push([-395.1, ty + 5.12, gz + dz]);
  }
  // 城墙甬段（南北延伸）
  for (const [z1, z2] of [[16, 52], [98, 134]]) {
    mk(-392, -384, z1, z2, 0, 10, MAT.brickGrey);
    mk(-392.6, -383.4, z1, z2, 10, 10.55, MAT.roofCapGrey);
    addBoxColliderRect(-392, -384, z1, z2, 10);
  }
  mapData.landmarks.push({ type: 'rect', x: gx, z: gz, w: 24, d: 46, color: '#7a7f88', label: '怀远门' });
}

function buildLandmarks() {
  buildPalace();
  buildHuaiyuanGate();
  buildMarshalMansion();
  buildArch(-102);
  buildArch(296);
  // 中街西段小牌楼（碑）
  mapData.landmarks.push({ type: 'dot', x: 202, z: 150, color: '#ffcc33', label: '大政殿' });
  mapData.landmarks.push({ type: 'dot', x: -220, z: 142, color: '#a9d0e0', label: '大青楼' });
  mapData.landmarks.push({ type: 'dot', x: -21, z: 8.2, color: '#ffe0a0', label: '中街大果' });
}
