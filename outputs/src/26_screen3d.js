/* ============================================================
 *  沈阳 Online · 中街篇  —— 26 中街裸眼 3D 大屏（大商新玛特转角）
 *  用 WebGLRenderTarget 实时渲染一个 3D 小场景（旋转的金色“中街大果”+ 霓虹圆环），
 *  贴到 1/4 圆柱弧形 LED 屏上 —— 屏幕内容是真正实时 3D，而非静态贴图。
 * ============================================================ */
let screen3D = null;

function build3DScreen() {
  const O = { x: -140, z: -17 }, R = 5.2, y0 = 8.3, h = 11.4;
  // 渲染目标（LED 屏内容）
  const rt = new THREE.WebGLRenderTarget(1024, 512, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  rt.texture.encoding = THREE.sRGBEncoding;
  const screenMat = new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false, fog: false });
  const geo = new THREE.CylinderGeometry(R, R, h, 30, 1, true, 0, Math.PI / 2);
  const mesh = new THREE.Mesh(geo, screenMat);
  mesh.position.set(O.x, y0 + h / 2, O.z);
  scene.add(mesh);
  // 深色边框外壳 + 上下弧形包边 + 顶部射灯
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0c0e12, roughness: 0.45, metalness: 0.55, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.03, R - 0.03, h + 1.0, 30, 1, true, -0.06, Math.PI / 2 + 0.12), bezelMat);
  shell.position.set(O.x, y0 + h / 2, O.z); scene.add(shell);
  for (const yy of [y0 - 0.45, y0 + h + 0.45]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.55, 0.3, 8, 32, Math.PI / 2), bezelMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(O.x, yy, O.z); scene.add(ring);
  }
  // 四根射灯短臂
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) / 4 * Math.PI / 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.4), MAT.metalDark);
    arm.position.set(O.x + Math.sin(a) * (R + 0.35), y0 + h + 0.32, O.z + Math.cos(a) * (R + 0.35));
    arm.rotation.y = a + Math.PI / 2; scene.add(arm);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2cc, emissiveIntensity: 1.6 }));
    lamp.position.set(O.x + Math.sin(a) * (R + 0.95), y0 + h + 0.18, O.z + Math.cos(a) * (R + 0.95)); scene.add(lamp);
  }
  // 背板支撑（连到楼体墙角）
  for (let i = 0; i < 3; i++) {
    const a = (i + 1) / 4 * Math.PI / 2;
    const sup = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 3.2), MAT.metalDark);
    sup.position.set(O.x + Math.sin(a) * (R - 1.0), y0 + 1.2 + i * 3.8, O.z + Math.cos(a) * (R - 1.0));
    sup.rotation.y = a; scene.add(sup);
  }

  // ---------------- LED 屏内播放的 3D 场景 ----------------
  const ss = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(42, 2, 0.1, 80);
  cam.position.set(0, 0, 9.4); cam.lookAt(0, 0, 0);
  // 深蓝渐变背景
  const bgC = makeCanvas(256, 256), bx = bgC.getContext('2d');
  const bgG = bx.createLinearGradient(0, 0, 0, 256);
  bgG.addColorStop(0, '#020817'); bgG.addColorStop(0.55, '#06204a'); bgG.addColorStop(1, '#0b3f86');
  bx.fillStyle = bgG; bx.fillRect(0, 0, 256, 256);
  const bgT = new THREE.CanvasTexture(bgC); bgT.encoding = THREE.sRGBEncoding;
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(22, 11), new THREE.MeshBasicMaterial({ map: bgT, toneMapped: false, depthWrite: false }));
  bg.position.z = -5.5; ss.add(bg);
  // 霓虹圆环
  const neon = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.055, 8, 72), neon(0x33d6ff)); r1.position.z = -2.4; ss.add(r1);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.045, 8, 72), neon(0xff5ad0)); r2.position.z = -2.9; ss.add(r2);
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.035, 8, 72), neon(0xffd24a)); r3.position.z = -1.9; ss.add(r3);
  // 主体：巨型金色“中街大果”雪糕（缓慢旋转 + 上下浮动）
  const goldM = new THREE.MeshStandardMaterial({ color: 0xecc463, metalness: 0.6, roughness: 0.22, emissive: 0x8a5a10, emissiveIntensity: 0.5 });
  const chocM = new THREE.MeshStandardMaterial({ color: 0xc08028, metalness: 0.7, roughness: 0.2, emissive: 0x7a4308, emissiveIntensity: 0.5 });
  const woodM = new THREE.MeshStandardMaterial({ color: 0xc8a062, metalness: 0.2, roughness: 0.5, emissive: 0x3a2a10, emissiveIntensity: 0.3 });
  const hero = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.5, 20), woodM); stick.position.y = -1.55; hero.add(stick);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.02, 2.2, 8, 28), goldM); body.scale.set(1, 1, 0.56); body.position.y = 0.25; hero.add(body);
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(1.06, 0.75, 8, 28), chocM); coat.scale.set(1, 1, 0.6); coat.position.y = 1.1; hero.add(coat);
  hero.position.set(0, -0.1, 0.8);
  ss.add(hero);
  ss.add(new THREE.AmbientLight(0x8899cc, 0.9));
  const dl = new THREE.DirectionalLight(0xfff2d0, 2.2); dl.position.set(4, 6, 8); ss.add(dl);
  const pl1 = new THREE.PointLight(0x44ccff, 2.2, 40); pl1.position.set(-5, 2, 4); ss.add(pl1);
  const pl2 = new THREE.PointLight(0xff5ad0, 2.0, 40); pl2.position.set(5, -2, 3); ss.add(pl2);
  // 环绕的小金块
  const sparks = new THREE.Group();
  const spGeo = new THREE.OctahedronGeometry(0.17, 0);
  const spMat = new THREE.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false });
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Mesh(spGeo, spMat);
    const a = i / 14 * TAU;
    sp.position.set(Math.cos(a) * 3.4, Math.sin(a * 2) * 1.5, Math.sin(a) * 1.8);
    sparks.add(sp);
  }
  ss.add(sparks);
  // 底部文字条
  const tc = makeCanvas(1024, 128), tx2 = tc.getContext('2d');
  tx2.clearRect(0, 0, 1024, 128);
  tx2.font = '900 72px ' + FONT_SANS; tx2.textAlign = 'center'; tx2.textBaseline = 'middle';
  tx2.shadowColor = '#33d6ff'; tx2.shadowBlur = 22; tx2.fillStyle = '#eaf8ff';
  tx2.fillText('沈阳中街 · 裸眼 3D 大屏', 512, 66);
  const tt = new THREE.CanvasTexture(tc); tt.encoding = THREE.sRGBEncoding;
  const txt = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.1), new THREE.MeshBasicMaterial({ map: tt, transparent: true, toneMapped: false, depthWrite: false }));
  txt.position.set(0, -2.62, 1.6); ss.add(txt);

  screen3D = { rt, scene: ss, cam, hero, r1, r2, r3, sparks, t: 0 };
}

function render3DScreen(dt) {
  const s = screen3D;
  if (!s) return;
  s.t += dt;
  s.hero.rotation.y = Math.sin(s.t * 0.6) * 0.8;   // 左右摇摆，尽量面向观众
  s.hero.position.y = -0.1 + Math.sin(s.t * 1.5) * 0.25;
  s.r1.rotation.z = s.t * 0.5;
  s.r2.rotation.z = -s.t * 0.35; s.r2.rotation.x = Math.sin(s.t * 0.4) * 0.5;
  s.r3.rotation.z = s.t * 0.85;
  s.sparks.rotation.y = s.t * 0.9; s.sparks.rotation.z = Math.sin(s.t * 0.6) * 0.2;
  renderer.setRenderTarget(s.rt);
  renderer.clear();
  renderer.render(s.scene, s.cam);
  renderer.setRenderTarget(null);
}
