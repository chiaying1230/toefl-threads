(() => {
  'use strict';
  // Set only to a fixed, reviewed HTTPS management endpoint at release time.
  // Do not accept API origins from query strings or local storage.
  const ENDPOINT='';
  const $=id=>document.getElementById(id);
  if(!ENDPOINT)return;
  if(location.origin!=='https://toefu.app')return;
  if(!firebase.apps.length)firebase.initializeApp(window.FIREBASE_CONFIG);
  firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(window.FIREBASE_APPCHECK_KEY),true);
  const auth=firebase.auth(); let epoch=0;
  const setEnabled=enabled=>{ $('query').disabled=!enabled;$('csv').disabled=!enabled; };
  auth.onAuthStateChanged(async user=>{
    const version=++epoch;setEnabled(false);$('results').replaceChildren();$('login').disabled=!!user;$('logout').disabled=!user;
    $('status').textContent=user?'正在確認管理權限':'請登入';
    if(!user)return;
    try{const result=await user.getIdTokenResult(true);
      if(version!==epoch)return;
      setEnabled(result.claims.hubAdmin===true);
      $('status').textContent=result.claims.hubAdmin===true?'可查詢；伺服器仍會逐次驗證':'沒有管理權限';
    }catch{if(version===epoch)$('status').textContent='無法確認權限';}
  });
  $('logout').onclick=()=>auth.signOut().catch(()=>$('status').textContent='登出失敗');
  $('login').onclick=()=>auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(()=>$('status').textContent='登入失敗');
  async function load(format){
    const current=auth.currentUser,version=epoch;if(!current)return;
    $('status').textContent='正在查詢';setEnabled(false);
    try{
      const [id,ac]=await Promise.all([current.getIdToken(true),firebase.appCheck().getLimitedUseToken()]);
      if(version!==epoch)return;
      const response=await fetch(ENDPOINT,{method:'POST',headers:{Authorization:'Bearer '+id,'X-Firebase-AppCheck':ac.token,'Content-Type':'application/json'},body:JSON.stringify({format,from:$('from').value,to:$('to').value,tool:$('tool').value,kind:$('kind').value}),cache:'no-store',credentials:'omit',redirect:'error'});
      if(version!==epoch)return;
      if(!response.ok)throw Error('無法取得資料（'+response.status+'）');
      if(format==='csv'){
        const blob=await response.blob();if(version!==epoch)return;
        const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download='toefu-aggregate.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
      }else{
        const data=await response.json();if(version!==epoch)return;
        $('results').replaceChildren();
        for(const row of data.popularity){const tr=document.createElement('tr');for(const value of [row.tool,row.activeAccounts,row.returnRate==null?'不顯示':(row.returnRate*100).toFixed(1)+'%']){const td=document.createElement('td');td.textContent=String(value);tr.append(td);} $('results').append(tr);}
      }
      $('status').textContent='查詢完成';
    }catch(e){if(version===epoch){$('results').replaceChildren();$('status').textContent=e.message||'查詢失敗';}}
    finally{if(version===epoch)setEnabled(true);}
  }
  $('filters').onsubmit=e=>{e.preventDefault();void load('json');};
  $('csv').onclick=()=>{if($('filters').reportValidity())void load('csv');};
})();