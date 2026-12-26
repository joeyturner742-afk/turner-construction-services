"""Emptying the trash: it asks first, deletes for real, and never touches what is still in use. Made-up data only."""
import functools,http.server,json,os,re,sys,threading
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{srv.server_address[1]}/'
src=open(os.path.join(ROOT,'tests/dashboard-smoke.py'),encoding='utf-8').read()
OWNER=re.search(r"OWNER='(.+?)'",src)[1];MOCK=re.search(r"MOCK='''(.*?)'''",src,re.S)[1]
MOCK=MOCK.replace("else throw Error(op+' '+t)","else if(op=='delete'){out=d[t].filter(r=>f.every(g=>g(r)));d[t]=d[t].filter(r=>!out.includes(r))}else throw Error(op+' '+t)").replace("remove:async()=>({})","remove:async p=>{if(window.FAIL)return{error:{message:'offline'}};LOG.push(['remove',b,p]);return{data:p.map(name=>({name})),error:null}}")
assert "op=='delete')" in MOCK and "'remove',b,p" in MOCK
O='owner-jobs/'+OWNER+'/'
rq=lambda i,n,st,ph=(),scan='clean':{'id':i,'created_at':'2026-12-20T15:00:00Z','customer_name':n,'phone':'334-555-01'+i[-2:],'email':'','project_location':'','project_type':'Deck','details':'x','photo_paths':list(ph),'photo_scan_status':scan,'is_read':True,'status':st,'security_status':'clear'}
job=lambda w,c,x,ph=():{'w':w,'s':0,'why':'','m':'','i':[[w,100]],'q':[],'ph':[{'path':q} for q in ph],'c':c,'x':x}
it=lambda k,kind,d:{'owner_id':OWNER,'key':k,'kind':kind,'data':d,'gone':False}
per=lambda n,x:{'n':n,'p':'334-555-0000','e':'','t':'','q':'','x':x}
SEED={'turner_customer_requests':[rq('m11','Msg Gone','Trash',['gone.jpg']),rq('m12','Msg Used','Trash',['used.jpg']),rq('m13','Msg Checking','Trash',['wait.jpg'],'pending'),rq('m14','Msg Live','New',['live.jpg']),rq('m15','Msg Plain','Trash',[],'not_required')],
'turner_customer_documents':[{'id':'d9','request_id':'m16','doc_type':'Estimate','title':'Zombie paper','status':'Draft','created_at':'2026-12-10T15:00:00Z','updated_at':'2026-12-11T15:00:00Z','content':{'customer':{'name':'Zoe Zombie','phone':'334-555-0177'},'items':[],'total':0}}],
'turner_customer_contacts':[{'name':'Con Gone','phone':'334-555-0000','match_key':'phone:3345550000','is_hidden':False}],
'turner_owner_calendar_events':[],'turner_site_content':[{'id':'public','content':{}}],'turner_project_photos':[],
'turner_dash_items':[it('con:phone:3345550000','contact',per('Con Gone',1)),it('p:used','contact',per('Con Used',1)),it('p:ok','contact',per('Con Kept',0)),
 it('j:t1','job',job('Trash job one','p:ok',1,[O+'t1/a.jpg',O+'shared/b.jpg'])),it('j:t2','job',job('Trash job two','con:phone:3345550000',1)),
 it('j:live','job',job('Live job','p:used',0,[O+'shared/b.jpg','used.jpg'])),{**it('req:m16','job',{}),'gone':True}]}
fails=[]
def ok(c,m):
    print('ok ' if c else 'NOT',m,flush=True)
    if not c:fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch();x=b.new_context(viewport={'width':390,'height':844});er=[]
    x.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
    x.route('**/supabase-js@*',lambda r:r.fulfill(content_type='text/javascript',body="if(!localStorage.getItem('ses'))localStorage.setItem('ses','%s');"%OWNER+MOCK%(json.dumps(SEED),OWNER,OWNER)))
    g=x.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(BASE+'dashboard.html');g.wait_for_timeout(1300)
    db=lambda:json.loads(g.evaluate("localStorage.getItem('db')")or json.dumps(SEED))
    ids=lambda:{r['id'] for r in db()['turner_customer_requests']}
    dash=lambda k:next(r for r in db()['turner_dash_items'] if r['key']==k)
    text=lambda:g.inner_text('main')
    openT=lambda:(g.click('#mb'),g.click('#dr [data-g=trash]'),g.wait_for_timeout(400))
    g.click('#mb');g.click('#dr [data-g=jobs]');g.wait_for_timeout(300);ok('Zombie' not in text() and 'Zoe' not in text(),'a paper from a deleted message does not come back as a job')
    openT();t=text();ok(all(w in t for w in('Trash job one','Trash job two','Con Gone','Con Used','Msg Gone','Msg Plain')) and 'Live job' not in t and 'Msg Live' not in t,'one screen shows everything in the trash')
    g.screenshot(path=os.environ.get('SHOTS','/tmp')+'/trash1.png')
    g.click('[data-tr=ask]');g.wait_for_timeout(150);g.screenshot(path=os.environ.get('SHOTS','/tmp')+'/trash2.png')
    ok('Delete 2 jobs, 2 contacts and 4 messages forever?' in text(),'it says exactly what will go')
    ok(len(ids())==5 and not dash('j:t1')['gone'],'the first tap deletes nothing')
    g.click('[data-tr=no]');g.wait_for_timeout(200);ok(len(ids())==5 and g.is_visible('[data-tr=ask]'),'No keeps everything')
    # no signal: nothing may be reported as deleted
    g.evaluate("window.FAIL=true");g.click('[data-tr=ask]');g.wait_for_timeout(800);g.click('[data-tr=yes]');g.wait_for_timeout(9500)
    ok('Not everything was deleted' in g.inner_text('#t') and len(ids())==5 and not g.evaluate("LOG.some(l=>l[0]=='remove')"),'with no signal it says so and removes no pictures')
    ok('Trash job one' in text() and 'Con Gone' in text(),'and it all stays in the trash to try again')
    g.evaluate("window.FAIL=false");g.wait_for_timeout(1500);ok(not dash('j:t1')['gone'],'nothing half deletes later by itself');g.reload();g.wait_for_timeout(1300);openT()
    g.click('[data-tr=ask]');g.click('[data-tr=yes]',timeout=400);g.wait_for_timeout(300);ok(len(ids())==5,'a fast double tap does not count as yes')
    g.wait_for_timeout(700);g.click('[data-tr=yes]');g.wait_for_timeout(2500);m=g.inner_text('#t');print('   said:',m)
    ok(ids()=={'m12','m13','m14'},'finished messages are really gone: '+str(ids()))
    ok(dash('j:t1')['gone'] and dash('j:t1')['data']=={} and dash('j:t2')['gone'],'both jobs are erased')
    ok(dash('con:phone:3345550000')['gone'] and not db()['turner_customer_contacts'],'the contact is erased everywhere')
    ok(not dash('p:used')['gone'] and 'Con Used' in m and 'still being checked' in m and 'Msg Used' in m,'what a job still uses stays, and it says why')
    rm=[f for l in g.evaluate("LOG.filter(l=>l[0]=='remove')") for f in l[2]];ok(sorted(rm)==sorted([O+'t1/a.jpg','gone.jpg']),'only pictures nothing else uses are removed: '+str(rm))
    ok(not dash('j:live')['gone'] and not dash('p:ok')['gone'],'live jobs and contacts are untouched')
    g.reload();g.wait_for_timeout(1300);openT();ok('Trash job' not in text() and 'Msg Gone' not in text(),'still gone after reopening')
    # one at a time, and putting back
    g.click('[data-tr=pb]');g.wait_for_timeout(900);ok('Con Used' not in text() and not dash('p:used')['data'].get('x'),'Put it back works')
    g.click('[data-tr=mb]');g.wait_for_timeout(900);ok(sum(r['status']=='New' for r in db()['turner_customer_requests'])==2,'a message can go back too')
    ok(not er,'page errors '+str(er));b.close()
print('FAILED' if fails else 'PASS',*fails,sep='\n');sys.exit(bool(fails))
