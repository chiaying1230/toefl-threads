/* Login continuation accepts a tool ID, never an arbitrary return URL. */
(function(root){
  function resolveTool(id,targets){
    if(typeof id!=='string'||!/^[a-z0-9-]{1,40}$/.test(id)||id==='hub')return null;
    const target=targets.find(item=>item.id===id);if(!target)return null;
    try{
      const url=new URL(target.destination);
      const expected=id==='toefu'?'/':'/apps/'+id+'/';
      if(url.origin!=='https://toefu.app'||url.pathname!==expected||url.search||url.hash)return null;
      return {...target,destination:url.href};
    }catch{return null;}
  }
  function createContinuation({account,target,navigate,onError=()=>{}}){
    let done=false;
    return account.subscribe(state=>{
      if(done||!target||!state.ready||!state.user||!state.consented)return;
      done=true;
      try{account.enqueue('hub','open',crypto.randomUUID(),{tool:target.id,page:'login'});}catch(error){onError(error);}
      navigate(target.destination);
    });
  }
  root.HubEntry={resolveTool,createContinuation};
  if(typeof module!=='undefined')module.exports=root.HubEntry;
})(typeof window==='undefined'?globalThis:window);
