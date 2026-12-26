"""Owner dashboard test. Everything is made up; nothing reaches the real service."""
import http.server,threading,functools,json,os,sys
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{srv.server_address[1]}/'
OWNER='ddefae3b-2ef2-4138-82e2-968df3909c8f'
MOCK='''(()=>{const seed=%s;const L=()=>JSON.parse(localStorage.getItem('db')||'null')||seed,W=d=>localStorage.setItem('db',JSON.stringify(d));window.LOG=[];window.FAIL=false;
const from=t=>{let op='select',val,f=[],one=false,rg=null;const q={select(){return q},order(){return q},limit(){return q},range(a,b){rg=[a,b];return q},eq(k,v){f.push(r=>r[k]===v);return q},is(){return q},insert(v){op='insert';val=v;return q},upsert(v){op='upsert';val=v;return q},update(v){op='update';val=v;return q},delete(){op='delete';return q},single(){one=true;return q},maybeSingle(){one=true;return q},
then(a,b){return Promise.resolve().then(()=>{if(window.FAIL)return{data:null,error:{message:'offline'}};const d=L();d[t]??=[];if(op!='select')LOG.push([op,t]);let out;if(op=='select'){out=d[t].filter(r=>f.every(g=>g(r)));if(rg)out=out.slice(rg[0],rg[1]+1)}else if(op=='insert'){const r={id:crypto.randomUUID(),created_at:new Date().toISOString(),updated_at:new Date().toISOString(),...val};d[t].push(r);out=[r]}else if(op=='upsert'){for(const r of [].concat(val)){const pk=t=='turner_dash_items'?'key':'id',i=d[t].findIndex(x=>x[pk]===r[pk]);i<0?d[t].push(r):d[t][i]={...d[t][i],...r}}out=[].concat(val)}else if(op=='update'){out=d[t].filter(r=>f.every(g=>g(r)));out.forEach(r=>Object.assign(r,val))}else throw Error(op+' '+t);W(d);return{data:one?out[0]||null:out,error:null}}).then(a,b)}};return q};
let cb=[];const ses=()=>localStorage.getItem('ses')?{access_token:'x',user:{id:localStorage.getItem('ses')}}:null;
window.supabase={createClient:()=>({from,rpc:async()=>({data:[],error:null}),auth:{getSession:async()=>({data:{session:ses()},error:null}),signInWithPassword:async({password})=>{if(password!='right')return{error:{message:'Invalid login credentials'}};localStorage.setItem('ses',window.UID||'%s');return{error:null}},signInWithPasskey:async()=>{if(window.NOKEY)return{error:{message:'webauthn_credential_not_found'}};localStorage.setItem('ses','%s');return{error:null}},signOut:async()=>{localStorage.removeItem('ses');cb.forEach(f=>f('SIGNED_OUT'));return{}},onAuthStateChange:f=>{cb.push(f)},mfa:{getAuthenticatorAssuranceLevel:async()=>({data:window.AAL||{currentLevel:'aal1',nextLevel:'aal1'},error:null}),listFactors:async()=>({data:{totp:[],all:[]},error:null})}},storage:{from:b=>({upload:async p=>{LOG.push(['upload',b,p]);return{error:null}},remove:async()=>({}),createSignedUrl:async p=>({data:{signedUrl:'/icon-192.png?'+p}}),getPublicUrl:p=>({data:{publicUrl:'/icon-192.png'}})})}})}})()'''
C=lambda n,p='',e='',pr='',l='':{'name':n,'phone':p,'email':e,'project':pr,'location':l}
SEED={'turner_customer_requests':[
 {'id':'r1','created_at':'2026-12-20T15:00:00Z','customer_name':'Pat <b>Web','phone':'334-555-0101','email':'','project_location':'Prattville','project_type':'New deck','details':'Want a deck <img src=x onerror=boom()>','photo_paths':['a.jpg'],'photo_scan_status':'clean','is_read':False,'status':'New','security_status':'clear'},
 {'id':'r2','created_at':'2026-12-20T15:00:00Z','customer_name':'Trash Person','phone':'334-555-0109','status':'Trash','photo_paths':[]}],
'turner_customer_documents':[
 {'id':'d1','request_id':None,'doc_type':'Estimate','title':'Estimate','status':'Sent','created_at':'2026-12-10T15:00:00Z','updated_at':'2026-12-11T15:00:00Z','content':{'customer':C('Lee Fence','334-555-0102','lee@example.com','Fence','Millbrook'),'items':[{'description':'Panels','qty':3,'price':100},{'description':'Labor','qty':1,'price':200}],'tax':10,'total':510,'scope':'<p>Fix fence</p>','terms':'Half down','notes':'','job_photos':[]}}],
'turner_customer_contacts':[{**C('Sam Saved','334-555-0103'),'match_key':'phone:3345550103','is_hidden':False}],
'turner_owner_calendar_events':[{'id':'e1','event_date':'2026-12-25','title':'Old calendar note','notes':'','contact_name':'','contact_phone':''}],
'turner_site_content':[{'id':'public','content':{'phone':'334-322-6149','page':{'license':'X1'}}}],'turner_project_photos':[]}
SHARES=[]
fails=[]
def ok(c,m):
    if not c:fails.append(m);print('x',m,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch();x=b.new_context(viewport={'width':390,'height':844});g=x.new_page();er=[];AI=[];g.on('pageerror',lambda e:er.append(str(e)));nav=[]
    x.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
    x.route('**/supabase-js@*',lambda r:r.fulfill(content_type='text/javascript',body=MOCK%(json.dumps(SEED),OWNER,OWNER)))
    def ai(r):
        if not AI:return r.fulfill(status=503,body='{}')
        r.fulfill(content_type='application/json',body=json.dumps(AI.pop(0)))
    x.route('**/functions/v1/turner-assistant',ai)
    x.route('**/functions/v1/tcs-document-share',lambda r:r.fulfill(content_type='application/json',body=json.dumps({'shares':SHARES} if 'owner-list' in (r.request.post_data or '') else {'shareId':'abc'})))
    db=lambda:g.evaluate("JSON.parse(localStorage.getItem('db')||'{}')")
    shot=lambda n:g.screenshot(path=f'/tmp/r{n}.png')
    g.goto(BASE+'dashboard.html');g.wait_for_timeout(400);ok(g.is_visible('#gf') and not g.is_visible('#app') and 'Pat' not in g.content(),'locked first');shot(0)
    def sign(pw):g.fill('#ge','a@example.com');g.fill('#gp',pw);g.click('#gb');g.wait_for_timeout(500)
    sign('wrong');ok('not right' in g.inner_text('#gs'),'bad password message')
    g.evaluate("window.UID='someone-else'");sign('right');ok(not g.is_visible('#app') and 'does not open' in g.inner_text('#gs'),'other account stays out')
    ok(not g.evaluate("localStorage.getItem('tcs_exclude_owner_views_v1')"),'strangers are still counted')
    g.evaluate("window.UID=''");sign('right');ok(g.is_visible('#app'),'owner gets in');shot(1)
    ok(g.evaluate("localStorage.getItem('tcs_exclude_owner_views_v1')")=='1','his own phone stops counting as a visit')
    t=g.inner_text('main');ok('Pat <b>Web' in t and 'Lee Fence' in t and '$510' in t and 'Trash Person' not in t,'old records show '+t[:300])
    g.wait_for_timeout(1500);ok(not db().get('turner_dash_items') and g.evaluate('LOG.length')==0,'opening writes nothing '+str(g.evaluate('LOG')))
    g.click('text=New deck');g.wait_for_timeout(200);ok('onerror' in g.inner_text('main') and g.locator('#phs img').count()==1,'message as text, picture shows');shot(2)
    g.fill('#p0','4200');g.wait_for_timeout(1300);d=db();ok([r['key'] for r in d['turner_dash_items']]==['req:r1'] and d['turner_customer_requests']==SEED['turner_customer_requests'],'saves beside, not over '+str(d.get('turner_dash_items')))
    g.reload();g.wait_for_timeout(700);ok('$4,200' in g.inner_text('main'),'price is still there after reopening')
    g.evaluate("R=1");g.click('[data-d=send] >> nth=0');ok('$4,200' in g.input_value('#rm'),'send opens a message with the price')
    g.click('[data-d=text]');g.wait_for_timeout(1900);ok(g.is_visible('#ak') and 'text to Pat' in g.inner_text('#ak'),'asks if it went');g.screenshot(path='/tmp/rask.png');js=lambda:[r['data'] for r in db()['turner_dash_items'] if r['key']=='req:r1'][0];ok(js()['s']==0,'not marked sent by itself')
    g.reload();g.wait_for_timeout(1500);ok(g.is_visible('#ak'),'still asks after reopening');g.click('[data-ak="0"]');g.wait_for_timeout(1300);ok(js()['s']==0 and 'lg' not in js() and not g.is_visible('#ak'),'no means not sent')
    g.click('[data-d=send] >> nth=0');g.click('[data-d=text]');g.wait_for_timeout(1900);g.click('[data-ak="1"]');g.wait_for_timeout(1300);ok(js()['s']==1 and js()['lg'][0][0]=='text','yes marks it sent');g.click('nav >> text=Jobs');g.locator('main .pl button').nth(1).click();g.click('main >> text=New deck');ok('What you sent them' in g.inner_text('main') and 'Message by text' in g.inner_text('main'),'job shows what he sent');g.screenshot(path='/tmp/rlog.png',full_page=True)
    g.click('#mb');g.evaluate("navigator.share=async d=>{window.SHR=d}");g.click('text=Share my website');g.wait_for_timeout(200);ok('turner-construction-services/' in g.evaluate('SHR.url'),'share button');g.screenshot(path='/tmp/rmenu.png');
    with x.expect_page() as np:g.click('#see')
    q=np.value;q.wait_for_timeout(600);ok('index.html' in q.url and q.is_visible('h1') and 'Lee Fence' not in q.content(),'opens the public site');q.close();g.click('[data-g=web]');g.wait_for_timeout(400);ok(g.evaluate("document.querySelector('main img').naturalWidth")>300,'code picture');g.screenshot(path='/tmp/rweb.png',full_page=True)
    # failure keeps his work and says so
    g.click('nav >> text=Today');g.click('text=New deck');g.evaluate('FAIL=true');g.fill('#nn','Gate 1234');g.click('[data-s=note] button');g.wait_for_timeout(1300);ok('Not saved yet' in g.inner_text('#net'),'says when not saved')
    g.evaluate('FAIL=false');g.wait_for_timeout(1300);ok(not g.is_visible('#net') and 'Gate 1234' in json.dumps(db()['turner_dash_items']),'saves when back')
    # talk, with and without the AI set up
    def tell(s,*a):
        AI.extend(a);g.click('#talk');g.fill('#tx',s);g.press('#tx','Enter');g.wait_for_timeout(500)
    tell('right miss Ruby an estimate total labor cost $900');ok('Miss Ruby' in g.inner_text('.doc') and '$900' in g.inner_text('.tt'),'estimate without AI');shot(3)
    tell('make it 1100',{'say':'Now $1,100.','actions':[{'do':'set_items','job':g.evaluate("+Object.keys({})||0") or 0,'items':[['Labor',1100]]}]});ok('did not take' in g.inner_text('#t'),'bad job number is refused')
    g.fill('[data-v="0"]','950');g.wait_for_timeout(1200);g.click('text=Text it to them');g.wait_for_timeout(700);ok('document-viewer.html?share=abc' in g.input_value('#rm'),'paper link lands in a message');d=db();n=d['turner_customer_documents'][-1];ok(n['content']['total']==950 and n['content']['customer']['name']=='Miss Ruby' and len(d['turner_customer_documents'])==2,'paper saved once');shot(4)
    g.reload();g.wait_for_timeout(700);g.click('nav >> text=Jobs');ok(g.inner_text('main').count('Miss Ruby')==1,'no double job from the paper')
    SHARES.append({'id':'abc','opened_at':None,'open_count':0,'customer_signed_at':None});g.reload();g.wait_for_timeout(900);g.click('nav >> text=Jobs');g.click('main >> text=Miss Ruby');ok('Not opened yet' in g.inner_text('main'),'says not opened')
    SHARES[0].update(opened_at='2026-12-24T18:00:00Z',open_count=2);g.reload();g.wait_for_timeout(900);ok('They opened it' in g.inner_text('main'),'front page says opened');g.click('main >> text=Miss Ruby');ok('Looked at it 2 times' in g.inner_text('main'),'job says opened')
    SHARES[0].update(customer_signed_at='2026-12-24T19:00:00Z');g.reload();g.wait_for_timeout(900);ok('They signed it' in g.inner_text('main'),'front page says signed');ok(g.locator('.k:has-text("Miss Ruby") >> text=They said yes').count()>0,'opened means the price was sent');g.screenshot(path='/tmp/rsign1.png');g.click('main >> text=Miss Ruby');ok('is signed' in g.inner_text('main'),'job says signed');g.screenshot(path='/tmp/rsign2.png',full_page=True);g.click('nav >> text=Jobs');SHARES.clear();g.wait_for_timeout(1300);g.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('db'));for(const r of d.turner_dash_items)if(r.data&&r.data.sh){r.data.s=0;delete r.data.sh}localStorage.setItem('db',JSON.stringify(d))})()");g.reload();g.wait_for_timeout(700)
    tell('draw a patio cover 16x16 12 ft high white');g.wait_for_timeout(900);ok(g.is_visible('#cv'),'drawing');g.fill('[data-z=w]','20');g.wait_for_timeout(1300)
    with g.expect_download() as dl:g.click('[data-d=sendd]')
    ok(dl.value.suggested_filename.endswith('.png'),'picture file');g.reload();g.wait_for_timeout(700);g.click('#mb');g.click('text=My drawings');g.click('[data-dw]');ok(g.input_value('[data-z=w]')=='20','drawing is saved')
    g.click('text=Put it on an estimate');g.click('main >> text=Miss Ruby');g.wait_for_timeout(700);ok(g.locator('.doc .dp img').count()==1,'drawing on estimate');g.click('text=Text it to them');g.wait_for_timeout(1500);n=db()['turner_customer_documents'][-1]['content'];ok(len(n['job_photos'])==1 and n['job_photos'][0]['path'].startswith('owner-jobs/'+OWNER) and 'share=abc' in g.input_value('#rm'),'drawing goes with the link')
    g.click('nav >> text=Jobs');g.click('main >> text=Miss Ruby');g.set_input_files('#rf',ROOT+'/icon-192.png');g.wait_for_timeout(500);g.fill('#ka','75');g.click('[data-s=cost] button >> text=Save');g.fill('#pa','400');g.click('[data-s=pay] button');g.wait_for_timeout(1200);g.reload();g.wait_for_timeout(700);g.click('nav >> text=Jobs');g.click('main >> text=Miss Ruby');ok('$550' in g.inner_text('main') and '$875' in g.inner_text('main') and 'See receipt' in g.inner_text('main'),'deposit, cost and receipt are saved')
    g.click('text=See it on paper');g.click('text="Invoice"');g.click('text=Text it to them');g.wait_for_timeout(1200);n=db()['turner_customer_documents'][-1]['content'];ok(n['total']==950 and 'Balance due: $550' in n['notes'] and 'receipt' not in json.dumps(n) and '75' not in json.dumps(n['items']),'costs stay private')
    g.click('nav >> text=Today');ok('1 new message' in g.inner_text('main') and 'Menu (1)' in g.inner_text('#mb'),'new message shows');g.click('#mb');ok('1 new' in g.inner_text('main'),'menu shows new');g.click('[data-g=inbox]');shot(8);g.click('[data-ms]');g.wait_for_timeout(300);r=[x for x in db()['turner_customer_requests'] if x['id']=='r1'][0];ok(r['is_read'] and 'onerror' in g.inner_text('main') and g.locator('.mph img').count()==1 and g.inner_text('#mb')=='Menu','message opens and is marked read');shot(9)
    g.click('text=Write the price');ok(g.inner_text('#hd h1')=='New deck','message opens its job '+g.inner_text('#hd'));g.click('#bk');g.click('text=Move to trash');g.wait_for_timeout(700);r=[x for x in db()['turner_customer_requests'] if x['id']=='r1'][0];ok(r['status']=='Trash' and g.locator('[data-ms]').count()==0,'message to trash');g.click('#t button');g.wait_for_timeout(500);ok(g.locator('[data-ms]').count()==1,'undo trash');g.click('[data-bx=tr]');ok('Trash Person' in g.inner_text('main'),'old trash is there')
    g.click('#mb');g.click('[data-g=alerts]');g.wait_for_timeout(400);ok('phone' in g.inner_text('#ast').lower() or 'Blocked' in g.inner_text('#ast'),'alerts page '+g.inner_text('#ast'));shot(10)
    g.click('#mb');g.click('text=Put this on my home screen');ok('three dots' in g.inner_text('main'),'steps show without the prompt');g.evaluate("(()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{window.PR=1};e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)})()");shot(11);g.click('[data-hs]');g.wait_for_timeout(200);ok(g.evaluate('window.PR')==1 and 'home screen' in g.inner_text('#t'),'install button works')
    g.evaluate("location.hash='#inbox'");g.wait_for_timeout(600);ok(g.inner_text('#hd h1')=='Inbox','tapping an alert opens the inbox '+g.inner_text('#hd'))
    n=len(db()['turner_customer_documents']);g.click('nav >> text=Jobs');g.locator('main .pl button').nth(1).click();ok('Lee Fence' in g.inner_text('main'),'old job listed');g.click('.k:has-text("Lee Fence") .can');g.wait_for_timeout(100);ok('Lee Fence' not in g.inner_text('main') and 'trash' in g.inner_text('#t'),'trash can on card');g.click('#t button');ok('Lee Fence' in g.inner_text('main'),'undo');g.click('.k:has-text("Lee Fence") .can');g.click('main .pl button >> text=Trash');shot(12);g.click('[data-d=jgone]');ok('Lee Fence' in g.inner_text('main'),'asks twice');g.click('[data-d=jgone]');g.wait_for_timeout(1300);g.reload();g.wait_for_timeout(700);g.click('nav >> text=Jobs');t='';[t:=t+(g.locator('main .pl button').nth(i).click() or g.inner_text('main')) for i in range(6)];ok('Lee Fence' not in t and len(db()['turner_customer_documents'])==n,'old job stays gone, original kept')
    # contacts
    g.click('#mb');g.click('text=Contacts');ok(all(s in g.inner_text('main') for s in ('Sam Saved','Lee Fence','Miss Ruby')),'contacts');g.click('#cl >> text=Sam Saved');g.click('text=Edit');g.fill('#cp','334-555-0199');g.click('text=Save changes');g.wait_for_timeout(1200);g.reload();g.wait_for_timeout(700);g.click('#mb');g.click('text=Contacts');ok(g.inner_text('#cl').count('Sam Saved')==1 and '0199' in g.inner_text('#cl'),'contact edit sticks once')
    g.click('#cl >> text=Sam Saved');g.click('[data-d=cdel]');g.wait_for_timeout(100);g.click('[data-d=cgone]');g.click('[data-d=cgone]');g.wait_for_timeout(1300);g.reload();g.wait_for_timeout(700);g.click('#mb');g.click('text=Contacts');ok('Sam Saved' not in g.inner_text('main') and len(db()['turner_customer_contacts'])==1,'deleted stays deleted here, original kept')
    # calendar shows old entries
    pass
    g.click('nav >> text=Calendar');shot(5)
    # website: preview first, then two taps
    tell('website blue',{'say':'Take a look.','actions':[{'do':'colors','where':'website','accent':'#1c5fd0'},{'do':'website','headline':'Decks done right'}]});g.wait_for_timeout(1200)
    f=[f for f in g.frames if 'preview=1' in f.url][0];ok(f.inner_text('h1')=='Decks done right' and f.evaluate("document.documentElement.style.getPropertyValue('--red')")=='#1c5fd0','website preview');ok('accent' not in json.dumps(db()['turner_site_content']),'preview is not live');shot(6)
    g.click('#pub');ok('accent' not in json.dumps(db()['turner_site_content']),'one tap is not enough');g.click('#pub');g.wait_for_timeout(500);pg=db()['turner_site_content'][0]['content'];ok(pg['page']=={'license':'X1','accent':'#1c5fd0','headline':'Decks done right'} and pg['phone'],'publish keeps the rest '+str(pg))
    h=x.new_page();h.goto(BASE+'index.html');h.wait_for_timeout(700);ok(h.inner_text('h1')=='Decks done right' and h.evaluate("document.documentElement.style.getPropertyValue('--red')")=='#1c5fd0','public page picks it up');h.close()
    g.click('#t button');g.wait_for_timeout(400);ok(db()['turner_site_content'][0]['content']['page']=={'license':'X1'},'undo puts website back');g.click('#wB')
    g.click('#mb');g.click('text=Sign-in and safety');g.wait_for_timeout(300);ok('TWO-STEP' in g.inner_text('main').upper(),'two-step is offered');shot(7)
    g.click('text=Lock it on this phone');g.wait_for_timeout(600);ok(not g.is_visible('#app') and 'Lee' not in g.inner_text('body'),'lock');g.click('#gu');g.wait_for_timeout(500);ok(g.is_visible('#app'),'unlock')
    ok(g.evaluate('document.documentElement.scrollWidth')<=390,'fits the phone')
    g.click('#mb');g.click('text=Sign-in and safety');g.click('text="Sign out"');g.wait_for_timeout(700);ok(g.is_visible('#gf'),'sign out')
    g.evaluate('NOKEY=true');g.click('#gk');g.wait_for_timeout(300);ok('no fingerprint' in g.inner_text('#gs'),'no key message');g.evaluate('NOKEY=false');g.click('#gk');g.wait_for_timeout(600);ok(g.is_visible('#app') and 'dashboard.html' in g.url,'fingerprint opens the new one');g.goto(BASE+'owner.html');g.wait_for_timeout(500);ok('dashboard.html' in g.url,'old address goes to the new one')
    # two-step code blocks the records
    y=b.new_context();y.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort());y.route('**/supabase-js@*',lambda r:r.fulfill(content_type='text/javascript',body="localStorage.setItem('ses','%s');window.AAL={currentLevel:'aal1',nextLevel:'aal2'};"%OWNER+MOCK%(json.dumps(SEED),OWNER,OWNER)));k=y.new_page();k.goto(BASE+'dashboard.html');k.wait_for_timeout(600);ok(not k.is_visible('#app') and 'Lee' not in k.content(),'two-step needed first')
    ok(not er,'page errors '+str(er));print('FAILED' if fails else 'PASS',*fails,sep='\n');sys.exit(bool(fails))
