/* Public website content. Reads only the published record and writes text, never markup. */
(async()=>{
  'use strict';
  const root=document.documentElement,done=()=>{root.dataset.siteContentLoaded='true';document.dispatchEvent(new Event('tcs-content'));};
  try{
    const db=window.supabase.createClient('https://mbmacrujelwvwricreys.supabase.co','sb_publishable_13iZm6Phj4xQjaI-ypbBYw_7NKdeWur',{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await db.from('turner_site_content').select('content').eq('id','public').maybeSingle();
    if(error||!data?.content)return done();
    const c=data.content,p=c.page||{};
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
