import { createRemoteJWKSet, jwtVerify } from 'jose';
export const PROJECT={id:'toefl-threads',number:'2509579521',appId:'1:2509579521:web:637cdea53ff21b045de700'};
const authKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const appKeys=createRemoteJWKSet(new URL('https://firebaseappcheck.googleapis.com/v1/jwks'),{cacheMaxAge:6*60*60*1000});
// Firebase public signing keys verify identity; no service-account key or Admin database access is needed.
export function createVerifier({identityKeys=authKeys,appCheckKeys=appKeys,now=()=>Date.now()}={}){
  return async function verifyRequest(request){
    const bearer=request.headers.get('Authorization')||'';
    const token=/^Bearer ([^\s]+)$/.exec(bearer)?.[1];
    const appToken=request.headers.get('X-Firebase-AppCheck');
    if(!token||!appToken||token.length>12000||appToken.length>12000)throw new Error('unauthorized');
    const currentDate=new Date(now()),seconds=Math.floor(now()/1000);
    const [{payload:user,protectedHeader:identityHeader},{payload:app,protectedHeader:appHeader}]=await Promise.all([
      jwtVerify(token,identityKeys,{issuer:'https://securetoken.google.com/'+PROJECT.id,audience:PROJECT.id,algorithms:['RS256'],requiredClaims:['sub','exp','iat','auth_time'],currentDate}),
      jwtVerify(appToken,appCheckKeys,{issuer:'https://firebaseappcheck.googleapis.com/'+PROJECT.number,audience:'projects/'+PROJECT.number,algorithms:['RS256'],requiredClaims:['sub','exp','iat'],currentDate})
    ]);
    if(!identityHeader.kid||appHeader.typ!=='JWT'||!appHeader.kid||app.sub!==PROJECT.appId)throw new Error('unauthorized');
    if(typeof user.sub!=='string'||!user.sub||user.sub.length>128||typeof user.iat!=='number'||user.iat>seconds||typeof user.auth_time!=='number'||user.auth_time>seconds||typeof app.iat!=='number'||app.iat>seconds)throw new Error('unauthorized');
    return {uid:user.sub};
  };
}
export const verifyRequest=createVerifier();
