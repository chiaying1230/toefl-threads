// Register the suites with the current runner. Nested node --test skips them on newer Node.
const {test}=require('node:test');
test('management and privacy suites',async()=>{
  await import('../../integrations/management/analytics.test.mjs');
  await import('../../integrations/management/operations.test.mjs');
});
