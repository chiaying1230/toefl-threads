import {verifyRequest} from './hub-auth.mjs';
import {AppError,fail,createRoom,joinRoom,authenticate,applyAction,projectRoom,exportRoom} from './kj-domain.mjs';

export function createKjHandler({verify=verifyRequest,consent=verifyConsent,now=Date.now}={}){
  const windows=new Map(),consentedReads=new Map();
  return async(request,env)=>{
    const origin=request.headers.get('Origin'),allowed=origin==='https://toefu.app';
    const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin',...(allowed?{'Access-Control-Allow-Origin':origin}:{})};
    const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
    if(!allowed)return reply(403,{error:'來源未開放'});
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization, X-Firebase-AppCheck'}});
    if(!['GET','POST'].includes(request.method))return reply(405,{error:'不支援此操作'});
    let user;try{user=await verify(request);}catch{return reply(401,{error:'請重新登入'});}
    try{
      // Polling does not need a Firestore read every four seconds. Writes always recheck.
      if(request.method==='POST'||(consentedReads.get(user.uid)||0)<=now()){
        await consent(request,user.uid);consentedReads.set(user.uid,now()+60000);
      }
    }catch{return reply(403,{error:'請回入口確認新增工具的紀錄說明'});}
    if(consentedReads.size>4096)for(const [uid,expires]of consentedReads)if(expires<=now())consentedReads.delete(uid);
    if(consentedReads.size>8192)return reply(429,{error:'請稍候再試'});
    const minute=Math.floor(now()/60000),bucket=windows.get(user.uid);
    if(bucket?.minute===minute&&bucket.count>=80)return reply(429,{error:'請稍候再試'});
    if(windows.size>4096)for(const [uid,b]of windows)if(b.minute!==minute)windows.delete(uid);
    if(windows.size>8192&&!windows.has(user.uid))return reply(429,{error:'請稍候再試'});
    windows.set(user.uid,{minute,count:bucket?.minute===minute?bucket.count+1:1});
    if(!env.DB)return reply(503,{error:'課堂服務尚未就緒'});
    try{
      const url=new URL(request.url),op=url.pathname.replace('/api/kj/','');
      let input={};
      if(request.method==='POST'){
        if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,{error:'請使用 JSON'});
        const reader=request.body?.getReader(),chunks=[];let size=0;
        if(!reader)return reply(400,{error:'缺少內容'});
        while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>64000){await reader.cancel();return reply(413,{error:'內容過大'});}chunks.push(value);}
        const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
        try{input=JSON.parse(new TextDecoder().decode(bytes));}catch{return reply(400,{error:'JSON 格式有誤'});}
        if(!input||typeof input!=='object'||Array.isArray(input))return reply(400,{error:'格式有誤'});
      }
      const db=env.DB;
      if(op==='rooms'&&request.method==='POST'){
        const count=await db.prepare('SELECT count(*) AS n FROM kj_rooms WHERE owner_uid=? AND created_at>?').bind(user.uid,now()-86400000).first();
        if(count.n>=10)return reply(429,{error:'今天已建立 10 個活動，請先使用既有活動'});
        const made=createRoom(input);made.room.hostHash=user.uid;
        const rows=await db.batch([
          db.prepare('INSERT OR IGNORE INTO kj_rooms(code,owner_uid,revision,data,created_at) VALUES(?,?,?,?,?)').bind(made.room.code,user.uid,1,JSON.stringify(made.room),now()),
          eventStatement(db,made.room.code,user.uid,{type:'create',title:made.room.title,question:made.room.question},now())
        ]);
        if(rows[0].meta.changes!==1)fail('活動代碼碰撞，請再建立一次。',409);
        return reply(201,{code:made.room.code,token:crypto.randomUUID(),role:'host'});
      }
      const code=String(input.code||url.searchParams.get('code')||'').toUpperCase();
      if(op==='activity'&&!code)return reply(200,null); // Never reveal another class's latest room.
      if(!/^[A-Z2-9]{6}$/.test(code))fail('活動代碼需為 6 碼。');
      const row=await db.prepare('SELECT revision,data FROM kj_rooms WHERE code=?').bind(code).first();
      if(!row)fail('找不到活動，請確認代碼。',404);
      const room=JSON.parse(row.data);
      if(['activity','lobby'].includes(op)&&request.method==='GET')return reply(200,{code,title:room.title,question:room.question,phase:room.phase,groups:room.groups.map((g,i)=>({id:g.id,name:g.name,number:i+1,count:g.members.length}))});
      if(op==='join'&&request.method==='POST'){
        let actor;try{actor=authenticate(room,user.uid);}catch{}
        if(actor)return reply(200,{code,role:actor.role,token:crypto.randomUUID(),memberId:actor.memberId});
        const joined=joinRoom(room,input);const member=room.groups.flatMap(g=>g.members).find(m=>m.id===joined.memberId);member.tokenHash=user.uid;
        room.revision++;
        await commit(db,row.revision,room,user.uid,{type:'join',groupId:input.groupId,nickname:member.nickname},now());
        return reply(201,{code,role:'student',token:crypto.randomUUID(),memberId:member.id});
      }
      const actor=authenticate(room,user.uid);
      if(op==='state'&&request.method==='GET')return reply(200,projectRoom(room,actor));
      if(op==='export'&&request.method==='GET'){
        if(actor.role!=='host')fail('只有主持人可以匯出。',403);
        if(room.groups.some(g=>g.members.length&&!['discussion','completed'].includes(g.phase)))fail('全員完成個人分群後才開放匯出。',409);
        return reply(200,exportRoom(room));
      }
      if(op==='action'&&request.method==='POST'){
        applyAction(room,actor,input);room.revision++;
        if(JSON.stringify(room).length>2000000)fail('活動資料已達上限，請匯出既有成果。',413);
        await commit(db,row.revision,room,user.uid,{type:'action',action:input.action,data:input.data},now());
        return reply(200,projectRoom(room,actor));
      }
      return reply(404,{error:'找不到此操作'});
    }catch(error){return reply(error instanceof AppError?error.status:500,{error:error instanceof AppError?error.message:'課堂服務暫時無法使用，請稍後重試'});}
  };
}
function eventStatement(db,code,uid,payload,time){return db.prepare('INSERT INTO kj_events(id,code,actor_uid,payload,created_at) SELECT ?,?,?,?,? WHERE changes()=1').bind(crypto.randomUUID(),code,uid,JSON.stringify(payload),time);}
async function commit(db,base,room,uid,payload,time){
  const result=await db.batch([
    db.prepare('UPDATE kj_rooms SET revision=?,data=? WHERE code=? AND revision=?').bind(room.revision,JSON.stringify(room),room.code,base),
    eventStatement(db,room.code,uid,payload,time)
  ]);
  if(result[0].meta.changes!==1)fail('另一位同學剛更新了活動。已保留草稿，請重新操作。',409);
}
export async function verifyConsent(request,uid){
  const response=await fetch('https://firestore.googleapis.com/v1/projects/toefl-threads/databases/(default)/documents/hubUsers/'+encodeURIComponent(uid),{headers:{Authorization:request.headers.get('Authorization'),'X-Firebase-AppCheck':request.headers.get('X-Firebase-AppCheck')}});
  if(!response.ok)throw Error('consent');const value=await response.json();if(!(Number(value.fields?.consentVersion?.integerValue)>=2))throw Error('consent');
}
