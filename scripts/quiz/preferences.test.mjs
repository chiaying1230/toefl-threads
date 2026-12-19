import test,{before,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing'
import {doc,setDoc,getDoc,deleteDoc,serverTimestamp,runTransaction,collection,getDocs} from 'firebase/firestore'
const {HubPrefs}=createRequire(import.meta.url)('../../hub/islands/preferences.js')
const projectId='demo-toefu'
let lab
before(async()=>{lab=await initializeTestEnvironment({projectId,firestore:{rules:readFileSync('firestore.rules','utf8')}})})
after(async()=>{await lab?.cleanup()})
test('two isolated clients share only their own opted-in preferences',async()=>{
 const uid='prefAlice',path='hubUsers/'+uid+'/preferences/islands'
 const a=lab.authenticatedContext(uid).firestore(),b=lab.authenticatedContext(uid).firestore()
 const ref=doc(a,path)
 const valid={fav:[4],pin:4,saved:[1],recent:[4],revision:1,updatedAt:serverTimestamp()}
 await assertFails(setDoc(ref,valid))
 await setDoc(doc(a,'hubUsers/'+uid),{consentVersion:2,consentedAt:serverTimestamp()})
 const sync=(db,base,local)=>HubPrefs.exchange({uid,base,local,stamp:serverTimestamp,valid:()=>true,db:{
   collection:()=>({doc:()=>({collection:()=>({doc:()=>doc(db,path)})})}),
   runTransaction:fn=>runTransaction(db,tx=>fn({set:(...args)=>tx.set(...args),get:async r=>{const s=await tx.get(r);return {exists:s.exists(),data:()=>s.data()}}}))
 }})
 const one=await sync(a,null,valid)
 const two=await sync(b,null,{fav:[0],saved:[2]})
 assert.deepEqual(two.fav,[4,0]);assert.deepEqual(two.saved,[1,2]);assert.equal(two.pin,4)
 const merged=await sync(a,one,{...one,fav:[],pin:3})
 assert.deepEqual(merged.fav,[0]);assert.equal(merged.pin,3)
 assert.equal((await getDoc(doc(b,path))).data().pin,3)
 for(const db of [lab.unauthenticatedContext().firestore(),lab.authenticatedContext('prefOther').firestore()]){
   await assertFails(getDoc(doc(db,path)));await assertFails(setDoc(doc(db,path),{...valid,revision:4}))
 }
 for(const wrong of [{fav:[9]},{fav:[1,1]},{saved:['text']},{pin:-1},{note:'private'},{revision:1},{recent:[null]}]){
   await assertFails(setDoc(ref,{...valid,revision:4,...wrong}))
 }
 await assertFails(deleteDoc(ref));await assertFails(getDocs(collection(a,'hubUsers/'+uid+'/preferences')))
 await assertFails(setDoc(doc(a,path+'-other'),valid))
})

test('switching account during remote read stops the pending write',async()=>{
 let active=true, writes=0
 const db={collection:()=>({doc:()=>({collection:()=>({doc:()=>({})})})}),
   runTransaction:fn=>fn({get:async()=>{active=false;return {exists:false}},set:()=>writes++})}
 await assert.rejects(HubPrefs.exchange({db,uid:'former',valid:()=>active,local:{fav:[1]},stamp:()=>null}),/changed/)
 assert.equal(writes,0)
})
