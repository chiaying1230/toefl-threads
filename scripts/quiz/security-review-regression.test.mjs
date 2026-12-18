import {test,before,after,beforeEach} from 'node:test';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,setDoc,deleteDoc,writeBatch,serverTimestamp,increment,Timestamp} from 'firebase/firestore';
let env,alice,bob;
before(async()=>{
 const [host,port]=(process.env.FIRESTORE_EMULATOR_HOST||'127.0.0.1:8089').split(':');
 env=await initializeTestEnvironment({projectId:'demo-toefu-security',firestore:{host,port:+port,rules:readFileSync(new URL('../../firestore.rules',import.meta.url),'utf8')}});
 alice=env.authenticatedContext('alice').firestore();bob=env.authenticatedContext('bob').firestore();
});
beforeEach(()=>env.clearFirestore());after(()=>env.cleanup());
const post={uid:'alice',name:'Alice',handle:'alice',avatar:'A',text:'demo',likes:0,replies:0,reposts:0};
const createPost=id=>{const b=writeBatch(alice);b.set(doc(alice,'limits','alice'),{post:serverTimestamp()},{merge:true});b.set(doc(alice,'posts',id),{...post,createdAt:serverTimestamp()});return b.commit();};
test('C1 rejects unsafe post IDs but allows ordinary ones',async()=>{
 await assertFails(createPost('invalid" id'));
 await assertSucceeds(createPost('valid-post-1'));
});
test('H2 active throttle cannot be erased by its owner or another user',async()=>{
 await assertSucceeds(setDoc(doc(alice,'limits','alice'),{post:serverTimestamp()}));
 await assertFails(deleteDoc(doc(alice,'limits','alice')));
 await assertFails(deleteDoc(doc(bob,'limits','alice')));
 await env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),'limits','alice'),{post:Timestamp.fromMillis(Date.now()-11*60000)}));
 await assertSucceeds(deleteDoc(doc(alice,'limits','alice')));
});
test('M1 cannot increment replies with just a throttle record',async()=>{
 await assertSucceeds(createPost('valid-post-1'));
 const b=writeBatch(alice);
 b.set(doc(alice,'limits','alice'),{comment:serverTimestamp(),commentId:'fake-comment'},{merge:true});
 b.update(doc(alice,'posts','valid-post-1'),{replies:increment(1)});
 await assertFails(b.commit());
 const good=writeBatch(alice);
 good.set(doc(alice,'limits','alice'),{comment:serverTimestamp(),commentId:'real-comment'},{merge:true});
 good.set(doc(alice,'comments','real-comment'),{uid:'alice',name:'Alice',handle:'alice',avatar:'A',text:'demo',postId:'valid-post-1',coll:'posts',createdAt:serverTimestamp()});
 good.update(doc(alice,'posts','valid-post-1'),{replies:increment(1)});
 await assertSucceeds(good.commit());
});
test('M3 rejects extreme timezone and nonboolean notification settings',async()=>{
 const base={tokens:['token'],prefs:{likes:true,replies:true,review:false},tz:480};
 await assertFails(setDoc(doc(alice,'pushTokens','alice'),{...base,tz:999999999}));
 await assertFails(setDoc(doc(alice,'pushTokens','alice'),{...base,prefs:{likes:'false'}}));
 await assertSucceeds(setDoc(doc(alice,'pushTokens','alice'),base));
});
