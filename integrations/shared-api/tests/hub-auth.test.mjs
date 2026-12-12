import {test}from'node:test';import assert from'node:assert/strict';
import {generateKeyPair,SignJWT,exportJWK,createLocalJWKSet}from'jose';
import{PROJECT,createVerifier}from'../server/hub-auth.mjs';
import{createHubHandler}from'../server/hub-handler.mjs';
const {privateKey,publicKey}=await generateKeyPair('RS256');
const jwk={...await exportJWK(publicKey),kid:'test-key',alg:'RS256',use:'sig'};
const keys=createLocalJWKSet({keys:[jwk]}),seconds=1000000;
const verify=createVerifier({identityKeys:keys,appCheckKeys:keys,now:()=>seconds*1000});
async function tokens(user={},app={}){
  const sign=payload=>new SignJWT(payload).setProtectedHeader({alg:'RS256',kid:'test-key',typ:'JWT'}).sign(privateKey);
  return {id:await sign({iss:'https://securetoken.google.com/'+PROJECT.id,aud:PROJECT.id,sub:'alice',iat:seconds-30,auth_time:seconds-60,exp:seconds+3600,...user}),app:await sign({iss:'https://firebaseappcheck.googleapis.com/'+PROJECT.number,aud:['projects/'+PROJECT.number],sub:PROJECT.appId,iat:seconds-20,exp:seconds+3600,...app})};
}
const request=t=>new Request('https://backend.test/api/hub-grade',{headers:{Authorization:'Bearer '+t.id,'X-Firebase-AppCheck':t.app}});
test('real RSA signatures and both project claims are verified',async()=>{assert.deepEqual(await verify(request(await tokens())),{uid:'alice'});});
test('wrong project, expired token, wrong app, empty UID and future authentication are rejected',async()=>{
  for(const [user,app]of [[{aud:'other'},{}],[{exp:seconds-1},{}],[{sub:''},{}],[{auth_time:seconds+1},{}],[{iat:seconds+1},{}],[{},{sub:'different-app'}],[{},{aud:'projects/other'}],[{},{exp:seconds-1}]])await assert.rejects(verify(request(await tokens(user,app))));
});
test('unsigned, missing, and tampered tokens cannot reach grading',async()=>{
  await assert.rejects(verify(new Request('https://backend.test')));
  const t=await tokens();t.id=t.id.slice(0,-10)+'abcdefghij';await assert.rejects(verify(request(t)));
});
const post=(body,origin='https://toefu.app')=>new Request('https://backend.test/api/hub-grade',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
test('unknown origins and missing identities do not call the AI provider',async()=>{
  let calls=0;const handler=createHubHandler({verify:async()=>{throw Error('no');},grade:async()=>{calls++;}});
  assert.equal((await handler(post({},'https://evil.test'))).status,403);
  assert.equal((await handler(post({}))).status,401);assert.equal(calls,0);
});
test('preflight allows only the fixed frontend and never reflects arbitrary origins',async()=>{
  const handler=createHubHandler();const response=await handler(new Request('https://backend.test',{method:'OPTIONS',headers:{Origin:'https://toefu.app'}}));
  assert.equal(response.status,204);assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://toefu.app');
  assert.equal((await handler(new Request('https://backend.test',{method:'OPTIONS',headers:{Origin:'https://evil.test'}}))).status,403);
});
test('body limits and per-user burst limits are enforced before paid calls',async()=>{
  let calls=0;const handler=createHubHandler({verify:async()=>({uid:'alice'}),consent:async()=>{},grade:async()=>{calls++;return{status:200,json:{correct:true}};},limit:3});
  assert.equal((await handler(post({answer:'x'.repeat(64001)}))).status,413);assert.equal(calls,0);
  assert.equal((await handler(post({task:'grade'}))).status,200);
  assert.equal((await handler(post({task:'hint'}))).status,200);
  assert.equal((await handler(post({task:'report'}))).status,429);assert.equal(calls,2);
});

test('unconsented account cannot invoke the AI provider',async()=>{let calls=0;const handler=createHubHandler({verify:async()=>({uid:'alice'}),consent:async()=>{throw Error('not consented');},grade:async()=>{calls++;}});assert.equal((await handler(post({task:'grade'}))).status,403);assert.equal(calls,0);});
