/* node build-web.cjs。使用离线 HTML 已有的第三方库及内嵌原始资源，重新装配 src。 */
const fs = require('node:fs');
const path = require('node:path');
const {gzipSync} = require('node:zlib');
const {createHash} = require('node:crypto');
process.chdir(__dirname);
const read = file => fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
const source = read('offline.html');
const [header,three,gltf,model,rgb,photo,obj,hy,app] = source.split('<script>');
if (!app || !app.includes('00_util.js')) throw Error('离线 HTML 模板不匹配');
function variable(script,name) {
  const line = script.split('\n').find(s => s.startsWith('var '+name+' = '));
  return JSON.parse(line.trim().slice(name.length+7,-1));
}
const files = fs.readdirSync('src').filter(f=>/^\d+_.*\.js$/.test(f)).sort();
const street = Object.fromEntries([...read('src/21_street_photos.js').matchAll(/^\s*"?([\w-]+)"?:\s*"(data:image\/[^"]+)"/gm)].map(m=>[m[1],m[2]]));
const shapes = Object.fromEntries([...read('src/29_ss_assets.js').matchAll(/"([\w-]+)":\s*'([^']+)'/g)].map(m=>[m[1],m[2]]));
const models = variable(hy,'HY3D_ASSETS');
const manifest = variable(model,'MODEL_MANIFEST');
const packs = {};
const extraPhotos = {liveFirst:fs.readFileSync(path.join(__dirname,'gift_screen','live-first.jpg'),'base64')};
for (const key of ['romanFront','romanBack']) extraPhotos[key]=fs.readFileSync('roman/'+key+'.jpg','base64');
fs.mkdirSync('deploy/assets',{recursive:true});
function pack(key,data) {
  const bytes = gzipSync(JSON.stringify(data),{level:6});
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0,12);
  const url = 'assets/'+key+'-'+hash+'.bin';
  fs.writeFileSync('deploy/'+url,bytes);
  packs[key]={url,size:bytes.length};
}
function pick(table,keys) {
  return Object.fromEntries(keys.map(k=>{
    if(!table[k]) throw Error('未找到资源 '+k);
    return [k,table[k]];
  }));
}
if (Object.keys(street).length !== Object.values(street).filter(v=>v.startsWith('data:')).length ||
    Object.keys(street).length !== read('src/21_street_photos.js').split(';base64,').length-1) throw Error('街景贴图解析不全');
pack('center',{street,photos:{...variable(photo,'PHOTO_ASSETS'),...extraPhotos},models:pick(models,['lamp']),shapes:pick(shapes,['hengdeli','statue','van','sedan'])});
pack('east',{models:pick(models,['subway']),shapes:pick(shapes,['zhonghefu','hukuizhang'])});
pack('west',{models:{},shapes:pick(shapes,['cuihua','laofengxiang','jijia'])});
pack('palace',{models:pick(models,['palace','palacegate','dazheng']),shapes:{}});
pack('details',{poly:variable(model,'MODEL_ASSETS'),hdr:variable(photo,'HDRI_HDR_B64')});
const head = header.replace(/<style>[\s\S]*?<\/style>/,()=>'<style>\n'+read('src/style.css')+'\n</style>')
  .replace('<div class="tag">正在建设中街…</div>',`<div id="load-label">正在准备中街</div>
    <progress id="load-progress" aria-labelledby="load-label"></progress>
    <div id="load-detail" role="status">正在读取资源清单…</div>`);
const layout = head.includes('id="district-status"') ? head : head+'<div id="district-status" hidden></div>\n';
function assemble(web) {
  const movie = 'assets/yishion-live.mp4';
  const globals = web ? [
    'window.SY_MOVIE = '+JSON.stringify(movie)+';',
    'var MODEL_MANIFEST = '+JSON.stringify(manifest)+', MODEL_ASSETS = {}, PHOTO_ASSETS = {}, HDRI_HDR_B64 = "", HY3D_ASSETS = {};',
    'window.SY_PACKS = '+JSON.stringify(packs)+';'
  ].join('\n') : 'window.SY_MOVIE = "data:video/mp4;base64,'+fs.readFileSync('deploy/'+movie,'base64')+'";\nObject.assign(PHOTO_ASSETS,'+JSON.stringify(extraPhotos)+');';
  const scripts = web ? [three,gltf,rgb,obj] : [three,gltf,model,rgb,photo,obj,hy];
  const code = files.map(file=>{
    let body = read('src/'+file);
    if (file==='40_actors.js') body='const ROMAN_MODELS = '+read('roman/models.json')+';\n'+body;
    if (web && file==='21_street_photos.js') body='const STREET_PHOTOS = {};';
    if (web && file==='29_ss_assets.js') body='var SS_ASSETS = {};';
    return '/* ==================== '+file+' ==================== */\n'+body;
  }).join('\n');
  new Function(code);
  return layout+scripts.map(s=>'<script>'+s).join('')+'<script>\n'+globals+"\n(function(){ 'use strict';\n"+code+'\n})();\n</script>\n</body>\n</html>\n';
}
const web = assemble(true), offline = assemble(false);
fs.writeFileSync('deploy/index.html',web);
fs.writeFileSync('offline.html',offline);
console.log(packs, 'HTML', Buffer.byteLength(web), 'gzip',gzipSync(web).length);
