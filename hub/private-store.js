/* New account-owned workspaces. Never reads another tool's pre-existing storage. */
(function(root){
  function createHubPrivateStore({storage,uid,remote,record=()=>{},onError=()=>{},onStatus=()=>{}}){
    const prefix='toefu.workspace.v2:'+uid.length+':'+uid+':';
    let flushing=false;
    const keyFor=key=>{if(!/^[a-zA-Z0-9_-]{1,50}$/.test(key))throw Error('儲存名稱有誤。');return prefix+key;};
    const read=key=>{const raw=storage.getItem(keyFor(key));return raw?JSON.parse(raw):null;};
    const write=(key,item)=>storage.setItem(keyFor(key),JSON.stringify(item));
    const keys=()=>Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>k?.startsWith(prefix)).map(k=>k.slice(prefix.length));
    async function flush(){
      if(flushing||!remote)return;flushing=true;
      try{
        while(true){
          const key=keys().find(key=>read(key)?.dirty);if(!key)break;
          let item=read(key);
          while(item?.dirty){
            const sent=item.data,revision=await remote.write(key,item.revision,sent);
            const current=read(key);
            // A later local edit stays dirty and inherits the acknowledged base revision.
            if(!current)break;
            write(key,{...current,revision,dirty:current.data!==sent});item=read(key);
          }
        }
        onStatus('工作區已同步');
      }catch(error){onError(error);}
      finally{flushing=false;}
    }
    return {
      async get(key,fallback){
        let local=read(key);if(local?.dirty){void flush();return JSON.parse(local.data);}
        if(remote)try{const found=await remote.read(key);local=read(key);if(local?.dirty)return JSON.parse(local.data);if(found){local={data:found.data,revision:found.revision,dirty:false};write(key,local);}}catch(error){onError(error);}
        return local?JSON.parse(local.data):fallback;
      },
      async set(key,value){
        const data=JSON.stringify(value);if(!data||new TextEncoder().encode(data).length>400000)throw Error('工作區資料過大，請先匯出備份。');
        const old=read(key);if(old?.data===data)return;
        try{write(key,{data,revision:old?.revision||0,dirty:true});}catch(error){onError(Error('此裝置無法保存修改，請立即匯出工作區並保留頁面。'));throw error;}
        onStatus('工作區保存在此裝置，等待同步');
        try{record(key,data);}catch(error){onError(error);}
        void flush();
      },
      flush,
      resetToCloud(){
        const active=keys().filter(key=>!key.startsWith('backup-'));
        const backup=Object.fromEntries(active.map(key=>[key,read(key)]));
        // Preserve a complete local backup before removing any active cache or conflict.
        write('backup-'+Date.now(),{data:JSON.stringify(backup),revision:0,dirty:false});
        for(const key of active)storage.removeItem(keyFor(key));
      },
      export(){return Object.fromEntries(keys().map(key=>[key,read(key)]));}
    };
  }
  root.createHubPrivateStore=createHubPrivateStore;
  if(typeof module!=='undefined')module.exports={createHubPrivateStore};
})(typeof window==='undefined'?globalThis:window);
