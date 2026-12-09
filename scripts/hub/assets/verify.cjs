const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const jsQR=require('jsqr'),{PNG}=require('pngjs'),{Resvg}=require('@resvg/resvg-js');
const repo=path.resolve(__dirname,'../../..'),items=JSON.parse(fs.readFileSync(path.join(repo,'hub/catalog.json'),'utf8'));
let decoded=0;
for(const item of items){
 for(const type of['png','svg']){
  const source=fs.readFileSync(path.join(repo,'hub/qr',item.id+'.'+type));
  const png=PNG.sync.read(type==='png'?source:new Resvg(source,{fitTo:{mode:'width',value:256}}).render().asPng());
  const result=jsQR(new Uint8ClampedArray(png.data),png.width,png.height);assert.equal(result?.data,item.url,item.id+' '+type);decoded++;
 }
 if(item.id==='hub')continue;
 for(const size of[180,192,512]){
  const png=PNG.sync.read(fs.readFileSync(path.join(repo,'hub/icons',item.id+'-'+size+'.png')));assert.equal(png.width,size);assert.equal(png.height,size);
 }
 if(item.id!=='toefu'){
  const manifest=JSON.parse(fs.readFileSync(path.join(repo,'apps',item.id,'manifest.webmanifest'),'utf8'));assert.equal(manifest.start_url,'/apps/'+item.id+'/');
  for(const icon of manifest.icons)assert.ok(fs.existsSync(path.resolve(repo,'apps',item.id,icon.src)));
 }
}
console.log('Verified '+decoded+' QR images (including 256px SVG renders), 24 app icon sizes and 7 app manifests.');
