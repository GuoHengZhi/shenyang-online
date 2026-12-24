/* ============================================================
 *  沈阳 Online · 中街篇  —— 20 世界核心：渲染器 / 天空 / 地面 / 道路 / 街道家具
 * ============================================================ */

let scene, renderer, camera;
let sunLight, hemiLight;
let skyDome, skyUniforms, starsPoints, sunSprite, cloudDome;
const sunTargetObj = new THREE.Object3D();
const envState = { time: 0.58, day: 1, night: 0, dusk: 0, sunDir: new THREE.Vector3(0, 1, 0) };
const pointLights = [];
let lampPositions = [];
const dynamicScreens = [];
const TREES = [];

/* ---------- 布局常量 ---------- */
const L = {
  ZJ: { x0: -300, x1: 300, half: 13 },
  roadsEW: [
    { name: '北顺城路', z: -140, w: 20, lanes: 2, x0: -330, x1: 338 },
    { name: '北中街路', z: -60, w: 12, lanes: 1, x0: -326, x1: 334 },
    { name: '沈阳路', z: 75, w: 14, lanes: 1, x0: -424, x1: 334 },
    { name: '南顺城路', z: 275, w: 20, lanes: 2, x0: -330, x1: 338 },
  ],
  roadsNS: [
    { name: '西顺城街', x: -310, w: 16, lanes: 1 },
    { name: '正阳街', x: -125, w: 16, lanes: 1 },
    { name: '朝阳街', x: 12, w: 16, lanes: 1 },
    { name: '东顺城街', x: 318, w: 16, lanes: 1 },
  ],
  /* 南北向道路被东西向道路切成的区段 [z0, z1] */
  nsSegs: [[-170, -150], [-130, -66], [-54, 68], [82, 265], [285, 305]],
  SIDEWALKS: [
    [326, 369, 12.8, 54],
    [-302, -137, -54, -12.8], [-113, -2, -54, -12.8], [26, 310, -54, -12.8],
    [-302, -137, 12.8, 54], [-113, -2, 12.8, 54], [26, 310, 12.8, 54],
    [-302, -137, -130, -66], [-113, -2, -130, -66], [26, 310, -130, -66],
    [-302, -137, 82, 265], [-113, -2, 82, 265], [26, 310, 82, 265],
    [-350, 355, -290, -150], [-350, 355, 285, 430],
  ],
};

/* ============================================================
 *  渲染器与场景
 * ============================================================ */
function initEngine(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xbdd7f2, 170, 950);

  camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 2400);
  camera.position.set(0, 12, 40);

  hemiLight = new THREE.HemisphereLight(0xcfe4ff, 0x6b6257, 0.6);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xfff2d8, 2.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 520;
  sunLight.shadow.camera.left = -95;
  sunLight.shadow.camera.right = 95;
  sunLight.shadow.camera.top = 95;
  sunLight.shadow.camera.bottom = -95;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.04;
  sunTargetObj.position.set(0, 0, 0);
  scene.add(sunTargetObj);
  sunLight.target = sunTargetObj;
  scene.add(sunLight);

  // 夜空补光
  const fill = new THREE.DirectionalLight(0x9db6ff, 0.0);
  fill.name = 'nightFill';
  scene.add(fill);

  buildSky();
  buildEnvMap();
}

/* ---------- 天空穹顶 ---------- */
function buildSky() {
  skyUniforms = {
    topColor: { value: new THREE.Color(0x2a6ad0) },
    bottomColor: { value: new THREE.Color(0xa9cdf5) },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    sunColor: { value: new THREE.Color(0xfff2d0) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform vec3 topColor; uniform vec3 bottomColor; uniform vec3 sunDir; uniform vec3 sunColor;
      varying vec3 vW;
      void main(){
        vec3 d = normalize(vW - cameraPosition);
        float h = d.y;
        float t = pow(smoothstep(-0.06, 0.6, h), 0.72);
        vec3 col = mix(bottomColor, topColor, t);
        float sd = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * (pow(sd, 600.0) * 3.0 + pow(sd, 16.0) * 0.30 + pow(sd, 3.0) * 0.06);
        float haze = 1.0 - smoothstep(0.0, 0.22, abs(h));
        col = mix(col, bottomColor * 1.05 + sunColor * 0.12, haze * 0.5);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
  });
  skyDome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), mat);
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  // 星空
  const starGeo = new THREE.BufferGeometry();
  const sp = [];
  for (let i = 0; i < 1100; i++) {
    const az = rand() * TAU, el = Math.acos(rr(0.0, 0.98)) ;
    const y = Math.max(0.04, Math.cos(el));
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    sp.push(Math.cos(az) * r * 1400, y * 1400, Math.sin(az) * r * 1400);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  starsPoints = new THREE.Points(starGeo, starMat);
  starsPoints.frustumCulled = false;
  scene.add(starsPoints);

  // 太阳光晕
  const sc = makeCanvas(256, 256), sx = sc.getContext('2d');
  const g = sx.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,245,1)');
  g.addColorStop(0.15, 'rgba(255,244,210,0.95)');
  g.addColorStop(0.35, 'rgba(255,220,150,0.38)');
  g.addColorStop(1, 'rgba(255,200,120,0)');
  sx.fillStyle = g; sx.fillRect(0, 0, 256, 256);
  const sunTex = new THREE.CanvasTexture(sc); sunTex.encoding = THREE.sRGBEncoding;
  sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, depthTest: true, fog: false, blending: THREE.AdditiveBlending }));
  sunSprite.scale.set(210, 210, 1);
  scene.add(sunSprite);

  // 高空云层（半透明球壳，随相机移动）
  const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTexture(), transparent: true, opacity: 0.9, depthWrite: false, fog: false, side: THREE.BackSide });
  cloudDome = new THREE.Mesh(new THREE.SphereGeometry(1430, 32, 16), cloudMat);
  cloudDome.renderOrder = 1;
  scene.add(cloudDome);
}

/* ---------- 环境反射（让车漆 / 玻璃有质感） ---------- */
let envTarget;
function buildEnvMap() {
  // 优先使用 Poly Haven 实拍 HDRI 天空做环境反射（玻璃 / 车漆 / 金属反光）
  if (typeof HDRI_TEX !== 'undefined' && HDRI_TEX) {
    try {
      const pm = new THREE.PMREMGenerator(renderer);
      HDRI_TEX.mapping = THREE.EquirectangularReflectionMapping;
      const envRT = pm.fromEquirectangular(HDRI_TEX);
      if (envTarget) envTarget.dispose();
      envTarget = envRT;
      scene.environment = envRT.texture;
      pm.dispose();
      return;
    } catch (e) { console.warn('HDRI env failed', e); }
  }
  const envScene = new THREE.Scene();
  const c = makeCanvas(64, 256), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#5d93e0'); g.addColorStop(0.42, '#b9d7f4'); g.addColorStop(0.5, '#f3e9d2'); g.addColorStop(0.56, '#8b8272'); g.addColorStop(1, '#3a352e');
  x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide }));
  envScene.add(dome);
  const sunB = new THREE.Mesh(new THREE.SphereGeometry(3.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff6dd }));
  sunB.position.set(18, 26, 12);
  envScene.add(sunB);
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromScene(envScene, 0.04);
    envTarget = rt;
    scene.environment = rt.texture;
    pmrem.dispose();
  } catch (e) { console.warn('PMREM env failed', e); }
}

/* ============================================================
 *  地面 / 道路
 * ============================================================ */
const _planeGeoCache = {};
function groundPlane(w, l, mat, cx, y, cz, rotY) {
  const key = w.toFixed(2) + '_' + l.toFixed(2);
  const geo = new THREE.PlaneGeometry(w, l);
  geo.rotateX(-Math.PI / 2);
  if (rotY) geo.rotateY(rotY);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(cx, y, cz);
  m.receiveShadow = true;
  return m;
}

// 各层使用同一张无缝噪声图，按世界坐标采样，避免道路分段处的雪纹断开。
function makeSnowMask() {
  const c = makeCanvas(512,512), ctx = c.getContext('2d');
  let seed = 715;
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let n=4; n<=512; n*=2) {
    const tile = makeCanvas(n+2,n+2), t = tile.getContext('2d');
    const pixels = t.createImageData(n+2,n+2);
    const values = Uint8Array.from({length:n*n},()=>random()*256);
    for(let y=0;y<n+2;y++) for(let x=0;x<n+2;x++) {
      const i = 4*(y*(n+2)+x);
      pixels.data[i] = values[(y%n)*n+x%n];
      pixels.data[i+3] = 255;
    }
    t.putImageData(pixels,0,0);
    ctx.globalAlpha = n===4 ? 1 : n<=16 ? .4 : .19;
    ctx.drawImage(tile,1,1,n,n,0,0,512,512);
  }
  return ctex(c,{srgb:false});
}

let snowMask;
function dustWithSnow(mat, surface) {
  if (!snowMask) snowMask = makeSnowMask();
  mat.customProgramCacheKey = () => 'winter-' + surface;
  mat.onBeforeCompile = shader => {
    shader.uniforms.snowMask = {value:snowMask};
    shader.vertexShader = 'varying vec2 snowXZ;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n snowXZ = (modelMatrix * vec4(position,1.0)).xz;');
    shader.fragmentShader = 'uniform sampler2D snowMask; varying vec2 snowXZ;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float snow = texture2D(snowMask, snowXZ / 23.0).r * 0.78
                 + texture2D(snowMask, snowXZ.yx / 4.3).r * 0.22;
      float edge = ${surface==='street' ? 'smoothstep(4.0,12.5,abs(snowXZ.y)) * 0.14' :
        surface==='road' ? 'smoothstep(0.37,0.5,abs(vUv.x-0.5)) * 0.16 - 0.13' : '0.035'};
      float cover = smoothstep(0.47,0.61,snow+edge);
      float grainSnow = texture2D(snowMask,snowXZ / 1.9).r;
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.72,0.81,0.91)*(0.76+0.38*grainSnow),0.09+0.88*cover);
    `);
  };
  return mat;
}

// 两层雪花在镜头周围循环，保留世界位置，转身时不会跟屏幕一起转。
const snowLayers = [];
function buildSnowfall() {
  const sprite = makeCanvas(32,32), ctx = sprite.getContext('2d');
  const g = ctx.createRadialGradient(16,16,0,16,16,16);
  g.addColorStop(0,'white'); g.addColorStop(.38,'rgba(255,255,255,.94)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g; ctx.fillRect(0,0,32,32);
  const map = ctex(sprite,{repeat:false});
  for (const [count,width,height,size,opacity] of [[5200,60,26,.137,.8],[950,26,16,.09,.94]]) {
    const geo = new THREE.BufferGeometry(), xyz = new Float32Array(count*3);
    for(let i=0;i<xyz.length;i+=3) {
      xyz[i]=Math.random()*width; xyz[i+1]=Math.random()*height; xyz[i+2]=Math.random()*width;
    }
    const pos = new THREE.BufferAttribute(xyz,3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position',pos);
    const flakes = new THREE.Points(geo,new THREE.PointsMaterial({
      map,size,opacity,transparent:true,depthWrite:false,toneMapped:false
    }));
    flakes.frustumCulled=false;
    flakes.name='中街飘雪';
    scene.add(flakes);
    snowLayers.push({pos,width,height});
  }
}
let snowTime = 0;
function updateSnowfall(dt) {
  snowTime += dt;
  for(const {pos,width,height} of snowLayers) {
    const a=pos.array, left=camera.position.x-width/2, near=camera.position.z-width/2;
    const bottom=Math.max(.07,camera.position.y-height*.55);
    for(let i=0;i<a.length;i+=3) {
      a[i] += (.43+.37*Math.sin(snowTime*1.2+i))*dt;
      a[i+1] -= (1.05+(i%29)*.04)*dt;
      a[i+2] += .31*Math.cos(snowTime*.85+i)*dt;
      a[i] -= width*Math.floor((a[i]-left)/width);
      a[i+1] -= height*Math.floor((a[i+1]-bottom)/height);
      a[i+2] -= width*Math.floor((a[i+2]-near)/width);
    }
    pos.needsUpdate=true;
  }
}


// 烟花共用一组动态顶点，按发射时间依次绘制升空轨迹和带拖尾的火星。
function buildFireworks() {
  const sites=[[-80,57,6],[-62,59,125],[109,56,-12],[-195,66,-32],[235,58,15],[12,72,-119],[-60,62,55]];
  const palette=[0xff447c,0xffba43,0x40dfff,0xc570ff,0xff6846,0x6affe2].map(c=>new THREE.Color(c));
  const rays=96, tail=9, capacity=sites.length*rays*tail;
  const geo=new THREE.BufferGeometry();
  const pos=new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
  const tint=new THREE.BufferAttribute(new Float32Array(capacity*4),4).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',pos); geo.setAttribute('color',tint);
  const canvas=makeCanvas(32,32), ctx=canvas.getContext('2d');
  const glow=ctx.createRadialGradient(16,16,0,16,16,16);
  glow.addColorStop(0,'white'); glow.addColorStop(.32,'white'); glow.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=glow; ctx.fillRect(0,0,32,32);
  const sparks=new THREE.Points(geo,new THREE.PointsMaterial({
    size:1.85,map:ctex(canvas,{repeat:false}),vertexColors:true,transparent:true,
    depthWrite:false,fog:false,toneMapped:false
  }));
  sparks.renderOrder=2; // 先画云层，保留建筑的深度遮挡。
  sparks.name='中街烟花'; sparks.frustumCulled=false; scene.add(sparks);
  const paths=Array.from({length:rays},(_,i)=>{
    const y=1-2*(i+.5)/rays, r=Math.sqrt(1-y*y), a=i*2.39996;
    return [r*Math.cos(a),y,r*Math.sin(a),rr(13,21),rr(1.65,2.45)];
  });
  let time=0, count=0;
  function point(x,y,z,c,hot,alpha) {
    pos.setXYZ(count,x,y,z);
    tint.setXYZW(count++,lerp(c.r,1,hot),lerp(c.g,1,hot),lerp(c.b,1,hot),alpha);
  }
  return dt=>{
    time+=dt; count=0;
    for(let i=0;i<sites.length;i++) {
      const t=time+[1.8,.3,2.3,.9,3.1,1.5,3.45][i], round=Math.floor(t/4.6), age=t%4.6-1.15;
      const [sx,y,z]=sites[i], x=sx+12*Math.sin(round*4+i);
      const color=palette[(round+i)%palette.length];
      if(age<0) {
        for(let k=0;k<22;k++) {
          const u=age-k*.015;
          point(x+u*4,y+u*25-u*u*8,z,palette[1],k<3?.85:0,1-k/22);
        }
      } else if(age<2.8) {
        for(let j=0;j<rays;j++) {
          const [dx,dy,dz,v,life]=paths[j];
          for(let k=0;k<tail;k++) {
            const u=age-k*.036;
            if(u<0 || u>life) continue;
            const d=v*(1-Math.exp(-1.35*u));
            const alpha=Math.min(1,(life-u)*2)*(1-k/tail);
            point(x+dx*d,y+dy*d-2.65*u*u,z+dz*d,j%6?color:palette[1],
              Math.max(0,1-u*4,k===0?.48:0),alpha);
          }
        }
      }
    }
    geo.setDrawRange(0,count); pos.needsUpdate=tint.needsUpdate=true;
  };
}
let updateFireworks;

function buildGround() {
  // 大地面（沥青）
  const gt = texAsphalt(); gt.repeat.set(150, 130);
  const gm = new THREE.MeshStandardMaterial({ map: gt, roughness: 0.96, metalness: 0.0, color: 0x9a9a9a });
  scene.add(groundPlane(1800, 1500, gm, 0, 0, 20));

  // 中街步行街铺装
  const pt = texPavement(); pt.repeat.set(600 / 8, 26 / 8);
  const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.72, metalness: 0.05, envMapIntensity: 0.4 });
  scene.add(groundPlane(600, 26, dustWithSnow(pm,"street"), 0, 0.03, 0));

  // 人行道基底
  const st = texSidewalk();
  for (const r of L.SIDEWALKS) {
    const w = r[1] - r[0], d = r[3] - r[2];
    const t = st.clone(); t.needsUpdate = true; t.repeat.set(w / 3, d / 3);
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0.0 });
    scene.add(groundPlane(w, d, dustWithSnow(m,"walk"), (r[0] + r[1]) / 2, 0.018, (r[2] + r[3]) / 2));
  }
}

function buildRoads() {
  const roadMats = {};
  function roadMat(w, lanes) {
    const k = w + '_' + lanes;
    if (!roadMats[k]) {
      const t = texRoad(w, lanes);
      roadMats[k] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.88, metalness: 0.02 });
    }
    return roadMats[k];
  }
  let y = 0.04;
  // 东西向道路（长边沿 X）
  for (const r of L.roadsEW) {
    const len = r.x1 - r.x0, cx = (r.x0 + r.x1) / 2;
    const mat = roadMat(r.w, r.lanes).clone();
    mat.map = roadMat(r.w, r.lanes).map.clone(); mat.map.needsUpdate = true; mat.map.repeat.set(1, len / 12);
    scene.add(groundPlane(r.w, len, dustWithSnow(mat,"road"), cx, y, r.z, Math.PI / 2));
    y += 0.001;
  }
  // 南北向道路（分段，避免与东西路重叠）
  for (const r of L.roadsNS) {
    for (const s of L.nsSegs) {
      const len = s[1] - s[0], cz = (s[0] + s[1]) / 2;
      const mat = roadMat(r.w, r.lanes).clone();
      mat.map = roadMat(r.w, r.lanes).map.clone(); mat.map.needsUpdate = true; mat.map.repeat.set(1, len / 12);
      scene.add(groundPlane(r.w, len, dustWithSnow(mat,"road"), r.x, y, cz));
      y += 0.0005;
    }
  }
  // 斑马线（南北向道路穿越中街处 + 主要路口）
  const zm = new THREE.MeshStandardMaterial({ map: zebraTexture(), transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const r of L.roadsNS) {
    for (const zz of [-16.5, 16.5]) {
      const m = groundPlane(r.w - 0.6, 5, zm, r.x, 0.075, zz);
      scene.add(m);
    }
  }
  // 沈阳路 × 朝阳街 路口斑马线
  for (const zz of [65.2, 84.8]) {
    const m = groundPlane(5, 14, zm, 12, 0.075, zz, Math.PI / 2);
    scene.add(m);
  }
}

/* ============================================================
 *  共享材质
 * ============================================================ */
const MAT = {};
function initSharedMaterials() {
  const plaster = texPlasterRed(); plaster.repeat.set(3, 1);
  MAT.palaceWall = new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.9 });
  const brick = texBrickGrey(); brick.repeat.set(3, 1.2);
  MAT.brickGrey = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.92 });
  const capT = texRoofTile('yellow'); capT.repeat.set(6, 1);
  MAT.roofCapYellow = new THREE.MeshStandardMaterial({ map: capT, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.6 });
  const capG = texRoofTile('grey'); capG.repeat.set(6, 1);
  MAT.roofCapGrey = new THREE.MeshStandardMaterial({ map: capG, roughness: 0.75, metalness: 0.1 });
  const ry = texRoofTile('yellow');
  MAT.roofYellow = new THREE.MeshStandardMaterial({ map: ry, roughness: 0.42, metalness: 0.28, envMapIntensity: 0.75 });
  const rg = texRoofTile('green');
  MAT.roofGreen = new THREE.MeshStandardMaterial({ map: rg, roughness: 0.5, metalness: 0.15, envMapIntensity: 0.5 });
  const rgr = texRoofTile('grey');
  MAT.roofGrey = new THREE.MeshStandardMaterial({ map: rgr, roughness: 0.8, metalness: 0.08 });
  MAT.gold = new THREE.MeshStandardMaterial({ color: 0xe2ad33, roughness: 0.3, metalness: 0.82, envMapIntensity: 1.1 });
  MAT.stoneWhite = new THREE.MeshStandardMaterial({ color: 0xbdb7a9, roughness: 0.85, metalness: 0.02 });
  MAT.stoneDark = new THREE.MeshStandardMaterial({ color: 0x6d6a64, roughness: 0.9 });
  MAT.pillarRed = new THREE.MeshStandardMaterial({ color: 0x8a1f17, roughness: 0.7 });
  MAT.pillarDark = new THREE.MeshStandardMaterial({ color: 0x5a1410, roughness: 0.7 });
  MAT.doorRed = new THREE.MeshStandardMaterial({ color: 0x7d1c14, roughness: 0.6 });
  MAT.roofDark = new THREE.MeshStandardMaterial({ color: 0x3b3e44, roughness: 0.9 });
  MAT.metalDark = new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.55, metalness: 0.6 });
  MAT.plaqueBack = new THREE.MeshStandardMaterial({ color: 0x2c1b10, roughness: 0.7 });
  MAT.trimStone = new THREE.MeshStandardMaterial({ color: 0xc3bcae, roughness: 0.85 });
  MAT.trimLight = new THREE.MeshStandardMaterial({ color: 0xd2cdc3, roughness: 0.8 });
  MAT.trimWarm = new THREE.MeshStandardMaterial({ color: 0xb3a384, roughness: 0.9 });
  MAT.trimDark = new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.6, metalness: 0.35 });
  MAT.trimMetal = new THREE.MeshStandardMaterial({ color: 0x4d5560, roughness: 0.42, metalness: 0.62, envMapIntensity: 1.0 });
  MAT.trimGold = new THREE.MeshStandardMaterial({ color: 0xc79a3a, roughness: 0.4, metalness: 0.6, envMapIntensity: 1.0 });
  MAT.lanternBody = new THREE.MeshStandardMaterial({ color: 0xb01810, emissive: 0xd8260e, emissiveIntensity: 0.22, roughness: 0.55 });
  MAT.lanternCap = new THREE.MeshStandardMaterial({ color: 0xd9a637, roughness: 0.4, metalness: 0.6 });
}

/* ---------- 四坡屋顶（庑殿顶）几何：带举折曲线的多段曲面 ---------- */
function makeHipRoofGeometry(w, d, h, ridgeFrac, segs) {
  ridgeFrac = ridgeFrac === undefined ? 0.6 : ridgeFrac;
  segs = segs || 3;
  const rw = w * ridgeFrac;
  const rings = [];
  for (let k = 0; k <= segs; k++) {
    const t = k / segs;
    const f = Math.pow(t, 0.72);          // 水平收分：檐口平缓、靠脊收得快
    rings.push({ hw: lerp(w / 2, rw / 2, f), hd: lerp(d / 2, 0, f), y: h * (0.26 * t + 0.74 * t * t) }); // 竖向上陡下缓
  }
  const pos = [], uvs = [];
  const uvf = v => [v[0] / 2.6, (v[1] + Math.abs(v[2]) + h) / 2.6];
  const pushTri = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(...uvf(a), ...uvf(b), ...uvf(c));
  };
  const quad = (a, b, c, e) => { pushTri(a, b, c); pushTri(a, c, e); };
  const C4 = (r, i) => {   // 0=A(-,-) 1=B(+,-) 2=C(+,+) 3=D(-,+)
    const sx = (i === 0 || i === 3) ? -1 : 1, sz = (i === 0 || i === 1) ? -1 : 1;
    return [sx * r.hw, r.y, sz * r.hd];
  };
  for (let k = 0; k < segs - 1; k++) {
    const r0 = rings[k], r1 = rings[k + 1];
    quad(C4(r0, 3), C4(r0, 2), C4(r1, 2), C4(r1, 3)); // 前坡 (+z)
    quad(C4(r0, 1), C4(r0, 0), C4(r1, 0), C4(r1, 1)); // 后坡 (-z)
    quad(C4(r0, 2), C4(r0, 1), C4(r1, 1), C4(r1, 2)); // 右坡 (+x)
    quad(C4(r0, 0), C4(r0, 3), C4(r1, 3), C4(r1, 0)); // 左坡 (-x)
  }
  // 最后一段收成屋脊线
  const r0 = rings[segs - 1];
  const A0 = C4(r0, 0), B0 = C4(r0, 1), C0 = C4(r0, 2), D0 = C4(r0, 3);
  const R1 = [-rw / 2, h, 0], R2 = [rw / 2, h, 0];
  pushTri(D0, C0, R2); pushTri(D0, R2, R1);   // 前坡顶
  pushTri(B0, A0, R1); pushTri(B0, R1, R2);   // 后坡顶
  pushTri(C0, B0, R2);                        // 右坡顶
  pushTri(A0, D0, R1);                        // 左坡顶
  // 底面
  const A = C4(rings[0], 0), B = C4(rings[0], 1), C = C4(rings[0], 2), D = C4(rings[0], 3);
  pushTri(A, B, C); pushTri(A, C, D);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  g.computeVertexNormals();
  return g;
}

/* ---------- 曲面攒尖 / 重檐屋顶（旋转体：八边形的重檐攒尖顶、四角亭顶） ---------- */
function makeLatheRoofGeometry(rBase, rTop, h, radialSeg, curvePow) {
  const pts = [];
  const N = 8;
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    const r = lerp(rBase, rTop, Math.pow(t, curvePow || 0.78));
    const y = h * (0.3 * t + 0.7 * t * t);
    pts.push(new THREE.Vector2(Math.max(0.02, r), y));
  }
  let geo = new THREE.LatheGeometry(pts, radialSeg || 8);
  const uv = geo.attributes.uv;
  const su = Math.max(4, Math.round((TAU * rBase) / 2.6)), sv = Math.max(1, Math.round((h + rBase - rTop) / 2.6));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  geo = geo.toNonIndexed();
  geo.computeVertexNormals();
  return geo;
}

/* ---------- 几何合并：把一堆盒子合成一个几何体（1 个 draw call 搞定一栋楼的全部装饰线条） ---------- */
function mergeBoxesToGeometry(items) {
  const parts = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3(1, 1, 1);
  let total = 0;
  for (const it of items) {
    const g = new THREE.BoxGeometry(it.w, it.h, it.d);
    if (it.ry) { e.set(0, it.ry, 0); q.setFromEuler(e); } else q.identity();
    m4.compose(pv.set(it.x, it.y, it.z), q, sv);
    g.applyMatrix4(m4);
    const ng = g.toNonIndexed();
    g.dispose();
    parts.push(ng);
    total += ng.attributes.position.count;
  }
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  let o = 0;
  for (const p of parts) {
    const n = p.attributes.position.count;
    pos.set(p.attributes.position.array, o * 3);
    nor.set(p.attributes.normal.array, o * 3);
    uv.set(p.attributes.uv.array, o * 2);
    o += n;
    p.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/* 红灯笼（实例化） */
const LANTERNS = [];
function buildLanterns() {
  if (!LANTERNS.length) return;
  const n = LANTERNS.length;
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(0.37, 16, 12), MAT.lanternBody, n);
  const capT = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.21, 0.1, 12), MAT.lanternCap, n);
  const capB = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.21, 0.16, 0.1, 12), MAT.lanternCap, n);
  const tassel = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.02, 0.38, 6), MAT.lanternBody, n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const [x, y, z] = LANTERNS[i];
    m4.makeScale(1, 1.16, 1); m4.setPosition(x, y, z); body.setMatrixAt(i, m4);
    m4.identity(); m4.setPosition(x, y + 0.44, z); capT.setMatrixAt(i, m4);
    m4.makeTranslation(x, y - 0.44, z); capB.setMatrixAt(i, m4);
    m4.makeTranslation(x, y - 0.68, z); tassel.setMatrixAt(i, m4);
  }
  scene.add(body, capT, capB, tassel);
}

/* 建造四坡屋顶（可选正脊 / 吻兽 / 宝顶） */
function makeHipRoof(w, d, h, ridgeFrac, mat, opt) {
  opt = opt || {};
  const grp = new THREE.Group();
  const roof = new THREE.Mesh(makeHipRoofGeometry(w, d, h, ridgeFrac), mat || MAT.roofYellow);
  roof.castShadow = true; roof.receiveShadow = true;
  grp.add(roof);
  const rw = w * (ridgeFrac === undefined ? 0.6 : ridgeFrac);
  if (opt.ridge !== false) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.5, 0.42, 0.42), opt.ridgeMat || MAT.gold);
    ridge.position.y = h + 0.1; ridge.castShadow = true;
    grp.add(ridge);
    // 正吻
    for (const s of [-1, 1]) {
      const orn = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.95, 0.55), opt.ridgeMat || MAT.gold);
      orn.position.set(s * (rw / 2 + 0.25), h + 0.35, 0); orn.rotation.z = s * -0.28;
      grp.add(orn);
    }
  }
  return grp;
}

/* ============================================================
 *  街道家具：路灯（实例化）、行道树、长椅、隔离桩、雪糕雕塑
 * ============================================================ */
function buildFurniture() {
  const lampPos = [];
  for (let x = -286; x <= 286; x += 26) { if (x===26 || x===0) continue; lampPos.push([x, -12.4, 1]); lampPos.push([x, 12.4, -1]); }
  for (let x = -300; x <= 300; x += 40) {
    lampPos.push([x, -140 - 11.6, 1]); lampPos.push([x, -140 + 11.6, -1]);
    lampPos.push([x, 275 - 11.6, 1]); lampPos.push([x, 275 + 11.6, -1]);
    lampPos.push([x, -60 - 7.6, 1]); lampPos.push([x, -60 + 7.6, -1]);
    lampPos.push([x, 75 - 9.4, 1]); lampPos.push([x, 75 + 9.4, -1]);
  }
  for (const r of L.roadsNS) {
    for (let z = -135; z <= 280; z += 52) {
      if (Math.abs(z) < 20) continue;
      lampPos.push([r.x - 9.6, z, 0]); lampPos.push([r.x + 9.6, z, 0]);
    }
  }
  lampPositions = lampPos.map(p => [p[0], 6.0, p[1]]);
  // 混元生3D 仿古路灯：把中街中央段 6 盏换成 AI 模型（原实例化灯杆不再生成）
  let hyLampSpots = [];
  if (typeof HY3D !== 'undefined' && HY3D['lamp']) {
    for (const x of [-52, 52, 104]) for (const z of [-12.4, 12.4]) hyLampSpots.push([x, z]);
  }
  const lampPosInst = hyLampSpots.length ? lampPos.filter(p => !hyLampSpots.some(h => Math.abs(h[0] - p[0]) < 1 && Math.abs(h[1] - p[1]) < 1)) : lampPos;

  // 灯杆 / 灯头 / 灯座
  const poleGeo = new THREE.CylinderGeometry(0.085, 0.13, 6.6, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.5, metalness: 0.65 });
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPosInst.length);
  const headGeo = new THREE.SphereGeometry(0.33, 12, 10);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffc66a, emissiveIntensity: 0.2, roughness: 0.4 });
  MAT.lampHead = headMat;
  const heads = new THREE.InstancedMesh(headGeo, headMat, lampPosInst.length);
  const baseGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.5, 10);
  const bases = new THREE.InstancedMesh(baseGeo, poleMat, lampPosInst.length);
  const capGeo = new THREE.CylinderGeometry(0.42, 0.12, 0.22, 10);
  const caps = new THREE.InstancedMesh(capGeo, poleMat, lampPosInst.length);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < lampPosInst.length; i++) {
    const [x, z] = lampPosInst[i];
    m4.makeTranslation(x, 3.3, z); poles.setMatrixAt(i, m4);
    m4.makeTranslation(x, 6.75, z); heads.setMatrixAt(i, m4);
    m4.makeTranslation(x, 0.25, z); bases.setMatrixAt(i, m4);
    m4.makeTranslation(x, 6.95, z); caps.setMatrixAt(i, m4);
  }
  poles.castShadow = true;
  scene.add(poles, heads, bases, caps);
  if (hyLampSpots.length && typeof buildHunyuanLamps === 'function') buildHunyuanLamps(hyLampSpots);

  // 夜间路灯点光源池
  for (let i = 0; i < 6; i++) {
    const pl = new THREE.PointLight(0xffc878, 0, 34, 2);
    pl.position.set(0, -100, 0);
    scene.add(pl);
    pointLights.push(pl);
  }

  // 行道树位置
  for (let x = -273; x <= 286; x += 26) { if (x===13 || x===39 || x===-13) continue; TREES.push([x, -10.6, 1.0, true]); TREES.push([x, 10.6, 1.0, true]); }
  // 故宫内
  [[168, 108], [236, 110], [170, 190], [236, 188], [128, 110], [128, 222], [60, 116], [60, 218], [56, 188], [160, 236]].forEach(p => TREES.push([p[0], p[1], rr(1.0, 1.35), false]));
  // 大帅府内
  [[-196, 170], [-238, 166], [-264, 132], [-172, 214], [-232, 216], [-198, 110], [-164, 182], [-262, 180]].forEach(p => TREES.push([p[0], p[1], rr(0.9, 1.3), false]));
  // 沈阳路 & 北中街路 行道树
  for (let x = -290; x <= 290; x += 44) { if (Math.abs(x + 125) > 12 && Math.abs(x - 12) > 12) { TREES.push([x, 64.2, 0.85, false]); TREES.push([x, 85.8, 0.85, false]); } }

  buildTrees();
  benchLocations = lampPos;
  buildBollards();
  if (!(typeof HY3D !== 'undefined' && HY3D['statue'] && typeof buildHunyuanStatue === 'function' && buildHunyuanStatue(-21, 8.2))) buildPopsicleStatue();

  // 花坛（中街行道树）
  const planterGeo = new THREE.BoxGeometry(2.3, 0.55, 2.3);
  const planterMat = new THREE.MeshStandardMaterial({ color: 0x7b766d, roughness: 0.9 });
  const solidTrees = TREES.filter(t => t[3]);
  const planters = new THREE.InstancedMesh(planterGeo, planterMat, solidTrees.length);
  solidTrees.forEach((t, i) => { m4.makeTranslation(t[0], 0.3, t[1]); planters.setMatrixAt(i, m4); addCircleCollider(t[0], t[1], 1.5); });
  planters.castShadow = true; planters.receiveShadow = true;
  scene.add(planters);

  // 横跨中街的红灯笼串（挂在两侧路灯之间）+ 吊索
  const ropeItems = [];
  for (let x = -286; x <= 286; x += 26) {
    if (Math.abs(x + 102) < 4 || Math.abs(x + 125) < 9 || x===0 || x===26 || x===52) continue;   // 避开牌坊、以纯大屏和 700CC
    for (let k = -3; k <= 3; k++) LANTERNS.push([x, 6.06 - (1 - Math.abs(k) / 3) * 0.2, k * 2.35]);
    ropeItems.push({ x, y: 6.66, z: 0, w: 0.035, h: 0.035, d: 25.0 });
  }
  addBoxBatch(ropeItems, MAT.metalDark);
}

function buildTrees() {
  const n = TREES.length;
  // 写实向行道树：斑驳树皮树干 + 交叉叶片卡片（alphaTest 镂空，阴影也按叶片轮廓）
  const bark = barkTexture(); bark.repeat.set(1, 2);
  const trunkMat = new THREE.MeshStandardMaterial({ map: bark, roughness: 0.95 });
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 3.6, 8);
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, n);
  const leafTex = leafClusterTexture();
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaMap: leafClusterAlpha(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  const perTree = 9;
  const leaves = new THREE.InstancedMesh(cardGeo, leafMat, n * perTree);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const col = new THREE.Color();
  let li = 0;
  for (let i = 0; i < n; i++) {
    const [x, z, sc] = TREES[i];
    m4.compose(p.set(x, 1.8 * sc, z), q.identity(), s.set(sc, sc, sc));
    trunks.setMatrixAt(i, m4);
    for (let k = 0; k < perTree; k++) {
      const a = rr(0, TAU), rad = Math.sqrt(rand()) * 1.25 * sc;
      const px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad;
      const py = rr(3.4, 5.9) * sc;
      const size = rr(2.3, 3.3) * sc;
      e.set(rr(-0.5, 0.5), rr(0, TAU), rr(-0.45, 0.45)); q.setFromEuler(e);
      m4.compose(p.set(px, py, pz), q, s.set(size, size, size));
      leaves.setMatrixAt(li, m4);
      col.setHSL(rr(0.24, 0.3), rr(0.25, 0.5), rr(0.55, 0.78));
      leaves.setColorAt(li, col);
      li++;
    }
  }
  trunks.castShadow = true; leaves.castShadow = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  scene.add(trunks, leaves);
}

let benchLocations = [];
function buildBenches(lampPos) {
  const spots = [];
  for (let i = 1; i < lampPos.length; i += 2) {
    const [x, z, side] = lampPos[i];
    if (Math.abs(z) > 12.9 || Math.abs(z) < 11.9) continue;
    if (i % 4 === 1) spots.push([x, z - side * 0.0]);
  }
  // 优先使用 Poly Haven 实拍长椅模型（CC0）
  if (typeof POLY_MODELS !== 'undefined' && POLY_MODELS['painted_wooden_bench']) {
    const bb = polyBBox(POLY_MODELS['painted_wooden_bench']);
    const lenH = Math.max(bb.size.x, bb.size.z);
    const sc = lenH > 0 ? 1.95 / lenH : 1;
    const alongX = bb.size.x >= bb.size.z;
    spots.forEach(([x, z]) => {
      const m = polyClone('painted_wooden_bench');
      if (!m) return;
      const zz = z > 0 ? z - 1.6 : z + 1.6;
      m.scale.setScalar(sc);
      m.position.set(x, -bb.box.min.y * sc, zz);
      m.rotation.y = (alongX ? 0 : Math.PI / 2) + (z > 0 ? Math.PI : 0);
      scene.add(m);
    });
    return;
  }
  const seatGeo = new THREE.BoxGeometry(2.2, 0.14, 0.62);
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a5233, roughness: 0.75 });
  const seats = new THREE.InstancedMesh(seatGeo, wood, spots.length);
  const legGeo = new THREE.BoxGeometry(0.16, 0.46, 0.56);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2e3236, roughness: 0.6, metalness: 0.5 });
  const legs = new THREE.InstancedMesh(legGeo, legMat, spots.length * 2);
  const m4 = new THREE.Matrix4();
  spots.forEach((sp, i) => {
    const [x, z] = sp;
    const zz = z > 0 ? z - 1.6 : z + 1.6;
    m4.makeTranslation(x, 0.5, zz); seats.setMatrixAt(i, m4);
    m4.makeTranslation(x - 0.8, 0.23, zz); legs.setMatrixAt(i * 2, m4);
    m4.makeTranslation(x + 0.8, 0.23, zz); legs.setMatrixAt(i * 2 + 1, m4);
  });
  seats.castShadow = true; legs.castShadow = true;
  scene.add(seats, legs);
}

function buildBollards() {
  const pts = [];
  for (const x of [-297.5, 303.5]) for (let z = -11.4; z <= 11.4; z += 1.9) pts.push([x, z]);
  const geo = new THREE.CylinderGeometry(0.16, 0.2, 1.05, 10);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8e8a82, roughness: 0.7, metalness: 0.15 });
  const inst = new THREE.InstancedMesh(geo, mat, pts.length);
  const m4 = new THREE.Matrix4();
  pts.forEach((p, i) => { m4.makeTranslation(p[0], 0.55, p[1]); inst.setMatrixAt(i, m4); });
  inst.castShadow = true;
  scene.add(inst);
}

/* 中街大果雪糕雕塑 */
function buildPopsicleStatue() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 2.6), MAT.stoneDark);
  base.position.y = 0.45; base.castShadow = true; base.receiveShadow = true; g.add(base);
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.25, 2.1), MAT.stoneWhite);
  base2.position.y = 1.0; g.add(base2);
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.1, 0.16), new THREE.MeshStandardMaterial({ color: 0xc9a56b, roughness: 0.8 }));
  stick.position.y = 1.65; g.add(stick);
  const cream = new THREE.MeshStandardMaterial({ color: 0xf7e6bf, roughness: 0.55 });
  const choc = new THREE.MeshStandardMaterial({ color: 0x5a3320, roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 1.5, 6, 16), cream);
  body.position.y = 3.3; body.scale.set(1, 1, 0.55); body.castShadow = true; g.add(body);
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 0.62, 6, 16), choc);
  coat.position.y = 3.86; coat.scale.set(1, 1, 0.58); coat.castShadow = true; g.add(coat);
  // 咬一口
  const bite = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), new THREE.MeshStandardMaterial({ color: 0xead6ae, roughness: 0.7 }));
  bite.position.set(0.62, 4.18, 0.25); g.add(bite);
  // 小牌子
  const sm = new THREE.MeshStandardMaterial({ map: plaqueTexture('中街大果'), roughness: 0.6, emissive: 0xffffff, emissiveMap: plaqueTexture('中街大果'), emissiveIntensity: 0 });
  nightMats.push(sm);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.72), sm);
  sign.position.set(0, 0.5, 1.31); g.add(sign);
  g.position.set(-21, 0, 8.2);
  g.rotation.y = Math.PI;   // 朝向步行街中心
  scene.add(g);
  addBoxCollider(-21, 8.2, 2.6, 2.6, 5);
}

/* ============================================================
 *  LED 动态大屏
 * ============================================================ */
function makeLedScreen(cx, cy, cz, w, h, rotY, messages, colors) {
  const c = makeCanvas(768, 192), x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(cx, cy, cz);
  mesh.rotation.y = rotY || 0;
  // 外框
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, h + 0.7, 0.35), MAT.metalDark);
  frame.position.set(cx, cy, cz); frame.rotation.y = rotY || 0;
  frame.translateZ(-0.22);
  scene.add(frame, mesh);
  dynamicScreens.push({ canvas: c, tex, messages, colors: colors || ['#ff2d55', '#ffcc00', '#00c2ff', '#7cff6b'] });
}

let _ledLast = -1;
function updateLedScreens(t) {
  if (t - _ledLast < 0.05) return;   // 约 20fps 刷新，降低 CPU 占用
  _ledLast = t;
  for (const s of dynamicScreens) {
    const c = s.canvas, x = c.getContext('2d');
    const W = c.width, H = c.height;
    const bg = x.createLinearGradient(0, 0, W, H);
    const hue = (t * 18) % 360;
    bg.addColorStop(0, `hsl(${hue}, 85%, 28%)`);
    bg.addColorStop(1, `hsl(${(hue + 70) % 360}, 90%, 16%)`);
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    // 点阵装饰
    x.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < W; i += 8) x.fillRect(i, 0, 2, H);
    const msg = s.messages.join('   ★   ') + '   ★   ';
    x.font = `900 92px ${FONT_SANS}`;
    x.textBaseline = 'middle';
    const tw = x.measureText(msg).width;
    const off = (t * 120) % tw;
    x.fillStyle = '#fff6c8';
    x.shadowColor = '#ffcc33'; x.shadowBlur = 18;
    x.fillText(msg, -off, H / 2 + 4);
    x.fillText(msg, tw - off, H / 2 + 4);
    x.shadowBlur = 0;
    s.tex.needsUpdate = true;
  }
}

/* ============================================================
 *  昼夜循环
 * ============================================================ */
const _skyTopDay = new THREE.Color(0x2a6ad0), _skyTopNight = new THREE.Color(0x050a1a), _skyTopDusk = new THREE.Color(0x3b3a7e);
const _skyBotDay = new THREE.Color(0xa9cdf5), _skyBotNight = new THREE.Color(0x0e1730), _skyBotDusk = new THREE.Color(0xff9a55);
const _fogDay = new THREE.Color(0xbdd7f2), _fogNight = new THREE.Color(0x0b1326), _fogDusk = new THREE.Color(0xe8a46c);
const _sunDay = new THREE.Color(0xfff2d8), _sunDusk = new THREE.Color(0xff8a3c), _moon = new THREE.Color(0x9fb6ff);
const _hemiDay = new THREE.Color(0xd6e7ff), _hemiNight = new THREE.Color(0x25386a);
const _tmpA = new THREE.Color(), _tmpB = new THREE.Color();

function mixEnv(colDay, colNight, colDusk, day, dusk, out) {
  out.copy(colNight).lerp(colDay, day);
  return out.lerp(colDusk, dusk * 0.62);
}

function updateEnvironment(dt) {
  envState.time = (envState.time + dt / 600) % 1;   // 10 分钟 = 一昼夜
  const theta = (envState.time - 0.25) * TAU;
  const el = Math.sin(theta);
  const day = smoothstep(-0.10, 0.22, el);
  const dusk = clamp(1 - Math.abs(el) / 0.32, 0, 1);
  const night = 1 - day;
  envState.day = day; envState.night = night; envState.dusk = dusk;
  const sd = envState.sunDir.set(Math.cos(theta), el, 0.38).normalize();

  // 天空颜色
  mixEnv(_skyTopDay, _skyTopNight, _skyTopDusk, day, dusk, skyUniforms.topColor.value);
  mixEnv(_skyBotDay, _skyBotNight, _skyBotDusk, day, dusk, skyUniforms.bottomColor.value);
  skyUniforms.sunDir.value.copy(sd).normalize();
  mixEnv(_sunDay, _sunDay, _sunDusk, day, dusk, skyUniforms.sunColor.value);

  // 雾
  mixEnv(_fogDay, _fogNight, _fogDusk, day, dusk, scene.fog.color);
  scene.fog.near = lerp(40, 170, day);
  scene.fog.far = lerp(520, 980, day);

  // 太阳 / 月亮主光
  const lightDir = el > -0.02 ? sd : new THREE.Vector3(-sd.x, Math.max(0.25, -sd.y), 0.45).normalize();
  sunLight.position.copy(sunTargetObj.position).addScaledVector(lightDir, 220);
  if (el > -0.02) {
    sunLight.color.copy(_sunDay).lerp(_sunDusk, dusk * 0.85);
    sunLight.intensity = lerp(0.25, 2.7, day);
  } else {
    sunLight.color.copy(_moon);
    sunLight.intensity = 0.32;
  }
  hemiLight.color.copy(_tmpA.copy(_hemiNight).lerp(_hemiDay, day));
  hemiLight.intensity = lerp(0.26, 0.62, day);
  const fill = scene.getObjectByName('nightFill');
  if (fill) fill.intensity = 0.25 * night;

  // 星空
  starsPoints.material.opacity = clamp(night * 1.2 - 0.1, 0, 1) * (1 - dusk * 0.5);

  // 太阳光晕
  sunSprite.position.copy(sd).multiplyScalar(1300);
  sunSprite.material.opacity = smoothstep(-0.12, 0.02, el) * lerp(1, 0.75, dusk);
  sunSprite.material.color.copy(_tmpB.set(0xffffff).lerp(_tmpB.clone().set(0xff8a3c), dusk * 0.8));
  sunSprite.scale.setScalar(lerp(160, 260, dusk));

  // 云层颜色随昼夜变化
  if (cloudDome) {
    cloudDome.position.set(camera.position.x, 0, camera.position.z);
    cloudDome.rotation.y += dt * 0.0022;
    _tmpA.set(0xffffff).lerp(_tmpB.set(0xffab86), dusk * 0.85);
    cloudDome.material.color.copy(_tmpA.lerp(_tmpB.set(0x27344c), night * 0.85));
    cloudDome.material.opacity = 0.92 - night * 0.34;
  }

  // 自发光材质
  for (let i = 0; i < nightMats.length; i++) nightMats[i].emissiveIntensity = (night * 1.15 + dusk * 0.22) * (nightMats[i].userData.emis || 1);
  if (MAT.lampHead) MAT.lampHead.emissiveIntensity = 0.15 + night * 4.4;
  if (MAT.lanternBody) MAT.lanternBody.emissiveIntensity = 0.22 + night * 1.65;
  for (let i = 0; i < pointLights.length; i++) pointLights[i].intensity = night * 6;
  // 环境反射强度随日夜变化（夜晚降低，避免夜景被环境贴图照亮）
  const envK = 0.14 + 0.86 * day;
  if (Math.abs(envK - _lastEnvK) > 0.012) {
    _lastEnvK = envK;
    for (let i = 0; i < envMats.length; i++) envMats[i].envMapIntensity = envMats[i].userData._envBase * envK;
  }

  updateLedScreens(performance.now() / 1000);
}

/* 收集参与环境反射的材质，夜晚统一减弱 envMapIntensity */
let envMats = [], _lastEnvK = 1;
function collectEnvMats() {
  // 分区补建时只追加新材质，保留已收集的环境反射。
  scene.traverse(o => {
    if (!o.isMesh) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) {
      if (m && m.envMapIntensity !== undefined && m.userData._envBase === undefined) {
        m.userData._envBase = m.envMapIntensity;
        envMats.push(m);
        m.envMapIntensity *= _lastEnvK;
      }
    }
  });
}

/* 每帧：让阴影相机跟随焦点，并把夜间点光源分配到最近的路灯 */
let _lampTimer = 0;
function updateEnvFocus(focus, dt) {
  sunTargetObj.position.set(focus.x, 0, focus.z);
  sunLight.position.copy(sunTargetObj.position).addScaledVector(
    envState.sunDir.y > -0.02 ? envState.sunDir : new THREE.Vector3(-envState.sunDir.x, Math.max(0.25, -envState.sunDir.y), 0.45).normalize(), 220);
  if (envState.night < 0.05) return;
  _lampTimer -= dt;
  if (_lampTimer > 0) return;
  _lampTimer = 0.4;
  // 找到最近 6 盏灯
  const best = [];
  for (let i = 0; i < lampPositions.length; i++) {
    const lp = lampPositions[i];
    const d = (lp[0] - focus.x) ** 2 + (lp[2] - focus.z) ** 2;
    if (best.length < 6) { best.push({ d, lp }); best.sort((a, b) => a.d - b.d); }
    else if (d < best[5].d) { best[5] = { d, lp }; best.sort((a, b) => a.d - b.d); }
  }
  for (let i = 0; i < pointLights.length; i++) {
    const pl = pointLights[i];
    if (best[i]) { pl.position.set(best[i].lp[0], 6.0, best[i].lp[2]); pl.userData.on = true; }
    else pl.userData.on = false;
  }
}
