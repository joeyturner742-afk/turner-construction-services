/* Public website content. Reads only the published record and writes text, never markup. */
(async()=>{
  'use strict';
  const root=document.documentElement,done=()=>{root.dataset.siteContentLoaded='true';document.dispatchEvent(new Event('tcs-content'));};
  /* The look and words the owner picked. Only colors, listed choices and plain text are ever used. */
  const hex=/^#[0-9a-f]{6}$/i,lum=x=>{const c=[1,3,5].map(k=>{const v=parseInt(x.slice(k,k+2),16)/255;return v<=.04?v/12.92:((v+.055)/1.055)**2.4;});return .2126*c[0]+.7152*c[1]+.0722*c[2];},on=x=>1.05/(lum(x)+.05)<4.5?'#141414':'#ffffff',near=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)<1.7;
  const FONTS={figtree:'Figtree,system-ui,sans-serif',montserrat:'Montserrat,system-ui,sans-serif',oswald:'Oswald,"Arial Narrow",sans-serif',lora:'Lora,Georgia,serif',besley:'Besley,Georgia,serif',phone:'system-ui,sans-serif'};
  const SIZES={small:.9,big:1.12,biggest:1.25},SHAPES={square:'0',pill:'999px'};
  const PHOTO=/^(\.\/images\/work\/[\w-]+\.jpg|https:\/\/mbmacrujelwvwricreys\.supabase\.co\/storage\/v1\/object\/public\/turner-project-gallery\/[\w./-]+)$/;
  const words=new Map(),hero=()=>document.querySelector('.hero img');let heroWas=null;
  const look=t=>{
    const c=k=>hex.test(t[k]||'')?t[k]:'';
    for(const [key,name] of [['accent','--red'],['dark','--lake'],['background','--sky'],['paper','--w']])c(key)?root.style.setProperty(name,c(key)):root.style.removeProperty(name);
    const accent=c('accent')||'#9b1428',dark=c('dark')||'#141414',sky=c('background')||'#ecebe9',paper=c('paper')||'#ffffff';
    let css='';
    if(c('accent')||c('dark'))css+='.go:not(.o):not(.l),.end,.ab span,.tr{color:'+on(accent)+'}.end .o{color:inherit}.hero,.top,.top a,#agents h2,#agents p,.ch label:has(:checked){color:'+on(dark)+'}';
    if(c('paper')||c('background'))css+='body{color:'+on(paper)+'}#start,#request{color:'+on(sky)+'}.msg,.ch label:not(:has(:checked)),.rs figure,.card,.fm input,.fm select,.fm textarea,.f input{color:var(--ink)}.w a,.alt{color:inherit}.n li,details{border-color:currentColor}';
    if(c('paper')&&near(accent,paper))css+='.b .go:not(.o),.ab span{box-shadow:0 0 0 2px '+on(paper)+'}';
    if(lum(dark)>.4)css+='.bar .o{color:var(--ink)}';
    /* A button the same shade as what is behind it gets an outline so it still shows. */
    if(near(accent,dark))css+='.hero .go:not(.o),.top a{box-shadow:0 0 0 2px '+on(dark)+'!important}';
    if(c('text'))css+='body,.b p,.hero p,#agents p,.n p,figcaption p{color:'+c('text')+'}';
    if(c('title'))css+='main h1,main h2,main h3,summary{color:'+c('title')+'}.card h3{color:'+c('title')+'}';
    if(FONTS[t.font])css+='body,.go,input,select,textarea,button{font-family:'+FONTS[t.font]+'!important}';
    if(FONTS[t.head])css+='h1,h2,h3,.top b,summary{font-family:'+FONTS[t.head]+'!important}';
    if(SIZES[t.size])css+='main,footer{zoom:'+SIZES[t.size]+'}';
    if(t.shape in SHAPES)css+='.go{border-radius:'+SHAPES[t.shape]+'!important}';
    if(t.raised==='yes')css+='.go{box-shadow:0 6px 16px #0006!important}';
    for(const name of Array.isArray(t.hide)?t.hide:[])if(/^[a-z]+$/.test(name))css+='[data-part="'+name+'"]{display:none!important}'+(name==='request'?'a[href="#request"]{display:none!important}':'');
    let tag=document.getElementById('ownerColors');if(!tag){tag=document.createElement('style');tag.id='ownerColors';document.body.append(tag);}
    tag.textContent=css;
    const img=hero();if(img){heroWas??=img.getAttribute('src');img.setAttribute('src',PHOTO.test(t.hero||'')?t.hero:heroWas);}
    /* "words" holds any changed text. An empty box means the original words. */
    document.querySelectorAll('[data-c]').forEach(el=>{
      const k=el.dataset.c;if(!words.has(el))words.set(el,el.textContent);
      const v=['headline','intro','towns'].includes(k)?t[k]:t.words?.[k];
      const next=typeof v==='string'&&v.trim()?v.trim():words.get(el);if(el.textContent!==next)el.textContent=next;
    });
  };
  const contact=(number,license)=>{
    const digits=String(number||'').replace(/\D/g,'');
    if(digits.length===10||digits.length===11){
      const full='+'+(digits.length===10?'1':'')+digits;root.dataset.phone=full;
      document.querySelectorAll('[data-phone]').forEach(el=>{if(el!==root)el.textContent=String(number).trim();});
      document.querySelectorAll('a[href^="tel:"]').forEach(a=>{a.href='tel:'+full;});
      document.querySelectorAll('a[href^="sms:"]').forEach(a=>{a.href=a.href.replace(/^sms:[^?]*/,'sms:'+full);});
    }
    const l=document.getElementById('license');l.textContent=typeof license==='string'&&license.trim()?' · License '+license.trim():'';
  };
  let saved={};
  /* The owner's dashboard shows this page in a frame so changes can be seen before they are saved. */
  if(window.parent!==window)addEventListener('message',event=>{
    const t=event.origin===location.origin&&event.source===window.parent&&event.data&&event.data.turner;if(!t)return;
    look(t);contact(t.phone||saved.phone,t.license);done();
  });
  try{
    const db=window.supabase.createClient('https://mbmacrujelwvwricreys.supabase.co','sb_publishable_13iZm6Phj4xQjaI-ypbBYw_7NKdeWur',{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await db.from('turner_site_content').select('content').eq('id','public').maybeSingle();
    if(error||!data?.content)return done();
    const c=data.content,p=c.page||{};saved=c;
    look(p);contact(p.phone||c.phone,p.license);
    for(const [key,url] of Object.entries(c.socialLinks||{}))if(typeof url==='string'&&/^https:\/\//i.test(url))document.querySelectorAll('[data-link="'+CSS.escape(key)+'"]').forEach(a=>{a.href=url;});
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
