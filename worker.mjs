import {askApi} from './ask-api.mjs';
import config from './lib/azure-routes.json';
import html from './private/observatory.html';
import passkeyHtml from './private/observatory-passkey.html';
import {buildRouter} from './router.mjs';
import {accessVerifier} from './access.mjs';
let dispatch;
export default {
  async fetch(req,env){
    const url=new URL(req.url);
    if(url.pathname==='/api/ask')return askApi(req,env);
    dispatch ||= buildRouter({config,env,html,passkeyHtml,authorize:accessVerifier(env),cfIngress:true});
    const res=await dispatch(req);
    if(env.PORTFOLIO_REVIEW!=='1')return res;
    const headers=new Headers(res.headers);
    headers.set('X-Robots-Tag','noindex, noarchive, nosnippet');
    return new Response(res.body,{status:res.status,headers});
  }
};
