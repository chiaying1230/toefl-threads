const {test}=require('node:test');
const {execFileSync}=require('node:child_process');
const path=require('node:path');
test('management and privacy suites',()=>{
  const env={...process.env};
  // Use an independent runner and await its exit on both Node 22 and 24.
  delete env.NODE_TEST_CONTEXT;
  const files=['analytics','operations'].map(name=>path.resolve(__dirname,'../../integrations/management/'+name+'.test.mjs'));
  execFileSync(process.execPath,['--test','--test-reporter=spec',...files],{env,stdio:'inherit'});
});
