// CI only: uses the repository's existing Firebase credential; grants no IAM roles.
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');const {spawnSync}=require('node:child_process');
const {createRequire}=require('node:module');const {createHash}=require('node:crypto');
if(process.env.GITHUB_ACTIONS!=='true')throw Error('Run this deployment through the manual GitHub workflow.');
const account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT||'null');
if(!account||account.project_id!=='toefl-threads')throw Error('Existing Firebase project credential is missing or does not match.');
async function main(){
const sdk=createRequire(path.resolve('scripts/quiz/package.json'))('firebase-admin/app');
const access=await sdk.cert(account).getAccessToken();
const base='https://firebaserules.googleapis.com/v1/';
async function read(resource){
  const response=await fetch(base+resource,{headers:{Authorization:'Bearer '+access.access_token}});
  if(!response.ok)throw Error('Cannot verify existing rules before deployment (HTTP '+response.status+'). No roles were changed.');
  return response.json();
}
const release=await read('projects/toefl-threads/releases/cloud.firestore');
const ruleset=await read(release.rulesetName);
const live=ruleset.source.files.find(file=>file.name==='firestore.rules');
if(!live||ruleset.source.files.length!==1)throw Error('Unexpected live rules layout; refusing to overwrite it.');
const digest=source=>createHash('sha256').update(source.replace(/\s/g,'')).digest('hex');
const current=digest(live.content),target=digest(fs.readFileSync('firestore.rules','utf8'));
if(current===target){console.log('Matching private hub rules are already published.');return;}
if(current!=='ced50d0e1a784c0c7b591c378419d4a04dc6f4c35ded448b07cbde2c2c0827e8')throw Error('Live rules changed since the audit; refusing to overwrite them.');
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'toefu-rules-'));
const credential=path.join(temporary,'credential.json');
try{
  fs.writeFileSync(credential,JSON.stringify(account),{mode:0o600});
  const env={...process.env,GOOGLE_APPLICATION_CREDENTIALS:credential};delete env.FIREBASE_SERVICE_ACCOUNT;
  const result=spawnSync(process.execPath,['scripts/quiz/node_modules/firebase-tools/lib/bin/firebase.js','deploy','--only','firestore:rules','--project','toefl-threads','--non-interactive'],{env,stdio:'inherit'});
  if(result.error)throw result.error;
  process.exitCode=result.status??1;
}finally{
  fs.rmSync(credential,{force:true});fs.rmdirSync(temporary);
}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
