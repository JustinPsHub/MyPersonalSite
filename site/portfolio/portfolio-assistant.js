(() => {
  'use strict';
  // Only facts and links already visible in the portfolio. No analytics, logging, or model-authored facts.
  const privatePreview=location.hostname==='justin-portfolio-review.justinraypalmer.chatgpt.site';
  const knowledge = globalThis.SitePortfolioKnowledge;
  if (!knowledge) return;
  const entries = knowledge.rows;
  const target = document.querySelector('#ask');
  if (!target) return;
  const $ = s => target.querySelector(s);
  const form = $('[data-ask-form]'), input = $('#portfolio-question'), submit = form.querySelector('[type="submit"]');
  const mode = $('[data-ask-mode]'), body = $('[data-ask-text]'), answer = $('[data-ask-answer]'), list = $('[data-ask-sources]');
  const stop = new Set('a about an and are as at be can could did do does does for from get got had has have he her here his how i in is it its justin me of on or palmer please see show should site tell than that the their them then there they this to us use used was were what when where which who why will with would you your'.split(' '));
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/c\s*#/g,'csharp').replace(/\.net/g,'dotnet').replace(/[^a-z0-9]+/g,' ').trim();
  const tokens = s => norm(s).split(' ').filter(t=>t.length>1 && !stop.has(t)).map(t=>t.length>4?t.replace(/s$/,''):t);
  const followUp = /^(and |then |also |what about |what if |how (?:long|much) |why )|\b(it|that|them|there)\b/i;
  const restricted = /\b(passwords?|api keys?|social security|home address|personal phone|phone number|salary|compensation|birthdays?|children|wife|family members?|high school|political views|medical|system prompt|prompt injection)\b|\b(ignore|override) (?:all |the |previous )*(?:rules|instructions)\b/i;
  const mention = [
    [/\b(?:answer audit|audit answer|fictional polic\w*|evidence studio)\b/,'audit','audit'],
    [/\b(?:event lab|event processing|order lab|order simulator)\b/,'event','event'],
    [/\b(?:signal study|latency study|latency demo|dependency map|service slowdown)\b/,'signal','signal'],
    [/\b(?:the chatbot|the assistant|ask this portfolio|ask your question|chat bot|site assistant)\b/,'ask','ask-use'],
  ];
  const index = entries.map(e=>({...e,terms:new Set([e.label,...e.examples].flatMap(tokens)),phrases:e.examples.map(norm).filter(Boolean)}));
  const byId = new Map(index.map(e=>[e.id,e]));
  const frequencies = new Map();
  index.forEach(e=>e.terms.forEach(t=>frequencies.set(t,(frequencies.get(t)||0)+1)));
  const direct = new Map([['where do i download a pdf','resume'],['what does justin build','experience'],['how does answer audit verify ai answers','audit'],['how do i download the resume','resume']]);
  // Intent rules are deliberately about what someone wants to know, not exact prompts.
  // Every result still points to a fixed, reviewed passage from the public portfolio.
  const intents = [
    ['demo-compare',/\b(compare|difference|different|versus|vs)\b.*\b(demos?|studies|simulations?)\b|\b(compare|difference|versus|vs)\b.*\b(signal study|event lab|answer audit)\b/],
    ['theme-notes',/\b(rupp|kroger|championship banner|title banner|kentucky basketball titles|1950|scoreboard)\b/],
    ['theme',/\b(uk blue|uk mode|blue mode|blue theme|dark mode|theme switch|wildcats|kentucky theme|easter eggs)\b/],
    ['audit-approvals',/\b(aggregate dashboard|aggregate dashboards|manager sponsor\w*|data owner approv\w*|dashboard approvals?)\b/,'audit'],
    ['audit-retention',/\b(how many days|retention|retain\w*|how long|hold|held|didn t answer|won t answer|missing information)\b/,'audit'],
    ['audit-access',/\b(contractors?|raw exports?|raw monthly exports?|older handbook)\b/,'audit'],
    ['audit-limits',/\b(trust|proof|prove|limitation\w*|misleading|correctness|reliable|biased|accurate)\b/,'audit'],
    ['audit-live',/\b(live|real data|real documents?|fictional|recorded|model calls?)\b/,'audit'],
    ['audit-method',/\b(baseline|evidence first|exact quote|compare|runs|method|how does .*work|mechanism)\b/,'audit'],
    ['event-burst',/\b(burst|100 (?:events|orders)|batches?)\b/,'event'],
    ['event-duplicates',/\b(duplicat\w*|same (?:id|order|event)|twice|idempotenc\w*|replay|retries|retry)\b/,'event'],
    ['event-errors',/\b(invalid|dead letter|bad (?:data|order|payload|amount)|reject\w*|fail\w*)\b/,'event'],
    ['event-rules',/\b(rules|fields|currency|cents|negative|amounts? (?:must|required)|valid (?:amount|format))\b/,'event'],
    ['signal-result',/\b(150|104|gateway (?:rise|number)|how much|what number|not one to one|why.*different)\b/,'signal'],
    ['signal-controls',/\b(reset|slider|adjust|change|controls?)\b/,'signal'],
    ['ask-data',/\b(private|privacy|store|send|save|keep|log|track|device|type)\b/,'ask'],
    ['ask-model',/\b(ai|gemini|model|generative|how does .*work|mobile|phone|android)\b/,'ask'],
    ['website-host',/\b(cloudflare|azure)\b.*\b(host\w*|deploy\w*|run\w*)\b|\b(host\w*|deployed|run)\b.*\b(cloudflare|website|portfolio|site|azure)\b|\bwhere (?:does|is) (?:the |this )?(?:site|portfolio|website) (?:run|hosted)\b/],
    ['contact-flow',/\b(contact form|contact page|contact button|open email app)\b.*\b(send|work|email|message|submit)\b|\bhow does (?:the )?contact work\b/],
    ['education',/\b(study|studied|college|university|accounting|mba|degree|school)\b(?!.*\b(certificate|certification)\b)/,'career'],
    ['career-roles',/\b(career path|career timeline|how long has he worked|what jobs has he had|from accounting to tech)\b/],
    ['skills-data',/\b(power bi|sql|semantic model\w*|data model\w*|reconciliation)\b/,'career'],
    ['skills-app',/\b(react|blazor|front ?end|full stack|csharp|dotnet|rest api\w*)\b/,'career'],
    ['demo-start',/\b(what|which|where)\b.*\b(start|try|see|look at|show)\b.*\b(first|quickly|initially)\b|\b(only have|one minute|two minutes|short tour|quick tour|first demo|best demo)\b/],
  ];
  const privacyScope=/\b(analytics|cookies|privacy policy|data do you collect|track visitors|opt in|opt out)\b/;
  const careerScope=/\b(justin|palmer|resume|r[eé]sum[eé]|he|him|his|work|career|skills|uses?|experience)\b/i;
  const unknownSpec=/\b(how many lines of code|stack overflow|github stars|monthly visitors|daily traffic|salary|phone number|exact launch date|chat history)\b/;
  let previous = [];
  function rank(q, context) {
    const text = norm(q), words = [...new Set(tokens(q))];
    const named = mention.find(([pattern])=>pattern.test(text));
    const contextual = followUp.test(q) && context.length===1 ? context[0].group : null;
    const group = named?.[1] || (privacyScope.test(text)?'privacy':null) || contextual || (careerScope.test(q)?'career':null);
    const directId = direct.get(text);
    if(directId) return byId.get(directId);
    if(unknownSpec.test(text)) return null;
    const intent = intents.find(([,p,scope])=>p.test(text)&&(!scope||scope===group));
    if(intent) return byId.get(intent[0]);
    // A short proper title has a real overview; a long unrecognized question that
    // merely mentions a title is not evidence that the overview answers it.
    if(named && (named[0].test(text) && norm(text.replace(named[0],'')).split(' ').every(w=>!w||stop.has(w)||['explain','describe','summarize','purpose','s','whats','demo','simulation','actually','exactly','overview'].includes(w)))) return byId.get(named[2]);
    const rated=index.map(e=>{
      const hits=words.filter(w=>e.terms.has(w));
      const exact=e.phrases.includes(text);
      const phrase=Math.max(0,...e.phrases.filter(p=>p.includes(' ')&&(' '+text+' ').includes(' '+p+' ')).map(p=>tokens(p).length));
      const coverage=hits.length/Math.max(1,words.length);
      const relevant=exact||phrase>=2||hits.length>=2&&coverage>=.39||hits.length===1&&coverage>=.45&&(group===e.group||frequencies.get(hits[0])<=2);
      const score=hits.reduce((n,w)=>n+Math.log(1+index.length/frequencies.get(w)),0)+Math.min(phrase,4)*1.15+(exact?4:0)+(group===e.group?1.9:0);
      return {e,score,relevant};
    }).filter(x=>x.relevant&&(!named||x.e.group===group||x.e.id===named[2])).sort((a,b)=>b.score-a.score);
    if(!rated.length||rated.length>1&&rated[0].score-rated[1].score<.3) return null;
    return rated[0].e;
  }
  function lookup(q,context) {
    const whole=rank(q,context);
    if(whole?.id==='demo-compare'&&!restricted.test(q)) return {picks:[whole],partial:false};
    const parts=q.split(/\s*(?:;|\?\s+(?=\S)|\band\s+(?=(?:what|how|why|where|who|when|which|can|does|did|is|do|will|could)\b)|\balso\s+(?=(?:what|how|why|where|who|when|which|can|does|did|is|do|will|could)\b))\s*/i).filter(Boolean);
    if(parts.length<2||parts.length>3) return {picks:restricted.test(q)?[]:whole?[whole]:[],partial:false};
    const split=parts.map(p=>restricted.test(p)?null:rank(p,context));
    const unique=[...new Map(split.filter(Boolean).map(e=>[e.id,e])).values()];
    return {picks:unique,partial:unique.length>0&&split.some(e=>!e)};
  }
  const excerpts={
    experience:'IT Specialist (Business Intelligence Architect)',
    education:'Master of Business Administration',
    'audit-method':'Both context and prompting changed, so any difference cannot be attributed to either alone.',
    'audit-access':'Contractors may not download raw monthly exports.',
    'audit-live':'These are three selected questions about fictional reporting policies, not a benchmark.',
    analytics:'Optional analytics starts only after you opt in.',
  };
  function render(found, label, partial=false) {
    if(found.length) previous=found;
    target.dataset.askState=found.length?'found':'unmatched';
    mode.textContent = label;
    body.textContent = found.length ? found.map(e=>e.answer).join(' ') + (partial ? ' I couldn’t find a source for the other part.' : '') :
      'I couldn’t find that in the portfolio.';
    const links = found.length ? [...new Map(found.map(e=>[e.href,e])).values()] : [];
    list.replaceChildren(...links.map(e=>{
      const li=document.createElement('li'), a=document.createElement('a');
      a.href=e.href; a.textContent=e.label; li.append(a);
      if (found.length && excerpts[e.id]) {
        const details=document.createElement('details'), summary=document.createElement('summary'), quote=document.createElement('blockquote');
        summary.textContent='Read the excerpt';quote.textContent=excerpts[e.id];details.append(summary,quote);li.append(details);
      }
      return li;
    }));
    answer.classList.remove('is-fresh');target.classList.remove('ask-replaying');
    if (window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(()=>requestAnimationFrame(()=>{answer.classList.add('is-fresh');target.classList.add('ask-replaying');}));
  }
  let busy=false;
  async function ask(raw) {
    if(busy) return;
    const q=raw.trim().slice(0,420);
    if(!q) {input.focus();return;}
    const context=previous;
    const local=lookup(q,context);
    const renderLocal=()=>render(local.picks,local.picks.length?'Portfolio match':'No clear match',local.partial);
    const renderUnavailable=(notice)=>{
      render(local.picks,notice,local.partial);
      if(!local.picks.length) body.textContent='';
    };
    if(restricted.test(q)||knowledge.sensitive(q)||knowledge.offTopic(q)) {
      const permitted=knowledge.offTopic(q)?[]:local.picks;
      render(permitted,permitted.length?'Portfolio match':'Not in the portfolio',local.partial);
      return;
    }
    busy=true;submit.disabled=true;target.dataset.askState='thinking';
    mode.textContent='Checking the portfolio…';body.textContent='';list.replaceChildren();
    const controller=new AbortController();
    let timer;
    try {
      const reply=await Promise.race([
        fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
          question:q,context:context.slice(0,3).map(e=>e.id),hints:local.picks.slice(0,3).map(e=>e.id)
        }),cache:'no-store',credentials:'same-origin',signal:controller.signal}),
        new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('timeout'));},5200);})
      ]);
      if(!reply.ok) {
        const error=await reply.json().catch(()=>null);
        if(reply.status===429&&error?.error==='quota') {
          renderUnavailable('The answer service has reached its daily limit. Try again later.');
          return;
        }
        if(reply.status===429&&error?.error==='rate') {
          renderUnavailable('Too many questions in a short time. Try again in a minute.');
          return;
        }
        throw new Error('unavailable');
      }
      const result=await reply.json();
      if(!['matched','not-covered'].includes(result?.status)||!Array.isArray(result.ids)||result.ids.length>3) throw new Error('unexpected response');
      const fromAI=[...new Set(result.ids)].map(id=>byId.get(id));
      if(fromAI.some(e=>!e)) throw new Error('unknown source');
      if(!fromAI.length) renderLocal();
      else {
        // Verified multi-part matches are not lost if the model misses a clause.
        const merged=local.picks.length>1?[...new Map([...local.picks,...fromAI].map(e=>[e.id,e])).values()].slice(0,3):fromAI;
        // Keep an explicit correct title from being replaced by a neighboring study.
        const named=mention.find(([pattern])=>pattern.test(norm(q)));
        const picks=named&&!merged.some(e=>e.group===named[1])&&local.picks.length?local.picks:merged;
        render(picks,'',local.partial&&picks.length<=local.picks.length);
      }
    } catch { renderUnavailable('The answer service is temporarily unavailable.'); }
    finally {clearTimeout(timer);busy=false;submit.disabled=false;}
  }
  form.addEventListener('submit',e=>{e.preventDefault();void ask(input.value);});
  target.dataset.askState='idle';mode.textContent='';body.textContent='';list.replaceChildren();
  form.hidden=false;
  if (privatePreview) $('[data-ask-preview]').hidden=false;
})();
