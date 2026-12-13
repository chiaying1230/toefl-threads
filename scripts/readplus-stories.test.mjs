// node --test scripts/readplus-stories.test.mjs
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {runInNewContext} from 'node:vm'
const load=f=>readFileSync(new URL('../apps/readplus/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const html=load('index.html'),js=load('../../integrations/readplus/v9/src/p8_stories.js')
const units=JSON.parse(js.split('const units=')[1].split('\nconst extra=')[0])
const extra=js.split("Object.fromEntries('")[1].split("'")[0].split(/\s+/).map(s=>s[0])
const letters=new Set([...html.split("ZY_FONT_CHARS=new Set(Array.from('")[1].split("'")[0],...extra])
const grade=runInNewContext(html.slice(html.indexOf('const norm='),html.indexOf('const fmtS='))+html.slice(html.indexOf('function matchGrade('),html.indexOf('async function gradeOpen'))+';matchGrade')
test('READ+ extensions load alongside the original gated player',()=>{
 assert.ok(html.includes(js))
 assert.ok(html.includes('hubReadplusCanPlay()')&&html.includes('hubReadplusBegin(S)'))
 assert.match(html,/option value="elem"/);assert.match(html,/option value="uni"/)
 assert.equal(units.length,10);assert.equal(new Set(units.map(x=>x.id)).size,10)
})
for(const u of units)test(u.title,()=>{
 assert.match(u.id,/^[a-z]+$/);assert.ok(!['elem','uni'].includes(u.id))
 assert.equal(u.paras.length,3);assert.equal(u.check.length,3);assert.equal(u.boss.length,2)
 for(const c of JSON.stringify(u).match(/\p{Unified_Ideograph}/gu))assert.ok(letters.has(c),c)
 u.check.forEach((c,i)=>{
  const p=u.paras[i]
  assert.ok(p.t.includes(p.key)&&p.t.includes(c.find))
  assert.equal(new Set(c.opts).size,3)
  assert.ok(c.opts[c.ans]&&c.hint&&c.why)
 })
 for(const q of u.boss){
  const {find,para}=q.hints[2]
  assert.ok(u.paras[para].t.includes(find))
  assert.equal(grade(q,q.hints[4]).correct,true)
  assert.equal(grade(q,'我不知道').correct,false)
 }
})

