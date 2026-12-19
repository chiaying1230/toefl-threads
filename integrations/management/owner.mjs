// Offline operator command only, never import into a web route.
// Keep the identity and configuration OUTSIDE the public repository.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
export async function bindOwner(auth,{TOEFU_ADMIN_UID:uid,TOEFU_ADMIN_EMAIL:email},mode){
  if(!uid||!email||!['check','grant'].includes(mode))throw Error('configuration required');
  const matches=u=>u.uid===uid && !u.disabled && u.emailVerified===true && u.email===email &&
    u.providerData.some(p=>p.providerId==='google.com'&&p.email===email);
  const account=await auth.getUserByEmail(email);
  if(!matches(account))throw Error('identity mismatch');
  if(account.customClaims?.hubAdmin===true)return 'verified';
  if(mode==='check')return 'pending';
  // Serialize claim writers at deployment. Refuse to overwrite an explicit denial.
  if(Object.hasOwn(account.customClaims||{},'hubAdmin'))throw Error('existing decision');
  const current=await auth.getUser(uid);
  if(!matches(current)||JSON.stringify(current.customClaims)!==JSON.stringify(account.customClaims))throw Error('changed');
  await auth.setCustomUserClaims(uid,{...current.customClaims,hubAdmin:true});
  const result=await auth.getUser(uid);
  if(!matches(result)||result.customClaims?.hubAdmin!==true)throw Error('check failed');
  return 'verified';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const sdk=createRequire(new URL('../../scripts/quiz/package.json',import.meta.url));
    const {initializeApp,applicationDefault}=sdk('firebase-admin/app');
    const app=initializeApp({projectId:'toefl-threads',credential:applicationDefault()});
    const state=await bindOwner(sdk('firebase-admin/auth').getAuth(app),process.env,process.argv[2]||'check');
    console.log(state);
  }catch{console.error('Owner binding could not be verified. Review privately.');process.exitCode=1}
}
