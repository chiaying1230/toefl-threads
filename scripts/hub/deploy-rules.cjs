// CI only: uses the repository's existing Firebase credential; grants no IAM roles.
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');const {spawnSync}=require('node:child_process');
if(process.env.GITHUB_ACTIONS!=='true')throw Error('Run this deployment through the manual GitHub workflow.');
const account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT||'null');
if(!account||account.project_id!=='toefl-threads')throw Error('Existing Firebase project credential is missing or does not match.');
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
