const fs=require('node:fs');const path=require('node:path');const QRCode=require('qrcode');const jsQR=require('jsqr');const{PNG}=require('pngjs');
const repo=path.resolve(__dirname,'../../..');
const catalog=[
 {id:'hub',name:'toEfu 工具箱',url:'https://toefu.app/hub/',icon:'qr-code',color:'#2457d6'},
 {id:'toefu',name:'TOEFU',url:'https://toefu.app/',icon:null,color:'#80632d',group:'learn',meta:'英文學習',description:'每天一點，讓英文變成習慣。'},
 {id:'pr97',name:'資優？績優！',url:'https://toefu.app/apps/pr97/',icon:'route',color:'#7050b1',group:'learn',meta:'選擇遊戲',description:'在選擇裡，看見教養的不同。'},
 {id:'where-they-sit',name:'他們坐在哪裡？',url:'https://toefu.app/apps/where-they-sit/',icon:'armchair',color:'#386dab',group:'learn',meta:'互動故事',description:'換個位置，看見每個人的故事。'},
 {id:'zhuyin',name:'注音碰！2',url:'https://toefu.app/apps/zhuyin/',icon:'blocks',color:'#ba654c',group:'learn',meta:'文字派對',description:'兩個注音，碰出一個好詞。'},
 {id:'readplus',name:'READ+ 閱讀闖關',url:'https://toefu.app/apps/readplus/',icon:'book-open-check',color:'#277c69',group:'learn',meta:'閱讀闖關',description:'閱讀、闖關，留住思考路徑。'},
 {id:'kj',name:'KJ 島嶼',url:'https://toefu.app/apps/kj/',icon:'network',color:'#357b9d',group:'class',meta:'多人課堂',description:'把想法聚成島，一起找出連結。'},
 {id:'quickdo',name:'QuickDo 工作記錄',url:'https://toefu.app/apps/quickdo/',icon:'list-checks',color:'#77752d',group:'work',meta:'空白工作區',description:'記下待辦，為今天留一點空間。'},
 {id:'caption',name:'即時字幕編輯器',url:'https://toefu.app/apps/caption/',icon:'captions',color:'#a4517d',group:'work',meta:'需本機服務',description:'讓字幕跟上聲音，保留校正結果。'}
];
async function main(){
 for(const item of catalog){item.destination=item.url;if(item.id!=='hub')item.url='https://toefu.app/hub/login.html?tool='+encodeURIComponent(item.id);}
 fs.mkdirSync(path.join(repo,'hub/icons'),{recursive:true});fs.mkdirSync(path.join(repo,'hub/qr'),{recursive:true});
 const svgDir=path.join(__dirname,'node_modules/lucide-static/icons');
 for(const item of catalog){
   if(item.icon){let svg=fs.readFileSync(path.join(svgDir,item.icon+'.svg'),'utf8').replace('stroke="currentColor"',`stroke="${item.color}"`);fs.writeFileSync(path.join(repo,'hub/icons',item.id+'.svg'),svg);}
   else fs.copyFileSync(path.join(repo,'icon.svg'),path.join(repo,'hub/icons/toefu.svg'));
   const options={errorCorrectionLevel:'M',margin:4,scale:20,color:{dark:'#17283eff',light:'#ffffffff'}};
   await QRCode.toFile(path.join(repo,'hub/qr',item.id+'.png'),item.url,options);
   fs.writeFileSync(path.join(repo,'hub/qr',item.id+'.svg'),await QRCode.toString(item.url,{...options,type:'svg'}));
   const png=PNG.sync.read(fs.readFileSync(path.join(repo,'hub/qr',item.id+'.png'))),decoded=jsQR(new Uint8ClampedArray(png.data),png.width,png.height);
   if(decoded?.data!==item.url)throw Error('QR decoding failed: '+item.id);
 }
 for(const name of ['share-2','qr-code','x','copy','download','user-round','layout-grid','heart','log-in']){
   let svg=fs.readFileSync(path.join(svgDir,name+'.svg'),'utf8').replace('stroke="currentColor"','stroke="#263b57"');fs.writeFileSync(path.join(repo,'hub/icons/ui-'+name+'.svg'),svg);
 }
 fs.copyFileSync(path.join(__dirname,'node_modules/lucide-static/LICENSE'),path.join(repo,'hub/icons/LUCIDE-LICENSE.txt'));
 fs.writeFileSync(path.join(repo,'hub/catalog.json'),JSON.stringify(catalog,null,2)+'\n');
 console.log(JSON.stringify({icons:8,qrCodes:catalog.length,decodedAll:true}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
