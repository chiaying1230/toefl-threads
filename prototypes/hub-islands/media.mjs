// Optional local import. Supply ONLY the three original published MP4s as arguments.
import {createHash} from 'node:crypto'
import {readFile,copyFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
const sources=new Map([
 ['3602B64CFCD0F03F7C2D0C6ED55B7C2A3D6070710AD7448773EE2DF0CC248136',['tang-jing-ye-si-001',14]],
 ['E4CD65685F704FFA785F8EA5E9797CA500CAF747917C2DAA47CD6DF3AED66999',['p14',10]],
 ['DBF369F3F204A4F59DE18912069507501B33994E5A9460E5D54DBD1D4D959948',['toeic-017',33]]
])
for(const path of process.argv.slice(2)){
 const hash=createHash('sha256').update(await readFile(path)).digest('hex').toUpperCase()
 if(!sources.has(hash))throw Error('Not one of the three published exports')
 const [id,t]=sources.get(hash)
 const dest=ext=>fileURLToPath(new URL('./dist/assets/'+id+ext,import.meta.url))
 await copyFile(path,dest('.mp4'))
 execFileSync('ffmpeg',['-v','error','-y','-ss',String(t),'-i',dest('.mp4'),'-frames:v','1','-vf','scale=540:960','-quality','91',dest('.webp')],{windowsHide:true})
 console.log('Added '+id)
}
