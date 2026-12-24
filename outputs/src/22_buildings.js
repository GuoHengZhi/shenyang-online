// 实景建筑共用局部坐标。正面朝 +Z，装饰按材质合并。
function streetKit(name, x, z, yaw = 0) {
  const g = new THREE.Group(), batches = new Map();
  g.name = name; g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
  function mesh(geo, mat, x, y, z, angle = 0) {
    const obj = new THREE.Mesh(geo, mat);
    obj.position.set(x,y,z); obj.rotation.y = angle;
    obj.castShadow = obj.receiveShadow = !mat.isMeshBasicMaterial;
    g.add(obj); return obj;
  }
  function paint(color, glow = 0) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.46, emissive: color, emissiveIntensity: 0 });
    if (glow) { mat.userData.emis = glow; nightMats.push(mat); }
    return mat;
  }
  function box(mat,x,y,z,w,h,d) {
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push({x,y,z,w,h,d});
  }
  function finish() {
    for (const [mat, parts] of batches) mesh(mergeBoxesToGeometry(parts),mat,0,0,0);
  }
  function photo(key, power = 0.48) {
    const map = ctex(PHOTO_IMG[key], {repeat:false});
    if (power < 0) return new THREE.MeshBasicMaterial({map, toneMapped:false});
    const mat = emissiveSignMat(map); mat.userData.emis = power; mat.color.setScalar(.62);
    mat.alphaTest = 0.45; return mat;
  }
  function panel(mat,x,y,z,w,h,angle = 0) {
    return mesh(new THREE.PlaneGeometry(w,h),mat,x,y,z,angle);
  }
  return { g,mesh,paint,box,finish,photo,panel };
}

function buildDeshiStore() {
  // 700CC 背后，位于 x=78 和 104 的两排灯笼之间。局部 +Z 朝西。
  const scale=1.25;
  const {g,mesh,box,paint,panel,photo,finish}=streetKit('德氏制冰厂',86,0,-Math.PI/2);
  g.scale.setScalar(scale);
  const white=paint(0xf4faff,.19), blue=paint(0x0753b5,.24), navy=paint(0x052663,.18);
  const light=paint(0xbdeaff,1.2);
  function oval(mat,x,y,z,w,h,d) {
    mesh(new THREE.SphereGeometry(1,24,16),mat,x,y,z).scale.set(w,h,d);
  }
  function tube(mat,points,r) {
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    mesh(new THREE.TubeGeometry(path,32,r,10,false),mat,0,0,0);
  }
  function drum(mat,y,r,h,base=r) {
    mesh(new THREE.CylinderGeometry(r,base,h,64),mat,0,y,0);
  }
  drum(white,1.69,2.38,3.38,1.96);
  for(let i=0;i<4;i++) drum(blue,.38+i*.12,2.07+i*.016,.085);
  drum(white,.94,2.42,.13);
  drum(blue,1.02,2.43,.045);
  oval(blue,0,3.46,0,2.35,1.35,2.35);
  drum(white,3.43,3.12,.24);
  drum(light,3.29,3.02,.05);
  mesh(new THREE.TorusGeometry(3.06,.15,12,64),white,0,3.46,0).rotation.x=Math.PI/2;
  function label(inverse) {
    const c=makeCanvas(1024,210),ctx=c.getContext('2d');
    ctx.fillStyle=inverse?'#064395':'#f5fbff';ctx.fillRect(0,0,1024,210);
    ctx.fillStyle=inverse?'white':'#064395';ctx.textAlign='center';
    ctx.font='900 160px '+FONT_SANS;ctx.fillText('德氏制冰厂',512,158);
    const m=emissiveSignMat(ctex(c,{repeat:false}));m.userData.emis=.7;return m;
  }
  const sign=label(false), strip=label(true), windowMat=photo('deshiWindow',.75);
  for(const side of [-1,1]){
    const a=side>0?0:Math.PI;
    box(blue,0,1.94,side*2.02,2.55,1.83,.58);
    panel(windowMat,0,1.74,side*2.32,2.28,1.39,a);
    panel(strip,0,2.65,side*2.35,2.56,.52,a);
    box(white,0,1,side*2.31,2.72,.09,.56);
    box(blue,0,1.045,side*2.56,2.72,.04,.07);
    for(const x of [-1.48,1.48]) box(white,x,3.88,side*2.25,.08,.78,.08);
    box(white,0,4.28,side*2.25,4.26,.91,.21);
    panel(sign,0,4.28,side*2.362,4.22,.87,a);
  }
  // 白帽店员和六色旋纹甜筒
  const scoops=[0x00865c,0xffc721,0xe82448,0x14cbe4,0x572644,0xff4184].map(c=>paint(c,.12));
  const cone=paint(0xcb8442);
  function mascot(x,y,z,k) {
    function ball(m,u,v,w,r,h,d){oval(m,x+k*u,y+k*v,z+k*w,k*r,k*h,k*d);}
    for(const s of [-1,1]){
      ball(blue,s*.11,.25,0,.084,.25,.087);
      ball(white,s*.11,.075,.05,.108,.075,.16);
      ball(navy,s*.064,1.25,.188,.016,.042,.018);
    }
    ball(white,0,.69,0,.252,.46,.19);
    ball(blue,0,.62,0,.26,.045,.2);
    ball(white,0,1.22,0,.218,.224,.203);
    ball(white,0,1.405,0,.24,.135,.23);
    ball(blue,0,1.36,.092,.242,.037,.22);
    function line(m,pts,r){tube(m,pts.map(([u,v,w])=>[x+k*u,y+k*v,z+k*w]),k*r);}
    line(navy,[[-.08,1.17,.19],[0,1.13,.19],[.08,1.17,.19]],.009);
    line(blue,[[-.17,.94,0],[-.29,.78,0],[-.32,.52,.06]],.07);
    line(blue,[[.18,.94,0],[.42,.96,0],[.52,1.15,.06]],.07);
    ball(white,-.32,.48,.06,.086,.102,.09);
    ball(white,.52,1.17,.06,.09,.1,.09);
    mesh(new THREE.CylinderGeometry(.132*k,.015*k,.39*k,20),cone,x+.52*k,y+1.33*k,z+.06*k);
    scoops.forEach((m,i)=>ball(m,.52,1.54+i*.102,.06,.153-i*.011,.093,.15-i*.011));
    ball(scoops[5],.52,2.105,.06,.048,.092,.05);
  }
  mascot(0,4.76,0,1.12);
  for(const x of [-2.28,-.22]){
    for(const z of [3.57,4.04])box(blue,x,.25,z,.085,.5,.085);
    box(blue,x,.78,3.56,.075,.65,.075);
  }
  for(let i=0;i<4;i++)box(blue,-1.25,.49,3.57+i*.153,2.3,.06,.13);
  for(let i=0;i<3;i++)box(blue,-1.25,.71+i*.155,3.57,2.3,.106,.065);
  mascot(-1.72,.04,5.05,1.92/scale);
  addCircleCollider(86-5.05*scale,-1.72*scale,.5);
  tube(blue,[[-3.65,.1,4.4],[-3.42,2.8,4.4],[-2.22,4.62,4.4],[0,5.32,4.4],[2.22,4.62,4.4],[3.42,2.8,4.4],[3.65,.1,4.4]],.105);
  for(const s of [-1,1]){
    oval(blue,s*3.65,.05,4.4,.51,.53,.51);
    oval(white,s*3.28,.04,4.65,.34,.3,.34);
    addCircleCollider(86-4.4*scale,s*3.65*scale,.56*scale);
  }
  finish();
  addCircleCollider(86,0,2.43*scale);
  addBoxCollider(86-4*scale,-1.25*scale,1.12*scale,2.42*scale,1.9*scale);
  mapData.buildings.push({x:86,z:0,w:5*scale,d:5*scale,name:'德氏制冰厂',color:'#126aca',major:true});
}

// 北侧马家烧麦，七开间，正门沿街居中。
function buildMajiaShaomai(s) {
  const cx=(s.x0+s.x1)/2, width=s.x1-s.x0;
  const {g,box,mesh,paint,panel,finish}=streetKit(s.name,cx,-14);
  const red=paint(0x982d21), wood=paint(0x50271d), gold=paint(0xd59c48,.22);
  const stone=paint(0x948e84), plaster=paint(0xe3d3b8), glass=paint(0xbf8852,.82);
  const green=paint(0x204a46), tile=paint(0x35434a);
  box(plaster,0,7,-15.9,width-.2,14,30.2);
  // 门洞留出四米净宽，石墙裙只铺到门框两侧。
  for(const side of [-1,1]) box(stone,side*(width+4)/4,.46,-15.6,(width-4)/2,.92,30.8);
  const pillar=new THREE.CylinderGeometry(.22,.26,16,16);
  const lamp=new THREE.SphereGeometry(.42,16,12);
  for (let floor=0;floor<3;floor++) {
    const base=[0,5.8,10][floor], top=[5.8,10,14][floor];
    const sill=base+.92, head=top-(floor ? .64 : 1.66);
    for(let i=-3;i<=3;i++) {
      const x=i*4.4, door=!floor && !i, bottom=door ? .16 : sill;
      box(wood,x,(bottom+head)/2,-.47,4.04,head-bottom,.28);
      for(const side of [-1,1]) {
        const mid=x+side*.94, low=door ? 1 : bottom+.14, high=head-.14;
        box(glass,mid,(low+high)/2,-.31,1.72,high-low,.06);
        for(const dx of [-.58,-.29,0,.29,.58])
          box(wood,mid+dx,(low+high)/2,-.255,.045,high-low,.07);
        for(const y of [low+.23,low+.46,high-.46,high-.23])
          box(wood,mid,y,-.25,1.74,.05,.08);
        if(door) box(gold,side*.14,1.68,-.18,.075,.68,.12);
      }
      if(!door) box(stone,x,sill,-.36,4.15,.15,.52);
    }
    for(let i=-3.5;i<=3.5;i++) {
      const x=i*4.4;
      const col=mesh(pillar,red,x,(base+top)/2,.03);
      col.scale.y=(top-base)/16;
      box(stone,x,base+.24,.03,.67,.48,.67);
      for(const y of [base+.54,top-.72]) box(gold,x,y,.03,.53,.09,.53);
      for(let j=0;j<3;j++) box(j===1?green:red,x,top-.59+j*.17,.22+j*.12,.68+j*.52,.18,.75+j*.29);
    }
    box(wood,0,top-.49,-.27,31.7,.95,1.05);
    box(green,0,top-.31,.55,31.8,.46,.7);
    box(gold,0,top-.48,.92,31.8,.055,.06);
    if(floor<2) {
      const eave=makeHipRoof(32,4,.88,.89,MAT.roofGrey,{ridge:false});
      eave.position.set(0,top,-.55); g.add(eave);
    }
  }
  const roof=makeHipRoof(32,32.6,4,.69,MAT.roofGrey,{ridgeMat:tile});
  roof.position.set(0,14,-14.7); g.add(roof);
  box(wood,0,4.8,-.29,31.7,1.5,.87);
  box(wood,0,4.42,.64,7.48,2.38,.48);
  panel(emissiveSignMat(plaqueTexture(s.name)),0,4.42,.9,7.25,2.2);
  for(const x of [-13.2,-4.4,4.4,13.2]) {
    box(gold,x,5.04,1,.045,.56,.045);
    mesh(lamp,MAT.lanternBody,x,4.33,1).scale.y=1.18;
    for(const y of [3.86,4.8]) box(gold,x,y,1,.33,.1,.33);
    box(red,x,3.64,1,.07,.4,.07);
  }
  box(stone,0,.09,.28,4.2,.18,1.08);
  finish();
  addBoxCollider(cx,-29.35,width,31.3,18);
  mapData.buildings.push({x:cx,z:-29.5,w:width,d:31,color:'#994535',name:s.name,major:true});
}

const teaStoreX = 50;
function build700CCStore() {
  // 沿街方向布置，南北两侧各留约十米通道。
  const {box,mesh,paint,panel,photo,finish} = streetKit('700CC',teaStoreX,0,-Math.PI/2);
  const teal=paint(0x007978,0.32), mint=paint(0x7fc9bd,0.45), deep=paint(0x023334,0.15);
  const logo=photo('tea',0.95), order=photo('order',0.8), band=photo('teaBand',0.8);
  box(deep,0,3.6,-1,5.4,7.2,7);
  function round(r,y,h,mat) {
    mesh(new THREE.CylinderGeometry(r,r,h,48),mat,0,y,2.5);
    box(mat,0,y,-1,2*r,h,7);
  }
  round(2.7,3.6,7.2,deep);
  for(const [y,r,h,m] of [[3.05,3.05,.19,mint],[3.27,3.04,.32,teal],[3.5,3.05,.08,mint],[4.12,3,.07,mint],[7.28,3.18,.28,mint],[7.48,3.13,.14,teal],[7.61,3.2,.12,mint]]) round(r,y,h,m);
  for(const side of [-1,1]) {
    for(let i=0;i<43;i++) box(teal,side*2.73,3.63,-4.45+i*.163,.14,7.19,.065);
    panel(order,side*2.84,1.5,-1,5.6,2.78,side*Math.PI/2);
    panel(logo,side*2.85,5.66,-1,3.65,2.91,side*Math.PI/2);
    panel(band,side*3.055,3.29,-1,6.9,.41,side*Math.PI/2);
    for (let i=0;i<24;i++) box(mint,side*2.97,3.8,-4.4+i*.295,.045,.64,.045);
  }
  const ribs=[];
  for(let i=0;i<=54;i++){
    const a=Math.PI*(i/54-.5);
    ribs.push({x:2.74*Math.sin(a),y:3.6,z:2.5+2.74*Math.cos(a),w:.072,h:7.2,d:.072});
  }
  mesh(mergeBoxesToGeometry(ribs),teal,0,0,0);
  mesh(new THREE.CylinderGeometry(3.03,3.03,.51,42,1,true,-.96,1.92),band,0,3.86,2.5);
  mesh(new THREE.CylinderGeometry(2.83,2.83,2.65,42,1,true,-.96,1.92),order,0,1.52,2.5);
  panel(logo,0,5.58,-4.54,3.45,2.96,Math.PI);
  panel(order,0,1.49,-4.54,4.97,2.82,Math.PI);
  // 将实拍挥手人偶沿凸面投影，让侧视角也有纵深。
  const relief=new THREE.PlaneGeometry(3.65,3.48,48,42), v=relief.attributes.position;
  for(let i=0;i<v.count;i++) v.setZ(i,1.04*Math.sqrt(Math.max(0,1-(v.getX(i)/1.88)**2-(v.getY(i)/1.93)**2)));
  relief.computeVertexNormals();
  const wave=photo('wave',.67); wave.side=THREE.DoubleSide;
  mesh(relief,wave,0,5.67,5.12);
  finish();
  addBoxCollider(teaStoreX+1,0,7,5.55,7.7); addCircleCollider(teaStoreX-2.5,0,2.79);
  mapData.buildings.push({x:teaStoreX,z:0,w:9.7,d:5.5,color:'#31babc',name:'700CC',major:true});
}

// 小东路与东顺城街交会处，弧形入口朝西北。
function buildNewMart() {
  const {box,paint,mesh,panel,finish}=streetKit('大商新玛特',338,22,Math.PI/2);
  const pearl=paint(0xe4e5e1,.13), steel=paint(0x334555), light=paint(0xffdda0,1.65);
  const quarter=Math.PI/2;
  function arc(mat,r,y,h,cap=false) {
    mesh(new THREE.CylinderGeometry(r,r,h,32,1,!cap,quarter,quarter),mat,0,y,0);
  }
  box(steel,-14,16,7.5,28,32,31);
  box(steel,4,16,11.5,8,32,23);
  const wall=(w,n)=>customTiledMat(newMartWallTexture(),w,25,w/n,5,{roughness:.23,metalness:.32});
  panel(wall(28,4),-14,18.5,-8.02,28,25,Math.PI);
  panel(wall(23,3),8.02,18.5,11.5,23,25,quarter);
  arc(wall(4*Math.PI,2),8,18.5,25);
  panel(shopfrontMaterial(2,3),-14,2.6,-8.04,28,5.2,Math.PI);
  panel(shopfrontMaterial(2,2),8.04,2.6,11.5,23,5.2,quarter);
  arc(shopfrontMaterial(2,1),8,2.6,5.2);
  function band(mat,y,h,out) {
    box(mat,-14,y,-8-out/2,28,h,out);
    box(mat,8+out/2,y,11.5,out,h,23);
    arc(mat,8+out,y,h,true);
  }
  for(const y of [11,16,21,26]) band(pearl,y,.17,.22);
  band(pearl,31.5,1,.36);
  band(steel,5.59,.86,1.65);
  band(light,5.36,.085,1.68);
  band(pearl,5.87,.31,1.7);
  for(let i=0;i<=8;i++){
    const t=i*quarter/8;
    box(pearl,8.04*Math.cos(t),2.6,-8.04*Math.sin(t),.14,5.2,.14);
    box(light,8.85*Math.cos(t),5.12,-8.85*Math.sin(t),.32,.09,.32);
  }
  for(let i=1;i<=8;i++) box(pearl,-3.48*i,2.6,-8.1,.24,5.2,.34);
  for(let i=1;i<=6;i++) box(pearl,8.1,2.6,3.8*i,.34,5.2,.24);
  // 弧形入口的双开玻璃门沿圆弧切线排列。
  const glass=paint(0x284058,.24);
  for(const i of [2.5,3.5,4.5,5.5]){
    const t=i*quarter/8;
    function doorPart(mat,u,y,r,w,h,d) {
      mesh(new THREE.BoxGeometry(w,h,d),mat,
        r*Math.cos(t)+u*Math.sin(t),y,u*Math.cos(t)-r*Math.sin(t),quarter+t);
    }
    doorPart(glass,0,2,8.07,1.46,4,.09);
    doorPart(steel,0,4.05,8.12,1.57,.18,.25);
    doorPart(light,i % 2 === .5 ? .55 : -.55,1.62,8.2,.046,.86,.08);
  }
  const logo=emissiveSignMat(newMartLogoTexture());
  logo.alphaTest=.35; logo.userData.emis=1.2;
  box(pearl,-12,27.7,-8.25,16,6.25,.52);
  panel(logo,-12,27.7,-8.53,15,5.63,Math.PI);
  box(pearl,8.24,27.7,10,.52,6.25,15);
  panel(logo,8.53,27.7,10,14,5.25,quarter);
  const entry=emissiveSignMat(signTexture('大商新玛特','blue','NEW MART'));
  mesh(new THREE.CylinderGeometry(8.15,8.15,2.4,24,1,true,quarter+.18,quarter-.36),entry,0,7.3,0);
  finish();
  addBoxCollider(345.5,36,31,28,32);
  addBoxCollider(349.5,18,23,8,32);
  addCircleCollider(338,22,8);
  mapData.buildings.push({x:345.5,z:32,w:31,d:36,color:'#517da0',name:'大商新玛特',major:true});
}

function buildDumplingHouse() {
  const {box,paint,photo,panel,finish}=streetKit('老边饺子馆',66,-14,Math.PI);
  const stone=paint(0xd3cbb6), red=paint(0x971716,.2);
  box(stone,5,12,15.5,10,24,31);
  box(red,15,9.5,15.5,10,19,31);
  panel(photo('dumplingSide',.44),-.02,14,15.5,30.95,20,-Math.PI/2);
  panel(photo('dumplingSign',.61),5,14,-.06,9.94,20,Math.PI);
  const lattice=photo('dumplingWall',.5); lattice.map.offset.y=.28; lattice.map.repeat.y=.72;
  panel(lattice,15,11.5,-.08,10,15,Math.PI);
  panel(shopfrontMaterial(1,2),10,2,-.05,20,4,Math.PI);
  panel(shopfrontMaterial(1,2),-.05,2,15.5,31,4,-Math.PI/2);
  box(red,5,24,15.5,10.65,.48,31.6);
  box(red,15,19,15.5,10.5,.44,31.6);
  for(const y of [3.95,4.34]) box(red,10,y,-.12,20,.2,.6);
  for(const x of [0,10,19.9]) box(red,x,2,-.14,.35,4,.53);
  // 深色窗棂和挑檐在转角形成连续的阴影。
  const bronze=paint(0x55322a),gold=paint(0xffc65d,1.1);
  for(let i=1;i<10;i++) box(bronze,-.15,2,3.1*i,.26,4,.12);
  for(let i=1;i<10;i++) box(bronze,2*i,1.95,-.13,.11,3.9,.24);
  box(bronze,-.46,4.08,15.3,1.32,.32,31.4);
  box(gold,-1.13,4.08,15.3,.04,.07,31.4);
  box(bronze,14.95,5.76,-.46,10.1,.28,1.42);
  box(gold,14.95,5.76,-1.18,10.1,.075,.04);
  for(let i=0;i<12;i++) box(red,10.2+i*.87,12.35,-.16,.085,12.7,.21);
  panel(emissiveSignMat(plaqueTexture('老边饺子馆')),14.9,4.63,-.52,9.7,2.05,Math.PI);
  finish(); addBoxCollider(56,-29.5,20,31,24);
  mapData.buildings.push({x:56,z:-29.5,w:20,d:31,color:'#a34437',name:'老边饺子馆',major:true});
}

function buildIceShop() {
  const {box,paint,photo,panel,finish}=streetKit('中街冰点',-31,-14);
  box(paint(0x9b6c53),0,9.5,-15.5,18,19,31);
  panel(photo('iceShop',.55),0,11.2,.05,18,15.6);
  panel(shopfrontMaterial(1,2),0,1.72,.05,18,3.44);
  const stone=paint(0xc9b58a);
  for(const x of [-8.85,-2.54,4.12,8.85]) box(stone,x,1.73,.1,.5,3.46,.48);
  for(const y of [3.48,18.98]) box(stone,0,y,.1,18,.25,.61);
  finish(); addBoxCollider(-31,-29.5,18,31,19);
  mapData.buildings.push({x:-31,z:-29.5,w:18,d:31,color:'#ac7859',name:'中街冰点',major:true});
}

function buildPinkStore() {
  const {box,mesh,paint,panel,photo,finish,g:meshParent}=streetKit('MINISO LAND',36,-14);
  const pink=paint(0xd59387,.26), rose=paint(0xb66154,.25), tile=paint(0x793b39,.16);
  box(pink,0,3,-15.5,20,6,31);
  box(pink,0,16,-15.8,17.6,20,27);
  panel(photo('pink',.56),0,16,-2.28,17.6,20);
  // 朝阳街一侧也有展示橱窗，围绕转角延续粉色立面。
  const brand=photo('shop',.95);
  panel(shopfrontMaterial(2,3),-10.04,1.88,-15.5,30.9,3.76,-Math.PI/2);
  for(let i=0;i<=8;i++) box(rose,-10.1,1.9,-.15-3.83*i,.27,3.8,.24);
  box(rose,-10.15,3.83,-15.5,.48,.16,31);
  const sideGlass=facadeMaterial('glass',0,4,11,{});
  for(const z of [-5,-11,-17,-23]) {
    panel(sideGlass,-8.86,14,z,4,11,-Math.PI/2);
    for(const y of [8.45,14,19.55]) box(rose,-8.92,y,z,.42,.18,4.4);
  }
  panel(brand,-8.91,22,-14,13,2.5,-Math.PI/2);
  for(const side of [-1,1]) {
    panel(brand,side*10.02,4.32,-6,8,1.64,side*Math.PI/2);
    for(const z of [-3,-7,-11,-15,-19,-23,-27]) box(rose,side*8.83,16,z,.31,20,.35);
    for(const x of [3.84,8.59]) box(rose,x*side,12,-2.18,.24,12,.32);
    box(rose,side*6.28,17.55,-2,5.1,.27,1.4);
    panel(brand,side*6.28,18.05,-1.28,5.1,1.02);
    box(rose,side*4.48,2.08,.1,.41,4.16,.46);
    const roof=makeHipRoof(5.4,2.3,.9,.83,tile,{ridge:false});
    roof.position.set(side*7.25,4.35,0); meshParent.add(roof);
  }
  for(const y of [5.62,6,25.65,26.1]) box(y===26.1?tile:rose,0,y,y<7?-15.4:-15.8,y<7?20:18.8,.32,y<7?31.6:28.9);
  panel(shopfrontMaterial(2,2),0,1.89,.03,19.85,3.78);
  panel(brand,0,4.5,.39,8.6,1.54);
  panel(brand,0,25.71,-1.23,8.5,1.26);
  for(const side of [-1,1]) {
    const eave=mesh(new THREE.BoxGeometry(5.38,.33,1.6),tile,side*2.38,5.96,.3);
    eave.rotation.z=-side*.43;
  }
  finish(); addBoxCollider(36,-29.5,20,31,26);
  mapData.buildings.push({x:36,z:-29.5,w:20,d:31,color:'#e89a90',name:'MINISO LAND',major:true});
}

/* ============================================================
 *  沈阳 Online · 中街篇  —— 22 沿街商铺 / 商场 / 远景楼群
 *  商业楼 = 底层橱窗 + 上部立面（高楼退台）+ 装饰线条合并批次（勒脚/壁柱/雨棚/檐口/设备间）
 *           + 入口雨棚立柱 + 遮阳棚 + 屋顶招牌 / LED + 老字号坡屋顶与红灯笼
 * ============================================================ */
const mapData = { buildings: [], landmarks: [] };
const AC_UNITS = [];   // 立体空调外机 {x,y,z,ry}
const PIPES = [];      // 立面落水管 {x,z,y0,y1}
const TANKS = [];      // 住宅屋顶水箱 [x,y,z]

function emissiveSignMat(tex) {
  const m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, roughness: 0.5, metalness: 0.08 });
  nightMats.push(m);
  return m;
}

function faceInfo(face) {
  // 返回 [nx, nz, rotY]
  if (face === 'z+') return [0, 1, 0];
  if (face === 'z-') return [0, -1, Math.PI];
  if (face === 'x+') return [1, 0, Math.PI / 2];
  return [-1, 0, -Math.PI / 2];
}

const AWNING_COLORS = { red: '#b3211f', gold: '#b98a1e', black: '#23262b', white: '#e9e4d8', blue: '#1f5aa8', green: '#1f7a4a', purple: '#5b2a86', orange: '#e06a12' };
const _awningMats = {};
function awningMat(style) {
  const col = AWNING_COLORS[style] || '#b3211f';
  if (!_awningMats[col]) _awningMats[col] = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 });
  return _awningMats[col];
}

function customTiledMat(tex, w, h, tileW, tileH, opt) {
  opt = opt || {};
  const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(Math.max(1, w / tileW), Math.max(1, h / tileH));
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: opt.roughness !== undefined ? opt.roughness : 0.5, metalness: opt.metalness !== undefined ? opt.metalness : 0.25, envMapIntensity: 0.6 });
  nightMats.push(m);
  return m;
}

function addBoxBatch(items, mat) {
  if (!items.length) return null;
  const m = new THREE.Mesh(mergeBoxesToGeometry(items), mat);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  return m;
}

/* ---------- 屋顶广告牌 ---------- */
function addBillboard(cx, cz, yBottom, w, h, rotY, title, sub, c1, c2, fg) {
  const tex = billboardTexture(title, sub, c1, c2, fg);
  const mat = emissiveSignMat(tex);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, h + 0.8, 0.5), MAT.metalDark);
  frame.position.set(cx, yBottom + h / 2, cz); frame.rotation.y = rotY; frame.castShadow = true;
  const nx = Math.sin(rotY), nz = Math.cos(rotY);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(cx + nx * 0.3, yBottom + h / 2, cz + nz * 0.3); mesh.rotation.y = rotY;
  const tx = Math.cos(rotY), tz = -Math.sin(rotY);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, h * 0.5 + 0.8, 0.45), MAT.metalDark);
    leg.position.set(cx + tx * s * w * 0.3, yBottom - h * 0.2, cz + tz * s * w * 0.3);
    scene.add(leg);
  }
  scene.add(frame, mesh);
}

/* ---------- 商业楼（底层橱窗 + 上部立面 + 立体装饰 + 招牌） ---------- */
const STYLE_COLORS = { glass: '#6fb7e0', mall: '#e08aa0', office: '#9aa4b0', residential: '#c8b89a', brickOld: '#8a7e74', modern: '#73808c' };

function addCommercial(o) {
  const x0 = o.x0, x1 = o.x1, z0 = o.z0, z1 = o.z1;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, h = o.h;
  const groundH = o.groundH || 4.6;
  const face = o.face || 'z+';
  const [nx, nz, rotY] = faceInfo(face);
  const tx = Math.cos(rotY), tz = -Math.sin(rotY);
  const isZ = (face === 'z+' || face === 'z-');
  const faceLen = isZ ? w : d;
  const frontDist = isZ ? d / 2 : w / 2;
  // 立面坐标：s 沿立面方向，off 为离立面向外的距离
  const P = (s, off) => ({ x: cx + tx * s + nx * (frontDist + off), z: cz + tz * s + nz * (frontDist + off) });
  const dims = (len, depth) => isZ ? [len, depth] : [depth, len];
  const style = o.style, variant = o.variant;
  const grp = new THREE.Group();

  // ---- 底层橱窗 ----
  const repZ = Math.max(1, Math.round(w / 12)), repX = Math.max(1, Math.round(d / 12));
  const sfZ = shopfrontMaterial(variant, repZ), sfX = shopfrontMaterial(variant, repX);
  const gMesh = new THREE.Mesh(new THREE.BoxGeometry(w, groundH, d), [sfX, sfX, MAT.roofDark, MAT.roofDark, sfZ, sfZ]);
  gMesh.position.set(cx, groundH / 2, cz); gMesh.castShadow = true; gMesh.receiveShadow = true; grp.add(gMesh);

  // ---- 上部立面（高楼做退台，形成塔楼 + 裙房轮廓）----
  const hasSetback = h >= 28 && style !== 'mall' && style !== 'brickOld' && !o.noSetback;
  const h1 = hasSetback ? Math.round((h * 0.68) / 3.9) * 3.9 : h;
  const upH1 = Math.max(1.2, h1 - groundH);
  const opt = { bayW: o.bayW, floorH: o.floorH };
  let mX, mZ;
  if (o.customFacade === 'jiuguang') {
    mX = customTiledMat(jiuguangWallTexture(), d, upH1, 8, 8, { roughness: 0.7, metalness: 0.12 });
    mZ = customTiledMat(jiuguangWallTexture(), w, upH1, 8, 8, { roughness: 0.7, metalness: 0.12 });
  } else if (o.customFacade === 'redcn') {
    mX = customTiledMat(redChineseWallTexture(), d, upH1, 8, 4.4, { roughness: 0.6, metalness: 0.08 });
    mZ = customTiledMat(redChineseWallTexture(), w, upH1, 8, 4.4, { roughness: 0.6, metalness: 0.08 });
  } else {
    mX = facadeMaterial(style, variant, d, upH1, opt); mZ = facadeMaterial(style, variant, w, upH1, opt);
  }
  const uMesh = new THREE.Mesh(new THREE.BoxGeometry(w, upH1, d), [mX, mX, MAT.roofDark, MAT.roofDark, mZ, mZ]);
  uMesh.position.set(cx, groundH + upH1 / 2, cz); uMesh.castShadow = true; uMesh.receiveShadow = true; grp.add(uMesh);
  let topH = h1, topW = w, topD = d;
  if (hasSetback) {
    const ins = 2.4, w2 = w - ins * 2, d2 = d - ins * 2, h2 = h - h1, upH2 = Math.max(1.2, h2 - 1.6);
    const mX2 = facadeMaterial(style, variant, d2, upH2, opt), mZ2 = facadeMaterial(style, variant, w2, upH2, opt);
    const tMesh = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), [mX2, mX2, MAT.roofDark, MAT.roofDark, mZ2, mZ2]);
    tMesh.position.set(cx, h1 + h2 / 2, cz); tMesh.castShadow = true; tMesh.receiveShadow = true; grp.add(tMesh);
    topH = h; topW = w2; topD = d2;
  }

  // ---- 装饰线条批次（同一材质 → 合并成 1 个 mesh）----
  const trimMat = style === 'brickOld' ? MAT.trimStone : (style === 'glass' || style === 'modern') ? MAT.trimMetal : style === 'mall' ? MAT.trimLight : style === 'residential' ? MAT.trimWarm : MAT.trimStone;
  const T = [];
  // 勒脚
  T.push({ x: cx, y: 0.22, z: cz, w: w + 0.34, h: 0.44, d: d + 0.34 });
  // 底层顶部挑檐线脚
  { const p = P(0, 0.48), dm = dims(faceLen + 0.2, 1.2); T.push({ x: p.x, y: groundH + 0.06, z: p.z, w: dm[0], h: 0.3, d: dm[1] }); }
  // 入口雨棚 + 两根立柱
  const cw = Math.min(faceLen * 0.34, 11);
  {
    const p = P(0, 1.05), dm = dims(cw, 2.3);
    T.push({ x: p.x, y: groundH - 0.5, z: p.z, w: dm[0], h: 0.32, d: dm[1] });
    for (const s of [-1, 1]) {
      const q = P(s * (cw / 2 - 0.4), 1.9), dm2 = dims(0.42, 0.42);
      T.push({ x: q.x, y: (groundH - 0.6) / 2, z: q.z, w: dm2[0], h: groundH - 0.6, d: dm2[1] });
    }
  }
  // 壁柱 / 竖向装饰肋（玻璃与摩登风格用细金属肋）
  const thin = (style === 'glass' || style === 'modern');
  const nP = clamp(Math.round(faceLen / (thin ? 5.5 : 7.5)), 2, 10);
  const pilW = thin ? 0.2 : 0.52, pilD = thin ? 0.55 : 0.34;
  for (let i = 0; i <= nP; i++) {
    const s = -faceLen / 2 + i * (faceLen / nP);
    const p = P(s, pilD / 2 - 0.02), dm = dims(pilW, pilD);
    const yb = groundH + 0.35, yt = h1 - 0.28;
    T.push({ x: p.x, y: (yb + yt) / 2, z: p.z, w: dm[0], h: yt - yb, d: dm[1] });
  }
  // 立面中部腰线
  if (!thin && style !== 'mall') {
    const p = P(0, 0.07), dm = dims(faceLen + 0.2, 0.16);
    T.push({ x: p.x, y: groundH + upH1 * 0.52, z: p.z, w: dm[0], h: 0.2, d: dm[1] });
  }
  // 檐口大线脚 / 退台线脚
  if (hasSetback) T.push({ x: cx, y: h1, z: cz, w: w + 1.0, h: 0.55, d: d + 1.0 });
  else T.push({ x: cx, y: h - 0.05, z: cz, w: w + 0.95, h: 0.5, d: d + 0.95 });
  // 顶部压顶
  T.push({ x: cx, y: topH + 0.62, z: cz, w: topW + 0.95, h: 0.22, d: topD + 0.95 });
  // 屋顶设备间 + 空调外机
  if (style !== 'brickOld') {
    T.push({ x: cx, y: topH + 2.0, z: cz, w: topW * 0.3, h: 2.6, d: topD * 0.3 });
    const nAC = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < nAC; i++) {
      const s = rr(-faceLen * 0.4, faceLen * 0.4);
      const p = P(s, 0.34), dm = dims(0.95, 0.56);
      T.push({ x: p.x, y: groundH + rr(2.2, Math.max(2.6, upH1 - 2.0)), z: p.z, w: dm[0], h: 0.62, d: dm[1] });
    }
  }
  addBoxBatch(T, trimMat);

  // ---- 遮阳棚（彩色，增加沿街烟火气）----
  if (style === 'brickOld' || style === 'office' || style === 'modern') {
    const A = [];
    const nAw = faceLen > 26 ? 2 : 1;
    for (let i = 0; i < nAw; i++) {
      const s = (i === 0 ? -1 : 1) * Math.min(faceLen * 0.3, 9);
      const p = P(s, 0.75), dm = dims(5.2, 1.3);
      A.push({ x: p.x, y: groundH - 0.12, z: p.z, w: dm[0], h: 0.16, d: dm[1] });
    }
    addBoxBatch(A, awningMat(o.signStyle));
  }

  // ---- 屋顶女儿墙 ----
  const paraMat = new THREE.MeshStandardMaterial({ color: 0x34383e, roughness: 0.9 });
  const para = new THREE.Mesh(new THREE.BoxGeometry(topW + 0.5, 0.7, topD + 0.5), paraMat);
  para.position.set(cx, topH + 0.25, cz); grp.add(para);
  // 屋顶设备
  if (h > 22) {
    for (let i = 0; i < 2; i++) {
      const eq = new THREE.Mesh(new THREE.BoxGeometry(rr(3, 6), rr(1.5, 3), rr(3, 5)), new THREE.MeshStandardMaterial({ color: 0x777c82, roughness: 0.7, metalness: 0.3 }));
      eq.position.set(cx + rr(-topW * 0.28, topW * 0.28), topH + 1.5, cz + rr(-topD * 0.25, topD * 0.25));
      eq.castShadow = true; grp.add(eq);
    }
  }

  // ---- 老字号：加一坡青瓦/绿琉璃瓦屋檐 + 檐下彩画枋 + 红灯笼 ----
  if (style === 'brickOld' && !o.noEave) {
    const tile = o.eaveTile === 'yellow' ? MAT.roofYellow : o.eaveTile === 'green' ? MAT.roofGreen : o.eaveTile === 'grey' ? MAT.roofGrey : ((variant % 3 === 1) ? MAT.roofGreen : MAT.roofGrey);
    const eave = makeHipRoof(w + 2.6, d + 2.6, 2.1, 0.82, tile, { ridgeMat: MAT.gold });
    eave.position.set(cx, h + 0.45, cz); scene.add(eave);
    const pb = P(0, 0.32), dmB = dims(faceLen + 2.0, 0.36);
    const band = new THREE.Mesh(new THREE.BoxGeometry(dmB[0], 0.36, dmB[1]), MAT.pillarDark);
    band.position.set(pb.x, h + 0.32, pb.z); band.castShadow = true; scene.add(band);
    const gb = P(0, 0.52), dmG = dims(faceLen + 2.0, 0.06);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(dmG[0], 0.1, dmG[1]), MAT.gold);
    goldBand.position.set(gb.x, h + 0.32, gb.z); scene.add(goldBand);
    const sList = faceLen >= 34 ? [-0.33, -0.19, 0.19, 0.33] : [-0.28, 0.28];
    for (const k of sList) {
      const lp = P(k * faceLen, 0.86);
      LANTERNS.push([lp.x, groundH - 0.64, lp.z]);
    }
  }

  // ---- 招牌（真实商场用对照实拍绘制的 LOGO）----
  let signW, signH, signTex;
  if (o.customFacade === 'jiuguang') { signTex = jiuguangLogoTex(); signW = 10; signH = 5; }
  else if (o.signType === 'plaque') { signTex = plaqueTexture(o.plaqueText || o.name); signW = Math.min(faceLen * 0.5, 12); signH = signW * (220 / 640); }
  else {
    signTex = signTexture(o.name, o.signStyle || 'red', o.sub || '', o.signFont);
    signW = clamp(faceLen * 0.78, 5, 22); signH = signW / 4;
    if (signH > upH1 * 0.45) { signH = upH1 * 0.45; signW = signH * 4; }
  }
  let sy = groundH + signH / 2 + 0.3;
  if (o.customFacade === 'jiuguang') sy = h - signH / 2 - 3.0;
  const sx = cx + nx * (isZ ? 0 : (face === 'x+' ? w / 2 : -w / 2));
  const sz = cz + nz * (isZ ? d / 2 : 0);
  const sMat = emissiveSignMat(signTex); if (o.customFacade) sMat.userData.emis = 1.5;
  // 招牌挂在壁柱/竖肋之前（否则壁柱会把招牌文字遮掉一截）
  const sOut = (o.style === 'glass' || o.style === 'modern') ? 0.66 : 0.46;
  const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), sMat);
  sMesh.position.set(sx + nx * sOut, sy, sz + nz * sOut); sMesh.rotation.y = rotY; grp.add(sMesh);
  const back = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.35, signH + 0.35, 0.25), MAT.plaqueBack);
  back.position.set(sx + nx * (sOut - 0.14), sy, sz + nz * (sOut - 0.14)); back.rotation.y = rotY; grp.add(back);
  // 亨得利：楼顶大钟
  if (o.clock) {
    const cMat = emissiveSignMat(clockTexture()); cMat.userData.emis = 0.9;
    const fx0 = cx + nx * (isZ ? 0 : (face === 'x+' ? w / 2 : -w / 2));
    const ck = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), cMat);
    ck.position.set(fx0 + nx * 0.24, h - 3.0, sz + nz * 0.24); ck.rotation.y = rotY; scene.add(ck);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.87, 0.14, 8, 28), MAT.metalDark);
    rim.position.set(fx0 + nx * 0.12, h - 3.0, sz + nz * 0.12); rim.rotation.y = rotY; scene.add(rim);
  }

  // 竖招
  if (o.vsign) {
    const vh = Math.min(9, upH1 * 0.75), vw = vh / 4;
    const vTex = vSignTexture(o.name.replace(/·.*/, ''), o.vsignStyle || o.signStyle || 'red');
    const vMesh = new THREE.Mesh(new THREE.PlaneGeometry(vw, vh), emissiveSignMat(vTex));
    const ox = faceLen / 2 - vw / 2 - 0.7;
    const tX = Math.cos(rotY), tZ = -Math.sin(rotY);
    vMesh.position.set(sx + nx * 0.32 + (isZ ? tX * ox : 0), groundH + 0.5 + vh / 2, sz + nz * 0.32 + (isZ ? 0 : tZ * ox));
    vMesh.rotation.y = rotY; grp.add(vMesh);
  }

  // ---- 夜间轮廓灯带（商场 / 玻璃 / 摩登风格的檐口下）----
  if (style === 'mall' || style === 'glass' || style === 'modern') {
    const neonColors = { red: 0xff4a3a, gold: 0xffc24a, black: 0xffe0a0, white: 0xeaf4ff, blue: 0x4ab8ff, green: 0x55e08a, purple: 0xc07cff, orange: 0xff9a3c };
    const nm = new THREE.MeshStandardMaterial({ color: 0x1c1f24, emissive: neonColors[o.signStyle] || 0xffffff, emissiveIntensity: 0, roughness: 0.4 });
    nm.userData.emis = 1.6;
    nightMats.push(nm);
    const np = P(0, 0.16), ndm = dims(faceLen + 0.2, 0.14);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(ndm[0], 0.16, ndm[1]), nm);
    strip.position.set(np.x, h1 - 0.48, np.z); scene.add(strip);
  }

  // ---- 立面立体附件：空调外机 / 落水管（位置收集起来，统一做实例化）----
  if (style !== 'mall' && style !== 'glass') {
    let sH2 = clamp(faceLen * 0.78, 5, 22) / 4; if (sH2 > upH1 * 0.45) sH2 = upH1 * 0.45;
    const yMin = groundH + sH2 + 0.9, yMax = h1 - 1.0;
    if (yMax - yMin > 1.0) {
      const nAC = clamp(Math.round(faceLen / 7), 2, 6);
      for (let i = 0; i < nAC; i++) {
        const s = rr(-faceLen / 2 + 1.5, faceLen / 2 - 1.5);
        const y = rr(yMin, yMax);
        const p = P(s, 0.19);
        AC_UNITS.push({ x: p.x, y, z: p.z, ry: rotY });
      }
    }
    for (const sgn of [-1, 1]) {
      const p = P(sgn * (faceLen / 2 - 0.9), 0.2);
      PIPES.push({ x: p.x, z: p.z, y0: 0.25, y1: h1 - 0.4 });
    }
  }

  // ---- 悬挑立招（刀旗式小招牌，双面有字）----
  if ((style === 'brickOld' || style === 'modern' || style === 'office') && rand() < 0.8) {
    const bw2 = 0.85, bh2 = 3.3;
    const bs = -(faceLen / 2 - 1.7);
    const bp = P(bs, 0.78);
    const bTex = vSignTexture(o.name.replace(/·.*/, ''), o.signStyle || 'red');
    const bMat = emissiveSignMat(bTex);
    for (const side of [-1, 1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(bw2, bh2), bMat);
      pl.position.set(bp.x + tx * side * 0.06, groundH + 2.5, bp.z + tz * side * 0.06);
      pl.rotation.y = rotY + side * Math.PI / 2;
      scene.add(pl);
    }
    const armP = P(bs, 0.55), armDm = dims(0.08, 1.1);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(armDm[0], 0.08, armDm[1]), MAT.metalDark);
    arm.position.set(armP.x, groundH + 4.25, armP.z); scene.add(arm);
  }

  // 屋顶广告牌
  if (o.billboard) {
    const b = o.billboard;
    const bw = Math.min(w * 0.62, 30), bh = bw * 0.375;
    const bz = (face === 'z+') ? z1 - 2.2 : z0 + 2.2;
    addBillboard(cx, bz, h + 0.8, bw, bh, face === 'z+' ? 0 : Math.PI, b.title, b.sub, b.c1, b.c2, b.fg);
  }
  // LED 大屏
  if (o.led && faceLen >= 34) {
    const lw = Math.min(13, faceLen * 0.3), lh = lw * 0.25;
    const ly = Math.min(h - 1.2, groundH + 0.5 + signW / 8 + lh + 0.8);
    const lz = (face === 'z+' ? z1 + 0.22 : z0 - 0.22);
    makeLedScreen(face === 'z+' ? cx + (faceLen / 2 - lw / 2 - 0.8) : cx - (faceLen / 2 - lw / 2 - 0.8), ly, lz, lw, lh, rotY,
      o.ledMessages || ['欢迎来到沈阳中街', '沈阳Online', '中街大果', '老边饺子', '沈阳故宫']);
  }

  scene.add(grp);
  addBoxCollider(cx, cz, w, d, h);
  mapData.buildings.push({ x: cx, z: cz, w, d, color: STYLE_COLORS[o.style] || '#8a8f98', name: o.name, major: o.major !== false });
}

/* ---------- 圆柱形玻璃塔楼（中街恒隆广场） ---------- */
function addRoundTower(cx, cz, r, h, style, variant) {
  const f = getFacade(style, variant);
  const rx = Math.max(1, Math.round((TAU * r) / 4 / 4)), ry = Math.max(1, Math.round(h / 3.9 / 4));
  const map = f.map.clone(); map.needsUpdate = true; map.repeat.set(rx, ry);
  const emis = f.emis.clone(); emis.needsUpdate = true; emis.repeat.set(rx, ry);
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emis, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.2, metalness: 0.42, envMapIntensity: 0.95 });
  nightMats.push(mat);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36, 1, true), mat);
  body.position.set(cx, h / 2, cz); body.castShadow = true; body.receiveShadow = true; scene.add(body);
  // 顶盖
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.99, r * 0.99, 5, 36), MAT.metalDark);
  cap.position.set(cx, h + 2.5, cz); cap.castShadow = true; scene.add(cap);
  // 金属腰环
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xa9b3bd, metalness: 0.72, roughness: 0.32, envMapIntensity: 1.1 });
  for (let y = 14; y < h - 4; y += 12) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.4, r + 0.4, 0.75, 36, 1, true), ringMat);
    ring.position.set(cx, y, cz); scene.add(ring);
  }
  // 顶部皇冠 + 桅杆
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.98, 9, 36, 1, true), ringMat);
  crown.position.set(cx, h + 5 + 4.5, cz); crown.castShadow = true; scene.add(crown);
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.8, 36), MAT.metalDark);
  crownCap.position.set(cx, h + 14.4, cz); scene.add(crownCap);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.5, 12, 8), ringMat);
  mast.position.set(cx, h + 15 + 6, cz); scene.add(mast);
  addCircleCollider(cx, cz, r + 0.6);
  mapData.buildings.push({ x: cx, z: cz, w: r * 1.8, d: r * 1.8, color: '#6fb7e0', name: '恒隆广场塔楼', major: true });
}

/* ---------- 无底层橱窗的楼（远景 / 住宅 / 塔楼） ---------- */
function addRawTower(cx, cz, w, d, h, style, variant, opt) {
  opt = opt || {};
  const mX = facadeMaterial(style, variant, d, h, { floorH: opt.floorH, bayW: opt.bayW });
  const mZ = facadeMaterial(style, variant, w, h, { floorH: opt.floorH, bayW: opt.bayW });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mX, mX, MAT.roofDark, MAT.roofDark, mZ, mZ]);
  mesh.position.set(cx, h / 2, cz);
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  if (opt.collide !== false) addBoxCollider(cx, cz, w, d, h);
  if (opt.parapet) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.8, d + 0.6), new THREE.MeshStandardMaterial({ color: 0x3a3e45, roughness: 0.9 }));
    p.position.set(cx, h + 0.3, cz); scene.add(p);
  }
  if (opt.roofBox) {
    const eq = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3, opt.roofBox, d * 0.32), MAT.roofDark);
    eq.position.set(cx, h + opt.roofBox / 2, cz); scene.add(eq);
  }
  if (style === 'residential' && opt.parapet) {
    TANKS.push([cx - w * 0.22, h + 1.25, cz + d * 0.14]);
    TANKS.push([cx + w * 0.18, h + 1.25, cz - d * 0.12]);
  }
  mapData.buildings.push({ x: cx, z: cz, w, d, color: STYLE_COLORS[style] || '#8a8f98', name: opt.name || '', major: !!opt.major });
}

/* ---------- 立面附件实例化：空调外机 / 落水管 / 屋顶水箱 ---------- */
function buildStreetExtras() {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3();
  // 空调外机
  if (AC_UNITS.length) {
    const n = AC_UNITS.length;
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.96, 0.58, 0.36), new THREE.MeshStandardMaterial({ color: 0xbdbdb5, roughness: 0.6, metalness: 0.25 }), n);
    const grill = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.035, 14), new THREE.MeshStandardMaterial({ color: 0x54565a, roughness: 0.6, metalness: 0.4 }), n);
    for (let i = 0; i < n; i++) {
      const a = AC_UNITS[i];
      e.set(0, a.ry, 0); q.setFromEuler(e);
      m4.compose(p.set(a.x, a.y, a.z), q, s.set(1, 1, 1)); body.setMatrixAt(i, m4);
      const nx = Math.sin(a.ry), nz = Math.cos(a.ry);
      q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
      q.multiply(q2);
      m4.compose(p.set(a.x + nx * 0.2, a.y, a.z + nz * 0.2), q, s.set(1, 1, 1)); grill.setMatrixAt(i, m4);
    }
    body.castShadow = true; body.receiveShadow = true;
    scene.add(body, grill);
  }
  // 落水管
  if (PIPES.length) {
    const pipes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 8), new THREE.MeshStandardMaterial({ color: 0x4a4d50, roughness: 0.55, metalness: 0.45 }), PIPES.length);
    for (let i = 0; i < PIPES.length; i++) {
      const a = PIPES[i], len = a.y1 - a.y0;
      m4.compose(p.set(a.x, (a.y0 + a.y1) / 2, a.z), q.identity(), s.set(1, len, 1)); pipes.setMatrixAt(i, m4);
    }
    pipes.castShadow = true; scene.add(pipes);
  }
  // 屋顶水箱
  if (TANKS.length) {
    const tanks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.25, 1.25, 2.3, 16), new THREE.MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.8 }), TANKS.length);
    for (let i = 0; i < TANKS.length; i++) {
      const a = TANKS[i]; m4.makeTranslation(a[0], a[1], a[2]); tanks.setMatrixAt(i, m4);
    }
    tanks.castShadow = true; scene.add(tanks);
  }
}

/* ============================================================
 *  中街两侧商铺
 * ============================================================ */
function buildShops(region) {
  // key 对应 assets/hunyuan3d/<key>/ 的混元生3D模型；模型存在时整栋替换为 AI 生成建筑（否则用程序化立面）
  const N = [ // 北侧（面向 +z）
    { x0: -302, x1: -252, name: '中街商铺', h: 19, style: 'brickOld', variant: 1, signStyle: 'gold' },
    { key: 'cuihua', x0: -252, x1: -214, name: '萃华金店', sub: '', h: 20, style: 'brickOld', variant: 0, signStyle: 'gold', signType: 'plaque', plaqueText: '萃华金店', eaveTile: 'grey' },
    { key: 'chuntian', x0: -214, x1: -176, name: '沈阳春天百货', sub: 'SPRING DEPARTMENT STORE', h: 30, style: 'office', variant: 3, signStyle: 'red', vsign: true, vsignStyle: 'red', led: true, major: true },
    { key: 'liulaogen', x0: -176, x1: -137, name: '刘老根大舞台', sub: '东北二人转', h: 22, style: 'brickOld', variant: 1, customFacade: 'redcn', signStyle: 'gold', vsign: true, vsignStyle: 'gold', eaveTile: 'yellow', major: true },
    { key: 'tianyitang', x0: -113, x1: -74, name: '天益堂药房', sub: '', h: 19, style: 'brickOld', variant: 1, customFacade: 'redcn', signStyle: 'gold', signType: 'plaque', plaqueText: '天益堂', eaveTile: 'yellow' },
    { x0: -74, x1: -40, name: '亨得利钟表', sub: '钟表 · 眼镜', h: 22, style: 'brickOld', variant: 0, signStyle: 'gold', clock: true, eaveTile: 'grey' },
    { key: 'gugong', x0: -22, x1: -2, name: '故宫文创', sub: '沈阳故宫', h: 15, style: 'brickOld', variant: 0, signStyle: 'red' },
    { x0: 68, x1: 100, name: '马家烧麦', sub: '', h: 18, style: 'brickOld', variant: 0, signStyle: 'red', signType: 'plaque', plaqueText: '马家烧麦' },
    { key: 'huihuilou', x0: 100, x1: 140, name: '荟华楼金店', sub: '', h: 24, style: 'modern', variant: 3, signStyle: 'gold' },
    { key: 'zhonghefu', x0: 140, x1: 180, name: '中和福茶庄', sub: '', h: 17, style: 'brickOld', variant: 2, signStyle: 'gold', signType: 'plaque', plaqueText: '中和福' },
    { key: 'shengjing', x0: 180, x1: 222, name: '盛京百货', sub: '', h: 28, style: 'mall', variant: 2, signStyle: 'orange' },
    { key: 'shangyecheng', x0: 222, x1: 262, name: '中街商业城', sub: 'SHENYANG COMMERCIAL CITY', h: 30, style: 'office', variant: 3, signStyle: 'red', vsign: true, led: true, major: true },
    { key: 'hukuizhang', x0: 262, x1: 310, name: '胡魁章笔墨庄', sub: '', h: 16, style: 'brickOld', variant: 2, signStyle: 'black', signType: 'plaque', plaqueText: '胡魁章笔墨庄', eaveTile: 'grey' },
  ];
  for (const s of N) {
    const zone = s.x1 <= -74 ? 'west' : s.x0 >= 66 ? 'east' : 'center';
    if (zone !== region) {
      if (region === 'center') reserveShop(zone, s, -29.5);
      continue;
    }
    if (typeof HY3D !== 'undefined' && s.key && HY3D[s.key] && typeof buildHunyuanBuilding === 'function' && buildHunyuanBuilding(s.key, s.x0, s.x1, -45, -14, 'z+')) continue;
    if (s.name === '马家烧麦') { buildMajiaShaomai(s); continue; }
    addCommercial(Object.assign({ z0: -45, z1: -14, face: 'z+' }, s));
  }

  const S = [ // 南侧（面向 -z）
    { key: 'shenyangfandian', x0: -302, x1: -254, name: '沈阳饭店', sub: '', h: 26, style: 'office', variant: 2, signStyle: 'red', major: true },
    { key: 'laofengxiang', x0: -254, x1: -214, name: '老凤祥银楼', sub: '', h: 20, style: 'modern', variant: 1, signStyle: 'gold', vsign: true },
    { key: 'jijia', x0: -214, x1: -176, name: '鸡架大王', sub: '烤鸡架 · 烤冷面 · 老雪', h: 16, style: 'brickOld', variant: 1, signStyle: 'orange', major: true },
    { key: 'xinhua', x0: -176, x1: -137, name: '新华书店', sub: 'XINHUA BOOKSTORE', h: 24, style: 'mall', variant: 0, signStyle: 'red' },
    { key: 'dongbei', x0: -113, x1: -72, name: '东北大药房', sub: '', h: 18, style: 'modern', variant: 0, signStyle: 'green' },
    { key: 'lengmian', x0: -72, x1: -44, name: '西塔大冷面', sub: '', h: 18, style: 'modern', variant: 2, signStyle: 'red', vsign: true },
    { key: 'rose', x0: 26, x1: 66, name: '玫瑰大酒店', sub: 'ROSE HOTEL', h: 58, style: 'residential', variant: 2, signStyle: 'red', vsign: true, major: true },
    { key: 'laoshanji', x0: 66, x1: 104, name: '老山记馅饼', sub: '', h: 17, style: 'brickOld', variant: 1, signStyle: 'gold' },
    { key: 'zhoufd', x0: 104, x1: 142, name: '周大福珠宝', sub: 'CHOW TAI FOOK', h: 22, style: 'modern', variant: 3, signStyle: 'red' },
    { key: 'liliegui', x0: 142, x1: 182, name: '李连贵熏肉大饼', sub: '', h: 17, style: 'brickOld', variant: 2, signStyle: 'gold' },
    { key: 'daguo', x0: 182, x1: 224, name: '中街大果旗舰店', sub: '中街1946', h: 16, style: 'brickOld', variant: 1, signStyle: 'gold', signFont: 'sans', eaveTile: 'grey' },
    { x0: 224, x1: 268, name: '久光百货', sub: 'JIU GUANG', h: 30, style: 'modern', variant: 1, signStyle: 'gold', customFacade: 'jiuguang', major: true },
    { x0: 268, x1: 310, name: '中街地铁站', sub: '地铁1号线', h: 13, style: 'glass', variant: 2, signStyle: 'blue', major: true },
  ];
  for (const s of S) {
    const zone = s.x1 <= -74 ? 'west' : s.x0 >= 66 ? 'east' : 'center';
    if (zone !== region) {
      if (region === 'center') reserveShop(zone, s, 29.5);
      continue;
    }
    if (typeof HY3D !== 'undefined' && s.key && HY3D[s.key] && typeof buildHunyuanBuilding === 'function' && buildHunyuanBuilding(s.key, s.x0, s.x1, 14, 45, 'z-')) continue;
    addCommercial(Object.assign({ z0: 14, z1: 45, face: 'z-' }, s));
  }
  if (region === 'west') {
    const theater=streetKit('刘老根大舞台侧幕',-136.92,-29.5,Math.PI/2);
    theater.panel(theater.photo('theater',.65),0,10,0,30,12);
    const lacquer=theater.paint(0x91151c,.17);
    for(const x of [-14.9,-7.5,0,7.5,14.9]) theater.box(lacquer,x,8,.14,.22,16,.32);
    theater.finish();
  }
  if (region === 'east') { buildSubwayEntrance(); buildNewMart(); }
  if (region !== 'center') return;
  buildIceShop();
  buildDumplingHouse();
  buildPinkStore();
  build700CCStore();
  buildDeshiStore();
}

/* ---------- 中街地铁站出入口（对照实拍：玻璃雨棚 + 黄色「中街」灯箱 + 红色「沈阳地铁」顶带） ---------- */
function buildSubwayEntrance() {
  const cx = 289, cz = 10.4;
  if (typeof HY3D !== 'undefined' && HY3D['subway'] && typeof buildHunyuanSubway === 'function' && buildHunyuanSubway(cx, cz)) return;
  const glassM = new THREE.MeshStandardMaterial({ color: 0x9fc0d6, metalness: 0.5, roughness: 0.15, transparent: true, opacity: 0.5, envMapIntensity: 1.0 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 3.6), MAT.metalDark); roof.position.set(cx, 3.05, cz); roof.castShadow = true; scene.add(roof);
  for (const [px, pz] of [[-2.5, -1.6], [2.5, -1.6], [-2.5, 1.6], [2.5, 1.6]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.0, 0.16), MAT.metalDark); post.position.set(cx + px, 1.5, cz + pz); scene.add(post);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.0, 0.1), glassM); back.position.set(cx, 1.5, cz + 1.6); scene.add(back);
  for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 3.2), glassM); side.position.set(cx + s * 2.5, 1.5, cz); scene.add(side); }
  const redM = emissiveSignMat(subwayRedTex()); redM.userData.emis = 1.4;
  const band = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.62), redM); band.position.set(cx, 3.48, cz - 1.82); band.rotation.y = Math.PI; scene.add(band);
  const yM = emissiveSignMat(subwayYellowTex()); yM.userData.emis = 1.6;
  const yb = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.38), yM); yb.position.set(cx, 2.3, cz - 1.66); yb.rotation.y = Math.PI; scene.add(yb);
  const hole = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 2.6), new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.9 }));
  hole.position.set(cx, 0.05, cz - 0.1); scene.add(hole);
  addBoxCollider(cx, cz + 0.9, 5.4, 1.8, 3.4);
}

/* ============================================================
 *  北侧大型商场（北中街路以北）
 * ============================================================ */
function buildMalls() {
  // 皇城恒隆广场：对照实拍——低层玻璃盒子 + 白色竖梃 + 大挑檐平屋顶 + 蓝色 LED（不是高楼！）
  buildPalace66();
  addCommercial({ x0: -200, x1: -140, z0: -128, z1: -68, face: 'z+', name: '新世界百货', sub: 'NEW WORLD', h: 36, style: 'office', variant: 3, signStyle: 'red', major: true });
  makeLedScreen(-163, 33.5, -67.6, 15, 3.8, 0, ['新世界百货', '周年庆', '全场折扣', '沈阳中街']);

  // 兴隆大家庭：屋顶玻璃穹顶
  addCommercial({ x0: -113, x1: -2, z0: -128, z1: -68, face: 'z+', name: '兴隆大家庭', sub: 'XINGLONG FAMILY', h: 40, style: 'mall', variant: 2, signStyle: 'orange', vsign: true, led: true, billboard: { title: '兴隆大家庭', sub: '天天低价 · 满意到家', c1: '#c2470a', c2: '#ffb347' }, major: true });
  {
    const cx = -57.5, cz = -98;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.4, 2.2, 28), MAT.trimLight);
    drum.position.set(cx, 41.6, cz); drum.castShadow = true; scene.add(drum);
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x9fd0e8, metalness: 0.65, roughness: 0.12, envMapIntensity: 1.3, transparent: true, opacity: 0.86 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 28, 12, 0, TAU, 0, Math.PI / 2), domeMat);
    dome.position.set(cx, 42.7, cz); dome.castShadow = true; scene.add(dome);
    // 穹顶金色顶饰
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), MAT.gold);
    fin.position.set(cx, 52.9, cz); scene.add(fin);
  }

  // 茂业百货
  addCommercial({ x0: 26, x1: 112, z0: -128, z1: -68, face: 'z+', name: '茂业百货', sub: 'MAOYE', h: 38, style: 'glass', variant: 0, signStyle: 'blue', vsign: true, major: true });
  makeLedScreen(83, 35.5, -67.6, 14, 3.6, 0, ['茂业百货', '沈阳中街', '沈阳Online', '欢迎光临']);

  // 大悦城：对照实拍——深色蓝灰玻璃幕墙体量 + 彩色风车 LOGO + 蓝色大 LED 屏 + 转角金铜色菱格纹弧形楼
  addCommercial({ x0: 112, x1: 310, z0: -128, z1: -68, face: 'z+', name: '沈阳大悦城', sub: 'JOY CITY', h: 42, style: 'glass', variant: 2, signStyle: 'red', major: true });
  {
    // 转角金铜色菱格纹弧形楼（对应实拍的铜色鱼鳞纹立面）
    const R3 = 7.5, arc3 = R3 * Math.PI * 2;
    const bMat = customTiledMat(bronzeCheckerTexture(), arc3, 40, 9, 9, { roughness: 0.45, metalness: 0.45 });
    const rot = new THREE.Mesh(new THREE.CylinderGeometry(R3, R3, 40, 28, 1, true), bMat);
    rot.position.set(122, 20, -72.5); rot.castShadow = true; rot.receiveShadow = true; scene.add(rot);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R3 + 0.35, R3 + 0.35, 1.3, 28), MAT.metalDark); rim.position.set(122, 39.6, -72.5); scene.add(rim);
    addCircleCollider(122, -72.5, 8.0);
    const {mesh,photo,panel,finish,box}=streetKit('大悦城折面',192,-66);
    const tris=[];
    for(let j=0;j<12;j++) for(let i=0;i<19;i++) {
      const x=2*i-19,y=2*j+12;
      if (x>17-j*.94 || x<-19+Math.max(0,j-6)*.95) continue;
      const corners=[[x,y,0],[x+2,y,0],[x+2,y+2,0],[x,y+2,0]];
      for(let k=0;k<4;k++) tris.push([...corners[k],...corners[(k+1)%4],x+.73,y+1.32,.86]);
    }
    const copper=new THREE.MeshStandardMaterial({color:0xac5651,metalness:.34,roughness:.46,side:THREE.DoubleSide});
    mesh(buildGeometryFromTris(tris),copper,0,0,0);
    panel(photo('joy',.38),21,25,.04,14,23);
    panel(photo('uniq',.68),14,8,.04,26,7.7);
    for(let i=-19;i<=29;i+=2) box(MAT.trimMetal,i,8,.13,.065,7.9,.15);
    box(MAT.trimDark,4,11.94,-.9,49,.22,2.15);
    finish();
    // 大悦城彩色风车 LOGO（两处）+ 蓝色大 LED 屏
    const lgMat = emissiveSignMat(joyLogoTexture()); lgMat.userData.emis = 1.5;
    for (const [lx, ly, lw] of [[150, 37, 15], [272, 37, 15]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw * 0.375), lgMat);
      m.position.set(lx, ly, -67.55); scene.add(m);
    }
    makeLedScreen(242, 31, -67.4, 17, 7.6, 0, ['大悦城 JOY CITY', '沈阳中街欢迎您', '沈阳Online', '中街大果 · 老边饺子']);
    makeLedScreen(286, 32, -67.4, 13, 6.2, 0, ['JOY CITY', '摩登吃货节', '沈阳大悦城', '一起摇摆']);
  }
}

/* ============================================================
 *  南侧：故宫以西 / 以东的街区 + 远景楼群
 * ============================================================ */
function buildSouthBlocks() {
  // 正阳街与朝阳街之间（x -113..-2, z 82..265）
  addRawTower(-84, 124, 44, 36, 48, 'residential', 0, { parapet: true, name: '帅府花园小区', major: true });
  addRawTower(-52, 190, 48, 42, 56, 'residential', 2, { parapet: true, name: '中街嘉园' });
  addCommercial({ x0: -96, x1: -18, z0: 222, z1: 258, face: 'z-', name: '帅府食府', sub: '东北菜', h: 15, style: 'brickOld', variant: 1, signStyle: 'gold' });
  addCommercial({ x0: -16, x1: -3, z0: 96, z1: 132, face: 'x-', name: '沈阳金融博物馆', sub: '', h: 13, style: 'brickOld', variant: 0, signStyle: 'black' });

  // 故宫以东（x 254..310, z 82..265）
  addCommercial({ x0: 256, x1: 308, z0: 86, z1: 128, face: 'z-', name: '东华门市场', sub: '', h: 14, style: 'brickOld', variant: 2, signStyle: 'red' });
  addRawTower(282, 186, 46, 44, 40, 'residential', 3, { parapet: true });
  addCommercial({ x0: 256, x1: 308, z0: 224, z1: 262, face: 'z-', name: '盛京老菜馆', sub: '', h: 16, style: 'brickOld', variant: 1, signStyle: 'gold' });

  // 南侧远景住宅楼
  const southTowers = [[-292, 322, 44, 36, 58, 'residential', 1], [-238, 318, 40, 34, 46, 'office', 2], [-182, 326, 42, 38, 66, 'residential', 0], [-128, 336, 44, 40, 52, 'residential', 2], [-72, 318, 40, 32, 44, 'office', 3], [-18, 330, 44, 38, 62, 'residential', 1], [40, 324, 42, 36, 72, 'glass', 1], [98, 334, 46, 38, 54, 'residential', 0], [158, 322, 42, 36, 60, 'residential', 3], [218, 332, 46, 38, 68, 'glass', 3], [278, 325, 44, 36, 56, 'residential', 2]];
  for (const t of southTowers) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], { parapet: true, roofBox: 3 });
  for (const t of [[-250, 400, 52, 40, 88, 'glass', 0], [-140, 405, 50, 40, 76, 'office', 1], [-30, 400, 52, 42, 96, 'residential', 2], [80, 408, 50, 40, 84, 'glass', 2], [190, 402, 52, 40, 92, 'residential', 0], [300, 408, 50, 40, 78, 'office', 0]]) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], {});

  // 北侧远景（北顺城路以北）
  const northTowers = [[-292, -172, 46, 38, 72, 'glass', 0], [-232, -200, 44, 36, 54, 'office', 2], [-174, -214, 48, 38, 84, 'residential', 1], [-116, -196, 42, 36, 48, 'office', 1], [-58, -208, 46, 38, 78, 'residential', 2], [2, -196, 44, 36, 64, 'glass', 3], [62, -212, 48, 38, 88, 'residential', 0], [124, -198, 42, 36, 56, 'office', 0], [184, -210, 46, 38, 76, 'glass', 2], [244, -198, 44, 36, 60, 'residential', 3], [300, -214, 46, 38, 82, 'office', 2]];
  for (const t of northTowers) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], { parapet: true });
  for (const t of [[-260, -265, 52, 40, 96, 'glass', 1], [-160, -270, 50, 40, 82, 'residential', 0], [-60, -262, 52, 40, 104, 'glass', 3], [40, -270, 50, 40, 88, 'office', 2], [140, -262, 52, 40, 98, 'residential', 1], [240, -270, 50, 40, 86, 'glass', 0], [320, -262, 46, 40, 74, 'office', 3]]) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], {});

  // 西侧 / 东侧远景（西侧让出沈阳路—怀远门通道）
  for (const t of [[-442, -90, 40, 44, 58, 'residential', 0], [-448, 0, 42, 46, 74, 'glass', 3], [-444, 190, 42, 46, 66, 'residential', 2], [-446, 330, 42, 44, 60, 'office', 0], [-478, 90, 44, 46, 64, 'glass', 1]]) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], {});
  for (const t of [[366, -90, 40, 44, 64, 'office', 2], [389, 0, 42, 46, 80, 'glass', 1], [364, 90, 40, 44, 56, 'residential', 3], [368, 190, 42, 46, 70, 'residential', 1], [366, 330, 42, 44, 62, 'glass', 0]]) addRawTower(t[0], t[1], t[2], t[3], t[4], t[5], t[6], {});
}

/* ============================================================
 *  皇城恒隆广场（对照实拍重建）：低层玻璃盒子 + 白色石材竖梃 + 大挑檐平屋顶 + 蓝色 LED 大屏 + 入口大雨棚
 * ============================================================ */
function buildPalace66() {
  const x0 = -302, x1 = -210, z0 = -128, z1 = -68, h = 24;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  // 玻璃幕墙体量
  const mat = facadeMaterial('glass', 2, w, h, { floorH: 4.0, bayW: 6.0 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  body.position.set(cx, h / 2, cz); body.castShadow = true; body.receiveShadow = true; scene.add(body);
  // 白色石材竖梃 / 大挑檐屋顶 / 入口雨棚 / 屋顶设备 —— 合并成一批
  const silver = new THREE.MeshStandardMaterial({ color: 0xd9dde0, roughness: 0.42, metalness: 0.35, envMapIntensity: 0.85 });
  const items = [];
  items.push({ x: cx, y: h + 0.85, z: cz, w: w + 8, h: 1.6, d: d + 7 });          // 大挑檐平屋顶
  items.push({ x: cx, y: h + 0.05, z: z1 + 1.0, w: w + 6, h: 0.42, d: 2.4 });      // 悬挑檐口
  for (let i = 0; i <= 6; i++) {                                                     // 正面白色竖梃
    const px = x0 + 2 + i * (w - 4) / 6;
    items.push({ x: px, y: h / 2 + 0.2, z: z1 + 0.32, w: 1.6, h: h + 0.4, d: 0.8 });
  }
  items.push({ x: x0 + 0.8, y: h / 2, z: z1 - 1, w: 1.8, h, d: 2.2 });             // 两端转角柱
  items.push({ x: x1 - 0.8, y: h / 2, z: z1 - 1, w: 1.8, h, d: 2.2 });
  items.push({ x: -256, y: 6.5, z: z1 + 3.4, w: 26, h: 0.55, d: 7.6 });             // 入口大雨棚
  for (const px of [-266.5, -260.5, -251.5, -245.5]) items.push({ x: px, y: 3.2, z: z1 + 6.4, w: 0.55, h: 6.3, d: 0.55 });
  for (const px of [-282, -236]) items.push({ x: px, y: h + 2.7, z: cz - 8, w: 14, h: 2.4, d: 10 });   // 屋顶设备
  const batch = new THREE.Mesh(mergeBoxesToGeometry(items), silver);
  batch.castShadow = true; batch.receiveShadow = true; scene.add(batch);
  const steps = new THREE.Mesh(new THREE.BoxGeometry(28, 0.36, 3), MAT.stoneWhite);   // 入口台阶
  steps.position.set(-256, 0.18, z1 + 8.2); steps.receiveShadow = true; scene.add(steps);
  // 白色发光字招牌
  const sMat = emissiveSignMat(palace66LogoTex()); sMat.userData.emis = 1.5;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(30, 6.45), sMat);
  sign.position.set(-244, 20.6, z1 + 1.05); scene.add(sign);
  const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(24, 5.16), sMat);
  sign2.position.set(x1 + 0.15, 20.6, -102); sign2.rotation.y = Math.PI / 2; scene.add(sign2);
  // 蓝色大 LED 屏（实拍里立面左侧的大屏）
  makeLedScreen(-278.5, 16.5, z1 + 0.14, 12, 6.8, 0, ['Palace 66', '皇城恒隆广场', 'ZARA', '优衣库', '星巴克', '沈阳中街']);
  addBoxCollider(cx, cz, w, d, h + 1);
  mapData.buildings.push({ x: cx, z: cz, w, d, color: '#7fc4e8', name: '皇城恒隆广场', major: true });
}
