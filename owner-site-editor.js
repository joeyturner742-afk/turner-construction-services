/* Owner-only editor for the public website. Words saved for the older design are kept, not erased. */
(()=>{
  'use strict';
  const words={
    headline:['Big headline','Need a deck, a porch or a repair? Text me a picture.',120],
    intro:['Words under the headline',"I'm Joey Turner. I build and fix homes around Prattville, Montgomery and Wetumpka.",300],
    towns:['Where I work','Prattville, Montgomery, Wetumpka, and around Autauga and Elmore counties.',300],
    license:['License number (shows at the bottom)','',60]
  };
  const links={google:['Google review link','https://g.page/r/CQ-LyRkoZKXOEBM/review'],facebook:['Facebook page link','https://www.facebook.com/profile.php?id=61596901358162'],nextdoor:['Nextdoor page link','https://nextdoor.com/page/turner-construction-services-llc-prattville-al']};
  const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n;};
  function init(){
    const settings=document.getElementById('ownerSettings');
    if(!settings||settings.dataset.siteEditorReady==='1')return;
    settings.dataset.siteEditorReady='1';
    const inputs={},form=el('form',{id:'siteContentForm',noValidate:true}),status=el('p',{id:'siteContentStatus',className:'status'});status.setAttribute('role','status');
    const say=t=>{status.textContent=t;};
    const add=(key,label,long,max)=>{const i=el(long?'textarea':'input',{id:'site_'+key,maxLength:max||300});if(long)i.rows=3;inputs[key]=i;form.append(el('label',{htmlFor:i.id},label,i));};
    form.append(el('button',{type:'submit',id:'saveSiteContentTop',textContent:'Save to my website'}));
    for(const [k,[label,,max]] of Object.entries(words))add(k,label,k==='intro'||k==='towns',max);
    add('phone','Business phone',false,24);
    form.append(el('h3',{textContent:'Customer reviews'}),el('p',{className:'meta',textContent:'Only put real reviews here, in the words they gave you. Ask before you use a name.'}));
    for(let i=1;i<=3;i++){add('review'+i,'Review '+i,true,500);add('reviewer'+i,'First name and town',false,80);}
    form.append(el('h3',{textContent:'My pages'}));
    for(const [k,[label]] of Object.entries(links))add(k,label,false,300);
    const on=el('input',{type:'checkbox',id:'siteQuoteEnabled',checked:true});on.style.cssText='display:inline-block;width:24px;height:24px;margin:0 10px 0 0;vertical-align:middle';
    const save=el('button',{type:'submit',id:'saveSiteContent',textContent:'Save to my website'});
    form.append(el('label',{},on,'Show the request form'),save,status);
    settings.append(el('section',{id:'publicWebsiteEditor',className:'owner-tool settings-card'},el('h2',{textContent:'Edit my website'}),el('p',{className:'meta',textContent:'What you save here shows on your public website right away.'}),form));
    let saved=null;
    function fill(c){
      const p=c.page||{},s=c.socialLinks||{};
      for(const [k,[,start]] of Object.entries(words))inputs[k].value=p[k]||start;
      inputs.phone.value=c.phone||'334-322-6149';
      for(const [k,[,start]] of Object.entries(links))inputs[k].value=s[k]||start;
      for(let i=1;i<=3;i++){const r=p.reviews?.[i-1]||{};inputs['review'+i].value=r.text||'';inputs['reviewer'+i].value=r.name||'';}
      on.checked=c.quoteFormEnabled!==false;
    }
    async function load(){
      if(typeof currentUser==='undefined'||!currentUser)return;
      say('Loading…');saved=null;
      const {data,error}=await client.from('turner_site_content').select('content').eq('id','public').maybeSingle();
      if(error){say('Your website words could not load. Close this and open it again.');return;}
      saved=data?.content||{};fill(saved);say('');
    }
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(typeof currentUser==='undefined'||!currentUser){say('Sign in first.');return;}
      if(!saved){say('Wait for your saved words to load, then try again.');return;}
      const v=k=>inputs[k].value.trim(),digits=v('phone').replace(/\D/g,'');
      if(!v('headline')){say('The headline cannot be blank.');return;}
      if(!(digits.length===10||(digits.length===11&&digits[0]==='1'))){say('Check the phone number. It needs 10 numbers.');return;}
      for(const k of Object.keys(links))if(v(k)&&!/^https:\/\//i.test(v(k))){say(links[k][0]+' must start with https://');return;}
      const reviews=[];
      for(let i=1;i<=3;i++){if(v('review'+i)&&!v('reviewer'+i)){say('Add a first name for review '+i+'.');return;}if(v('review'+i))reviews.push({text:v('review'+i),name:v('reviewer'+i)});}
      const page={...(saved.page||{}),reviews};for(const k of Object.keys(words))page[k]=v(k);
      const socialLinks={...(saved.socialLinks||{})};for(const k of Object.keys(links))socialLinks[k]=v(k);
      const content={...saved,phone:v('phone'),page,socialLinks,quoteFormEnabled:on.checked};
      save.disabled=true;say('Saving…');
      const {error}=await client.from('turner_site_content').upsert({id:'public',content,updated_at:new Date().toISOString()},{onConflict:'id'});
      save.disabled=false;
      if(error){say('That did not save. Try again.');return;}
      saved=content;say('Saved. Your website shows it the next time it opens.');
    });
    fill({});
    new MutationObserver(()=>{if(!settings.classList.contains('hidden')&&!saved)load();}).observe(settings,{attributes:true,attributeFilter:['class']});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
