const fs=require('node:fs'),path=require('node:path');const{Resvg}=require('@resvg/resvg-js');
const repo=path.resolve(__dirname,'../../..');
const catalog=JSON.parse(fs.readFileSync(path.join(repo,'hub/catalog.json'),'utf8'));
const backgrounds={toefu:'#FFD66B',pr97:'#eee7fc','where-they-sit':'#e8f0ff',zhuyin:'#ffede4',readplus:'#e4f3eb',kj:'#e6f4fb',quickdo:'#f4f2d7',caption:'#f9e8f1'};
for(const item of catalog.slice(1)){
 const original=fs.readFileSync(path.join(repo,'hub/icons',item.id+'.svg'),'utf8');
 // Compose the licensed, unmodified icon geometry on its app tile; do not redraw it.
 const svg=item.id==='toefu'?original:`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="${backgrounds[item.id]}"/>${original.replace('width="24"','x="32" y="32" width="64"').replace('height="24"','height="64"')}</svg>`;
 for(const size of[180,192,512])fs.writeFileSync(path.join(repo,'hub/icons',item.id+'-'+size+'.png'),new Resvg(svg,{fitTo:{mode:'width',value:size}}).render().asPng());
 if(item.id==='toefu')continue;
 const manifest={id:'/apps/'+item.id+'/',name:item.name,short_name:item.name,start_url:'/apps/'+item.id+'/',scope:'/apps/'+item.id+'/',display:'standalone',lang:'zh-Hant',background_color:'#f7f9fc',theme_color:backgrounds[item.id],icons:[{src:'../../hub/icons/'+item.id+'-192.png',sizes:'192x192',type:'image/png'},{src:'../../hub/icons/'+item.id+'-512.png',sizes:'512x512',type:'image/png'},{src:'../../hub/icons/'+item.id+'.svg',sizes:'any',type:'image/svg+xml'}]};
 fs.writeFileSync(path.join(repo,'apps',item.id,'manifest.webmanifest'),JSON.stringify(manifest,null,2)+'\n');
}
console.log('Rendered 24 app-icon PNGs and seven scoped manifests.');
