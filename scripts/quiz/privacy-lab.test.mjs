import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openLab} from '../../integrations/management/privacy-lab.mjs';
const id=()=>'fixture-'+randomUUID().replaceAll('-','');
const confirmation='模擬刪除整個帳號';
const port=Number(/^(?:localhost|127\.0\.0\.1):(\d+)$/.exec(process.env.FIRESTORE_EMULATOR_HOST||'')?.[1]);
test('local Firestore and SQLite: projection, scoped deletion, restart, retry, other owner preserved',async()=>{
  assert.ok(Number.isInteger(port),'requires loopback Firestore emulator');
  const temp=mkdtempSync(join(tmpdir(),'toefu-fixtures-')),file=join(temp,'test.db');
  const a=id(),peer=id();
  let lab=openLab(file,port);
  try{
    assert.throws(()=>lab.bind('ordinary-account'));
    const learner=lab.bind(a),other=lab.bind(peer);
    await learner.seed();await other.seed();
    const original=await other.status();
    const copy=await (await learner.copy()).json();
    assert.equal(copy.firestore.users.words.island.box,3);
    assert.equal(copy.firestore.events[0].learning.score,80);
    assert.equal(copy.firestore.workspaces.length,1);
    assert.equal(copy.kj.participation[0].ideas[0],'放大說明文字');
    assert.doesNotMatch(JSON.stringify(copy),/never-copy|tokenHash|fixture-/);
    await assert.rejects(learner.quickdo('wrong'));
    await learner.quickdo('模擬刪除 QuickDo');
    const only=await (await learner.copy()).json();
    assert.equal(only.firestore.workspaces.length,0);assert.equal(only.firestore.events[0].tool,'readplus');
    await assert.rejects(learner.run('wrong'));
    const pause=await learner.run(confirmation,true);
    assert.equal(pause.step,'purgeKj');
    assert.deepEqual(await learner.status(),{simulation:true,identityPresent:true,locked:true,step:4,documents:0,kjEvents:1,ownedRooms:1});
    await assert.rejects(learner.copy());
    lab.close();lab=openLab(file,port);
    const recovered=lab.bind(a);
    assert.equal((await recovered.run(confirmation)).state,'simulated');
    assert.equal((await recovered.run(confirmation)).done,8);
    assert.deepEqual(await recovered.status(),{simulation:true,identityPresent:false,locked:true,step:8,documents:0,kjEvents:0,ownedRooms:0});
    assert.deepEqual(await lab.bind(peer).status(),original);
    assert.equal((await lab.bind(peer).run(confirmation)).done,8);
  }finally{lab.close();unlinkSync(file);rmdirSync(temp)}
});
test('shared peer work blocks removal before freezing or deleting anything',async()=>{
  const lab=openLab(':memory:',port);
  try{
    const learner=lab.bind(id());await learner.seed(true);
    const original=await learner.status();
    assert.doesNotMatch(await (await learner.copy()).text(),/peer-private|never-copy/);
    assert.equal((await learner.run(confirmation)).state,'review');
    assert.deepEqual(await learner.status(),original);
  }finally{lab.close()}
});
