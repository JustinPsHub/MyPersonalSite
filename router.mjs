import {createContactHandler} from './lib/contact.js';
import {createDiagnostics} from './lib/observatory-diagnostics.js';
import {createObservatoryHandler} from './lib/observatory.js';
import {isIP} from 'node:net';
const noStore = {'Cache-Control':'no-store','X-Robots-Tag':'noindex, noarchive, nosnippet',
  'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'};
const safeHost = host => host.startsWith('https://') && new URL(host).origin === host;
export function buildRouter({config,env,authorize,html,passkeyHtml,now,bridge=fetch,diagnosticFetch=bridge,cfIngress=false}) {
  const {CONTACT_EMAIL:email='',CONTACT_SESSION_SECRET:secret='',OWNER_LEGACY_SUBJECT:ownerId=''}=env;
  const origins = (env.SITE_ORIGINS || '').split(',').map(x=>x.trim()).filter(x=>x && safeHost(x));
  const allowed=new Set(origins);
  const pages=new Map(config.routes.filter(r=>r.rewrite?.endsWith('.html')&&!r.allowedRoles).map(r=>[r.route,r.rewrite]));
  const privatePat=/^\/(?:admin(?:[/.]|$)|api(?:[/.]|$)|[.]auth(?:[/.]|$)|[.]git(?:[/.]|$)|[.]env(?:[/.]|$)|wp-admin(?:\/|$)|wp-login[.]php$|xmlrpc[.]php$)/i;
  const diagnostic=createDiagnostics({secret,fetch:diagnosticFetch,now});
  const contact=createContactHandler({secret,email,origins,diagnostic,now});
  const legacyAdmin=createObservatoryHandler({secret,fetch:bridge,html,passkeyHtml:passkeyHtml.replaceAll('/.auth/logout?post_logout_redirect_uri=/','/cdn-cgi/access/logout'),now});
  const reply=(s,b,h={},method='GET')=>new Response(['HEAD'].includes(method)||[204,304].includes(s)?null:b,{status:s,headers:{...config.globalHeaders,...h}});
  const missing=method=>reply(404,'Not found',noStore,method);
  const unsafe=method=>reply(403,'Forbidden',noStore,method);
  const actionResponse=(res,method)=>{
    const headers={...res.headers};
    if(headers.Location?.startsWith('/.auth/logout')) headers.Location='/cdn-cgi/access/logout';
    return reply(res.status,res.jsonBody===undefined?res.body:JSON.stringify(res.jsonBody),headers,method);
  };
  function adapted(req,principal,assetUrl) {
    const input=new Headers(req.headers);
    for(const name of [...input.keys()])
      if(/^(x-ms-|x-azure-|x-forwarded-|client-ip$|forwarded$|cf-|authorization$)/i.test(name)) input.delete(name);
    const ip=cfIngress?req.headers.get('CF-Connecting-IP'):'';
    if(ip&&isIP(ip))input.set('x-azure-socketip',ip);
    if(principal)input.set('x-ms-client-principal',Buffer.from(JSON.stringify(principal)).toString('base64'));
    const opts={method:req.method,headers:input};
    if(!['GET','HEAD'].includes(req.method)&&req.body){opts.body=req.body;opts.duplex='half';}
    return new Request(assetUrl||req.url,opts);
  }
  return async req => {
    const url=new URL(req.url),method=req.method;
    if(!allowed.has(url.origin))return missing(method);
    let path; try{path=decodeURIComponent(url.pathname);}catch{return missing(method);}
    if(/%2f|%5c|%2e|%25/i.test(url.pathname)||path.includes('\\')||path.includes('//')||path.split('/').some(x=>x==='.'||x==='..'))return missing(method);
    if(path==='/healthz'){
      if(!['GET','HEAD'].includes(method)) return reply(405,'Method not allowed',{'Allow':'GET, HEAD',...noStore},method);
      return reply(200,'ok\n',{'Content-Type':'text/plain; charset=utf-8',...noStore},method);
    }
    if(path==='/api/contact')
      return actionResponse(await contact(adapted(req)),method);
    if(path==='/api/observatory/public-key')
      return actionResponse(await legacyAdmin(adapted(req)),method);
    const isPage=['/admin','/admin/','/admin.html','/admin/telemetry','/admin/telemetry/'].includes(path);
    const matched=path.match(/^\/api\/observatory\/(page|data|settings|logout|passkey-options|passkey-finish)$/);
    if(isPage||matched){
      if(!/^[a-zA-Z0-9_-]{8,128}$/.test(ownerId)||!(await authorize(req)))return unsafe(method);
      const action=isPage?'page':matched[1];
      const verb=action==='page'||action==='data'?'GET':'POST';
      if(method!==verb)return reply(405,'Method not allowed',{'Allow':verb,...noStore},method);
      const p={identityProvider:'github',userId:ownerId,userDetails:'justinpshub',userRoles:['authenticated']};
      url.pathname='/api/observatory/'+action;
      const result=await legacyAdmin(adapted(req,p,url.href));
      if([403,429].includes(result.status))await diagnostic(adapted(req),result.status===403?'admin_denied':'admin_rate_limit',result.status);
      return actionResponse(result,method);
    }
    if(privatePat.test(path)){
      if(/^\/(?:wp-admin|wp-login[.]php|xmlrpc[.]php|[.]env|[.]git)/i.test(path))
        await diagnostic(adapted(req),'probe_route_hit',404);
      return missing(method);
    }
    if(!['GET','HEAD'].includes(method))return reply(405,'Method not allowed',{'Allow':'GET, HEAD',...noStore},method);
    const canonical=path==='/'?'/':path.replace(/\/+$/,'');
    const target=pages.get(canonical)||canonical;
    if(target.split('/').some(seg=>seg.startsWith('.')))return missing(method);
    url.pathname=target;
    const assetHeaders=new Headers();
    for(const key of ['if-none-match','if-modified-since','range','if-range'])if(req.headers.has(key))assetHeaders.set(key,req.headers.get(key));
    const asset=await env.ASSETS.fetch(new Request(url.href,{method,headers:assetHeaders}));
    if(asset.status===404)return missing(method);
    if(![200,206,304,416].includes(asset.status))return reply(503,'Temporarily unavailable',noStore,method);
    const h=new Headers(asset.headers);
    for(const [k,v] of Object.entries(config.globalHeaders))h.set(k,v);
    if(target.endsWith('.html')||target.startsWith('/resume/'))h.set('Cache-Control','no-cache');
    if(target.startsWith('/resume/')&&/\.(pdf|docx)$/.test(target))h.set('X-Robots-Tag','noindex, noarchive');
    if(target==='/contact.html')for(const [k,v] of Object.entries(noStore))h.set(k,v);
    return new Response(method==='HEAD'||asset.status===304?null:asset.body,{status:asset.status,headers:h});
  };
}
