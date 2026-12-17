/* Owner-only editor for the public website's published content. */
(function(){
  'use strict';
  const defaults={
    heroTitle:'Built with care.',heroEmphasis:'Done with pride.',
    heroCopy:'From decks and screen rooms to repairs and remodeling, get dependable help for the projects that make your house feel more like home.',
    phone:'334-322-6149',email:'joeyturner742@gmail.com',
    serviceArea:'Prattville · Montgomery · Wetumpka',
    serviceAreaDescription:'Based around the Prattville area and serving nearby communities. If you are not sure whether your location is covered, just give us a call.',
    servicesHeading:'Practical solutions. Quality improvements.',
    servicesIntro:"Whether you are improving your outdoor living space or tackling a repair inside the house, let's talk about what you need.",
    areaHeading:'Local projects. Personal service.',areaKicker:'Proud to serve the River Region',
    areaCalloutHeading:'Have a project in mind?',areaCalloutCopy:"Let's talk about what you need and where the work is located.",
    serviceCities:'Prattville, Montgomery, Wetumpka, Autauga County, Elmore County, Surrounding areas',
    galleryKicker:'Completed projects',galleryHeading:'Real Work. Personally Completed.',galleryIntro:'Every photo in this gallery shows a real project personally completed by the owner of Turner Construction Services, from start to finish—not stock or borrowed project photos.',
    aboutKicker:'The Turner approach',aboutHeading:'Your home deserves attention to the details.',
    aboutParagraph1:'Choosing someone to work on your home is a big decision. The goal at Turner Construction Services is simple: understand the job, communicate clearly, and take pride in the finished work.',
    aboutParagraph2:'From the first conversation through the final details, your project should be treated with care and respect.',
    featureHeading:'Good work starts with a clear plan.',featureCopy:'Every project is different. We take time to understand the work you have in mind before discussing the next steps.',
    featurePointsText:'Talk through your project and priorities\nReview measurements, photos and details\nDiscuss the scope and estimate\nKeep communication clear as work moves forward',
    processKicker:'Simple process',processHeading:'Getting started is easy.',processIntro:'Tell us what you have in mind. We will take it from there and discuss the best next step.',
    stepsText:'Tell us about the job | Call or send a request with a description, project location and any measurements or photos you have.\nReview the details | We can discuss the work, clarify the scope and determine what information is needed to prepare an estimate.\nDiscuss your estimate | Review the proposed work and pricing so expectations are clear before moving ahead.',
    faqKicker:'A few helpful answers',faqHeading:'Frequently asked questions.',
    faqsText:'What areas do you serve? | Prattville, Montgomery, Wetumpka and nearby communities in Autauga and Elmore counties. Contact us to confirm your location.\nWhat kind of projects do you take on? | Decks and porches, screen rooms, patio covers, fencing, roofing and siding work, carpentry, repairs and remodeling.\nWhat should I include in an estimate request? | Share your name, best phone number, project location and a description of the work. Measurements and photos are helpful too.\nCan I call instead of using the form? | Absolutely. Call 334-322-6149 and tell us a little about your project.',
    estimateTitle:'Request an Estimate',estimateIntro:'Tell us about your project and attach photos. Your request goes directly to Turner Construction Services.',
    estimateFormIntro:'Fill in what you can. Required fields are marked with an asterisk.',footerTagline:'Quality Work. Honest Service.',
    quoteFormEnabled:true,accentColor:'#a8e600',accentDark:'#6f9e00',
    services:[
      {title:'Deck Construction',description:'New decks, replacement boards, framing, stairs and deck upgrades.'},
      {title:'Porches',description:'Porch construction, porch repairs, handrails and covered porch improvements.'},
      {title:'Screen Rooms',description:'Screened-in outdoor spaces designed around your home and existing patio.'},
      {title:'Patio Covers',description:'Patio cover construction, shade structures and covered outdoor areas.'},
      {title:'Fences',description:'Fence installation, replacement, gate work and fence repairs.'},
      {title:'Roofing',description:'Residential roofing repairs and exterior improvement projects.'},
      {title:'Siding',description:'Siding repairs, replacement and exterior trim improvements.'},
      {title:'Carpentry & Home Repairs',description:'Practical carpentry, repair work, trim, doors and household fixes.'},
      {title:'Remodeling',description:'Room updates and residential remodeling projects, planned around the scope.'}
    ],socialLinks:{facebook:'',nextdoor:'',instagram:'',google:''}
  };
  function init(){
    const settings=document.getElementById('ownerSettings');
    if(!settings||settings.dataset.siteEditorReady==='1')return;
    settings.dataset.siteEditorReady='1';
    const panel=document.createElement('section');panel.className='site-editor-panel';panel.id='publicWebsiteEditor';
    panel.innerHTML='<h2>Edit Public Website</h2><p class="meta">Changes here update the live public website after you save. Customer requests, private jobs and documents are not part of this editor.</p><form id="siteContentForm" novalidate>'+
      '<div class="site-editor-grid">'+
      field('heroTitle','Main headline','text')+field('heroEmphasis','Highlighted headline','text')+
      field('heroCopy','Homepage introduction','textarea')+field('serviceArea','Service area line','text')+
      field('phone','Business phone','tel')+field('email','Public business email','email')+
      field('servicesHeading','Services section heading','text')+field('servicesIntro','Services introduction','textarea')+
      field('areaKicker','Service area small heading','text')+field('areaHeading','Service area heading','text')+
      field('serviceAreaDescription','Service area description','textarea')+field('areaCalloutHeading','Service area callout heading','text')+
      field('areaCalloutCopy','Service area callout text','textarea')+
      field('serviceCities','Service-area locations (comma-separated)','textarea')+
      '</div><h3>About the business</h3><div class="site-editor-grid">'+
      field('aboutKicker','About section label','text')+field('aboutHeading','About heading','text')+
      field('aboutParagraph1','About paragraph one','textarea')+field('aboutParagraph2','About paragraph two','textarea')+
      field('featureHeading','Feature panel heading','text')+field('featureCopy','Feature panel introduction','textarea')+
      field('featurePointsText','Feature panel bullet points (one per line)','textarea')+
      '</div><h3>Project gallery introduction</h3><div class="site-editor-grid">'+
      field('galleryKicker','Gallery label','text')+field('galleryHeading','Gallery heading','text')+field('galleryIntro','Gallery introduction','textarea')+
      '</div><h3>How it works</h3><div class="site-editor-grid">'+
      field('processKicker','Process label','text')+field('processHeading','Process heading','text')+field('processIntro','Process introduction','textarea')+
      field('stepsText','Three steps (one per line: title | description)','textarea')+
      '</div><h3>Frequently asked questions</h3><div class="site-editor-grid">'+
      field('faqKicker','FAQ label','text')+field('faqHeading','FAQ heading','text')+field('faqsText','Questions and answers (one per line: question | answer)','textarea')+
      '</div><h3>Estimate form and footer</h3><div class="site-editor-grid">'+
      field('estimateTitle','Estimate form title','text')+field('estimateIntro','Estimate form introduction','textarea')+field('estimateFormIntro','Estimate form helper text','textarea')+field('footerTagline','Footer tagline','text')+
      '</div><h3>Services</h3><div id="siteServicesEditor" class="site-services-editor"></div>'+
      '<h3>Brand appearance</h3><div class="site-editor-grid">'+field('accentColor','Main brand accent (hex)','text')+field('accentDark','Dark accent (hex)','text')+'</div>'+
      '<h3>Social links</h3><div class="site-editor-grid">'+field('facebook','Facebook URL','url','social')+field('nextdoor','Nextdoor URL','url','social')+field('instagram','Instagram URL','url','social')+field('google','Google Business URL','url','social')+'</div>'+
      '<label class="site-editor-toggle"><input id="siteQuoteEnabled" type="checkbox"> Show the public estimate request form</label>'+
      '<div class="site-editor-actions"><button type="submit" id="saveSiteContent">SAVE PUBLIC WEBSITE CHANGES</button><button type="button" class="secondary" id="reloadSiteContent">RELOAD SAVED CONTENT</button></div><p id="siteContentStatus" class="status" role="status" aria-live="polite"></p></form>';
    settings.append(panel);
    const style=document.createElement('style');style.textContent='.site-editor-panel{margin-top:22px;padding:18px;border:1px solid #dce3d7;border-radius:10px;background:#fbfcf9}.site-editor-panel h2{margin:0 0 6px}.site-editor-panel h3{margin:22px 0 10px;font-size:14px}.site-editor-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.site-editor-field{min-width:0}.site-editor-field label{display:block;font-size:11px;font-weight:800;margin:10px 0 5px}.site-editor-field input,.site-editor-field textarea{width:100%;max-width:none;padding:10px;border:1px solid #cbd5c5;border-radius:5px;background:#fff;color:#172116}.site-editor-field textarea{min-height:78px;resize:vertical}.site-services-editor{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.site-service-edit{padding:10px;border:1px solid #dce3d7;border-radius:7px;background:#fff}.site-service-edit strong{display:block;font-size:12px;margin-bottom:5px}.site-service-edit input,.site-service-edit textarea{width:100%;max-width:none;margin:4px 0;padding:9px;border:1px solid #cbd5c5;border-radius:5px}.site-service-edit textarea{min-height:70px}.site-editor-toggle{display:flex;align-items:center;gap:10px;margin:20px 0;font-size:13px;font-weight:800}.site-editor-toggle input{width:20px;height:20px}.site-editor-actions{display:flex;gap:9px;flex-wrap:wrap}.site-editor-actions button{margin:0}.site-editor-panel .status{min-height:22px}@media(max-width:600px){.site-editor-grid,.site-services-editor{grid-template-columns:1fr}.site-editor-panel{padding:13px}}';document.head.append(style);
    function field(key,label,type,group){return '<div class="site-editor-field"><label for="site_'+key+'">'+label+'</label>'+(type==='textarea'?'<textarea id="site_'+key+'" data-key="'+key+'"></textarea>':'<input id="site_'+key+'" type="'+type+'" data-key="'+key+'" '+(group?'data-group="'+group+'"':'')+' maxlength="300">')+'</div>';}
    const status=document.getElementById('siteContentStatus');
    function say(message){status.textContent=message;}
    function fill(c){
      const v={...defaults,...(c||{})};
      settings.querySelectorAll('[data-key]').forEach(el=>{const k=el.dataset.key;el.value=el.dataset.group==='social'?(v.socialLinks?.[k]||''):(v[k]??'');});
      document.getElementById('siteQuoteEnabled').checked=v.quoteFormEnabled!==false;
      const target=document.getElementById('siteServicesEditor');target.replaceChildren();
      defaults.services.forEach((base,i)=>{
        const item=v.services?.[i]||base,box=document.createElement('div');box.className='site-service-edit';
        const title=document.createElement('strong');title.textContent='Service '+(i+1);
        const name=document.createElement('input');name.type='text';name.maxLength=100;name.value=item.title||'';name.dataset.serviceTitle=String(i);
        const desc=document.createElement('textarea');desc.maxLength=500;desc.value=item.description||'';desc.dataset.serviceDescription=String(i);
        box.append(title,name,desc);target.append(box);
      });
    }
    async function load(){
      if(typeof currentUser==='undefined'||!currentUser){say('Sign in to load website settings.');return;}
      say('Loading saved website content…');
      const {data,error}=await client.from('turner_site_content').select('content').eq('id','public').maybeSingle();
      if(error){say('Could not load website settings. Check the owner account permissions.');return;}
      fill(data?.content||defaults);say('Saved website content loaded.');
    }
    document.getElementById('reloadSiteContent').addEventListener('click',load);
    document.getElementById('siteContentForm').addEventListener('submit',async event=>{
      event.preventDefault();
      if(typeof currentUser==='undefined'||!currentUser){say('Owner sign-in is required before saving.');return;}
      const button=document.getElementById('saveSiteContent');button.disabled=true;say('Saving public website changes…');
      try{
        const c={};
        settings.querySelectorAll('[data-key]').forEach(el=>{const k=el.dataset.key;if(el.dataset.group==='social'){c.socialLinks??={};c.socialLinks[k]=el.value.trim();}else c[k]=el.value.trim();});
        c.quoteFormEnabled=document.getElementById('siteQuoteEnabled').checked;
        c.services=Array.from({length:9},(_,i)=>({title:document.querySelector('[data-service-title="'+i+'"]').value.trim(),description:document.querySelector('[data-service-description="'+i+'"]').value.trim()}));
        if(!/^#[0-9a-f]{6}$/i.test(c.accentColor)||!/^#[0-9a-f]{6}$/i.test(c.accentDark))throw new Error('Brand colors must use the six-digit hex format, such as #a8e600.');
        if(!/^\+?[0-9() .-]{7,24}$/.test(c.phone))throw new Error('Enter a valid business phone number.');
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))throw new Error('Enter a valid public email address.');
        for(const k of ['facebook','nextdoor','instagram','google'])if(c.socialLinks[k]&&!/^https:\/\//i.test(c.socialLinks[k]))throw new Error('Social links must start with https://.');
        const {error}=await client.from('turner_site_content').upsert({id:'public',content:c,updated_at:new Date().toISOString()},{onConflict:'id'});
        if(error)throw error;
        say('Website content saved. The public website will display the changes when it reloads.');
      }catch(error){say(error?.message||'Website content could not be saved.');}
      finally{button.disabled=false;}
    });
    settings.addEventListener('click',event=>{if(event.target.closest('[data-owner-action]'))return;});
    const observer=new MutationObserver(()=>{if(!settings.classList.contains('hidden')&&currentUser&&!panel.dataset.loaded){panel.dataset.loaded='1';load();}if(!currentUser)panel.dataset.loaded='';});
    observer.observe(settings,{attributes:true,attributeFilter:['class']});
    if(currentUser)load();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();