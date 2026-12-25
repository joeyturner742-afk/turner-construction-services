/* Two-step sign-in for the Turner owner dashboard (authenticator app codes). */
window.tcsTwoStep=(()=>{
  let pending=null;
  const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n;};
  const api=()=>client.auth.mfa;
  async function verified(){const {data,error}=await api().listFactors();if(error)throw error;return (data?.totp||[]).filter(f=>f.status==='verified');}
  async function check(factorId,code){
    const {error}=await api().challengeAndVerify({factorId,code});
    if(error)throw error;
  }
  function ask(factors){
    return new Promise(resolve=>{
      const input=el('input',{type:'text',inputMode:'numeric',autocomplete:'one-time-code',maxLength:6,id:'tcsTwoStepCode'});
      const status=el('p',{className:'meta'});status.setAttribute('role','status');
      const go=el('button',{type:'submit',textContent:'VERIFY CODE'}),out=el('button',{type:'button',className:'secondary',textContent:'SIGN OUT'});
      const form=el('form',{className:'panel'},el('h2',{textContent:'Enter your 6-digit code'}),el('p',{textContent:'Open your authenticator app and type the code for Turner Owner.'}),el('label',{htmlFor:'tcsTwoStepCode',textContent:'Code'}),input,go,out,status);
      form.style.cssText='width:min(420px,100%);margin:auto';
      const cover=el('div',{id:'tcsTwoStepGate'},form);
      cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label','Two-step sign-in');
      cover.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#101510;display:grid;padding:18px;overflow:auto';
      const done=value=>{cover.remove();resolve(value);};
      form.addEventListener('submit',async event=>{
        event.preventDefault();const code=input.value.replace(/\D/g,'');
        if(code.length!==6){status.textContent='Enter all 6 numbers.';return;}
        go.disabled=true;status.textContent='Checking code…';
        let ok=false;
        for(const factor of factors){try{await check(factor.id,code);ok=true;break;}catch(error){/* try the next authenticator */}}
        if(ok){done(true);window.dispatchEvent(new Event('tcs-two-step-passed'));return;}
        go.disabled=false;input.value='';input.focus();status.textContent='That code did not work. Wait for a new code and try again.';
      });
      out.addEventListener('click',async()=>{await client.auth.signOut();done(false);});
      document.body.append(cover);input.focus();
    });
  }
  /* Resolves true only when this session has passed every step the account requires. */
  function ensure(){
    if(pending)return pending;
    pending=(async()=>{
      try{
        const {data,error}=await api().getAuthenticatorAssuranceLevel();
        if(error||!data)return false;
        if(data.currentLevel==='aal2'||data.nextLevel!=='aal2')return true;
        const factors=await verified();
        return factors.length?await ask(factors):false;
      }catch(error){return false;}
    })().finally(()=>{pending=null;});
    return pending;
  }
  /* Silent check: never shows the code screen. */
  async function passed(){
    try{const {data,error}=await api().getAuthenticatorAssuranceLevel();return !error&&!!data&&(data.currentLevel==='aal2'||data.nextLevel!=='aal2');}
    catch(error){return false;}
  }
  async function render(card){
    card.replaceChildren(el('h3',{textContent:'TWO-STEP SIGN-IN'}));
    const status=el('p',{});status.setAttribute('role','status');
    let on=[];try{on=await verified();}catch(error){status.textContent='Could not check two-step sign-in. Refresh and try again.';card.append(status);return;}
    status.textContent=on.length?'On. '+on.length+' authenticator'+(on.length>1?'s are':' is')+' set up.':'Off. Turn it on so a stolen password alone cannot open this dashboard.';
    const start=el('button',{type:'button',textContent:on.length?'ADD A BACKUP AUTHENTICATOR':'TURN ON TWO-STEP SIGN-IN'});
    card.append(status,start);
    start.addEventListener('click',async()=>{
      start.disabled=true;status.textContent='Starting setup…';
      try{
        const {data:list}=await api().listFactors();
        for(const f of (list?.all||[]).filter(f=>f.factor_type==='totp'&&f.status==='unverified'))await api().unenroll({factorId:f.id});
        const {data,error}=await api().enroll({factorType:'totp',friendlyName:'Turner Owner '+new Date().toISOString().slice(0,16),issuer:'Turner Owner'});
        if(error)throw error;
        const img=el('img',{alt:'Setup code for your authenticator app',src:data.totp.qr_code,width:200,height:200});img.style.background='#fff';
        const key=el('code',{textContent:data.totp.secret});key.style.cssText='display:block;overflow-wrap:anywhere;padding:10px;background:#fff';
        const link=el('a',{href:data.totp.uri,textContent:'Open my authenticator app on this phone'});link.style.cssText='display:block;padding:12px 0;font-weight:800';
        const input=el('input',{type:'text',inputMode:'numeric',autocomplete:'one-time-code',maxLength:6});input.setAttribute('aria-label','6-digit code');
        const finish=el('button',{type:'button',textContent:'FINISH SETUP'});
        start.remove();status.textContent='Add this to an authenticator app, then type the 6-digit code it shows. Never share this key.';
        card.append(link,img,key,input,finish);
        finish.addEventListener('click',async()=>{
          const code=input.value.replace(/\D/g,'');if(code.length!==6){status.textContent='Enter all 6 numbers.';return;}
          finish.disabled=true;
          try{await check(data.id,code);await render(card);}catch(error){finish.disabled=false;input.value='';status.textContent='That code did not work. Wait for a new code and try again.';}
        });
      }catch(error){start.disabled=false;status.textContent='Setup could not start. '+(error?.message||'Try again.');}
    });
  }
  function mount(){const host=document.getElementById('ownerSecurity')||document.getElementById('ownerSettings');if(!host||document.getElementById('tcsTwoStepCard'))return;const card=el('section',{className:'settings-card',id:'tcsTwoStepCard'});host.append(card);render(card);}
  return {ensure,passed,mount};
})();
