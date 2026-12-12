import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {parseHTML} from './worker.mjs'
for(const offline of [false,true]){
const root='dist/'
const read=f=>fs.readFileSync(root+f,'utf8')
const doc=offline?fs.readFileSync('toEfu-preview.html','utf8'):read('index.html')
const {window,document}=parseHTML(doc)
const handlers={},records={},timers=new Map()
const c=vm.createContext({console,URL,URLSearchParams,document,Blob,localStorage:{getItem:k=>records[k],setItem:(k,v)=>records[k]=v},matchMedia:()=>({matches:false,addEventListener(){}}),window:{addEventListener:(k,f)=>(handlers[k]??=[]).push(f),scrollTo(){}},location:{pathname:'/',protocol:offline?'file:':'https:',hash:'',origin:'https://demo.invalid'},history:{pushState(a,b,path){if(offline)c.location.hash=path;else c.location.pathname=path}},innerWidth:390,innerHeight:844,setTimeout:(f,d)=>{timers.set(d,f);return d},clearTimeout:id=>timers.delete(id)})
let n=0
const q=s=>document.querySelector(s),run=s=>vm.runInContext(s,c)
for(const e of document.querySelectorAll('dialog')){e.showModal=()=>e.open=true;e.close=()=>{e.open=false;e.dispatchEvent(new window.Event('close'))}}
Object.assign(window.HTMLElement.prototype,{play(){this.playedFlag=true;return Promise.resolve()},pause(){this.playedFlag=false}})
const ok=(x,t)=>{assert.ok(x,t);n++}
const act=(k,parent='')=>{let b=q(parent+' [data-act="'+k+'"]');assert.ok(b,k);b.click()}
if(offline)run(q('script').textContent)
else for(const file of ['catalog','icons','app','film','reports'])run(read(file+'.js'))
handlers.DOMContentLoaded.forEach(f=>f())
ok(document.querySelectorAll('article').length===8,'8 tools')
ok(q('#hero').textContent.includes('3 / 5'),'hero')
if(offline)ok(q('.scenery img').getAttribute('src').startsWith('data:image/'),'offline assets')
timers.get(5000)()
ok(!q('#float').hidden,'float appears')
ok(q('video').muted,'mute')
act('shrink');ok(q('.bubblebtn'),'bubble')
act('showmini','.bubble');act('film:0','#float')
ok(q('#cinema').open,'expanded')
if(offline)ok(q('#cinema video').getAttribute('src').startsWith('data:video/mp4'),'offline movie')
act('step:1');ok(q('#cinema').textContent.includes('融合'),'switched')
act('love');ok(run('person.saved[0]===1'),'save')
act('related:2');ok(q('#popTitle').textContent.includes('他們'),'related')
act('close');act('hidefilm')
ok(run("read('until',0)>Date.now()"),'today')
act('move:1');ok(q('#hero').textContent.includes('KJ'),'carousel')
act('pin');ok(run('person.pin===5'),'pin')
act('cat:class');ok(document.querySelectorAll('article').length===1,'filter')
act('cat:all');q('input').value='PR97';q('input').oninput({target:q('input')})
ok(q('#grid').textContent.includes('資優'),'search alias')
act('fav:1');ok(run('person.fav.includes(1)'),'fav')
act('detail:1');act('share:pr97')
ok(q('#url').value.endsWith('tool=pr97'),'share')
if(offline)ok(q('#pop img').src.startsWith('data:image/'),'offline qr')
act('close');run("go('hub')");act('detail:4');act('try:4');act('answer:1')
ok(q('#stat').textContent.includes('4 / 5'),'advance')
act('close')
for(let i=0;i<8;i++){run('trial('+i+')');ok(q('#pop').textContent.includes('未同步'),'demo');act('close')}
run('account()');act('switch');ok(run('!person.fav.includes(1)&&person.progress[4]===0'),'separate')
for(const p of ['recent','favorites','shorts','profile','admin','research','privacy']){run("go('"+p+"')");ok(q('#view').textContent.length>10,p)}
ok(q('#view').querySelectorAll('button[disabled]').length===11,'disabled')
run("go('research')")
ok(run("dataset().some(r=>r[3]===null)&&dataset().every(r=>!r[3]||r[3]%5===0)"),'suppress')
run("product='7';kind='result';reports('research')")
ok(q('[data-r=csv]').disabled,'no export small')
q('[data-r="mode:1"]').click()
ok(!q('[data-r=csv]'),'no official export')
run("go('admin')");q('[data-r="tool:4"]').click()
ok(q('#drill'),'details')
console.log(offline?'offline':'web',n,'checks OK')
}
