// CI only: uses the repository's existing Firebase credential; grants no IAM roles.
const fs=require('node:fs');const path=require('node:path');
const {createRequire}=require('node:module');const {createHash}=require('node:crypto');
if(process.env.GITHUB_ACTIONS!=='true')throw Error('Run this deployment through the manual GitHub workflow.');
const account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT||'null');
if(!account||account.project_id!=='toefl-threads')throw Error('Existing Firebase project credential is missing or does not match.');
async function main(){
const sdk=createRequire(path.resolve('scripts/quiz/package.json'))('firebase-admin/app');
const access=await sdk.cert(account).getAccessToken();
const base='https://firebaserules.googleapis.com/v1/';
async function request(resource,method='GET',body){
  const response=await fetch(base+resource,{method,headers:{Authorization:'Bearer '+access.access_token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok)throw Error('Rules API '+method+' failed (HTTP '+response.status+'). No roles were changed.');
  return response.json();
}
const releaseName='projects/toefl-threads/releases/cloud.firestore';
const release=await request(releaseName);
const ruleset=await request(release.rulesetName);
const live=ruleset.source.files.find(file=>file.name==='firestore.rules');
if(!live||ruleset.source.files.length!==1)throw Error('Unexpected live rules layout; refusing to overwrite it.');
const digest=source=>createHash('sha256').update(source.replace(/\s/g,'')).digest('hex');
const current=digest(live.content),target=digest(fs.readFileSync('firestore.rules','utf8'));
if(current===target){console.log('Matching private hub rules are already published.');return;}
if(current!=='ced50d0e1a784c0c7b591c378419d4a04dc6f4c35ded448b07cbde2c2c0827e8')throw Error('Live rules changed since the audit; refusing to overwrite them.');
// Direct Rules API avoids unrelated Service Usage administration privileges.
const created=await request('projects/toefl-threads/rulesets','POST',{source:{files:[{name:'firestore.rules',content:fs.readFileSync('firestore.rules','utf8')}]}});
const before=await request(releaseName);
if(before.rulesetName!==release.rulesetName)throw Error('The live release changed during validation; publishing stopped.');
await request(releaseName,'PATCH',{release:{name:releaseName,rulesetName:created.name},updateMask:'rulesetName'});
const after=await request(releaseName);
if(after.rulesetName!==created.name)throw Error('Rule publication could not be verified.');
const verified=await request(created.name);
if(digest(verified.source.files[0].content)!==target)throw Error('Published source does not match the validated rules.');
console.log(JSON.stringify({project:'toefl-threads',previous_ruleset:release.rulesetName,published_ruleset:after.rulesetName,sha256:target,verified:true}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
