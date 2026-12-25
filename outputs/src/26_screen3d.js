function buildChristmasTree() {
  const x=-20, z=5.5, radius=5.25, height=17.6;
  const {g,mesh,paint}=streetKit('以纯门前 · 2027 圣诞树',x,z,Math.PI-1.26);
  const gold=new THREE.MeshBasicMaterial({color:0xffe69c,toneMapped:false});
  const red=paint(0x940e19,.24);
  for(const [y,r,h,m] of [[.55,5.48,1.05,red],[.19,5.5,.07,gold],[.96,5.51,.11,gold]]) {
    mesh(new THREE.CylinderGeometry(r,r,h,72),m,0,y,0);
  }
  // 由实拍树冠逐层取样，前后保留完整的 2027 字样。
  const profile=[];
  for(let i=0;i<=96;i++) {
    const v=i/96;
    profile.push(new THREE.Vector2((radius-.55)*(1-v)+.55+.24*(1-(i%6)/6),height*v));
  }
  const fir=new THREE.LatheGeometry(profile,96);
  const p=fir.attributes.position, uv=fir.attributes.uv;
  for(let i=0;i<p.count;i++) {
    const v=p.getY(i)/height;
    uv.setXY(i,.5+p.getX(i)*.087,v);
  }
  const evergreen=ctex(PHOTO_IMG.festive,{repeat:false});
  const leaves=new THREE.MeshStandardMaterial({map:evergreen,emissiveMap:evergreen,emissive:0xffffff,emissiveIntensity:.36,roughness:.84});
  mesh(fir,leaves,0,1.04,0);
  const balls=[], snow=[], lights=[];
  for(let i=0;i<960;i++){
    const v=(i+.5)/960, a=i*2.39996, r=radius+.16-(radius-.55)*v;
    const y=1.04+v*height, px=r*Math.sin(a), pz=r*Math.cos(a);
    if(v>.38 && v<.56 && Math.abs(px)<2.17) continue;
    if(i%5===0) balls.push([px,y,pz,.16+.11*Math.abs(Math.sin(i)),i%3?0xae061a:0xe4d7bb]);
    else if(i%7===0) snow.push([px,y,pz,.34+.22*Math.sin(i)**2,0xe5ecf6]);
    else lights.push([px,y,pz,.033+.031*Math.cos(i)**2,i%2?0xffdf95:0xfff7ec]);
  }
  function scatter(items,mat,flatten) {
    const obj=new THREE.InstancedMesh(new THREE.SphereGeometry(1,9,7),mat,items.length);
    const matrix=new THREE.Matrix4();
    items.forEach(([px,y,pz,r,color],i)=>{
      obj.setMatrixAt(i,matrix.makeScale(r,r*flatten,r).setPosition(px,y,pz));
      obj.setColorAt(i,new THREE.Color(color));
    });
    g.add(obj);
  }
  scatter(balls,new THREE.MeshStandardMaterial({metalness:.32,roughness:.2,emissive:0x320606}),1);
  scatter(snow,new THREE.MeshStandardMaterial({roughness:1}),.4);
  scatter(lights,new THREE.MeshBasicMaterial({toneMapped:false}),1);
  const star=new THREE.Shape();
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/8, r=i%2?.5:i%4?1.07:1.36;
    star[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
  }
  star.closePath();
  mesh(new THREE.ExtrudeGeometry(star,{depth:.18,bevelThickness:.09,bevelSize:.06,bevelSegments:2}),gold,0,19.23,0);
  const halo=makeCanvas(128,128), ctx=halo.getContext('2d'), grad=ctx.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#fff'); grad.addColorStop(.3,'rgba(255,222,128,.6)'); grad.addColorStop(1,'rgba(255,180,30,0)');
  ctx.fillStyle=grad; ctx.fillRect(0,0,128,128);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:ctex(halo),blending:THREE.AdditiveBlending,depthWrite:false}));
  glow.scale.setScalar(6); glow.position.set(0,19.23,.45); g.add(glow);
  addCircleCollider(x,z,5.5);
  mapData.landmarks.push({type:'dot',x,z,color:'#ffc451',label:'圣诞树'});
}

// 正面沿朝阳街直行，再以八米半径转向步行街。按沿墙距离展开整张广告。
// 朝阳街与中街路西南角，店面朝北，屏幕转角朝东北。
const yishionCorner={x:-10,z:22};
function screenViewOffset() {
  return {dx:yishionCorner.x+5-camera.position.x,dz:yishionCorner.z-3-camera.position.z};
}
function buildYishion(display) {
  const {g,box,mesh,paint,panel,photo,finish}=streetKit('以纯 YISHION',yishionCorner.x,yishionCorner.z,Math.PI);
  const R=8, turn=R*Math.PI/2, length=14+turn+3;
  function path(d,off) {
    const a=clamp((d-14)/R,0,Math.PI/2);
    return [-(R+off)*Math.cos(a)+Math.max(0,d-14-turn),
      (R+off)*Math.sin(a)+Math.min(0,d-14),a-Math.PI/2];
  }
  function wrap(mat,low,high,off,leftExtra=0) {
    const xyz=[],uv=[],idx=[];
    for(let i=0;i<=144;i++) {
      const u=i/144, [x,z]=path(u*(length+leftExtra)-leftExtra,off), j=i*2;
      xyz.push(x,low,z,x,high,z); uv.push(u,0,u,1);
      if(i) idx.push(j-2,j,j+1,j-2,j+1,j-1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx); geo.computeVertexNormals(); mesh(geo,mat,0,0,0);
  }
  const dark=paint(0x20222c), pale=paint(0xa8acaf,.25), metal=paint(0x4d505b,.12);
  box(dark,13,12,-11.5,42,16,23);
  box(dark,17,12,4,34,16,8);
  box(dark,13.5,2,-11.5,41,4,23);
  box(dark,17,2,3.5,34,4,7);
  mesh(new THREE.CylinderGeometry(R,R,16,80),dark,0,12,0);
  mesh(new THREE.CylinderGeometry(6.9,6.9,4,80),dark,0,2,0);
  // 左侧屏幕、包边与门头共用延伸长度，右端及转角保持原位。
  const leftExtra=5;
  wrap(display,7.03,19.91,.13,leftExtra);
  const graphite=new THREE.MeshBasicMaterial({color:0x22232a,toneMapped:false});
  wrap(graphite,4.04,7,.18,leftExtra);
  panel(graphite,-8.08,5.5,-18.5-leftExtra/2,9-leftExtra,3,-Math.PI/2);
  wrap(dark,19.91,20.04,.18,leftExtra);
  wrap(pale,6.92,7.04,.24,leftExtra);
  const door=photo('yDoor',.48); door.map.wrapS=THREE.RepeatWrapping; door.map.repeat.x=2;
  wrap(door,.39,4.05,-.88);
  const extraRibs=Math.round(200*leftExtra/length);
  const ribs=new THREE.InstancedMesh(new THREE.BoxGeometry(.061,2.85,.1),
    new THREE.MeshBasicMaterial({color:0x767882,toneMapped:false}),201+extraRibs);
  const ribTransform=new THREE.Matrix4();
  for(let i=-extraRibs;i<=200;i++) {
    const [x,z,a]=path(i*length/200,.23);
    ribs.setMatrixAt(i+extraRibs,ribTransform.makeRotationY(a).setPosition(x,5.51,z));
    if(i>=0 && i%10===0) {
      const [dx,dz]=path(i*length/200,-.8);
      mesh(new THREE.BoxGeometry(.073,3.66,.13),dark,dx,2.2,dz,a);
    }
  }
  g.add(ribs);
  const extraPixels=Math.round(3072*leftExtra/length);
  const sign=makeCanvas(3072+extraPixels,300), sc=sign.getContext('2d');
  sc.fillStyle='#fff'; sc.textAlign='center'; sc.textBaseline='middle';
  sc.shadowBlur=14; sc.shadowColor='#fff'; sc.font='bold 151px Arial, Microsoft YaHei';
  sc.save();
  sc.translate(612+extraPixels*.25,164);
  sc.scale(1.25,1);
  sc.fillText('YISHION 以纯',0,0);
  sc.restore();
  sc.fillText('YISHION 以纯',2400+extraPixels,164);
  wrap(new THREE.MeshBasicMaterial({map:ctex(sign),transparent:true,toneMapped:false}),4.1,6.89,.38,leftExtra);
  for(let i=0;i<3;i++){
    const r=R+.65-i*.35;
    mesh(new THREE.CylinderGeometry(r,r,.135,80),i===2?pale:metal,0,.09+i*.135,0);
    box(metal,-r/2,.09+i*.135,-7,r,.135,14);
    box(metal,1.5,.09+i*.135,r/2,3,.135,r);
  }
  const leftWindows=photo('yLeft',.56);
  leftWindows.map.repeat.x=(9-leftExtra)/9;
  panel(leftWindows,-8.05,13.45,-18.5-leftExtra/2,9-leftExtra,12.94,-Math.PI/2);
  panel(photo('yRight',.65),8,13.5,8.06,10,13);
  panel(photo('yCafe',.58),8,4.24,8.08,10,5.5);
  box(dark,-7.5,2,-18.5,1,4,9);
  box(dark,18.5,2,7.5,31,4,1);
  panel(door,-8.06,2,-18.5,9,4,-Math.PI/2);
  panel(door,8,.82,8.06,10,1.64);
  panel(facadeMaterial('glass',0,21,16,{}),23.5,12,8.04,21,16);
  panel(shopfrontMaterial(2,2),23.5,2,8.04,21,4);
  const paintRed=paint(0xc92130,1.3);
  for(let i=13;i<=34;i+=3) box(paintRed,i,15,8.12,.085,10,.15);
  finish();
  addBoxCollider(-23.5,33.5,41,23,20);
  addBoxCollider(-27,18.5,34,7,20);
  addBoxCollider(-28.5,14.5,31,1,20);
  addBoxCollider(-2.5,40.5,1,9,20);
  addCircleCollider(yishionCorner.x,yishionCorner.z,7.16);
  mapData.buildings.push({x:-23,z:29.5,w:42,d:31,color:'#805783',name:'以纯 · 3D大屏',major:true});
  buildChristmasTree();
}

function christmasDisplay() {
  const scene=new THREE.Scene(), eye=new THREE.PerspectiveCamera();
  const card=makeCanvas(1100,430), c=card.getContext('2d');
  const glow=c.createRadialGradient(775,186,10,680,215,620);
  glow.addColorStop(0,'#1b997b'); glow.addColorStop(.58,'#055047'); glow.addColorStop(1,'#001823');
  c.fillStyle=glow; c.fillRect(0,0,1100,430);
  // 内收的橱窗和金边提供固定的深度参照。
  for(const [inset,color,width] of [[24,'#02181c',48],[46,'#ffc46c',3],[60,'#fff0ba',1]]) {
    c.strokeStyle=color; c.lineWidth=width;
    c.strokeRect(inset,inset,1100-2*inset,430-2*inset);
  }
  for(let i=0;i<180;i++){
    const x=64+(i*337)%974,y=66+(i*i*37)%298;
    c.fillStyle=i%3?'#ffedbc55':'#ffffffbb';
    c.beginPath(); c.arc(x,y,1+i%4*.55,0,Math.PI*2); c.fill();
  }
  c.textAlign='center';
  function lettering(word,y,size,width) {
    c.font='bold '+size+'px Georgia, serif';
    const gold=c.createLinearGradient(0,y-size*.8,0,y);
    ['#ffcb61','#fffce0','#ffdc82','#fff9ce'].forEach((v,i)=>gold.addColorStop(i/3,v));
    for(let j=7;j>=0;j--){
      c.fillStyle=j?'#914113':gold;
      c.fillText(word,363+j*.35,y+j,width);
    }
  }
  lettering('MERRY',191,139,488);
  lettering('CHRISTMAS',292,99,561);
  c.fillStyle='#ffe5ac'; c.font='bold 22px Georgia'; c.fillText('✦    S H E N Y A N G    ✦',363,343);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(1100,430),
    new THREE.MeshBasicMaterial({map:ctex(card,{repeat:false}),toneMapped:false}));
  scene.add(back);
  const gift=new THREE.Group();
  scene.add(gift,new THREE.HemisphereLight(0xfff6f4,0xffc4a0,.72));
  const key=new THREE.DirectionalLight(0xfff4db,1.15);
  key.position.set(-4,7,5); scene.add(key);
  const red=new THREE.MeshPhongMaterial({color:0xc50925,specular:0xff8192,shininess:35});
  const gold=new THREE.MeshPhongMaterial({color:0xffb72e,specular:0xfff6bf,shininess:18});
  function piece(parent,geo,mat,x,y,z){
    const obj=new THREE.Mesh(geo,mat);
    obj.position.set(x,y,z); parent.add(obj); return obj;
  }
  function parcel(w,h,y){
    piece(gift,new THREE.BoxGeometry(w,h,w),red,0,y,0);
    piece(gift,new THREE.BoxGeometry(29,h+1,w+2),gold,0,y,0);
    piece(gift,new THREE.BoxGeometry(w+2,h+1,29),gold,0,y,0);
  }
  parcel(154,123,-26); parcel(166,31,51);
  for(const side of [-1,1]){
    const loop=new THREE.CatmullRomCurve3([[0,72,0],[side*50,111,-7],[side*66,85,0],[side*42,73,6],[0,72,0]]
      .map(p=>new THREE.Vector3(...p)));
    piece(gift,new THREE.TubeGeometry(loop,36,8,10,false),gold,0,0,0).scale.z=1.6;
  }
  piece(gift,new THREE.SphereGeometry(16,24,16),gold,0,77,0);
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
    const r=i%2?10:21,a=i*Math.PI/5;
    shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
  }
  shape.closePath();
  const star=new THREE.ExtrudeGeometry(shape,{depth:5,bevelThickness:3,bevelSize:2,bevelSegments:3});
  const stars=[[-484,151],[138,133],[448,-112],[101,-153],[412,164]]
    .map(([x,y])=>piece(scene,star,gold,x,y,25));
  const starsY=stars.map(o=>o.position.y);
  const flakes=new THREE.BufferGeometry(), coords=new THREE.BufferAttribute(new Float32Array(120*3),3);
  flakes.setAttribute('position',coords);
  const snow=new THREE.Points(flakes,new THREE.PointsMaterial({size:3.2,sizeAttenuation:false,color:0xfffefa}));
  snow.frustumCulled=false; scene.add(snow);
  return {scene,eye,animate(t){
    // 非对称视锥让屏面保持贴合，凸出的物体随街上观察位置产生视差。
    const {dx,dz}=screenViewOffset();
    const x=clamp((dx+dz)*9,-140,140), y=clamp((camera.position.y-13)*6,-90,80);
    eye.position.set(x,y,900);
    eye.projectionMatrix.makePerspective((-550-x)/900,(550-x)/900,(215-y)/900,(-215-y)/900,1,1600);
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const pop=(1-Math.cos(t*Math.PI/2))*.5;
    gift.position.set(257-56*pop,-38+12*Math.sin(t*3),135+170*pop);
    gift.rotation.set(.24+.11*pop,t*.79,-.12*Math.sin(t*1.57));
    stars.forEach((o,i)=>{
      o.rotation.y=t*2+i; o.position.y=starsY[i]+10*Math.sin(t*2+i);
    });
    for(let i=0;i<coords.count;i++) coords.setXYZ(i,(i*733)%1100-550+11*Math.sin(i+t),215-(i*163+t*(26+i%35))%430,15+i%7*30);
    coords.needsUpdate=true;
  }};
}

function christmasDisplay() {
  const scene=new THREE.Scene(), eye=new THREE.PerspectiveCamera();
  const card=makeCanvas(1100,430), c=card.getContext('2d');
  const glow=c.createRadialGradient(775,186,10,680,215,620);
  glow.addColorStop(0,'#1b997b'); glow.addColorStop(.58,'#055047'); glow.addColorStop(1,'#001823');
  c.fillStyle=glow; c.fillRect(0,0,1100,430);
  // 内收的橱窗和金边提供固定的深度参照。
  for(const [inset,color,width] of [[24,'#02181c',48],[46,'#ffc46c',3],[60,'#fff0ba',1]]) {
    c.strokeStyle=color; c.lineWidth=width;
    c.strokeRect(inset,inset,1100-2*inset,430-2*inset);
  }
  for(let i=0;i<180;i++){
    const x=64+(i*337)%974,y=66+(i*i*37)%298;
    c.fillStyle=i%3?'#ffedbc55':'#ffffffbb';
    c.beginPath(); c.arc(x,y,1+i%4*.55,0,Math.PI*2); c.fill();
  }
  c.textAlign='center';
  function lettering(word,y,size,width) {
    c.font='bold '+size+'px Georgia, serif';
    const gold=c.createLinearGradient(0,y-size*.8,0,y);
    ['#ffcb61','#fffce0','#ffdc82','#fff9ce'].forEach((v,i)=>gold.addColorStop(i/3,v));
    for(let j=7;j>=0;j--){
      c.fillStyle=j?'#914113':gold;
      c.fillText(word,363+j*.35,y+j,width);
    }
  }
  lettering('MERRY',191,139,488);
  lettering('CHRISTMAS',292,99,561);
  c.fillStyle='#ffe5ac'; c.font='bold 22px Georgia'; c.fillText('✦    S H E N Y A N G    ✦',363,343);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(1100,430),
    new THREE.MeshBasicMaterial({map:ctex(card,{repeat:false}),toneMapped:false}));
  scene.add(back);
  const shadow=makeCanvas(256,128), ink=shadow.getContext('2d');
  ink.scale(1,.5);
  const fade=ink.createRadialGradient(128,128,10,128,128,128);
  fade.addColorStop(0,'rgba(0,10,15,.9)'); fade.addColorStop(1,'rgba(0,10,15,0)');
  ink.fillStyle=fade; ink.fillRect(0,0,256,256);
  const shade=piece(scene,new THREE.PlaneGeometry(360,90),
    new THREE.MeshBasicMaterial({map:ctex(shadow,{repeat:false}),transparent:true,depthWrite:false}),280,-151,1);
  const gift=new THREE.Group();
  scene.add(gift,new THREE.HemisphereLight(0xfff6f4,0xffc4a0,.38));
  const key=new THREE.DirectionalLight(0xfff4db,1.05);
  key.position.set(-4,7,5); scene.add(key);
  const red=new THREE.MeshPhongMaterial({color:0x99020b,specular:0xff8192,shininess:35});
  const gold=new THREE.MeshPhongMaterial({color:0xffb72e,specular:0xfff6bf,shininess:18});
  function piece(parent,geo,mat,x,y,z){
    const obj=new THREE.Mesh(geo,mat);
    obj.position.set(x,y,z); parent.add(obj); return obj;
  }
  function parcel(w,h,y){
    piece(gift,new THREE.BoxGeometry(w,h,w),red,0,y,0);
    piece(gift,new THREE.BoxGeometry(29,h+1,w+2),gold,0,y,0);
    piece(gift,new THREE.BoxGeometry(w+2,h+1,29),gold,0,y,0);
  }
  parcel(154,123,-26); parcel(166,31,51);
  for(const side of [-1,1]){
    const loop=new THREE.CatmullRomCurve3([[0,72,0],[side*50,111,-7],[side*66,85,0],[side*42,73,6],[0,72,0]]
      .map(p=>new THREE.Vector3(...p)));
    piece(gift,new THREE.TubeGeometry(loop,36,8,10,false),gold,0,0,0).scale.z=1.6;
  }
  piece(gift,new THREE.SphereGeometry(16,24,16),gold,0,77,0);
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
    const r=i%2?10:21,a=i*Math.PI/5;
    shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
  }
  shape.closePath();
  const star=new THREE.ExtrudeGeometry(shape,{depth:5,bevelThickness:3,bevelSize:2,bevelSegments:3});
  const stars=[[-484,151],[138,133],[448,-112],[101,-153],[412,164]]
    .map(([x,y])=>piece(scene,star,gold,x,y,25));
  const starsY=stars.map(o=>o.position.y);
  const flakes=new THREE.BufferGeometry(), coords=new THREE.BufferAttribute(new Float32Array(120*3),3);
  flakes.setAttribute('position',coords);
  const snow=new THREE.Points(flakes,new THREE.PointsMaterial({size:3.2,sizeAttenuation:false,color:0xfffefa}));
  snow.frustumCulled=false; scene.add(snow);
  return {scene,eye,animate(t){
    // 非对称视锥让屏面保持贴合，凸出的物体随街上观察位置产生视差。
    const {dx,dz}=screenViewOffset();
    const x=clamp((dx+dz+10)*4,-55,55), y=clamp((camera.position.y-13)*6,-90,80);
    eye.position.set(x,y,900);
    eye.projectionMatrix.makePerspective((-550-x)/900,(550-x)/900,(215-y)/900,(-215-y)/900,1,1600);
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const pop=(1-Math.cos(t*Math.PI/2))*.5;
    shade.scale.x=1+.32*pop; shade.material.opacity=1-.45*pop;
    gift.position.set(240-64*pop,-23+5*Math.sin(t*3),135+170*pop);
    gift.rotation.set(.24+.11*pop,t*Math.PI/4-Math.PI/2,-.12*Math.sin(t*1.57));
    stars.forEach((o,i)=>{
      o.rotation.y=t*2+i; o.position.y=starsY[i]+10*Math.sin(t*2+i);
    });
    for(let i=0;i<coords.count;i++) coords.setXYZ(i,(i*733)%1100-550+11*Math.sin(i+t),215-(i*163+t*(26+i%35))%430,15+i%7*30);
    coords.needsUpdate=true;
  }};
}

// 花枝随风轻摆，花瓣和照片一起滑出屏幕。所有花瓣共用一次绘制。
function animateFlowerScene(bloom) {
  const pos=bloom.geometry.attributes.position, rest=pos.array.slice();
  const shape=new THREE.Shape();
  shape.moveTo(0,-.65);
  shape.bezierCurveTo(-.85,.05,-.42,.94,0,.48);
  shape.bezierCurveTo(.42,.94,.85,.05,0,-.65);
  const petals=new THREE.InstancedMesh(new THREE.ShapeGeometry(shape,5),
    new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false}),64);
  const obj=new THREE.Object3D();
  const colors=[0xffb4d6,0xff387e,0xcd1158,0xff80b5,0xffe5ee];
  for(let i=0;i<petals.count;i++) petals.setColorAt(i,new THREE.Color(colors[i%5]));
  petals.frustumCulled=false;
  petals.renderOrder=4;
  bloom.add(petals);
  return t=>{
    for(let i=0;i<pos.count;i++){
      const x=rest[i*3], y=rest[i*3+1];
      const weight=clamp((x+230)/70,0,1)*clamp((y+80)/120,0,1)*clamp((182-y)/65,0,1)*clamp((550-x)/60,0,1);
      const wave=t*2.2+x*.016+y*.009;
      pos.setXY(i,x+weight*6*Math.sin(wave),y+weight*4*Math.cos(wave*.8));
    }
    pos.needsUpdate=true;
    for(let i=0;i<petals.count;i++){
      const u=(1+i*.618034+t/(3.2+i%6*.45))%1;
      const x=-185+i*293%685, y=125-Math.abs(x-110)*.23;
      const size=(6+i%7*1.8)*Math.min(1,u*10)*(1+.5*u);
      obj.position.set(x+32*Math.sin(i+t*1.8)+30*u,y-(y+235)*u,5+u*22);
      obj.rotation.set(t*2+i,t*1.7+i*.4,i+t*1.3);
      obj.scale.setScalar(size);
      obj.updateMatrix();
      petals.setMatrixAt(i,obj.matrix);
    }
    petals.instanceMatrix.needsUpdate=true;
  };
}

function giftDisplay() {
  const source = PHOTO_IMG.gift1;
  if (!source) return null;
  // 左右两端保持原比例，只延长中间的红袖子。
  const strip = makeCanvas(3080,860), ctx = strip.getContext('2d');
  ctx.drawImage(source,0,0,660,860,0,0,660,860);
  ctx.drawImage(source,660,0,880,860,660,0,1760,860);
  ctx.drawImage(source,1540,0,660,860,2420,0,660,860);
  const scene = new THREE.Scene(), eye = new THREE.OrthographicCamera(-550,550,215,-215,1,1500);
  eye.position.z = 900;
  const width = strip.width / 2;
  const image = new THREE.Mesh(new THREE.PlaneGeometry(width,430),
    new THREE.MeshBasicMaterial({map:ctex(strip,{repeat:false}),toneMapped:false,depthTest:false,depthWrite:false}));
  scene.add(image);
  const distance = width + 1100;
  return {scene,eye,image,distance,duration:distance / 132};
}
let screen3D = null;
function build3DScreen() {
  const rt = new THREE.WebGLRenderTarget(1100,430);
  rt.texture.encoding = THREE.sRGBEncoding;
  buildYishion(new THREE.MeshBasicMaterial({ map:rt.texture, toneMapped:false }));
  const stage = new THREE.Scene(), cam = new THREE.OrthographicCamera(-550,550,215,-215,1,1500);
  cam.position.z = 900;
  const back = makeCanvas(1100,430), ctx = back.getContext('2d');
  ctx.drawImage(PHOTO_IMG.tour,0,0);
  const bird = makeCanvas(265,176), bc = bird.getContext('2d');
  bc.drawImage(back,466,254,265,176,0,0,265,176);
  const pixels = bc.getImageData(0,0,265,176);
  for(let i=0;i<pixels.data.length;i+=4) {
    const a = pixels.data;
    if(a[i]>225 && a[i+1]>185 && a[i+2]<190) a[i+3]=0;
  }
  bc.putImageData(pixels,0,0);
  ctx.drawImage(back,440,254,25,176,466,254,265,176);
  function layer(c,w,h,x,y,z) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w,h,32,16),new THREE.MeshBasicMaterial({
      map:ctex(c,{repeat:false}), transparent:true, toneMapped:false
    }));
    plane.position.set(x,y,z); stage.add(plane); return plane;
  }
  // 只滚动实拍中的文字区域，保持下方小鸟与屏框的位置。
  const strip = makeCanvas(1100,254), base = makeCanvas(1100,176);
  strip.getContext('2d').drawImage(back,0,0);
  base.getContext('2d').drawImage(back,0,-254);
  const ticker = layer(strip,1100,254,0,88,0).material.map;
  ticker.wrapS = THREE.RepeatWrapping;
  layer(base,1100,176,0,-127,0);
  const hero = layer(bird,265,176,48.5,-127,15);
  const pos = hero.geometry.attributes.position;
  for (let i=0;i<pos.count;i++) {
    const r2 = (pos.getX(i)/129)**2 + (pos.getY(i)/132)**2;
    pos.setZ(i, 48*Math.sqrt(Math.max(0,1-r2)));
  }
  // 取实拍屏面的紫色纹理，补齐原照片左侧裁掉的字。
  const city=makeCanvas(1100,430), cc=city.getContext('2d');
  for(let x=0;x<1100;x+=550) {
    cc.drawImage(PHOTO_IMG.ledCity,0,0,550,54,x,0,550,190);
    cc.drawImage(PHOTO_IMG.ledCity,0,355,216,115,x,190,550,240);
  }
  cc.fillStyle='rgba(39,13,62,.32)'; cc.fillRect(0,0,1100,430);
  cc.fillStyle='#fff'; cc.textAlign='center'; cc.shadowColor='#381434'; cc.shadowBlur=12;
  cc.font='900 243px Microsoft YaHei, sans-serif'; cc.fillText('沈阳',550,263);
  cc.font='bold 88px Arial'; cc.fillText('SHENYANG',550,350);
  const title=layer(city,1100,430,0,0,100);
  title.renderOrder=2;
  const bloom=layer(PHOTO_IMG.bloom,1100,430,0,0,110);
  bloom.renderOrder=3;
  screen3D = {rt,scene:stage,cam,hero,ticker,title,bloom,flowers:animateFlowerScene(bloom),christmas:christmasDisplay(),gift:giftDisplay(),t:0};

}
function render3DScreen(dt) {
  const s = screen3D;
  if (!s) return;
  s.t += dt;
  const flowerHold = 10;
  const giftHold = s.gift ? s.gift.duration : 0;
  const cycle = s.t % (giftHold + 8 + flowerHold + 20);
  const scrolling = cycle < giftHold;
  // 长图完全覆盖屏幕时切换底图，入场接旅游画面，离场接圣诞画面。
  const christmas = cycle >= giftHold / 2 && cycle < giftHold + 8;
  renderer.setRenderTarget(s.rt);
  if (christmas) {
    s.christmas.animate(Math.max(0,cycle-giftHold));
    renderer.render(s.christmas.scene,s.christmas.eye);
  } else {
    const elapsed = scrolling ? flowerHold + 20 : cycle - giftHold - 8;
    const phase = elapsed - flowerHold;
    s.bloom.position.x = phase < 0 ? 0 : phase < 2 ? -550*phase : -1100;
    s.bloom.visible = phase < 2;
    if(s.bloom.visible) s.flowers(elapsed);
    s.title.position.x = phase < 5 ? 0 : phase < 7 ? -550*(phase-5) : -1100;
    s.ticker.offset.x = ((phase+18) % 25) / 13;
    s.hero.position.y = -127 - 6*(1-Math.cos(s.t*1.7));
    s.hero.rotation.y = Math.sin(s.t)*0.12;
    renderer.render(s.scene,s.cam);
  }
  if (scrolling) {
    const gift = s.gift;
    gift.image.position.x = gift.distance * (.5 - cycle / giftHold);
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    try { renderer.render(gift.scene,gift.eye); }
    finally { renderer.autoClear = autoClear; }
  }
  renderer.setRenderTarget(null);
}
