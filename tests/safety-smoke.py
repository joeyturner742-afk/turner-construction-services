"""Old paper links stay shut, new ones work, and the backup and virus messages show. All made up."""
import functools,http.server,importlib.util,json,os,re,sys,threading,urllib.parse
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{srv.server_address[1]}/'
src=open(os.path.join(ROOT,'tests/dashboard-smoke.py'),encoding='utf-8').read()
OWNER=re.search(r"OWNER='(.+?)'",src)[1];MOCK=re.search(r"MOCK='''(.*?)'''",src,re.S)[1]
R=lambda i,s:{'id':i,'created_at':'2026-12-20T15:00:00Z','customer_name':'Made Up','phone':'334-555-0101','email':'','project_location':'','project_type':'Deck','details':'Hi','photo_paths':['a.jpg'],'photo_scan_status':s,'status':'New','security_status':'clear','is_read':False}
SEED={'turner_customer_requests':[R('r1','infected')],'turner_customer_documents':[],'turner_customer_contacts':[],'turner_owner_calendar_events':[],'turner_site_content':[],'turner_project_photos':[]}
fails=[]
def ok(c,m):
    print('ok ' if c else 'NOT',m,flush=True)
    if not c:fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch();x=b.new_context(viewport={'width':390,'height':844},accept_downloads=True);er=[]
    cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
    def api(r):
        if r.request.method=='OPTIONS':return r.fulfill(status=200,headers=cors)
        if 'tcs-document-share' in r.request.url:return r.fulfill(headers=cors,content_type='application/json',body=json.dumps({'url':'https://mbmacrujelwvwricreys.supabase.co/storage/v1/object/sign/tcs-shared-documents/customer-documents/x.html?token=t','estimateTotal':100}))
        return r.fulfill(headers=cors,content_type='text/html',body='<!doctype html><html><body><h1>Real estimate</h1></body></html>')
    x.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE) else api(r) if 'mbmacrujelwvwricreys' in r.request.url else r.abort())
    g=x.new_page();g.on('pageerror',lambda e:er.append(str(e)))
    for q in ('?html=','?share=11111111-1111-4111-8111-111111111111&html='):
        g.goto(BASE+'document-viewer.html'+q+urllib.parse.quote('<!doctype html><html><body><h1>FAKE</h1></body></html>'));g.wait_for_timeout(500)
        ok('shut off' in g.inner_text('#status') and not any('FAKE' in f.content() for f in g.frames),'a page carried in the link is never shown '+q[:6])
    g.goto(BASE+'document-viewer.html?html=');g.wait_for_timeout(300);ok('shut off' in g.inner_text('#status'),'empty old link too')
    g.goto(BASE+'document-viewer.html?share=11111111-1111-4111-8111-111111111111');g.wait_for_timeout(700)
    ok(g.frame_locator('#documentFrame').locator('h1').inner_text()=='Real estimate' and g.is_visible('#signaturePanel') and 'DOWNLOAD' in g.inner_text('#manual'),'a real estimate opens and can be signed')
    g.goto(BASE+'document-viewer.html#file='+urllib.parse.quote('https://evil.example/storage/v1/object/sign/tcs-shared-documents/customer-documents/x.html'));g.reload();g.wait_for_timeout(400);ok('not a valid' in g.inner_text('#status'),'a paper from somewhere else is refused')
    mock=MOCK%(json.dumps(SEED),OWNER,OWNER)
    mock+=''';(()=>{const c=window.supabase.createClient;window.supabase.createClient=(...a)=>{const o=c(...a),f=o.storage.from;o.storage.from=b=>({...f(b),list:async()=>window.NOCOPY?{data:null,error:{message:'x'}}:({data:(window.COPIES||[]).map(name=>({name})),error:null}),download:async p=>(window.GOT=b+'/'+p,{data:new Blob(['copy']),error:null})});return o}})()'''
    x.route('**/supabase-js@*',lambda r:r.fulfill(content_type='text/javascript',body="localStorage.setItem('ses','%s');"%OWNER+mock))
    g.goto(BASE+'dashboard.html');g.wait_for_timeout(1200)
    safe=lambda:(g.click('#mb'),g.click('#dr [data-g=safe]'),g.wait_for_timeout(400))
    safe();ok('no copy yet' in g.inner_text('#bkp'),'says when there is no copy');g.click('[data-d=copy]');g.wait_for_timeout(200);ok('no copy yet' in g.inner_text('#t'),'nothing to save yet')
    day=g.evaluate("new Date().toISOString().slice(0,10)")
    g.evaluate("d=>window.COPIES=['turner-backup-2026-01-02.json.gz','turner-backup-'+d+'.json.gz','other.txt']",day);safe();t=g.inner_text('#bkp');ok('newest is from' in t and 'wrong' not in t,'shows the newest copy: '+t)
    with g.expect_download() as d:g.click('[data-d=copy]')
    ok(d.value.suggested_filename=='turner-backup-'+day+'.json.gz' and g.evaluate('GOT')=='tcs-backups/data/turner-backup-'+day+'.json.gz','saves the newest copy to the phone')
    g.screenshot(path=os.environ.get('SHOT','/tmp/safety.png'),full_page=True)
    g.evaluate("window.COPIES=['turner-backup-2026-01-02.json.gz']");safe();ok('Something is wrong' in g.inner_text('#bkp'),'warns if copies stop')
    g.evaluate('window.NOCOPY=true');safe();ok('could not be checked' in g.inner_text('#bkp'),'says when it cannot check')
    g.evaluate("location.hash='#inbox'");g.wait_for_timeout(500);g.click('main button:has-text("Made Up")');g.wait_for_timeout(400);t=g.inner_text('main');ok('A virus was found' in t and not g.query_selector('#mph'),'says a virus was found and shows no picture')
    ok(g.evaluate('document.documentElement.scrollWidth')<=390,'fits the phone');ok(not er,'page errors '+str(er));b.close()
print('FAILED' if fails else 'PASS',*fails,sep='\n');sys.exit(bool(fails))
