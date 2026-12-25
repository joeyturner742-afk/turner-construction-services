/* Public website content. Reads only the published record and writes text, never markup. */
(async()=>{
  'use strict';
  const root=document.documentElement,done=()=>{root.dataset.siteContentLoaded='true';document.dispatchEvent(new Event('tcs-content'));};
  /* Colors the owner picked. Text on them stays readable. */
  const hex=/^#[0-9a-f]{6}$/i,lum=x=>{const c=[1,3,5].map(k=>{const v=parseInt(x.slice(k,k+2),16)/255;return v<=.04?v/12.92:((v+.055)/1.055)**2.4;});return .2126*c[0]+.7152*c[1]+.0722*c[2];},on=x=>hex.test(x||'')&&1.05/(lum(x)+.05)<4.5?'#141414':'#ffffff';
  const colors=t=>{
    for(const [key,name] of [['accent','--red'],['dark','--lake'],['background','--sky']])hex.test(t[key]||'')?root.style.setProperty(name,t[key]):root.style.removeProperty(name);
    let tag=document.getElementById('ownerColors');if(!tag){tag=document.createElement('style');tag.id='ownerColors';document.head.append(tag);}
    tag.textContent=hex.test(t.accent||'')||hex.test(t.dark||'')?'.go:not(.o):not(.l),.end,.ab span{color:'+on(t.accent)+'}.hero,.top,.top a,#agents h2,.ch label:has(:checked){color:'+on(t.dark)+'}'+(on(t.dark)==='#141414'?'.hero p,#agents p{color:#333}':''):'';
  };
  /* The owner's dashboard shows this page in a frame so changes can be seen before they are saved. */
  if(window.parent!==window){const was={};addEventListener('message',event=>{
    const t=event.origin===location.origin&&event.source===window.parent&&event.data&&event.data.turner;if(!t)return;
    colors(t);for(const key of ['headline','intro'])document.querySelectorAll('[data-c="'+key+'"]').forEach(el=>{was[key]??=el.textContent;el.textContent=typeof t[key]==='string'&&t[key].trim()?t[key].trim():was[key];});
  });}
  try{
    const db=window.supabase.createClient('https://mbmacrujelwvwricreys.supabase.co','sb_publishable_13iZm6Phj4xQjaI-ypbBYw_7NKdeWur',{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await db.from('turner_site_content').select('content').eq('id','public').maybeSingle();
    if(error||!data?.content)return done();
    const c=data.content,p=c.page||{};
    colors(p);
    /* "page" holds words for this design. Words saved for the older design are left alone. */
    for(const key of ['headline','intro','towns'])if(typeof p[key]==='string'&&p[key].trim())document.querySelectorAll('[data-c="'+key+'"]').forEach(el=>{el.textContent=p[key].trim();});
    const digits=String(c.phone||'').replace(/\D/g,'');
    if(digits.length===10||digits.length===11){
      const full='+'+(digits.length===10?'1':'')+digits;root.dataset.phone=full;
      document.querySelectorAll('[data-phone]').forEach(el=>{if(el!==root)el.textContent=String(c.phone).trim();});
      document.querySelectorAll('a[href^="tel:"]').forEach(a=>{a.href='tel:'+full;});
      document.querySelectorAll('a[href^="sms:"]').forEach(a=>{a.href=a.href.replace(/^sms:[^?]*/,'sms:'+full);});
    }
    for(const [key,url] of Object.entries(c.socialLinks||{}))if(typeof url==='string'&&/^https:\/\//i.test(url))document.querySelectorAll('[data-link="'+CSS.escape(key)+'"]').forEach(a=>{a.href=url;});
    if(typeof p.license==='string'&&p.license.trim())document.getElementById('license').textContent=' · License '+p.license.trim();
    const reviews=(Array.isArray(p.reviews)?p.reviews:[]).filter(r=>r&&String(r.text||'').trim()&&String(r.name||'').trim()).slice(0,3);
    if(reviews.length){
      document.getElementById('reviewHead').textContent='What customers say';
      document.getElementById('noReviews').hidden=true;
      document.getElementById('reviews').replaceChildren(...reviews.map(r=>{const f=document.createElement('figure'),t=document.createElement('div'),n=document.createElement('figcaption');t.textContent=String(r.text).trim();n.textContent=String(r.name).trim();f.append(t,n);return f;}));
    }
    if(c.quoteFormEnabled===false){document.getElementById('request').hidden=true;document.querySelectorAll('a[href="#request"]').forEach(a=>{a.hidden=true;});}
  }catch(error){console.warn('Published site content could not be loaded.');}
  done();
})();
