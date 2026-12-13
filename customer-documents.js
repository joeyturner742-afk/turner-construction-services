(function(){
 const LOGO='https://joeyturner742-afk.github.io/turner-construction-services/turner-construction-services-logo.svg';
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
 const money=n=>Number(n||0).toLocaleString('en-US',{style:'currency',currency:'USD'});
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=()=>new Date().toLocaleDateString('en-US');
 const plain=value=>{const d=new DOMParser().parseFromString(String(value||''),'text/html');return (d.body.textContent||'').trim();};
 const cleanHtml=value=>{
  const parsed=new DOMParser().parseFromString(String(value||''),'text/html');
  const allowed=new Set(['P','BR','B','STRONG','I','EM','U','UL','OL','LI','DIV']);
  const walk=node=>{
   [...node.childNodes].forEach(child=>{
    if(child.nodeType===1){
     if(!allowed.has(child.tagName)){child.replaceWith(document.createTextNode(child.textContent||''));return;}
     [...child.attributes].forEach(a=>child.removeAttribute(a.name));walk(child);
    }else if(child.nodeType!==3)child.remove();
   });
  };
  walk(parsed.body);return parsed.body.innerHTML;
 };
 const rich=value=>String(value||'').includes('<')?cleanHtml(value):esc(value||'').replace(/\n/g,'<br>');
 const itemsFor=doc=>Array.isArray(doc.content?.items)?doc.content.items:[];
 function textFor(row,doc){
  const d=doc.content||{},items=itemsFor(doc);
  return ['TURNER CONSTRUCTION SERVICES','Joey Turner | 334-322-6149 | joeyturner742@gmail.com','',doc.doc_type+': '+doc.title,'Customer: '+(row.customer_name||''),'Email: '+(row.email||''),'Phone: '+(row.phone||''),'Project: '+(row.project_type||''),'Location: '+(row.project_location||''),'Date: '+date(),'','SCOPE OF WORK',plain(d.scope||''),...items.map(x=>x.description+' | Qty '+x.qty+' | Unit '+money(x.price)+' | Line '+money(Number(x.qty||0)*Number(x.price||0))),'','Subtotal: '+money(d.subtotal),'Tax: '+money(d.tax),'TOTAL: '+money(d.total),'','TERMS & CONDITIONS',plain(d.terms||''),plain(d.notes||'')].join('\n');
 }
 function printDoc(row,doc){
  const d=doc.content||{},c=d.customer||{},items=itemsFor(doc),isContract=doc.doc_type==='Contract';
  const rows=items.map(x=>'<tr><td>'+esc(x.description)+'</td><td class="num">'+esc(x.qty)+'</td><td class="num">'+money(x.price)+'</td><td class="num">'+money(Number(x.qty||0)*Number(x.price||0))+'</td></tr>').join('');
  const body=isContract
   ? '<section><h2>AGREEMENT & SCOPE OF WORK</h2><div>'+rich(d.scope)+'</div></section><section><h2>CONTRACT PRICE</h2><table><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead><tbody>'+rows+'</tbody></table><div class="totals"><p>Subtotal: '+money(d.subtotal)+'</p><p>Tax: '+money(d.tax)+'</p><strong>Total contract price: '+money(d.total)+'</strong></div></section><section><h2>PAYMENT TERMS & SCHEDULE</h2><div>'+rich(d.terms)+'</div></section><section><h2>ADDITIONAL TERMS</h2><p>Any work outside the scope above must be approved in writing as a change order before that additional work begins. Changes to materials, pricing, or schedule must be agreed to by both parties. Customer is responsible for providing reasonable access to the work area and for identifying known site conditions that may affect the work.</p><p>Work dates and completion timing may be adjusted for weather, material availability, inspections, concealed conditions, or other circumstances outside the contractor’s reasonable control. Any deposit, progress payments, and final payment are governed by the payment schedule written above.</p><div>'+rich(d.notes)+'</div></section><section class="signatures"><div>Customer signature: ______________________________<br><small>Printed name: __________________________ Date: __________</small></div><div>Contractor signature: _____________________________<br><small>Joey Turner · Date: __________</small></div></section>'
   : '<section class="scope"><h2>PROJECT SCOPE</h2><div>'+rich(d.scope)+'</div></section><section><h2>ITEMIZED '+(doc.doc_type==='Invoice'?'INVOICE':'DETAILS')+'</h2><table><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead><tbody>'+rows+'</tbody></table><div class="totals"><p>Subtotal: '+money(d.subtotal)+'</p><p>Tax: '+money(d.tax)+'</p><strong>'+(doc.doc_type==='Estimate'?'ESTIMATED TOTAL':'TOTAL')+': '+money(d.total)+'</strong></div></section><section class="terms"><h2>TERMS / NOTES</h2><div>'+rich(d.terms)+'</div><div>'+rich(d.notes)+'</div></section><section class="approval">Customer approval: ______________________________  Date: __________</section>';
  const w=window.open('','_blank');if(!w){alert('Allow pop-ups to print or save as PDF.');return;}
  w.document.open();w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(doc.title)+'</title><style>*{box-sizing:border-box}body{font:10pt Arial,sans-serif;color:#20271d;margin:0;line-height:1.4}.sheet{max-width:8.5in;margin:0 auto;padding:.38in .48in}.brand{display:flex;align-items:center;gap:13px;border-bottom:4px solid #a8e600;padding-bottom:9px}.brand img{width:76px;height:76px;object-fit:contain}.brand h1{font-size:19pt;letter-spacing:.04em;margin:0}.brand strong{color:#638b00}.contact{font-size:9pt;color:#52604c;margin-top:4px}.dochead{display:flex;justify-content:space-between;align-items:flex-end;margin:13px 0 10px}.dochead h2{font-size:17pt;margin:0;color:#25351b}.docdate{text-align:right;font-size:9pt}.customer{display:grid;grid-template-columns:1fr 1fr;gap:5px 20px;background:#f3f6ee;padding:9px 11px;margin-bottom:12px;font-size:9pt}.customer b{color:#536b36}section{margin:11px 0}section h2{font-size:9pt;letter-spacing:.1em;color:#55752b;border-bottom:1px solid #dce4d3;padding-bottom:4px;margin:0 0 6px}p{margin:4px 0;white-space:pre-wrap}table{width:100%;border-collapse:collapse;font-size:9pt}th{background:#eef3e6;text-align:left;color:#314322}td,th{padding:6px;border-bottom:1px solid #e0e5dc}.num{text-align:right;white-space:nowrap}.totals{margin:8px 0 0 auto;width:235px;text-align:right}.totals p{font-size:9pt}.totals strong{display:block;background:#182116;color:#fff;padding:9px;font-size:12pt;border-right:5px solid #a8e600}.approval{border-top:1px solid #cfd8c7;padding-top:10px;font-size:9pt}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:22px;padding-top:10px;border-top:1px solid #cfd8c7}.signatures small{display:inline-block;margin-top:7px;color:#586452}.footer{border-top:1px solid #dce4d3;margin-top:14px;padding-top:7px;color:#65715d;font-size:8pt;text-align:center}.toolbar{max-width:8.5in;margin:12px auto;text-align:center}.toolbar button{padding:11px 18px;background:#a8e600;border:0;border-radius:4px;font-weight:bold}@page{size:letter;margin:0}@media print{.toolbar{display:none}.sheet{padding:.4in .48in}}</style></head><body><main class="sheet"><div class="brand"><img src="'+LOGO+'" alt="Turner Construction Services logo"><div><h1>TURNER CONSTRUCTION <strong>SERVICES</strong></h1><div class="contact">Joey Turner · 334-322-6149 · joeyturner742@gmail.com</div></div></div><div class="dochead"><h2>'+esc(doc.doc_type.toUpperCase())+'</h2><div class="docdate">Date: '+date()+'<br>Document: '+esc(doc.title)+'</div></div><div class="customer"><div><b>Customer:</b> '+esc(c.name||row.customer_name)+'</div><div><b>Phone:</b> '+esc(c.phone||row.phone)+'</div><div><b>Email:</b> '+esc(c.email||row.email)+'</div><div><b>Project:</b> '+esc(c.project||row.project_type)+'</div><div style="grid-column:1/-1"><b>Job location:</b> '+esc(c.location||row.project_location)+'</div></div>'+body+'<div class="footer">Turner Construction Services · Quality Work. Honest Service.</div></main><div class="toolbar"><button onclick="window.print()">PRINT / SAVE AS PDF</button></div></body></html>');w.document.close();
 }
 window.openCustomerDocs=async function(row,area,options={}){
  area.innerHTML='';area.style.cssText='position:fixed;inset:0;z-index:99999;margin:0;padding:calc(12px + env(safe-area-inset-top)) 14px calc(16px + env(safe-area-inset-bottom));width:100%;height:100dvh;max-height:100dvh;overflow-y:auto;overscroll-behavior:contain;background:#f7f9f4;border:0;border-radius:0;box-sizing:border-box;';
  const top=el('div');top.style.cssText='position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#f7f9f4;padding:4px 0 10px;border-bottom:2px solid #a8e600';
  const heading=el('h3','','Documents — '+(row.customer_name||'Customer'));heading.style.cssText='font-size:20px;margin:0';
  const close=el('button','secondary','✕ CLOSE');close.style.cssText='padding:10px 14px;font-weight:bold;flex-shrink:0';close.onclick=()=>{area.replaceChildren();area.removeAttribute('style');};top.append(heading,close);area.append(top,el('p','meta','Private owner drafts. Customers cannot see these documents unless you approve and share them.'));
  const list=el('div'),editor=el('div'),create=el('button','','＋ CREATE DOCUMENT');area.append(list,create,editor);
  const refresh=async()=>{
   list.replaceChildren();const {data,error}=await client.from('turner_customer_documents').select('*').eq('request_id',row.id).order('updated_at',{ascending:false});
   if(error){list.textContent='Could not load documents: '+error.message;return;}
   if(!data?.length){list.textContent='No documents saved for this customer yet.';return;}
   data.forEach(doc=>{
    const box=el('div');box.style.cssText='display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:white;border:1px solid #dce3d7;border-radius:6px;padding:12px;margin:10px 0';
    const info=el('div');info.append(el('strong','',doc.title),el('small','meta',doc.doc_type+' · '+doc.status));
    const actions=el('div');actions.style.cssText='display:flex;gap:6px;flex-wrap:wrap';
    const button=(label,fn,cls='secondary')=>{const b=el('button',cls,label);b.onclick=fn;actions.append(b);};
    button('EDIT',()=>form(doc));button('PRINT / PDF',()=>printDoc(row,doc));
    if(row.email||doc.content?.customer?.email)button('APPROVE & SHARE',()=>approveAndShare(row,doc,refresh),'');
    if(String(doc.doc_type||'').toLowerCase()==='estimate')button('TEXT ESTIMATE',async()=>{if(typeof window.TCSOpenTextEstimate!=='function'){alert('Text estimate is not ready. Refresh the Owner Dashboard and try again.');return;}try{await window.TCSOpenTextEstimate(doc,{name:doc.content?.customer?.name||row.customer_name||'',phone:doc.content?.customer?.phone||row.phone||''});alert('Your text is prepared. Review the recipient and estimate link in your messaging app, then press Send.');}catch(error){alert('Could not prepare the estimate text: '+(error.message||error));}},'');
    button('DELETE',async()=>{if(!confirm('Delete this document permanently?'))return;const z=await client.from('turner_customer_documents').delete().eq('id',doc.id);if(z.error)alert(z.error.message);else refresh();},'danger');
    box.append(info,actions);list.append(box);
   });
  };
  async function approveAndShare(customer,doc,done){
   if(typeof window.TCSSendCustomerDocumentEmail!=='function'){alert('The secure email service is not ready. Refresh the Owner Dashboard and try again.');return;}
   const customerInfo={name:doc.content?.customer?.name||customer.customer_name||'',phone:doc.content?.customer?.phone||customer.phone||'',email:doc.content?.customer?.email||customer.email,project:doc.content?.customer?.project||customer.project_type||'',location:doc.content?.customer?.location||customer.project_location||''};
   if(!customerInfo.email){alert('Add the customer email before sharing this document.');return;}
   if(!confirm('Approve \"'+doc.title+'\" and email the secure document link to '+customerInfo.email+'?'))return;
   try{
    const delivery=await window.TCSSendCustomerDocumentEmail({...doc,content:{...(doc.content||{}),customer:customerInfo}},customerInfo);
    const sentAt=delivery.sentAt||new Date().toISOString();
    const update=await client.from('turner_customer_documents').update({status:'Sent',sent_at:sentAt,updated_at:sentAt}).eq('id',doc.id);
    if(update.error){alert('The email was sent successfully, but the sent status could not be updated: '+update.error.message);return;}
    // Keep the original customer request in Inbox. Do not change its status or
    // read/unread fields; the existing inbox indicator remains authoritative.
    await done();
    alert('Document emailed successfully to '+customerInfo.email+'. The estimate is recorded in Sent, and the original request remains in your Inbox.');
   }catch(error){alert('The document was not marked Sent because email delivery did not complete. '+(error.message||'Please try again.'));}
  }
  function form(doc){
   const overlay=el('div');overlay.style.cssText='position:fixed;inset:0;z-index:100000;background:#e9ede5;display:flex;flex-direction:column;width:100vw;height:100dvh;overflow:hidden;padding:calc(8px + env(safe-area-inset-top)) 10px calc(8px + env(safe-area-inset-bottom));box-sizing:border-box;';
   const bar=el('div');bar.style.cssText='flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:3px 0 10px;border-bottom:2px solid #a8e600;background:#e9ede5;';
   const caption=el('strong','',doc?'EDIT DOCUMENT':'NEW DOCUMENT');caption.style.cssText='font-size:18px;color:#26351c';
   const exit=el('button','secondary','✕ CANCEL');exit.style.cssText='padding:10px 13px;font-weight:bold';exit.onclick=()=>{if(confirm('Close this editor? Unsaved changes will be lost.'))overlay.remove();};bar.append(caption,exit);
   const scroll=el('div');scroll.style.cssText='flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:10px 0 18px;';
   const d=doc?.content||{},wrap=el('div');wrap.style.cssText='background:white;border:1px solid #dce3d7;border-radius:7px;padding:13px;margin:0 auto 16px;width:100%;max-width:850px;box-sizing:border-box;box-shadow:0 3px 14px #18250d0a;';
   const brand=el('div');brand.style.cssText='display:flex;align-items:center;gap:10px;border-bottom:4px solid #a8e600;padding-bottom:9px;margin-bottom:12px';
   const logo=el('img');logo.src=LOGO;logo.alt='Turner Construction Services';logo.style.cssText='width:66px;height:66px;object-fit:contain;background:#050705;border-radius:50%';
   const brandWords=el('div');brandWords.innerHTML='<strong style="font-size:17px;letter-spacing:.03em">TURNER CONSTRUCTION <span style="color:#6f9e00">SERVICES</span></strong><div style="font-size:11px;color:#65715d;margin-top:4px">Joey Turner · 334-322-6149 · joeyturner742@gmail.com</div>';brand.append(logo,brandWords);
   const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
   const field=(label,tag='input',value='',wide=false)=>{const box=el('div');if(wide)box.style.gridColumn='1/-1';box.append(el('label','',label));const input=el(tag);input.style.cssText='width:100%;max-width:none;padding:10px;border:1px solid #cbd5c5;border-radius:5px;font:inherit;background:#fff';if(tag==='textarea')input.rows=3;input.value=value??'';box.append(input);grid.append(box);return input;};
   const type=field('DOCUMENT TYPE','select',doc?.doc_type||'Estimate');['Estimate','Contract','Invoice','Change Order','Receipt'].forEach(v=>type.add(new Option(v,v)));
   const title=field('DOCUMENT TITLE','input',doc?.title||((row.project_type||'Project')+' Estimate'));
   const customer=d.customer||{};
   const customerName=field('CUSTOMER NAME','input',customer.name||row.customer_name||'');
   const customerPhone=field('CUSTOMER PHONE','input',customer.phone||row.phone||'');
   const customerEmail=field('CUSTOMER EMAIL','input',customer.email||row.email||'');
   const customerProject=field('PROJECT TYPE','input',customer.project||row.project_type||'');
   const customerLocation=field('JOB ADDRESS / LOCATION','input',customer.location||row.project_location||'',true);
   const scopeLabel=el('label','','SCOPE / DESCRIPTION — TAP IN THE PAGE AND TYPE OR USE YOUR PHONE VOICE DICTATION');scopeLabel.style.gridColumn='1/-1';
   const editorTools=el('div');editorTools.style.cssText='grid-column:1/-1;display:flex;gap:5px;flex-wrap:wrap;padding:7px;background:#f1f4ed;border:1px solid #dce3d7;border-radius:5px 5px 0 0';
   const scope=el('div','');scope.contentEditable='true';scope.setAttribute('role','textbox');scope.setAttribute('aria-multiline','true');scope.style.cssText='grid-column:1/-1;min-height:185px;padding:13px;border:1px solid #cbd5c5;border-top:0;border-radius:0 0 5px 5px;font:15px/1.55 Arial,sans-serif;outline:none;overflow-wrap:anywhere';
   scope.innerHTML=rich(d.scope||row.details||'');
   [['B','bold'],['I','italic'],['U','underline'],['• List','insertUnorderedList'],['1. List','insertOrderedList']].forEach(([label,cmd])=>{const b=el('button','secondary',label);b.type='button';b.style.cssText='margin:0;padding:8px 11px;font-size:12px';b.onclick=()=>{scope.focus();document.execCommand(cmd,false,null);};editorTools.append(b);});
   const hint=el('p','meta','Word-style editing: tap in the document and type. Use the formatting buttons for bold, italics, underline, and lists. Your phone keyboard microphone can dictate text.');
   hint.style.gridColumn='1/-1';hint.style.margin='0';
   const itemLabel=el('label','','ITEMIZED WORK — ONE LINE PER ITEM: description | quantity | unit price');itemLabel.style.gridColumn='1/-1';
   const itemText=(d.items||[]).map(x=>[x.description,x.qty,x.price].join(' | ')).join('\n');
   const items=field('','textarea',itemText,true);items.rows=5;items.placeholder='Deck boards | 240 | 2.15';
   const subtotal=field('SUBTOTAL ($)','input',d.subtotal??0),tax=field('TAX AMOUNT ($)','input',d.tax??0),total=field('TOTAL ($)','input',d.total??0);[subtotal,tax,total].forEach(x=>{x.type='number';x.step='0.01';});
   const termsLabel=el('label','','TERMS / PAYMENT SCHEDULE');termsLabel.style.gridColumn='1/-1';
   const terms=el('div');terms.contentEditable='true';terms.style.cssText='grid-column:1/-1;min-height:95px;padding:11px;border:1px solid #cbd5c5;border-radius:5px;font:14px/1.5 Arial,sans-serif';terms.innerHTML=rich(d.terms||(type.value==='Contract'?'Payment schedule: enter deposit, progress payments, and final payment due dates.':'This estimate is based on the scope and information currently available. Changes to the scope or concealed conditions may affect the final price.'));
   const notesLabel=el('label','','NOTES / EXCLUSIONS');notesLabel.style.gridColumn='1/-1';
   const notes=el('div');notes.contentEditable='true';notes.style.cssText='grid-column:1/-1;min-height:70px;padding:11px;border:1px solid #cbd5c5;border-radius:5px;font:14px/1.5 Arial,sans-serif';notes.innerHTML=rich(d.notes||'');
   const calc=el('button','secondary','CALCULATE LINE TOTALS');calc.type='button';calc.style.cssText='grid-column:1/-1;margin:0;padding:10px';
   const calculate=()=>{const parsed=items.value.split('\n').map(x=>x.trim()).filter(Boolean).map(line=>{const p=line.split('|').map(x=>x.trim());return{description:p[0]||'',qty:Number(p[1]||1),price:Number(p[2]||0)};});const s=parsed.reduce((a,x)=>a+x.qty*x.price,0);subtotal.value=s.toFixed(2);total.value=(s+Number(tax.value||0)).toFixed(2);};
   calc.onclick=calculate;tax.addEventListener('input',()=>{total.value=(Number(subtotal.value||0)+Number(tax.value||0)).toFixed(2);});
   const status=el('p','status','');status.style.gridColumn='1/-1';
   const save=el('button','','SAVE DRAFT'),preview=el('button','secondary','PREVIEW / PRINT'),textEstimate=el('button','secondary','TEXT ESTIMATE'),share=el('button','','✓ APPROVE & SHARE');save.style.cssText='flex:1;min-width:115px;padding:13px 9px';preview.style.cssText='flex:1;min-width:115px;padding:13px 9px';share.style.cssText='flex:1;min-width:145px;padding:13px 9px';
   const actions=el('div');actions.style.cssText='position:sticky;bottom:0;z-index:4;display:flex;gap:7px;align-items:center;flex-wrap:wrap;background:#f7f9f4;padding:10px 0;border-top:1px solid #dce3d7;margin-top:12px';
   const collect=()=>{const parsed=items.value.split('\n').map(x=>x.trim()).filter(Boolean).map(line=>{const p=line.split('|').map(x=>x.trim());return{description:p[0]||'',qty:Number(p[1]||1),price:Number(p[2]||0)};});const s=Number(subtotal.value||0),t=Number(tax.value||0);return{request_id:row.id,doc_type:type.value,title:title.value.trim()||type.value,content:{customer:{name:customerName.value.trim(),phone:customerPhone.value.trim(),email:customerEmail.value.trim(),project:customerProject.value.trim(),location:customerLocation.value.trim()},scope:cleanHtml(scope.innerHTML),items:parsed,subtotal:s,tax:t,total:Number(total.value||s+t),terms:cleanHtml(terms.innerHTML),notes:cleanHtml(notes.innerHTML),job_photos:(Array.isArray(row.photo_paths)?row.photo_paths:[]).map((path,index)=>({path,name:'Customer photo '+(index+1)}))},status:'Draft'};};
   const saveDraft=async()=>{save.disabled=true;status.textContent='Saving your private draft…';const payload=collect();const z=doc?.id?await client.from('turner_customer_documents').update({...payload,updated_at:new Date().toISOString()}).eq('id',doc.id):await client.from('turner_customer_documents').insert(payload);save.disabled=false;if(z.error){status.textContent='Save failed: '+z.error.message;return null;}status.textContent='Draft saved. You can close this and return to it later.';return payload;};
   save.onclick=async()=>{const payload=await saveDraft();if(payload){overlay.remove();await refresh();}};
   preview.onclick=()=>{const payload=collect();const previewDoc={...doc,...payload};printDoc(row,previewDoc);};
   textEstimate.onclick=async()=>{if(typeof window.TCSOpenTextEstimate!=='function'){status.textContent='Text estimate is not ready. Refresh the Owner Dashboard and try again.';return;}if(!customerPhone.value.trim()){status.textContent='Enter the customer phone number before preparing the text.';customerPhone.focus();return;}textEstimate.disabled=true;status.textContent='Saving estimate and preparing its secure text link…';const payload=collect();payload.status='Draft';try{const z=doc?.id?await client.from('turner_customer_documents').update({...payload,updated_at:new Date().toISOString()}).eq('id',doc.id).select().single():await client.from('turner_customer_documents').insert(payload).select().single();if(z.error)throw new Error('Could not save estimate: '+z.error.message);const savedDoc=z.data||{...doc,...payload};if(!savedDoc?.id)throw new Error('Estimate was saved but its record could not be confirmed.');await window.TCSOpenTextEstimate({...savedDoc,created_at:savedDoc.created_at||new Date().toISOString()},payload.content.customer);status.textContent='Text prepared. Review the recipient and estimate link in your messaging app, then press Send.';}catch(error){status.textContent='Estimate is saved if the save completed, but the text could not be prepared: '+(error.message||error);}finally{textEstimate.disabled=false;}};
   share.onclick=async()=>{
    if(!customerEmail.value.trim()){status.textContent='Enter the customer email address before sharing.';customerEmail.focus();return;}
    if(typeof window.TCSSendCustomerDocumentEmail!=='function'){status.textContent='The secure email service is not ready. Refresh the Owner Dashboard and try again.';return;}
    if(!confirm('Save this document and email its secure link to '+customerEmail.value.trim()+'? It will be marked Sent after the email is accepted.'))return;
    share.disabled=true;status.textContent='Saving your document…';
    const payload=collect();payload.status='Draft';
    const z=doc?.id?await client.from('turner_customer_documents').update({...payload,updated_at:new Date().toISOString()}).eq('id',doc.id).select().single():await client.from('turner_customer_documents').insert(payload).select().single();
    if(z.error){share.disabled=false;status.textContent='Could not save document: '+z.error.message;return;}
    const savedDoc=z.data||{...doc,...payload};
    const customerInfo=payload.content.customer;
    let delivery;
    try{delivery=await window.TCSSendCustomerDocumentEmail({...savedDoc,content:{...(savedDoc.content||payload.content),customer:customerInfo}},customerInfo);}
    catch(error){share.disabled=false;status.textContent='Your draft is saved, but email was not sent: '+(error.message||'Please try again.');return;}
    const sentAt=delivery.sentAt||new Date().toISOString();
    const update=await client.from('turner_customer_documents').update({status:'Sent',sent_at:sentAt,updated_at:sentAt}).eq('id',savedDoc.id);
    if(update.error){share.disabled=false;status.textContent='Email was sent, but sent status could not be updated: '+update.error.message;return;}
    status.textContent='Document emailed successfully to '+row.email+'.';
    overlay.remove();await refresh();
    alert('Document emailed successfully to '+row.email+'. The customer can tap the secure document link in the email.');
   };
   textEstimate.hidden=type.value!=='Estimate';type.addEventListener('change',()=>{textEstimate.hidden=type.value!=='Estimate';});actions.append(save,preview,textEstimate,share);grid.append(scopeLabel,editorTools,scope,hint,itemLabel,items,calc,termsLabel,terms,notesLabel,notes,status);
   wrap.append(brand,grid,actions);scroll.append(wrap);overlay.append(bar,scroll);document.body.append(overlay);
   type.addEventListener('change',()=>{if(type.value==='Contract'&&!plain(terms.innerHTML))terms.innerHTML='Payment schedule: enter deposit, progress payments, and final payment due dates.';});
  }
  create.onclick=()=>form(null);await refresh();if(options.startNewEstimate)form(null);
 };
})();