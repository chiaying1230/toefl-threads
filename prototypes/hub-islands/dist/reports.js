'use strict'
const weeks=['2026-11-30','2026-11-23','2026-11-16','2026-11-09']
const labels=['11/30 – 12/06','11/23 – 11/29','11/16 – 11/22','11/09 – 11/15']
const values=[[190,80,65,100,145,50,40,15],[175,65,50,90,120,60,30,10],[145,55,45,75,100,50,25,10],[130,50,30,80,85,35,20,5]]
const options=(a,k)=>a.map(([val,t])=>'<option value="'+val+'" '+(String(val)===String(k)?'selected':'')+'>'+t+'</option>').join('')
let week=0,sub='overview',product='all',kind='all',official=false
const kinds={start:'開始使用',result:'完成結果'}
const drafts=T.map(t=>({i:t.i,group:t.group,live:true,status:'既有'}))
function dataset(){
 let out=[]
 T.forEach((t,i)=>Object.keys(kinds).forEach(k=>{
 if((product!=='all'&&product!==String(i))||(kind!=='all'&&kind!==k))return
 let n=values[week][i]
 let active=k==='start'?n:Math.floor(n*(i===7?0:i===2?.35:.65)/5)*5
 out.push([weeks[week],t.id,k,active>=5?active:null,active>=5?active*(k==='start'?3:2):null])
 }));return out
}
function bars(items){
 const max=Math.max(1,...items.map(t=>t[1]))
 return '<div class="bars">'+items.map(([l,v,i])=>'<button '+(i!==undefined?'data-r="tool:'+i+'"':'disabled')+'><span>'+l+'</span><meter min="0" max="'+max+'" value="'+v+'"></meter><b>'+v+'</b></button>').join('')+'</div>'
}
function overview(){
 const n=values[week],total=[365,330,280,255][week],second=[100,85,65,55][week]
 const order=T.slice().sort((a,b)=>n[b.i]-n[a.i])
 return '<h2>這週，大家回來了嗎？</h2><p>約 <b>'+total+'</b> 個活躍帳號中，約 <b>'+[45,40,35,35][week]+'%</b> 在不同日期回來。約 '+second+' 個帳號使用了至少兩款工具。跨作品數為設計示例，正式彙總尚未開放。</p><div class="duo"><section><h3>近四週活躍帳號</h3>'+bars(labels.map((l,j)=>[l,[365,330,280,255][j]]).reverse())+'<h3>值得追蹤的問題</h3><p>閱讀闖關的使用人數上升，完成的人也變多了嗎？比較固定週的開始與結果，避免直接把兩者相除當成同一批人的完成率。</p>'+btn('tool:4','查看 READ+','','outline').replace('data-act','data-r')+'</section><section><h3>各作品活躍帳號 · 點選看分析</h3>'+bars(order.map(t=>[t.title,n[t.i],t.i]))+'</section></div>'
}
function study(){
 const rows=dataset()
 return '<div class="actions">'+['產品分析','正式研究'].map((l,j)=>'<button data-r="mode:'+j+'" aria-pressed="'+(+official===j)+'">'+l+'</button>').join('')+'</div>'+(official?'<div class="panel"><h2>正式研究資料尚未開放</h2><p>須另行核准研究目的、同意範圍、權限、固定發布方式與保存期限。去識別後仍有重識別風險。</p><button disabled>研究匯出未開放</button></div>':'<div class="actions"><label>作品<select id="prod">'+options([['all','全部工具'],...T.map(t=>[t.i,t.title])],product)+'</select></label><label>事件類型<select id="kind">'+options([['all','全部事件'],...Object.entries(kinds)],kind)+'</select></label><button data-r="csv" class="primary" '+(rows.some(r=>r[3])?'':'disabled')+'>下載示範 CSV</button></div><p>僅含虛構彙總。不足 5 個帳號的群組隱藏並排除匯出。人數與事件數向下取 5 的倍數，不能據此保證匿名。</p><details><summary>資料字典與指標定義</summary><p>week_start 為台北時間週一，依伺服器接收時間計至週日。tool 是工具 ID，kind 是開始 start 或結果 result。active_accounts 是該群組的不重複帳號數，events 是計入上限後的事件次數，每帳號每日同工具同類型最多計 20 次。每週在不同日期使用至少兩天才算回訪，回訪或未回訪少於 5 人都不公布比例。</p></details><h2>彙總預覽</h2><div class="scrolltable" tabindex="0" role="region" aria-label="可橫向捲動的彙總表"><table><thead><tr><th>工具</th><th>事件</th><th>活躍帳號</th><th>事件數</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+T.find(t=>t.id===r[1]).title+'</td><td>'+kinds[r[2]]+'</td><td>'+(r[3]??'小樣本隱藏')+'</td><td>'+(r[4]??'隱藏')+'</td></tr>').join('')+'</tbody></table></div>')
}
function manage(){
 return '<h2>作品清單草稿</h2><p>變更會套用到這次試用的工具清單，重新整理即復原。正式上架與權限不受影響。</p>'+drafts.map((d,j)=>'<div class="listline"><b>'+T[d.i].title+'</b><div class="actions"><select aria-label="'+T[d.i].title+'分類" data-group="'+j+'">'+options(Object.entries(categories).slice(1),d.group)+'</select><select aria-label="'+T[d.i].title+'狀態" data-state="'+j+'">'+options(['既有','新作品','實驗中'].map(a=>[a,a]),d.status)+'</select><button data-r="live:'+j+'">'+(d.live?'暫時下架':'恢復上架')+'</button><button aria-label="上移'+T[d.i].title+'" data-r="up:'+j+'" '+(!j?'disabled':'')+'>'+icon('arrow-up')+'</button><button aria-label="下移'+T[d.i].title+'" data-r="down:'+j+'" '+(j===7?'disabled':'')+'>'+icon('arrow-down')+'</button></div></div>').join('')
}
function reports(p){
 const research=p==='research'
 const v=$('#view');v.innerHTML='<p class="caution">此處僅展示虛構彙總。沒有管理端點、正式權限或玩家資料。</p><div class="actions">'+[['overview','使用總覽'],['videos','短片分析'],['manage','作品管理'],['service','服務與用量'],['research','研究資料中心']].map(([k,l])=>'<button data-r="'+k+'" aria-pressed="'+((research?'research':sub)===k)+'">'+l+'</button>').join('')+'</div>'+(research||sub==='overview'?'<label>已結束的固定週　<select id="week">'+options(labels.map((t,j)=>[j,t]),week)+'</select></label>':'')+(research?study():sub==='videos'?filmReport():sub==='manage'?manage():sub==='service'?'<h2>服務狀態示例</h2><p>不反映正式服務。所有用量及預算均為虛構。</p>'+['Firestore 讀取 · 42% 示範預算','課堂 D1 寫入 · 26% 示範預算','AI 評分 · 已達 85% 示範預算'].map((t,i)=>'<div class="listline"><strong>'+t+'</strong><progress aria-label="'+t+'" value="'+[42,26,85][i]+'" max="100"></progress></div>').join('')+'<p>建議先查詢重試次數與用量趨勢。全域限制尚待驗收，管理服務保持未連線。</p>':overview())
 v.onchange=e=>{let b=e.target
 if(b.dataset.group!==undefined){drafts[b.dataset.group].group=b.value;return}
 if(b.dataset.state!==undefined){drafts[b.dataset.state].status=b.value;return}
 if(b.id==='week')week=+b.value;if(b.id==='prod')product=b.value;if(b.id==='kind')kind=b.value;reports(page);$('#'+b.id)?.focus()}
 v.onclick=e=>{let b=e.target.closest('[data-r]');if(!b)return
 let [a,j]=b.dataset.r.split(':'),i=+j
 if(a==='research'){go('research');return}
 if(a==='tool'){
 const n=values[week][i],ret=[55,35,25,40,50,35,45,0][i]
 modal(T[i].title,'<p>虛構資料 · '+labels[week]+' 約 '+n+' 個活躍帳號。'+(ret&&n>=20?'回訪率約 '+ret+'%。':'小樣本，隱藏回訪率。')+'</p>'+bars(labels.map((s,u)=>[s,values[u][i]]).reverse())+'<p>'+['複習是否讓使用者隔天再回來？','選擇後有多少人看到結果？','哪一個年代需要更多提示？','多人模式記在一個帳號，不能當成玩家人數。','開始閱讀後，哪些週的完成結果增加？','活動結束可能影響回訪。','只分析使用量，不呈現私人筆記。','不提供原始聽打與字幕。'][i]+'</p><button class="primary" id="drill">看固定週事件</button>')
 $('#drill').onclick=()=>{product=String(i);kind='all';official=false;go('research')};return}
 if(a==='csv'){
 const csv=['week_start,tool,kind,active_accounts,events',...dataset().filter(r=>r[3]).map(r=>r.join(','))].join('\r\n')
 const l=document.createElement('a');l.download='SYNTHETIC-'+weeks[week]+'.csv';l.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));l.click();setTimeout(()=>URL.revokeObjectURL(l.href),2000);return}
 if(a==='mode')official=!!i
 else if(a==='live')drafts[i].live=!drafts[i].live
 else if(a==='up'||a==='down'){const k=i+(a==='up'?-1:1);[drafts[k],drafts[i]]=[drafts[i],drafts[k]]}
 else{sub=a;if(research){go('admin');return}}
 reports(page);$('[data-r="'+b.dataset.r+'"]')?.focus({preventScroll:true})
 }
}

;
'use strict'
const seriesNames=['TOEFU','READ+','注音碰！2'], seriesIds=[0,4,3], paints=['#08766b','#5570bd','#e39334']
const minutes=[
 [8,0,0],[0,8,2],[0,0,0],[5,0,0],[4,12,0],[0,0,0],[6,5,4],
 [0,10,0],[10,0,4],[6,0,0],[0,0,0],[0,14,0],[8,5,0],[0,0,0],
 [10,5,0],[0,0,0],[3,8,0],[9,3,6],[0,0,0],[6,12,0],[12,0,0],
 [7,5,0],[0,10,7],[0,0,0],[12,8,3],[6,3,0],[12,10,6],[9,6,5]]
const add=a=>a.reduce((x,y)=>x+y,0)
const sums=a=>seriesNames.map((_,i)=>add(a.map(r=>r[i])))
const day=i=>i<16?'11/'+(15+i):'12/'+(i-15)
let span=7, picked=6, topic=-1, reelId=0, samplePoint=1
const lessonWords=['lift my eyes','industrious','biography']
const press=(key,label,on=false)=>'<button data-chart="'+key+'" aria-pressed="'+on+'">'+label+'</button>'
const action=(key,label,cl='outline')=>'<button class="'+cl+'" data-chart="'+key+'">'+label+'</button>'
const swatch=i=>'<i aria-hidden="true" style="background:'+paints[i]+'"></i>'
function plotData(){
 const a=minutes.slice(-span),items=span===7?a:[0,1,2,3].map(i=>sums(a.slice(i*7,i*7+7)))
 const names=items.map((_,i)=>span===7?day(i+21):day(7*i)+'–'+day(7*i+6))
 const totals=sums(a),v=items.map(r=>topic<0?add(r):r[topic])
 return {a,items,names,totals,v}
}
function daysPlot(d){
 const cap=span===7?30:120
 const detail=d.items[picked],u=d.v[picked]
 return '<section class="timeplot"><div class="chartHead"><h2>'+(span===7?'每天':'每週')+'的練習時間</h2><small>單位為分鐘</small></div><div class="plotGrid"><div class="ruler" aria-hidden="true">'+[cap,cap*2/3,cap/3,0].map(t=>'<span>'+t+'</span>').join('')+'</div><div class="barArea">'+d.items.map((row,i)=>{
 const val=d.v[i],desc=d.names[i]+'，'+val+' 分鐘'
 return '<button class="dayBar" aria-label="'+desc+'" aria-pressed="'+(i===picked)+'" data-chart="day:'+i+'"><span class="column" style="height:'+100*val/cap+'%"><strong>'+val+'</strong>'+row.map((x,j)=>(topic<0||topic===j)&&x?'<i style="height:'+100*x/val+'%;background:'+paints[j]+'"></i>':'').join('')+'</span><span class="xname">'+d.names[i].replace('–','<wbr>–')+'</span></button>'
 }).join('')+'</div></div><div class="dayInfo" role="status"><b>'+d.names[picked]+'</b>'+(u?detail.map((x,j)=>x&&(topic<0||topic===j)?'<span>'+swatch(j)+seriesNames[j]+' '+x+' 分</span>':'').join(''):'這段時間沒有練習紀錄。')+'</div></section>'
}
function ring(d){
 const total=add(d.totals);let off=0
 const arcs=d.totals.map((x,i)=>{const pc=x/total*100,arc='<circle cx="60" cy="60" r="50" fill="none" stroke="'+paints[i]+'" opacity="'+(topic<0||i===topic?1:.2)+'" stroke-width="13" pathLength="100" stroke-dasharray="'+(pc-.65)+' 100" stroke-dashoffset="'+(-off)+'" transform="rotate(-90 60 60)"/>';off+=pc;return arc}).join('')
 return '<section class="mix"><h2>時間花在哪裡？</h2><div class="mixBody"><div class="loop"><svg aria-hidden="true" viewBox="0 0 120 120">'+arcs+'</svg><div><b>'+add(d.v)+'</b><small>'+(topic<0?'總分鐘':'分鐘')+'</small></div></div><div class="legend">'+d.totals.map((x,i)=>press('topic:'+i,'<span>'+swatch(i)+seriesNames[i]+'</span><b>'+x+' 分</b>',topic===i)).join('')+'</div></div><small>點作品名稱篩選圖表，再點一次看全部。</small></section>'
}
function reviewPanel(){
 return '<section class="revisit"><div class="chartHead"><h2>短片複習簿</h2>'+btn('go:shorts','全部短片','clapperboard','text')+'</div><small>此表只顯示本頁的試答，重整後清除。已同步的累計結果另列在頁首。</small>'+films.map((f,i)=>{
 const r=person.checks[i]||[],last=r[r.length-1]
 return '<div class="lesson"><img alt="" src="'+asset('/assets/'+f[0]+'.webp')+'"><div><b>'+lessonWords[i]+'</b><small>'+f[1]+'</small></div><div><b>'+(r.length?(last?'最近一次答對':'再看一次線索'):'尚未試答')+'</b><small>'+(r.length?'答對 '+r.filter(Boolean).length+' / '+r.length+' 次':'未計分')+'</small></div>'+action('review:'+i,r.length?'再練一次':'試答','outline')+'</div>'
 }).join('')+'</section>'
}
let reflection=1
function confidence(){
 const qty=span===7?[8,3,4,1]:[26,8,13,5]
 const cells=['有把握，答對了','有把握，答錯了','沒把握，答對了','沒把握，答錯了']
 const prompts=['說說看，你用了哪些線索？','再讀一次，找出改變答案的那個字。','把支持答案的那一句圈起來。','先找出題目要問的人、時間或地點。']
 const examples=['「小晴穿上雨衣才出門。」你會怎麼推測外面的天氣？試著說明「雨衣」給你的線索。','「原本要去操場，後來改到圖書館。」如果選了操場，看看「後來」把地點改到哪裡了。','「天還沒亮，小安就出門了。」如果你選清晨，哪幾個字讓你排除了中午？','「週三小安借了一本書，週五才還。」題目問哪一天還書。先找「還」，再往前找日期。']
 return '<section class="reflection"><div class="identity">'+avatar(4)+'<div><h2>答題時，我有多少把握？</h2><small>READ+ · 近 '+span+' 天 · '+add(qty)+' 題模擬紀錄</small></div></div><div class="reflectGrid"><div class="matrix">'+cells.map((c,i)=>press('reflect:'+i,'<span>'+c+'</span><b>'+qty[i]+' 題</b>',i===reflection)).join('')+'</div><div class="hint" aria-live="polite"><small>'+cells[reflection]+' · 練習提示</small><h3>'+prompts[reflection]+'</h3><p>'+examples[reflection]+'</p></div></div><small>點選任一格查看練習提示。每題只計第一次作答和當時自評的把握度，例句為示範。</small></section>'
}
function journey(){
 const d=plotData(),count=d.a.filter(r=>topic<0?add(r)>0:r[topic]>0).length
 const title=topic<0?'全部作品':seriesNames[topic],diff=add(d.v)-(topic<0?add(sums(minutes.slice(14,21))):sums(minutes.slice(14,21))[topic])
 const line=span===7?'和前 7 天相比，'+(diff?(diff>0?'多 ':'少 ')+Math.abs(diff)+' 分鐘':'一樣長'):'平均每週練習 '+(add(d.v)/4).toFixed(1)+' 分鐘'
 const period=day(28-span)+' – 12/12'
 $('#view').innerHTML='<div class="ledger"><div class="chartHead topLine"><small>模擬紀錄　·　'+period+'</small><div class="seg">'+press('span:7','近 7 天',span===7)+press('span:28','近 28 天',span===28)+'</div></div>'+(user?'<div class="journeyHero"><div><h2>還沒有練習紀錄</h2><p>先從一支短片開始吧。</p></div>'+avatar(0)+'</div>':'<div class="journeyHero"><div><b>'+names[user]+'的學習週記　/　'+title+'</b><h2>共練習 <em>'+count+'</em> 天，累計 <em>'+add(d.v)+'</em> 分鐘</h2><p>'+line+'。</p></div><img src="'+asset('/assets/islands.webp')+'" alt=""></div><div class="plotPair">'+daysPlot(d)+ring(d)+'</div><details><summary>查看完整數據表與計算方式</summary><p>每天按作品加總練習分鐘，按有紀錄的日期計算練習天數。此表使用全部模擬資料，不含背景播放、筆記、字幕或課堂內容。</p><div class="scrolltable"><table><thead><tr><th>日期</th>'+seriesNames.map(t=>'<th>'+t+'</th>').join('')+'<th>合計</th></tr></thead><tbody>'+d.a.map((r,i)=>'<tr><th>'+day(28-span+i)+'</th>'+[...r,add(r)].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></details>')+reviewPanel()+(user?'':confidence())+'</div>'
}
const watches=[
 {ret:[200,180,150,135,120],submit:75,right:55,tip:'第三、四句接連出現，讀者有足夠時間對照中英文嗎？'},
 {ret:[250,215,160,140,125],submit:90,right:70,tip:'第一個單字例句出現後，是否需要多留一點閱讀時間？'},
 {ret:[180,160,145,105,95],submit:50,right:30,tip:'第三個單字出現以前，觀眾是否已經跟不上節奏？'}]
const percent=(n,b)=>(100*n/b).toFixed(0)+'%'
const atSecond=i=>Math.floor(films[reelId][4]*i/4)
function retention(s){
 const pts=s.ret.map((v,i)=>[10+100*i,126-110*v/s.ret[0]])
 const path=pts.map(p=>p.join(',')).join(' ')
 return '<section class="watchPlot"><h2>觀眾看到哪裡？</h2><small>每個標記相隔四分之一片長，選時間看原片。</small><svg aria-hidden="true" viewBox="0 0 420 140">'+[16,71,126].map(y=>'<path d="M10 '+y+'H410" stroke="#cbdedb" stroke-dasharray="4 4"/>').join('')+'<polygon points="10,126 '+path+' 410,126" fill="#dff3ed"/><polyline points="'+path+'" stroke="#08766b" fill="none" stroke-width="3"/>'+pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===samplePoint?7:4)+'" stroke="#08766b" stroke-width="3" fill="'+(i===samplePoint?'#ffbf58':'white')+'"/>').join('')+'</svg><div class="checkpoints">'+s.ret.map((v,i)=>press('point:'+i,'<b>'+percent(v,s.ret[0])+'</b><small>'+clock(atSecond(i))+'</small>',samplePoint===i)).join('')+'</div><div class="dayInfo" role="status"><span>看到 '+clock(atSecond(samplePoint))+' 的有 '+s.ret[samplePoint]+' 人</span>'+action('inspect','看片段','text')+'</div></section>'
}
function filmReport(){
 const f=films[reelId],s=watches[reelId],r=s.ret,flow=[r[0],r[4],s.submit,s.right],gap=r.slice(1).map((x,i)=>r[i]-x),i=gap.indexOf(Math.max(...gap))
 return '<div class="ledger analysis"><div class="chartHead"><div><h2>看完之後，多少人試答？</h2><small>12/11 完整日 · 台北時間 · 虛構帳號數</small></div>'+btn('go:journey','我的學習足跡','','outline')+'</div><div class="reelTabs">'+films.map((m,j)=>press('reel:'+j,'<img src="'+asset('/assets/'+m[0]+'.webp')+'" alt=""><span>'+m[1]+'<small>'+m[2]+' · '+clock(m[4])+'</small></span>',j===reelId)).join('')+'</div><div class="plotPair">'+retention(s)+'<section class="flow"><h2>從觀看到作答</h2><small>每一步都從上一步的人中計算。</small>'+flow.map((x,k)=>'<div><div class="line"><b>'+['主動播放','看完原片','看完後送出答案','首次答對'][k]+'</b><span>'+x+' 人'+(k?' · '+percent(x,flow[k-1]):'')+'</span></div><div class="track"><i style="width:'+x/r[0]*100+'%"></i></div></div>').join('')+'</section></div><section class="prompt"><h3>先看 '+clock(atSecond(i))+' 到 '+clock(atSecond(i+1))+'</h3><p>這一段少了 '+gap[i]+' 人，是全片降幅最大的區間。'+s.tip+' 這是待驗證的問題，單靠觀看曲線無法判定原因。</p>'+action('segment:'+i,'從這裡播放','primary')+'</section><details><summary>查看人數與指標定義</summary><p>僅用虛構彙總示範，未讀取平台或社群數據。每支片以當日每個帳號第一次主動播放為起點，排除自動小窗。曲線只計入連續觀看到指定位置的帳號，比例分母為主動播放人數。秒數向下取整。長條寬度與起點比較，右側百分比則與前一步比較。未滿 5 人的群組與可反推的小樣本不得對外顯示。此示範沒有正式查詢與匯出。</p><table><thead><tr><th>位置</th><th>持續觀看</th><th>占起點</th></tr></thead><tbody>'+r.map((x,j)=>'<tr><th>'+clock(atSecond(j))+'</th><td>'+x+' 人</td><td>'+percent(x,r[0])+'</td></tr>').join('')+'</tbody></table></details></div>'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-chart]');if(!b)return
 const [k,x]=b.dataset.chart.split(':'),i=Number(x)
 if(k==='analytics'){sub='videos';go('admin');return}
 if(k==='review'){playFilm(i,films[i][6][4]);movie.querySelector('video').pause();quickCheck();return}
 if(k==='inspect'||k==='segment'){playFilm(reelId,Math.min(atSecond(k==='segment'?i:samplePoint),films[reelId][4]-3));return}
 if(k==='reel'){reelId=i;samplePoint=1}
 if(k==='point')samplePoint=i
 if(k==='span'){span=i;picked=i===7?6:3}
 if(k==='day')picked=i
 if(k==='topic')topic=topic===i?-1:i
 if(k==='reflect')reflection=i
 if(page==='journey'){journey();window.previewDB?.render()}else reports('admin')
 $('[data-chart="'+b.dataset.chart+'"]')?.focus({preventScroll:true})
})

