// Isolated rehearsal only: the Firestore emulator and a local SQLite database.
// There is no configuration path to Firebase Auth, remote Firestore or production D1.
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {fixtureStore} from './fixture-store.mjs';
import {firestorePortion,kjPortion,personalCopy,rehearseRemoval} from './privacy.mjs';

export function openLab(file=':memory:',port=8397){
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=2000;
    CREATE TABLE IF NOT EXISTS actors(uid TEXT PRIMARY KEY,frozen INTEGER DEFAULT 0,revoked INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS jobs(uid TEXT PRIMARY KEY,step INTEGER DEFAULT 0,busy TEXT,lease INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS kj_rooms(code TEXT PRIMARY KEY,owner_uid TEXT,revision INTEGER,data TEXT,created_at INTEGER);
    CREATE TABLE IF NOT EXISTS kj_events(id TEXT PRIMARY KEY,code TEXT,actor_uid TEXT,payload TEXT,created_at INTEGER);`);
  const sql=(q,...args)=>db.prepare(q).run(...args);
  const one=(q,...args)=>db.prepare(q).get(...args);
  const d1={prepare:q=>({bind:(...params)=>({all:()=>({success:true,results:db.prepare(q).all(...params)})})})};
  const actor=id=>one('SELECT * FROM actors WHERE uid=?',id);
  const active=id=>{const a=actor(id);if(!a||a.frozen||a.revoked)throw Error('locked');return a};
  const jobs={environment:'isolated',async exclusive(id,fn){
    const token=randomUUID();
    if(sql('UPDATE jobs SET busy=?,lease=? WHERE uid=? AND (busy IS NULL OR lease<?)',token,Date.now()+60000,id,Date.now()).changes!==1)throw Error('job already running');
    try{
      const job=one('SELECT step FROM jobs WHERE uid=?',id);
      return await fn({next:job.step,async save(step){
        if(sql('UPDATE jobs SET step=?,lease=? WHERE uid=? AND busy=?',step,Date.now()+60000,id,token).changes!==1)throw Error('lease lost');
      }});
    }finally{sql('UPDATE jobs SET busy=NULL,lease=0 WHERE uid=? AND busy=?',id,token)}
  }};
  function bind(id){
    const store=fixtureStore(id,port);
    const who=()=>({uid:id,email:'learner@example.invalid',email_verified:true,firebase:{sign_in_provider:'google.com'},auth_time:Math.floor(Date.now()/1000)});
    const verifyRecent=async()=>{active(id);return who()};
    const queryKj=()=>kjPortion(d1,id);
    const blocks=()=>one(`SELECT 1 AS found FROM kj_rooms r WHERE
      (r.owner_uid=? AND (EXISTS (SELECT 1 FROM json_each(r.data,'$.groups') g,json_each(g.value,'$.members') m
        WHERE json_extract(m.value,'$.tokenHash') IS NOT ?) OR EXISTS (SELECT 1 FROM kj_events e WHERE e.code=r.code AND e.actor_uid IS NOT ?)))
      OR (r.owner_uid IS NOT ? AND EXISTS (SELECT 1 FROM json_each(r.data,'$.groups') g,json_each(g.value,'$.members') m
        WHERE json_extract(m.value,'$.tokenHash')=?)) LIMIT 1`,id,id,id,id,id);
    async function empty(){
      const kj=await queryKj();
      return !blocks()&&Object.values(kj).every(rows=>rows.length===0)&&await store.count()===0&&await store.review();
    }
    return {
      async seed(shared=false){
        const time=Date.now();
        await store.seed();
        const members=[{nickname:'小島',tokenHash:id,ideas:[{text:'放大說明文字'}]}];
        if(shared)members.push({nickname:'peer-private',tokenHash:'another-user',ideas:[{text:'never-copy'}]});
        sql('INSERT INTO actors(uid) VALUES(?)',id);
        sql('INSERT INTO jobs(uid) VALUES(?)',id);
        sql('INSERT INTO kj_rooms VALUES(?,?,?,?,?)',id,id,1,JSON.stringify({groups:[{members}]}),time);
        sql('INSERT INTO kj_events VALUES(?,?,?,?,?)',randomUUID(),id,id,'{}',time);
      },
      async copy(){
        const request=new Request('http://127.0.0.1/copy',{method:'POST'});
        return personalCopy(request,{verifyRecent,recheckIdentity:verifyRecent,
          readFirestore:uid=>firestorePortion(store,uid),readKj:queryKj});
      },
      async quickdo(confirmation){
        active(id);
        if(confirmation!=='模擬刪除 QuickDo')throw Error('confirm');
        return jobs.exclusive(id,async job=>{
          if(job.next!==0)throw Error('busy');
          active(id);await store.purge('quickdo');
          const out=await firestorePortion(store,id);
          if([...out.workspaces,...out.events].some(r=>r.tool==='quickdo'))throw Error('not cleared');
          return {simulation:true,state:'tool-cleared'};
        });
      },
      async status(){
        const a=actor(id),job=one('SELECT step FROM jobs WHERE uid=?',id);
        if(!job)throw Error('missing');
        const kj=await queryKj();
        return {simulation:true,step:job.step,locked:!!a?.frozen||!a,identityPresent:!!a,
          documents:await store.count(),kjEvents:kj.activity.length,ownedRooms:kj.hosted.length};
      },
      async run(confirmation,fault=false){
        const request=new Request('http://127.0.0.1/fixture',{method:'POST',body:confirmation});
        return rehearseRemoval(request,{verifyRecent:who,jobs,steps:{
          reviewSharedAndRetention:async()=>!!active(id)&&!blocks()&&await store.review(),
          freezeWritesAndSignIn:()=>sql('UPDATE actors SET frozen=1 WHERE uid=?',id).changes===1,
          revokeSessions:()=>sql('UPDATE actors SET revoked=1 WHERE uid=? AND frozen=1',id).changes===1,
          purgePrivate:async()=>!!actor(id)?.revoked&&!blocks()&&await store.review()&&await store.purge('account'),
          purgeKj:()=>{
            if(fault||!actor(id)?.revoked)throw Error('injected interruption');
            db.exec('BEGIN IMMEDIATE');
            try{
              if(blocks())throw Error('shared room');
              sql('DELETE FROM kj_events WHERE actor_uid=?',id);
              sql('DELETE FROM kj_rooms WHERE owner_uid=?',id);
              db.exec('COMMIT');return true;
            }catch(e){db.exec('ROLLBACK');throw e}
          },
          checkAllSources:empty,
          removeIdentity:async()=>{
            if(!await empty())return false;
            sql('DELETE FROM actors WHERE uid=? AND frozen=1 AND revoked=1',id);
            return !actor(id);
          },
          verifyRemoval:async()=>!actor(id)&&await empty()
        }});
      }
    };
  }
  return {bind,close:()=>db.close()};
}
