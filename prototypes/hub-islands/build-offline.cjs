const fs=require('fs'), root='dist/', read=p=>fs.readFileSync(root+p,'utf8')
const assets={}
for(const file of fs.readdirSync(root+'assets')){
 const typ={mp4:'video/mp4',svg:'image/svg+xml',webp:'image/webp'}[file.split('.').pop()]
 if(typ)assets['/assets/'+file]='data:'+typ+';base64,'+fs.readFileSync(root+'assets/'+file).toString('base64')
}
const js=['catalog','icons','app','film','reports'].map(f=>read(f+'.js')).join('\n;\n')
.replace("let p=location.pathname","if(location.protocol==='file:')return location.hash.slice(1)||'hub';let p=location.pathname")
.replace("history.pushState({},'',p===","history.pushState({},'',location.protocol==='file:'?'#'+p:p===")
.replace("case 'shareFilm':video.pause();","case 'shareFilm':video.pause();if(location.protocol==='file:'){modal('分享','<p>離線示範檔不提供影片網址。可使用線上試用版分享。</p>');return}")
.replace("$('#shareSelect').onchange","$('#shareSelect').onchange")
const convert='/* '+read('assets/LUCIDE-LICENSE.txt').replaceAll('*/','')+' */'
const css=read('style.css').replaceAll('/assets/actors.webp',assets['/assets/actors.webp'])
const doc=read('index.html').replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>').replace(/<script defer[\s\S]*?<\/script>/g,'').replace('</body>',()=>'<script>const imageData='+JSON.stringify(assets)+';'+convert+'\n'+js.replaceAll('</script','<\\/script')+'</script></body>')
fs.writeFileSync('toEfu-preview.html',doc)
console.log(doc.length,Object.keys(assets).length)
