import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, collection, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

let env, alice, bob, guest;
const id='12345678-1234-1234-1234-123456789abc';
const consent = () => ({ consentVersion:1, consentedAt:serverTimestamp() });
const event = (over={}) => ({ uid:'alice', tool:'pr97', kind:'choice', runId:'pr97-test', payload:'{"answer":"A"}', clientAt:Date.now(), schemaVersion:1, consentVersion:1, receivedAt:serverTimestamp(), ...over });
const ref = (db, uid='alice', eid=id) => doc(db,'hubUsers',uid,'events',eid);
before(async () => {
  const [host, port]=(process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8089').split(':');
  env=await initializeTestEnvironment({projectId:'demo-toefu-hub',firestore:{host,port:+port,rules:readFileSync(new URL('../../firestore.rules',import.meta.url),'utf8')}});
  alice=env.authenticatedContext('alice').firestore(); bob=env.authenticatedContext('bob').firestore(); guest=env.unauthenticatedContext().firestore();
});
beforeEach(()=>env.clearFirestore()); after(()=>env.cleanup());
test('only the owner can consent; clients cannot assign roles or a different consent version',async()=>{
  await assertFails(setDoc(doc(guest,'hubUsers','alice'),consent()));
  await assertFails(setDoc(doc(bob,'hubUsers','alice'),consent()));
  await assertFails(setDoc(doc(alice,'hubUsers','alice'),{...consent(),role:'admin'}));
  await assertFails(setDoc(doc(alice,'hubUsers','alice'),{...consent(),consentVersion:3}));
  await assertSucceeds(setDoc(doc(alice,'hubUsers','alice'),consent()));
  await assertFails(getDoc(doc(bob,'hubUsers','alice')));
});
test('events require consent and cannot be assigned to another UID',async()=>{
  await assertFails(setDoc(ref(alice),event()));
  await setDoc(doc(alice,'hubUsers','alice'),consent());
  await assertFails(setDoc(ref(guest),event()));
  await assertFails(setDoc(ref(bob),event()));
  await assertFails(setDoc(ref(alice),event({uid:'bob'})));
  await assertSucceeds(setDoc(ref(alice),event()));
});
test('a player can read their own records; others cannot read or list them; events are immutable',async()=>{
  await setDoc(doc(alice,'hubUsers','alice'),consent()); await setDoc(ref(alice),event());
  await assertSucceeds(getDoc(ref(alice))); await assertSucceeds(getDocs(collection(alice,'hubUsers','alice','events')));
  await assertFails(getDoc(ref(bob))); await assertFails(getDoc(ref(guest)));
  await assertFails(getDocs(collection(bob,'hubUsers','alice','events')));
  await assertFails(getDocs(collection(alice,'hubUsers')));
  await assertFails(updateDoc(ref(alice),{payload:'changed'}));
  await assertFails(deleteDoc(ref(bob))); await assertSucceeds(deleteDoc(ref(alice)));
});
test('excluded tools, unknown fields, oversized payloads and forged timestamps are rejected',async()=>{
  await setDoc(doc(alice,'hubUsers','alice'),consent());
  for(const over of [{tool:'PCPMAPS'},{tool:'quickdo'},{tool:'hub',kind:'result'},{role:'teacher'},{email:'hidden@example.test'},{payload:'x'.repeat(65537)},{receivedAt:new Date()},{clientAt:'now'},{runId:'../other'},{consentVersion:2}]) await assertFails(setDoc(ref(alice),event(over)));
  await assertSucceeds(setDoc(ref(alice),event({tool:'hub',kind:'open'})));
});
test('revoking consent blocks later writes without deleting existing records',async()=>{
  await setDoc(doc(alice,'hubUsers','alice'),consent()); await setDoc(ref(alice),event());
  await deleteDoc(doc(alice,'hubUsers','alice'));
  await assertSucceeds(getDoc(ref(alice)));
  await assertFails(setDoc(ref(alice,'alice','22222222-1234-1234-1234-123456789abc'),event()));
});
test('legacy TOEFU state and new hub state remain separate documents',async()=>{
  await assertSucceeds(setDoc(doc(alice,'users','alice'),{words:{example:{box:1}}}));
  await setDoc(doc(alice,'hubUsers','alice'),consent()); await setDoc(ref(alice),event());
  await assertSucceeds(setDoc(doc(alice,'users','alice'),{words:{updated:{box:2}}}));
  await assertSucceeds(getDoc(ref(alice)));
  await assertFails(getDoc(doc(bob,'users','alice')));
});
test('READ+ trace chunks and results are private and limited to the current consented UID',async()=>{
  await setDoc(doc(alice,'hubUsers','alice'),consent());
  await assertSucceeds(setDoc(ref(alice),event({tool:'readplus',kind:'trace',payload:JSON.stringify({stream:'trail',offset:0,items:[[100,0,.2,.3]]})})));
  await assertFails(getDoc(ref(bob)));
  await assertFails(setDoc(ref(bob,'alice','22222222-1234-1234-1234-123456789abc'),event({tool:'readplus',kind:'result'})));
  await assertFails(setDoc(ref(alice,'alice','22222222-1234-1234-1234-123456789abc'),event({tool:'readplus',kind:'message'})));
});

test('expanded tools require consent 2 while pending consent-1 records remain valid',async()=>{
 await setDoc(doc(alice,'hubUsers','alice'),consent());
 await assertFails(setDoc(ref(alice),event({tool:'zhuyin',kind:'result',consentVersion:1})));
 await assertFails(setDoc(ref(alice),event({tool:'zhuyin',kind:'result',consentVersion:2})));
 await assertSucceeds(setDoc(doc(alice,'hubUsers','alice'),{...consent(),consentVersion:2}));
 await assertFails(setDoc(doc(alice,'hubUsers','alice'),consent()));
 await assertSucceeds(setDoc(ref(alice),event({tool:'zhuyin',kind:'result',consentVersion:2})));
 await assertSucceeds(setDoc(ref(alice,'alice','22222222-1234-1234-1234-123456789abc'),event()));
 await assertFails(getDoc(ref(bob)));
});

test('QuickDo workspace state is owner-private, consented and revision checked',async()=>{
 const r=db=>doc(db,'hubUsers','alice','workspaces','quickdo_tasks');
 const state={tool:'quickdo',key:'tasks',data:'[]',revision:1,updatedAt:serverTimestamp()};
 await setDoc(doc(alice,'hubUsers','alice'),consent());await assertFails(setDoc(r(alice),state));
 await setDoc(doc(alice,'hubUsers','alice'),{...consent(),consentVersion:2});await assertSucceeds(setDoc(r(alice),state));
 await assertFails(getDoc(r(bob)));await assertFails(setDoc(r(bob),{...state,revision:2}));
 await assertFails(setDoc(r(alice),state));await assertSucceeds(setDoc(r(alice),{...state,revision:2}));
 await assertFails(setDoc(r(alice),{...state,revision:3,role:'teacher'}));
 await assertFails(setDoc(r(alice),{...state,revision:3,data:'x'.repeat(400001)}));
 await assertFails(getDocs(collection(bob,'hubUsers','alice','workspaces')));
});
