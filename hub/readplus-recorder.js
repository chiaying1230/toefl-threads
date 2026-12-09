(function(root){
  'use strict';
  function createReadplusRecorder({enqueue,userId,randomUUID,storage,now=Date.now}) {
    let run=null;
    const prefix=uid=>'toefu.readplus.draft.v1:'+uid.length+':'+uid+':';
    const draftKey=()=>prefix(run.owner)+run.id;
    const bytes=value=>new TextEncoder().encode(JSON.stringify(value)).length;
    const meta=session=>{
      const {_t0,trail,events,regress,...data}=session;
      return {...data,t:Math.max(0,now()-Date.parse(data.startedAt)),counts:{trail:trail.length,events:events.length,regress:regress.length}};
    };
    function send(kind,payload) {
      if (!run || userId()!==run.owner) throw new Error('帳號已變更，請重新開始閱讀。');
      const result=enqueue('readplus',kind,run.id,payload);
      if (!result.saved) return false;
      return true;
    }
    function stage(session){
      if(!storage)return;
      const draft={id:run.id,owner:run.owner,cursor:run.cursor,metadata:meta(session),streams:{}};
      for(const stream of ['trail','events','regress'])draft.streams[stream]=session[stream].slice(run.cursor[stream]);
      const text=JSON.stringify(draft);
      if(text.length>2*1024*1024)throw new Error('閱讀暫存已滿');
      storage.setItem(draftKey(),text);
    }
    function capture(session,force=false) {
      if(!run) return false;
      if(userId()!==run.owner)throw new Error('帳號已變更，請重新開始閱讀。');
      if(run.completed)return true;
      // Persist locally on every publish; upload in ten-second batches to control write volume.
      stage(session);
      if(!force&&!session.done&&now()-run.lastSnapshot<10000)return true;
      for(const stream of ['trail','events','regress']) {
        if(session[stream].length<run.cursor[stream]) throw new Error('閱讀紀錄長度異常，請先匯出。');
        while(run.cursor[stream]<session[stream].length) {
          const offset=run.cursor[stream];let end=offset,items=[];
          while(end<session[stream].length && items.length<400) {
            const next=[...items,session[stream][end]];
            if(bytes({stream,offset,items:next})>48000) break;
            items=next;end++;
          }
          if(!items.length) throw new Error('單筆閱讀紀錄過大，請先匯出。');
          if(!send('trace',{stream,offset,items})) return false;
          run.cursor[stream]=end;
          stage(session);
        }
      }
      const kind=session.done?'result':'snapshot';
      if((force || now()-run.lastSnapshot>=10000 || session.done) && !run.completed) {
        if(!send(kind,meta(session))) return false;
        run.lastSnapshot=now();if(session.done)run.completed=true;
        if(storage)storage.removeItem(draftKey());
      }
      return true;
    }
    return {
      begin(session) {
        const owner=userId();if(!owner) return null;
        run={id:randomUUID(),owner,cursor:{trail:0,events:0,regress:0},lastSnapshot:now(),completed:false};
        send('start',meta(session));return run.id;
      },
      capture,
      finish(session) {if(!run)return;capture(session,true);if(!run.completed)send('abandon',meta(session));run=null;},
      recover(){
        if(!storage||!userId())return;
        const uid=userId(),names=[];
        for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key&&key.startsWith(prefix(uid)))names.push(key);}
        const active=run;
        try{for(const key of names){
          const draft=JSON.parse(storage.getItem(key));
          if(draft.owner!==uid||key!==prefix(uid)+draft.id)throw new Error('閱讀暫存格式不正確');
          run={id:draft.id,owner:uid,cursor:{...draft.cursor},lastSnapshot:0,completed:false};
          const session={...draft.metadata};
          for(const stream of ['trail','events','regress']){
            if(!Number.isInteger(run.cursor[stream])||run.cursor[stream]<0||run.cursor[stream]>1000000||!Array.isArray(draft.streams[stream]))throw new Error('閱讀暫存格式不正確');
            session[stream]=Array(run.cursor[stream]).fill(null).concat(draft.streams[stream]);
          }
          capture(session,true);
        }}finally{run=active;}
      },
      id:()=>run&&run.id,
      owner:()=>run&&run.owner
    };
  }
  root.createReadplusRecorder=createReadplusRecorder;
  if(typeof module!=='undefined')module.exports={createReadplusRecorder};
})(typeof window==='undefined'?globalThis:window);
