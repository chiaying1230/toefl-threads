const{test}=require('node:test');const assert=require('node:assert/strict');const{readFileSync}=require('node:fs');
test('caption bridge reads text only after a click from the authenticated-opener channel and excludes audio',async()=>{
 const source=readFileSync(require.resolve('../../integrations/caption/hub-bridge.js'),'utf8');
 const old={window:global.window,document:global.document,location:global.location};
 const elements=[],messages=[];let listener,reads=0;
 const opener={postMessage:(...args)=>messages.push(args)};
 global.location={hostname:'127.0.0.1'};global.window={opener,addEventListener:(name,fn)=>{if(name==='message')listener=fn;}};
 global.document={body:{append(){}},createElement(tag){const el={tag,style:{},textContent:'',disabled:false,append(){},setAttribute(){}};elements.push(el);return el;}};
 try{
  const{attachCaptionHub}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  attachCaptionHub(()=>{reads++;return {session:{id:'test',title:'虛構字幕'},segments:new Map([['x',{id:'x',text:'測試',status:'committed',audio:'must stay local',token:'must not leave'}]])};});
  const button=elements.find(e=>e.textContent==='將目前字幕送到帳號');assert.equal(button.disabled,true);assert.equal(reads,0);
  const data={type:'toefu-caption-connect',nonce:'12345678-1234-1234-1234-123456789abc'};
  listener({origin:'https://example.com',source:opener,data});assert.equal(button.disabled,true);
  listener({origin:'https://toefu.app',source:{},data});assert.equal(button.disabled,true);
  listener({origin:'https://toefu.app',source:opener,data});assert.equal(button.disabled,false);assert.equal(reads,0);
  button.onclick();assert.equal(reads,1);const sent=messages.at(-1);assert.equal(sent[1],'https://toefu.app');assert.equal(sent[0].payload.segments[0].text,'測試');assert.equal(JSON.stringify(sent).includes('must stay local'),false);assert.equal(JSON.stringify(sent).includes('must not leave'),false);
 }finally{Object.assign(global,old);}
});
