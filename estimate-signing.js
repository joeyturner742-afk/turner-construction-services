(()=>{
const API='https://mbmacrujelwvwricreys.supabase.co/functions/v1/tcs-document-share';
const KEY='sb_publishable_13iZm6Phj4xQjaI-ypbBYw_7NKdeWur';
const consent='I have reviewed this estimate, including its scope of work, terms, and total price. I agree to the estimate shown and authorize Turner Construction Services to proceed subject to the stated terms.';
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(n||0));
const safe=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function signatureAppendix(info){
 const c=info.customerSignature,o=info.ownerSignature;
 if(!c||!o)return '';
 return '<section style="margin:20px 0;padding:14px;border:2px solid #cc1b1b"><h3>Electronic Signatures — Turner Construction Services</h3><p>Customer: '+safe(c.name)+' · '+new Date(info.customerSignedAt).toLocaleString()+'</p><img style="max-width:260px;max-height:90px" src="'+c.signature+'"><p>Contractor: Joey Turner · '+new Date(info.ownerSignedAt).toLocaleString()+'</p><img style="max-width:260px;max-height:90px" src="'+o.signature+'"><p>Agreed total: '+money(info.estimateTotal)+'</p><p>Customer agreement: '+consent+'</p></section>';
}
window.TCSInitSigning=(info,shareId)=>{
 if(!info||!Number.isFinite(Number(info.estimateTotal)))return;
 const frame=document.getElementById('documentFrame');
 frame.style.top='58px';frame.style.bottom='245px';frame.style.height='calc(100% - 303px)';
 const panel=document.createElement('section');panel.id='signaturePanel';
 panel.style.cssText='position:fixed;z-index:10;left:0;right:0;bottom:0;background:#fff;border-top:3px solid #cc1b1b;padding:10px 14px max(12px,env(safe-area-inset-bottom));box-shadow:0 -3px 14px #0002;max-height:48vh;overflow:auto;text-align:left;font:14px Arial';
 const heading=document.createElement('h3');heading.textContent='Estimate Approval & Electronic Signature';heading.style.margin='2px 0 6px';panel.append(heading);
 const para=(t)=>{const p=document.createElement('p');p.textContent=t;p.style.cssText='font-size:12px;margin:5px 0;color:#5a5550';panel.append(p);return p;};
 if(info.customerSignature){
  para(info.ownerSignature?'Both signatures are complete. This estimate is fully signed.':'Customer signature received. Waiting for Turner Construction Services to countersign.');
  const c=info.customerSignature;const ci=document.createElement('img');ci.src=c.signature;ci.alt='Customer signature';ci.style.cssText='max-height:58px;max-width:45%;object-fit:contain';panel.append(ci);
  if(info.ownerSignature){para('Countersigned by '+info.ownerSignature.name+' on '+new Date(info.ownerSignedAt).toLocaleString()+'.');const oi=document.createElement('img');oi.src=info.ownerSignature.signature;oi.alt='Contractor signature';oi.style.cssText='max-height:58px;max-width:45%;object-fit:contain';panel.append(oi);window.TCSDocumentMarkup=(window.TCSDocumentMarkup||'').replace('</body>',signatureAppendix(info)+'</body>');frame.srcdoc=window.TCSDocumentMarkup;}
 }else{
  para('Estimate total to approve: '+money(info.estimateTotal));
  const name=document.createElement('input');name.type='text';name.maxLength=160;name.autocomplete='name';name.placeholder='Type your full legal name';name.style.cssText='width:100%;padding:10px;border:1px solid #dcd8d4;border-radius:5px;font:16px Arial';panel.append(name);
  const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=220;canvas.style.cssText='display:block;width:100%;height:100px;border:2px solid #92908e;border-radius:5px;touch-action:none;background:#fff';panel.append(canvas);
  const ctx=canvas.getContext('2d');ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';let drawing=false,ink=false;
  const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};};
  canvas.addEventListener('pointerdown',e=>{drawing=true;ink=true;canvas.setPointerCapture(e.pointerId);const p=point(e);ctx.beginPath();ctx.moveTo(p.x,p.y);});
  canvas.addEventListener('pointermove',e=>{if(!drawing)return;const p=point(e);ctx.lineTo(p.x,p.y);ctx.stroke();});
  canvas.addEventListener('pointerup',()=>drawing=false);canvas.addEventListener('pointercancel',()=>drawing=false);
  const agree=document.createElement('label');agree.style.cssText='font-size:12px;display:flex;gap:8px;align-items:flex-start;margin:7px 0';
  const check=document.createElement('input');check.type='checkbox';const words=document.createElement('span');words.textContent=consent;agree.append(check,words);panel.append(agree);
  const clear=document.createElement('button');clear.type='button';clear.textContent='CLEAR';clear.style.cssText='border:0;border-radius:5px;padding:10px 13px;background:#ece8e5;font-weight:800;margin:6px 5px 0 0';clear.onclick=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ink=false;};
  const save=document.createElement('button');save.type='button';save.textContent='SIGN & SUBMIT APPROVAL';save.style.cssText='border:0;border-radius:5px;padding:10px 13px;background:#cc1b1b;font-weight:800;margin:6px 5px 0 0';
  save.onclick=async()=>{if(name.value.trim().length<2||!ink||!check.checked){alert('Enter your full name, draw your signature, and check the agreement box.');return;}save.disabled=true;try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','apikey':KEY},body:JSON.stringify({action:'customer-sign',shareId,name:name.value.trim(),signature:canvas.toDataURL('image/png'),agreedTotal:Number(info.estimateTotal),consent:true})});const result=await r.json();if(!r.ok)throw new Error(result.error||'Your signature could not be saved.');panel.replaceChildren(heading);para('Your electronic signature has been securely recorded. Turner Construction Services will countersign this estimate. Keep this page for your records.');const img=document.createElement('img');img.src=canvas.toDataURL('image/png');img.alt='Your electronic signature';img.style.cssText='max-height:58px;max-width:45%;object-fit:contain';panel.append(img);}catch(error){alert(error.message);save.disabled=false;}};
  panel.append(clear,save);
 }
 document.body.append(panel);
};
})();