/* Public Turner Construction Services content loader. Only published, non-private fields are read. */
(async function(){
  'use strict';
  const URL='https://mbmacrujelwvwricreys.supabase.co';
  const KEY='sb_publishable_13iZm6Phj4xQjaI-ypbBYw_7NKdeWur';
  const FALLBACK={};
  const text=(selector,value)=>{const el=document.querySelector(selector);if(el&&typeof value==='string')el.textContent=value;};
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
      const modal=document.getElementById('estimate-modal');if(modal)modal.hidden=true;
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