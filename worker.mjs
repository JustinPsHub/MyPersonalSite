import config from './lib/azure-routes.json';
import html from './private/observatory.html';
import passkeyHtml from './private/observatory-passkey.html';
import {buildRouter} from './router.mjs';
import {accessVerifier} from './access.mjs';
let dispatch;
export default {
  async fetch(req,env){
    dispatch ||= buildRouter({config,env,html,passkeyHtml,authorize:accessVerifier(env),cfIngress:true});
    return dispatch(req);
  }
};
