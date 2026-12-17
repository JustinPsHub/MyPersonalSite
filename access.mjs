import {createRemoteJWKSet,jwtVerify} from 'jose';
export function accessVerifier(env, installedKey) {
  const issuer=env.ACCESS_ISSUER||'';
  const audience=env.ACCESS_AUDIENCE||'';
  const owner=env.ACCESS_OWNER_SUBJECT||'';
  if(!/^https:\/\/[a-z0-9][a-z0-9-]*[.]cloudflareaccess[.]com$/.test(issuer) ||
     !/^[a-f0-9]{64}$/.test(audience) || !/^[a-zA-Z0-9_-]{8,128}$/.test(owner)) return async()=>false;
  const keys=installedKey||createRemoteJWKSet(new URL(issuer+'/cdn-cgi/access/certs'),{timeoutDuration:2500,cooldownDuration:30000,cacheMaxAge:300000});
  return async req=>{
    const v=req.headers.get('Cf-Access-Jwt-Assertion');
    if(!v||v.length>8192)return false;
    try {
      const {payload}=await jwtVerify(v,keys, {issuer,audience,algorithms:['RS256'],
        requiredClaims:['iss','aud','exp','sub','iat','type'],clockTolerance:10,maxTokenAge:'12 hours'});
      return payload.type==='app'&&payload.sub===owner&&typeof payload.email==='string'&&payload.email.toLowerCase()===String(env.ACCESS_OWNER_EMAIL||'').toLowerCase()&&!!env.ACCESS_OWNER_EMAIL;
    }catch{return false;}
  };
}
