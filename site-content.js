/* Public Turner Construction Services content loader. Only published, non-private fields are read. */
(async function(){
  'use strict';
  const URL='https://mbmacrujelwvwricreys.supabase.co';
  const KEY='sb_publishable_13iZm6Phj4xQjaI-ypbBYw_7NKdeWur';
  const FALLBACK={};
  const text=(selector,value)=>{const el=document.querySelector(selector);if(el&&typeof value==='string')el.textContent=value;};
  const textInside=(root,selector,value)=>{const el=root.querySelector(selector);if(el&&typeof value==='string')el.textContent=value;};
  const safeColor=value=>/^#[0-9a-f]{6}$/i.test(String(value||''))?value:null;
  try{
    const db=window.supabase.createClient(URL,KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await db.from('turner_site_content').select('content').eq('id','public').maybeSingle();
    if(error||!data?.content)return;
    const c=data.content;
    const h=document.querySelector('.hero h1');
    if(h&&(c.heroTitle||c.heroEmphasis)){
      const title=document.createTextNode(String(c.heroTitle||'Built with care.'));
      const em=document.createElement('em');em.textContent=String(c.heroEmphasis||'Done with pride.');
      h.replaceChildren(title,document.createElement('br'),em);
    }
    text('.hero-copy',c.heroCopy);
    text('.hero-note span:last-child',c.serviceArea);
    text('.area-grid>div:first-child>p',c.serviceAreaDescription);
    text('.section#services .section-head h2',c.servicesHeading);
    text('.section#services .section-head p',c.servicesIntro);
    text('.area-grid>div:first-child h2',c.areaHeading);
    text('.area-grid>div:first-child .kicker',c.areaKicker);
    text('.area-callout strong',c.areaCalloutHeading);
    text('.area-callout p',c.areaCalloutCopy);
    text('.section#work .section-head .kicker',c.galleryKicker);
    text('.section#work .section-head h2',c.galleryHeading);
    text('.section#work .section-head p',c.galleryIntro);
    text('.section#about .kicker',c.aboutKicker);
    text('.section#about h2',c.aboutHeading);
    text('.section#about .body-copy p:nth-child(1)',c.aboutParagraph1);
    text('.section#about .body-copy p:nth-child(2)',c.aboutParagraph2);
    text('.section#about .feature-panel h3',c.featureHeading);
    text('.section#about .feature-panel p',c.featureCopy);
    text('.section#process .kicker',c.processKicker);
    text('.section#process h2',c.processHeading);
    text('.section#process .section-head p',c.processIntro);
    text('.section#faq .kicker',c.faqKicker);
    text('.section#faq h2',c.faqHeading);
    text('#estimateDialogTitle',c.estimateTitle);
    text('.estimate-modal-heading>p',c.estimateIntro);
    text('.estimate-dialog .form-card>p',c.estimateFormIntro);
    text('footer .footer-brand div',c.footerTagline);
    if(typeof c.serviceCities==='string'){
      const list=document.querySelector('.area-list');
      if(list)list.replaceChildren(...c.serviceCities.split(',').map(v=>v.trim()).filter(Boolean).map(v=>{const span=document.createElement('span');span.textContent=v;return span;}));
    }
    if(typeof c.featurePointsText==='string'){
      const list=document.querySelector('.section#about .feature-list');
      if(list)list.replaceChildren(...c.featurePointsText.split(/\r?\n/).map(v=>v.trim()).filter(Boolean).map(v=>{const li=document.createElement('li');li.textContent=v;return li;}));
    }
    const pairs=value=>String(value||'').split(/\r?\n/).map(line=>line.split('|',2).map(v=>v.trim())).filter(parts=>parts.length===2&&parts[0]&&parts[1]);
    if(typeof c.stepsText==='string')document.querySelectorAll('.section#process .step').forEach((card,i)=>{const pair=pairs(c.stepsText)[i];if(pair){textInside(card,'h3',pair[0]);textInside(card,'p',pair[1]);}});
    if(typeof c.faqsText==='string')document.querySelectorAll('.section#faq .faq').forEach((card,i)=>{const pair=pairs(c.faqsText)[i];if(pair){textInside(card,'h3',pair[0]);textInside(card,'p',pair[1]);}});
    if(Array.isArray(c.services)){
      document.querySelectorAll('.services .service').forEach((card,i)=>{
        const item=c.services[i];if(!item)return;
        const title=card.querySelector('h3'),desc=card.querySelector('p');
        if(title&&typeof item.title==='string')title.textContent=item.title;
        if(desc&&typeof item.description==='string')desc.textContent=item.description;
      });
    }
    if(c.phone){
      const digits=String(c.phone).replace(/[^+0-9]/g,'');
      document.querySelectorAll('a[href^="tel:"]').forEach(a=>a.href='tel:'+digits);
      document.querySelectorAll('a[href^="tel:"]').forEach(a=>{if(/CALL|334|\d{3}/i.test(a.textContent))a.textContent=String(c.phone);});
    }
    if(c.email){
      document.querySelectorAll('a[href^="mailto:"]').forEach(a=>{a.href='mailto:'+String(c.email);a.textContent=String(c.email);});
    }
    if(c.quoteFormEnabled===false){
      document.querySelectorAll('a[href="#estimate-modal"]').forEach(a=>{a.hidden=true;});
      const modal=document.getElementById('estimate-modal');if(modal){modal.hidden=true;modal.style.display='none';}
    }
    const accent=safeColor(c.accentColor),dark=safeColor(c.accentDark);
    if(accent)document.documentElement.style.setProperty('--green',accent);
    if(dark)document.documentElement.style.setProperty('--green-dark',dark);
    const links=c.socialLinks||{};
    const footer=document.querySelector('footer .footer-links');
    if(footer){
      for(const [label,url] of [['Facebook',links.facebook],['Nextdoor',links.nextdoor],['Instagram',links.instagram],['Google',links.google]]){
        if(typeof url==='string'&&/^https:\/\//i.test(url)){
          const a=document.createElement('a');a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';footer.append(a);
        }
      }
    }
    document.documentElement.dataset.siteContentLoaded='true';
  }catch(error){console.warn('Published site content could not be loaded.');}
})();