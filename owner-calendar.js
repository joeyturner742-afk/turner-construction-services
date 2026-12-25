/* Turner Construction Services — private full-screen owner calendar. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
let month=new Date();month.setDate(1);
let events=[],contacts=[],ready=false,busy=false,editing=null;
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const fromIso=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d);};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){
 if(ready||!$('ownerMain'))return;ready=true;
 const style=document.createElement('style');style.id='tcs-calendar-style';style.textContent=
 '#ownerCalendar{width:100vw;max-width:none!important;margin:0 0 0 calc(50% - 50vw)!important;min-height:calc(100dvh - 74px);padding:clamp(10px,2vw,24px)!important;background:#f5f3f1!important;border:0!important;border-radius:0!important;box-sizing:border-box}'+
 '#ownerCalendar .cal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 14px}'+
 '#ownerCalendar .cal-title{font-size:clamp(24px,4vw,34px);font-weight:950;color:#191919;margin:0}'+
 '#ownerCalendar .cal-tools{display:flex;gap:7px;align-items:center;flex-wrap:wrap}'+
 '#ownerCalendar .cal-month{font-size:clamp(18px,3vw,25px);font-weight:900;min-width:180px;text-align:center;color:#191919}'+
 '#ownerCalendar .cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}'+
 '#ownerCalendar .cal-weekday{padding:9px 3px;text-align:center;background:#252321;color:#cccac8;font-size:12px;font-weight:900;border-radius:6px}'+
 '#ownerCalendar .cal-day{width:100%;margin:0;min-width:0;min-height:clamp(105px,15vh,170px);padding:6px;border:1px solid #d7d5d3;border-radius:7px;background:#fff;display:flex;flex-direction:column;gap:5px;text-align:left;color:#191919}'+
 '#ownerCalendar .cal-day.outside{background:#eeecea;color:#898785}'+
 '#ownerCalendar .cal-day.today{border:2px solid #b81414;background:#faf8f6}'+
 '#ownerCalendar .cal-day-number{font-weight:950;font-size:14px;display:flex;justify-content:space-between;align-items:center}'+
 '#ownerCalendar .cal-add{font-size:17px;color:#b81414}'+
 '#ownerCalendar .cal-event{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#e7e5e3;border-left:3px solid #b81414;padding:4px 5px;border-radius:3px;font-size:11px;font-weight:800;color:#292725}'+
 '#ownerCalendar .cal-event small{font-weight:600;color:#585654}'+
 '#ownerCalendar .cal-empty{color:#9d9b99;font-size:10px;margin-top:auto}'+
 '#ownerCalendar .cal-foot{margin-top:12px;color:#575553;font-size:12px}'+
 '#tcsCalEditor{position:fixed;inset:0;z-index:100080;background:#efedeb;display:flex;flex-direction:column;overflow:auto;color:#191919}'+
 '#tcsCalEditor[hidden]{display:none}'+
 '#tcsCalEditor .cal-edit-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;background:#191919;color:white;border-bottom:4px solid #cc1b1b}'+
 '#tcsCalEditor .cal-edit-head strong{font-size:17px;color:#ffffff}'+
 '#tcsCalEditor .cal-edit-body{width:min(980px,100%);margin:0 auto;padding:14px;display:grid;gap:12px}'+
 '#tcsCalEditor label{display:block;font-size:12px;font-weight:900;margin:4px 0 6px;color:#383634}'+
 '#tcsCalEditor input,#tcsCalEditor select,#tcsCalEditor textarea{width:100%;box-sizing:border-box;padding:12px;border:1px solid #dcd8d4;border-radius:7px;background:white;color:#191919;font:inherit;font-size:16px}'+
 '#tcsCalEditor textarea{min-height:84px;resize:vertical}'+
 '#tcsCalEditor .cal-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}'+
 '#tcsCalEditor .cal-ink-wrap{background:#fff;border:1px solid #dcd8d4;border-radius:8px;padding:8px}'+
 '#tcsCalEditor canvas{display:block;width:100%;height:clamp(170px,30vh,270px);background:#fff;border:1px dashed #a09e9c;border-radius:5px;touch-action:none}'+
 '#tcsCalEditor .cal-ink-tools,#tcsCalEditor .cal-edit-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}'+
 '#tcsCalEditor .cal-edit-actions{position:sticky;bottom:0;background:#efedeb;padding:10px 0 calc(10px + env(safe-area-inset-bottom))}'+
 '#tcsCalEditor .cal-edit-actions button{flex:1;min-width:120px}'+
 '#tcsCalEditor .cal-status{font-size:12px;color:#575553;min-height:18px}'+
 '@media(max-width:600px){#ownerCalendar{padding:8px!important}#ownerCalendar .cal-grid{gap:3px}#ownerCalendar .cal-day{min-height:105px;padding:4px 3px}#ownerCalendar .cal-event{font-size:9px;padding:3px}#ownerCalendar .cal-weekday{font-size:10px;padding:7px 1px}#ownerCalendar .cal-day-number{font-size:12px}#tcsCalEditor .cal-two{grid-template-columns:1fr}}';
 document.head.append(style);
 const panel=document.createElement('section');panel.id='ownerCalendar';panel.className='panel hidden';
 panel.innerHTML='<div class="cal-head"><div><h2 class="cal-title">WORK CALENDAR</h2><p class="meta">Your private job schedule, customer appointments, notes and handwriting.</p></div><div class="cal-tools"><button type="button" class="secondary" id="tcsCalToday">TODAY</button><button type="button" class="secondary" id="tcsCalPrev" aria-label="Previous month">◀</button><strong class="cal-month" id="tcsCalMonth"></strong><button type="button" class="secondary" id="tcsCalNext" aria-label="Next month">▶</button><button type="button" id="tcsCalAdd">＋ ADD JOB / NOTE</button></div></div><div class="cal-grid" id="tcsCalGrid"></div><p class="cal-foot">Tap any date to add a job or appointment. Open an entry to edit it. Your saved calendar is private to your owner account.</p>';
 $('ownerMain').append(panel);
 const editor=document.createElement('div');editor.id='tcsCalEditor';editor.hidden=true;
 editor.innerHTML='<div class="cal-edit-head"><strong id="tcsCalEditHeading">ADD TO CALENDAR</strong><button type="button" class="secondary" id="tcsCalClose">CLOSE ✕</button></div><div class="cal-edit-body"><div class="cal-two"><div><label for="tcsCalDate">DATE</label><input id="tcsCalDate" type="date" required></div><div><label for="tcsCalContact">CUSTOMER FROM SAVED CONTACTS</label><select id="tcsCalContact"><option value="">No customer selected</option></select></div></div><div><label for="tcsCalTitle">JOB / APPOINTMENT</label><input id="tcsCalTitle" maxlength="180" placeholder="Example: Build covered porch — Smith"></div><div><label for="tcsCalNotes">NOTES / REMINDERS</label><textarea id="tcsCalNotes" maxlength="6000" placeholder="Write down the job details, time, materials, reminders…"></textarea></div><div class="cal-ink-wrap"><label>WRITE ON THE CALENDAR — USE YOUR FINGER OR A STYLUS</label><canvas id="tcsCalCanvas" width="1200" height="420" aria-label="Handwriting area"></canvas><div class="cal-ink-tools"><button type="button" class="secondary" id="tcsCalPen">✎ PEN</button><button type="button" class="secondary" id="tcsCalEraser">ERASER</button><button type="button" class="secondary" id="tcsCalText">TYPED TEXT</button><button type="button" class="secondary" id="tcsCalClearInk">CLEAR WRITING</button><button type="button" class="secondary" id="tcsCalUndo">UNDO</button></div></div><div class="cal-status" id="tcsCalStatus" role="status"></div><div class="cal-edit-actions"><button type="button" class="secondary" id="tcsCalDelete">DELETE ENTRY</button><button type="button" id="tcsCalSave">SAVE TO CALENDAR</button></div></div>';
 document.body.append(editor);
 $('tcsCalPrev').onclick=()=>{month.setMonth(month.getMonth()-1);load();};
 $('tcsCalNext').onclick=()=>{month.setMonth(month.getMonth()+1);load();};
 $('tcsCalToday').onclick=()=>{month=new Date();month.setDate(1);load();};
 $('tcsCalAdd').onclick=()=>openEditor(iso(new Date()));
 $('tcsCalClose').onclick=closeEditor;
 $('tcsCalContact').onchange=()=>{const c=contacts.find(x=>x.id===$('tcsCalContact').value);if(c&&!$('tcsCalTitle').value.trim())$('tcsCalTitle').value=[c.name,c.project].filter(Boolean).join(' — ');};
 setupInk();$('tcsCalSave').onclick=saveEvent;$('tcsCalDelete').onclick=deleteEvent;
}
function setupInk(){
 const canvas=$('tcsCalCanvas'),ctx=canvas.getContext('2d');let drawing=false,erase=false,textMode=false,strokes=[],current=null;
 function redraw(){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);for(const s of strokes){if(s.type==='text'){ctx.save();ctx.globalCompositeOperation='source-over';ctx.fillStyle='#191919';ctx.font='bold 34px Arial, sans-serif';ctx.textBaseline='top';const lines=String(s.text||'').split(String.fromCharCode(10));lines.forEach((line,i)=>ctx.fillText(line,s.x,s.y+i*40,canvas.width-s.x-12));ctx.restore();continue;}if(!s.points?.length)continue;ctx.save();ctx.globalCompositeOperation=s.erase?'destination-out':'source-over';ctx.strokeStyle='#191919';ctx.lineWidth=s.erase?34:5;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(s.points[0][0],s.points[0][1]);for(const p of s.points.slice(1))ctx.lineTo(p[0],p[1]);if(s.points.length===1)ctx.lineTo(s.points[0][0]+.1,s.points[0][1]+.1);ctx.stroke();ctx.restore();}}
 function point(e){const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(canvas.width,(e.clientX-r.left)*canvas.width/r.width)),Math.max(0,Math.min(canvas.height,(e.clientY-r.top)*canvas.height/r.height))];}
 canvas.addEventListener('pointerdown',e=>{e.preventDefault();if(textMode){const p=point(e),value=window.prompt('Type the text to place on your calendar drawing:');if(value&&value.trim()){strokes.push({type:'text',text:value.trim().slice(0,500),x:p[0],y:p[1]});redraw();}return;}drawing=true;canvas.setPointerCapture(e.pointerId);current={erase,points:[point(e)]};strokes.push(current);redraw();});
 canvas.addEventListener('pointermove',e=>{if(!drawing||!current)return;e.preventDefault();current.points.push(point(e));redraw();});
 const stop=()=>{drawing=false;current=null;};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
 $('tcsCalText').onclick=()=>{textMode=true;erase=false;$('tcsCalText').classList.remove('secondary');$('tcsCalPen').classList.add('secondary');$('tcsCalEraser').classList.add('secondary');};
 $('tcsCalPen').onclick=()=>{textMode=false;erase=false;$('tcsCalText').classList.add('secondary');$('tcsCalPen').classList.remove('secondary');$('tcsCalEraser').classList.add('secondary');};
 $('tcsCalEraser').onclick=()=>{textMode=false;erase=true;$('tcsCalText').classList.add('secondary');$('tcsCalEraser').classList.remove('secondary');$('tcsCalPen').classList.add('secondary');};
 $('tcsCalClearInk').onclick=()=>{strokes=[];redraw();};
 $('tcsCalUndo').onclick=()=>{strokes.pop();redraw();};
 window.TCSCalendarInk={get:()=>strokes,set:value=>{strokes=Array.isArray(value)?JSON.parse(JSON.stringify(value)):[];erase=false;$('tcsCalPen').classList.remove('secondary');$('tcsCalEraser').classList.add('secondary');redraw();}};
 redraw();
}
async function loadContacts(){
 let result=await client.from('turner_customer_contacts').select('id,name,phone,email,project,location').eq('is_hidden',false).order('name',{ascending:true}).limit(1000);
 if(result.error)result=await client.from('turner_customer_contacts').select('id,name,phone,email,project,location').order('name',{ascending:true}).limit(1000);
 contacts=result.data||[];
 const select=$('tcsCalContact');if(select){const keep=select.value;select.innerHTML='<option value="">No customer selected</option>'+contacts.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+(c.project?' — '+esc(c.project):'')+'</option>').join('');select.value=keep;}
}
async function load(){
 mount();if(!ready)return;
 if(!currentUser){$('tcsCalGrid').textContent='Unlock your private owner dashboard to use the calendar.';return;}
 $('tcsCalMonth').textContent=month.toLocaleDateString(undefined,{month:'long',year:'numeric'});$('tcsCalGrid').replaceChildren();
 const first=new Date(month.getFullYear(),month.getMonth(),1),offset=(first.getDay()+6)%7,start=new Date(first);start.setDate(first.getDate()-offset);
 const end=new Date(start);end.setDate(start.getDate()+41);
 const {data,error}=await client.from('turner_owner_calendar_events').select('*').gte('event_date',iso(start)).lte('event_date',iso(end)).order('event_date',{ascending:true}).order('created_at',{ascending:true});
 if(error){$('tcsCalGrid').textContent='Calendar could not load: '+error.message;return;}events=data||[];
 ['MON','TUE','WED','THU','FRI','SAT','SUN'].forEach(label=>{const h=document.createElement('div');h.className='cal-weekday';h.textContent=label;$('tcsCalGrid').append(h);});
 const today=iso(new Date());
 for(let i=0;i<42;i++){const date=new Date(start);date.setDate(start.getDate()+i);const key=iso(date),dayEvents=events.filter(e=>e.event_date===key);
  const cell=document.createElement('button');cell.type='button';cell.className='cal-day'+(date.getMonth()!==month.getMonth()?' outside':'')+(key===today?' today':'');cell.setAttribute('aria-label',date.toLocaleDateString()+' — '+dayEvents.length+' entries');
  const number=document.createElement('span');number.className='cal-day-number';number.innerHTML='<span>'+date.getDate()+'</span><span class="cal-add">＋</span>';cell.append(number);
  dayEvents.forEach(ev=>{const item=document.createElement('span');item.className='cal-event';item.textContent=ev.title||'Calendar entry';if(ev.contact_name){const small=document.createElement('small');small.textContent=' · '+ev.contact_name;item.append(small);}item.addEventListener('click',e=>{e.stopPropagation();openEditor(key,ev);});cell.append(item);});
  if(!dayEvents.length){const empty=document.createElement('span');empty.className='cal-empty';empty.textContent='＋ Add';cell.append(empty);}
  cell.onclick=()=>openEditor(key);$('tcsCalGrid').append(cell);
 }
}
function openEditor(date,ev=null){
 editing=ev?ev.id:null;$('tcsCalEditHeading').textContent=ev?'EDIT CALENDAR ENTRY':'ADD TO CALENDAR';
 $('tcsCalDate').value=date;$('tcsCalTitle').value=ev?.title||'';$('tcsCalNotes').value=ev?.notes||'';$('tcsCalContact').value=ev?.contact_id||'';
 window.TCSCalendarInk?.set(ev?.ink_strokes||[]);$('tcsCalDelete').hidden=!ev;$('tcsCalStatus').textContent='';
 $('tcsCalEditor').hidden=false;document.body.style.overflow='hidden';
}
function closeEditor(){$('tcsCalEditor').hidden=true;document.body.style.overflow='';editing=null;}
async function saveEvent(){
 if(busy)return;const date=$('tcsCalDate').value,title=$('tcsCalTitle').value.trim(),notes=$('tcsCalNotes').value.trim(),contact=contacts.find(c=>c.id===$('tcsCalContact').value)||null;
 if(!date||!title){$('tcsCalStatus').textContent='Choose a date and enter a job or appointment name.';return;}
 if(!currentUser){$('tcsCalStatus').textContent='Your owner session is not active. Unlock the dashboard and try again.';return;}
 busy=true;const button=$('tcsCalSave');button.disabled=true;button.textContent='SAVING…';
 const payload={owner_id:currentUser.id,event_date:date,title,notes,contact_id:contact?.id||null,contact_name:contact?.name||'',contact_phone:contact?.phone||'',contact_email:contact?.email||'',ink_strokes:window.TCSCalendarInk?.get()||[],updated_at:new Date().toISOString()};
 try{const result=editing?await client.from('turner_owner_calendar_events').update(payload).eq('id',editing).eq('owner_id',currentUser.id):await client.from('turner_owner_calendar_events').insert(payload);
 if(result.error)throw result.error;closeEditor();month=fromIso(date);month.setDate(1);await load();
 }catch(error){$('tcsCalStatus').textContent='Could not save this calendar entry: '+(error.message||'Please try again.');}
 finally{busy=false;button.disabled=false;button.textContent='SAVE TO CALENDAR';}
}
async function deleteEvent(){
 if(!editing||!confirm('Delete this calendar entry?'))return;
 const result=await client.from('turner_owner_calendar_events').delete().eq('id',editing).eq('owner_id',currentUser.id);
 if(result.error){$('tcsCalStatus').textContent='Could not delete: '+result.error.message;return;}closeEditor();await load();
}
window.TCSCalendarLoad=()=>{mount();return currentUser?loadContacts().then(load):load();};
window.TCSCalendarInit=()=>{mount();if(currentUser)loadContacts().then(load);else if($('tcsCalGrid'))$('tcsCalGrid').textContent='Unlock your private owner dashboard to use the calendar.';};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>window.TCSCalendarInit(),{once:true});else window.TCSCalendarInit();
})();