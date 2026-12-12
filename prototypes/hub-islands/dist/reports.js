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
 const v=$('#view');v.innerHTML='<p class="caution">此處僅展示虛構彙總。沒有管理端點、正式權限或玩家資料。</p><div class="actions">'+[['overview','使用總覽'],['manage','作品管理'],['service','服務與用量'],['research','研究資料中心']].map(([k,l])=>'<button data-r="'+k+'" aria-pressed="'+((research?'research':sub)===k)+'">'+l+'</button>').join('')+'</div>'+(research||sub==='overview'?'<label>已結束的固定週　<select id="week">'+options(labels.map((t,j)=>[j,t]),week)+'</select></label>':'')+(research?study():sub==='manage'?manage():sub==='service'?'<h2>服務狀態示例</h2><p>不反映正式服務。所有用量及預算均為虛構。</p>'+['Firestore 讀取 · 42% 示範預算','課堂 D1 寫入 · 26% 示範預算','AI 評分 · 已達 85% 示範預算'].map((t,i)=>'<div class="listline"><strong>'+t+'</strong><progress aria-label="'+t+'" value="'+[42,26,85][i]+'" max="100"></progress></div>').join('')+'<p>建議先查詢重試次數與用量趨勢。全域限制尚待驗收，管理服務保持未連線。</p>':overview())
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
