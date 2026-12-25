/* Owner tools: Today, calculator, notes, materials and money owed. Private; loads only after sign-in. */
(()=>{
  'use strict';
  const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids.filter(k=>k!=null));return n;};
  const usd=n=>Number(n||0).toLocaleString('en-US',{style:'currency',currency:'USD'});
  const btn=(text,run,cls='secondary')=>{const b=el('button',{type:'button',className:cls,textContent:text});b.addEventListener('click',run);return b;};
  const link=(text,href)=>el('a',{className:'tool-link',textContent:text,href});
  const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  const phone=v=>{const d=String(v||'').replace(/\D/g,'');return d.length===10?'+1'+d:d.length===11?'+'+d:'';};
  const show=id=>window.showOwnerView&&window.showOwnerView(id);
  const views={};
  function view(id,title,about){const s=el('section',{id,className:'panel owner-tool hidden'},el('h2',{textContent:title}),about?el('p',{className:'meta',textContent:about}):null);const body=el('div'),status=el('p',{className:'status'});status.setAttribute('role','status');s.append(body,status);views[id]={s,body,say:t=>{status.textContent=t;}};return s;}

  /* ---------- Today ---------- */
  const nextStep={New:['I talked to them','Contacted'],Contacted:['I sent a price','Quoted'],Quoted:['Job is done','Completed']};
  function jobCard(row){
    const flagged=row.security_status==='flagged',card=el('div',{className:'tool-card'}),acts=el('div',{className:'tool-acts'}),tel=phone(row.phone);
    card.append(el('b',{textContent:row.customer_name||'Customer'}),el('small',{textContent:[row.project_type,row.project_location].filter(Boolean).join(', ')}));
    if(flagged)card.append(el('p',{textContent:'Held for a safety check. Open it to review.'}));
    else{
      if(row.details)card.append(el('p',{textContent:String(row.details).slice(0,180)+(String(row.details).length>180?'…':'')}));
      if(tel)acts.append(link('Call','tel:'+tel),link('Text','sms:'+tel));
      const step=nextStep[row.status];
      if(step)acts.append(btn(step[0],async event=>{const b=event.currentTarget;b.disabled=true;const {error}=await client.from('turner_customer_requests').update({status:step[1]}).eq('id',row.id);if(error){b.disabled=false;views.ownerToday.say('That did not save. Try again.');return;}loadToday();},''));
    }
    acts.append(btn('Open',()=>{show('customerRequestsPanel');if(typeof openRequestDetail==='function')openRequestDetail(row);}));
    card.append(acts);return card;
  }
  async function loadToday(){
    if(!currentUser)return;
    const v=views.ownerToday;v.say('Loading…');
    const [req,cal,owed]=await Promise.all([
      client.from('turner_customer_requests').select('*').in('status',['New','Contacted','Quoted']).order('created_at',{ascending:false}).limit(200),
      client.from('turner_owner_calendar_events').select('id,title,event_date,contact_name').eq('event_date',today()).order('created_at',{ascending:true}),
      client.from('turner_owner_items').select('amount').eq('kind','owed').eq('done',false).eq('trashed',false)
    ]);
    if(req.error){v.say('Your requests could not load. Tap Today to try again.');return;}
    const rows=req.data||[],by=s=>rows.filter(r=>r.status===s),out=[];
    const tiles=el('div',{className:'tool-tiles'});
    for(const [n,t] of [[by('New').length,'New'],[by('Contacted').length,'Need a price'],[by('Quoted').length,'Waiting on answer']])tiles.append(el('div',{},el('strong',{textContent:String(n)}),t));
    out.push(tiles);
    const group=(title,list,empty)=>{out.push(el('h3',{textContent:title}));if(!list.length)out.push(el('p',{className:'meta',textContent:empty}));list.slice(0,10).forEach(r=>out.push(jobCard(r)));};
    group('Answer these first',by('New'),'All caught up.');
    group('Need a price',by('Contacted'),'Nobody waiting on a price.');
    group('Waiting on their answer',by('Quoted'),'Nobody waiting.');
    out.push(el('h3',{textContent:'On your calendar today'}));
    const events=cal.data||[];
    if(!events.length)out.push(el('p',{className:'meta',textContent:cal.error?'Your calendar could not load.':'Nothing today.'}));
    events.forEach(e=>out.push(el('div',{className:'tool-card'},el('b',{textContent:e.title||'Calendar entry'}),e.contact_name?el('small',{textContent:e.contact_name}):null)));
    if(!owed.error&&owed.data?.length)out.push(el('h3',{textContent:'Money owed to you'}),el('p',{textContent:usd(owed.data.reduce((a,r)=>a+Number(r.amount||0),0))}));
    v.body.replaceChildren(...out);v.say('');
  }

  /* ---------- Calculator ---------- */
  function mountCalculator(){
    const box=views.ownerCalculator.body,screen=el('div',{className:'calc-screen',textContent:'0'});screen.setAttribute('aria-live','polite');
    let now='0',list=[],fresh=true;
    const fix=n=>Number.isFinite(n)?String(+n.toFixed(8)):'Error';
    const work=t=>{t=[...t];for(let i=1;i<t.length;)if(t[i]==='×'||t[i]==='÷')t.splice(i-1,3,t[i]==='×'?t[i-1]*t[i+1]:t[i+1]===0?NaN:t[i-1]/t[i+1]);else i+=2;let r=t[0];for(let i=1;i<t.length;i+=2)r=t[i]==='+'?r+t[i+1]:r-t[i+1];return r;};
    const press=k=>{
      if(now==='Error'){now='0';list=[];fresh=true;}
      const last=list[list.length-1];
      if(/^\d$/.test(k)){now=fresh||now==='0'?k:now.length<14?now+k:now;fresh=false;}
      else if(k==='.'){if(fresh){now='0.';fresh=false;}else if(!now.includes('.'))now+='.';}
      else if(k==='C'){now='0';list=[];fresh=true;}
      else if(k==='⌫')now=fresh||now.length<2?'0':now.slice(0,-1);
      else if(k==='%'){now=fix(last==='+'||last==='−'?work(list.slice(0,-1))*+now/100:+now/100);fresh=false;}
      else if(k==='='){if(list.length){now=fix(work([...list,+now]));list=[];}fresh=true;}
      else{if(fresh&&list.length)list[list.length-1]=k;else list.push(+now,k);fresh=true;}
      screen.textContent=[...list,...(list.length&&fresh?[]:[now])].join(' ');
    };
    const pad=el('div',{className:'calc-pad'});
    for(const k of ['C','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','=']){const b=btn(k,()=>press(k),'÷×−+'.includes(k)?'op':k==='='?'eq':'num');if(k==='⌫')b.setAttribute('aria-label','Delete last');pad.append(b);}
    const num=i=>parseFloat(String(i.value).replace(/[$,]/g,''));
    const field=(label,value='')=>{const i=el('input',{inputMode:'decimal',value});return {i,l:el('label',{},label,i)};};
    const L=field('Length in feet'),W=field('Width in feet'),X=field('Extra for waste, %','10'),C=field('My cost for materials and labor, $'),M=field('Markup, %');
    const sq=el('p',{className:'tool-result',textContent:'Type a length and width.'}),mk=el('p',{className:'tool-result',textContent:'Type your cost and markup.'});
    [L,W,X].forEach(f=>f.i.addEventListener('input',()=>{const a=num(L.i)*num(W.i);sq.textContent=a>0?+a.toFixed(1)+' sq ft. Buy for '+Math.ceil(+(a*(1+(num(X.i)||0)/100)).toFixed(6))+' sq ft.':'Type a length and width.';}));
    [C,M].forEach(f=>f.i.addEventListener('input',()=>{const c=num(C.i),m=num(M.i);mk.textContent=c>0&&m>=0?'Charge '+usd(c*(1+m/100))+'. That is '+usd(c*m/100)+' over cost.':'Type your cost and markup.';}));
    box.append(screen,pad,el('h3',{textContent:'Square feet'}),L.l,W.l,X.l,sq,el('h3',{textContent:'Add my markup'}),C.l,M.l,mk);
  }

  /* ---------- Notes, materials, money owed ---------- */
  const kinds={
    ownerNotes:{kind:'note',first:'New note',long:true,second:'For who (optional)',add:'Save note',empty:'No notes yet.'},
    ownerMaterials:{kind:'material',first:'Add something to buy',second:'For which job (optional)',add:'Add to list',empty:'Nothing on the list.',done:['Got it','Put back on the list']},
    ownerOwed:{kind:'owed',first:'Who owes you',second:'For what (optional)',money:true,add:'Add',empty:'Nobody owes you right now.',done:['Mark paid','Mark not paid']}
  };
  function mountList(id){
    const k=kinds[id],v=views[id];
    const a=el(k.long?'textarea':'input',{maxLength:k.long?4000:200,required:true}),b=el('input',{maxLength:200}),m=k.money?el('input',{inputMode:'decimal',required:true}):null;
    if(k.long)a.rows=3;
    const save=el('button',{type:'submit',textContent:k.add}),form=el('form',{className:'tool-card'},el('label',{},k.first,a),m?el('label',{},'How much, $',m):null,el('label',{},k.second,b),save);
    v.list=el('div');v.body.append(form,v.list);
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(!a.value.trim())return;
      const amount=m?Number(m.value.replace(/[$,\s]/g,'')):null;
      if(m&&!(amount>=0&&m.value.trim())){v.say('Type the amount as a number, like 250.');return;}
      save.disabled=true;
      const {error}=await client.from('turner_owner_items').insert({kind:k.kind,title:a.value.trim(),who:b.value.trim(),amount});
      save.disabled=false;
      if(error){v.say('That did not save. Your words are still here, so try again.');return;}
      form.reset();loadList(id);
    });
  }
  async function loadList(id){
    if(!currentUser)return;
    const k=kinds[id],v=views[id];
    const {data,error}=await client.from('turner_owner_items').select('*').eq('kind',k.kind).order('created_at',{ascending:false}).limit(500);
    if(error){v.list.replaceChildren();v.say(/does not exist|schema cache/i.test(error.message||'')?'This tool is not turned on yet.':'This could not load. Try again.');return;}
    const change=async(row,patch)=>{const r=await client.from('turner_owner_items').update({...patch,updated_at:new Date().toISOString()}).eq('id',row.id);if(r.error){v.say('That did not save. Try again.');return;}loadList(id);};
    const live=(data||[]).filter(r=>!r.trashed),trash=(data||[]).filter(r=>r.trashed),out=[];
    if(k.money)out.push(el('p',{className:'tool-result',textContent:'Still owed: '+usd(live.filter(r=>!r.done).reduce((n,r)=>n+Number(r.amount||0),0))}));
    if(!live.length)out.push(el('p',{className:'meta',textContent:k.empty}));
    live.sort((x,y)=>x.done-y.done).forEach(r=>{
      const acts=el('div',{className:'tool-acts'});
      if(k.done)acts.append(btn(k.done[r.done?1:0],()=>change(r,{done:!r.done}),r.done?'secondary':''));
      acts.append(btn('Trash',()=>change(r,{trashed:true})));
      out.push(el('div',{className:'tool-card'+(r.done?' is-done':'')},el('b',{textContent:r.title}),k.money?el('span',{className:'tool-money',textContent:usd(r.amount)}):null,r.who?el('small',{textContent:r.who}):null,acts));
    });
    if(trash.length){const d=el('details',{},el('summary',{textContent:'Trash ('+trash.length+')'}));trash.forEach(r=>d.append(el('div',{className:'tool-card'},el('b',{textContent:r.title}),el('div',{className:'tool-acts'},btn('Put back',()=>change(r,{trashed:false}),'')))));out.push(d);}
    v.list.replaceChildren(...out);v.say('');
  }

  function mount(){
    const main=document.getElementById('ownerMain');if(!main||document.getElementById('ownerToday'))return;
    main.append(view('ownerToday','Today','Who needs you first.'),view('ownerCalculator','Calculator'),view('ownerNotes','Notes'),view('ownerMaterials','Materials list'),view('ownerOwed','Who owes me'));
    mountCalculator();Object.keys(kinds).forEach(mountList);
    const bar=el('nav',{className:'owner-bar'});bar.setAttribute('aria-label','Quick menu');
    for(const [text,id] of [['Today','ownerToday'],['Inbox','customerRequestsPanel'],['Calendar','ownerCalendar'],['Documents','ownerDocuments']]){const b=btn(text,()=>show(id),'');b.dataset.bar=id;bar.append(b);}
    bar.append(btn('More',event=>{event.stopPropagation();document.getElementById('ownerMenuToggle')?.click();},''));
    document.getElementById('workspace').append(bar);
    show('ownerToday');if(typeof ownerViewHistory!=='undefined')ownerViewHistory.length=0;
  }
  window.TCSToolShown=id=>{
    document.querySelectorAll('[data-bar]').forEach(b=>{if(b.dataset.bar===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    if(id==='ownerToday')loadToday();else if(kinds[id])loadList(id);
  };
  window.TCSToolsRefresh=loadToday;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
