const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const{resolveTool,createContinuation}=require('../../hub/entry.js');
const targets=JSON.parse(fs.readFileSync(require.resolve('../../hub/catalog.json'),'utf8'));
test('login return targets are limited to the eight known toefu.app tools',()=>{
 assert.equal(targets.filter(x=>resolveTool(x.id,targets)).length,8);
 for(const id of ['hub','unknown','https://example.com','../kj','kj?url=https://example.com',null])assert.equal(resolveTool(id,targets),null);
 for(const destination of['https://example.com/apps/kj/','javascript:alert(1)','https://toefu.app/apps/kj/?token=secret','https://toefu.app/apps/kj/#uid=secret','https://toefu.app/api/kj/'])assert.equal(resolveTool('kj',[{id:'kj',destination}]),null);
});
test('a tool continues only after real identity and consent are restored, then redirects once',()=>{
 let listener;const writes=[],navigations=[];const account={subscribe(fn){listener=fn;return()=>{};},enqueue(...args){writes.push(args);}};
 const target=resolveTool('kj',targets);createContinuation({account,target,navigate:url=>navigations.push(url)});
 for(const state of [{ready:false,user:null,consented:false},{ready:true,user:null,consented:false},{ready:true,user:{uid:'alice'},consented:false},{ready:true,user:null,consented:true}])listener(state);
 assert.deepEqual(navigations,[]);assert.deepEqual(writes,[]);
 listener({ready:true,user:{uid:'alice'},consented:true});listener({ready:true,user:{uid:'alice'},consented:true});
 assert.deepEqual(navigations,['https://toefu.app/apps/kj/']);assert.equal(writes.length,1);assert.equal(writes[0][3].tool,'kj');
});
test('all public service QR links use the login page without credentials or user identifiers',()=>{
 for(const target of targets.slice(1)){
  const url=new URL(target.url);assert.equal(url.origin,'https://toefu.app');assert.equal(url.pathname,'/hub/login.html');assert.deepEqual([...url.searchParams.keys()],['tool']);assert.equal(url.searchParams.get('tool'),target.id);assert.equal(url.hash,'');
 }
});
test('the home and login pages publish the same allowlist and every card points to sign-in',()=>{
 const home=fs.readFileSync(require.resolve('../../hub/index.html'),'utf8'),login=fs.readFileSync(require.resolve('../../hub/login.html'),'utf8');
 for(const [text,id]of[[home,'share-catalog'],[login,'entry-catalog']]){
  const block=text.match(new RegExp('<script type="application/json" id="'+id+'">([\\s\\S]*?)</script>'));assert.ok(block);assert.deepEqual(JSON.parse(block[1]),targets);
 }
 for(const target of targets.slice(1))assert.ok(home.includes('href="login.html?tool='+target.id+'"'));
});
