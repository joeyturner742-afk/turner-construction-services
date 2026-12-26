"""Any kind of paper, plus the copy buttons. Made-up data only."""
import functools,http.server,json,os,re,sys,threading
from playwright.sync_api import sync_playwright
import traceback
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{srv.server_address[1]}/'
src=open(os.path.join(ROOT,'tests/dashboard-smoke.py'),encoding='utf-8').read()
OWNER=re.search(r"OWNER='(.+?)'",src)[1];MOCK=re.search(r"MOCK='''(.*?)'''",src,re.S)[1]
SEED={'turner_customer_requests':[],'turner_customer_documents':[],'turner_customer_contacts':[],'turner_owner_calendar_events':[],'turner_site_content':[{'id':'public','content':{}}],'turner_project_photos':[]}
fails=[]
def ok(c,m):
    print('ok ' if c else 'NOT',m,flush=True)
    if not c:fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch();x=b.new_context(viewport={'width':390,'height':844},permissions=['clipboard-read','clipboard-write'])
    er=[]
    x.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
    x.route('**/functions/v1/tcs-document-share',lambda r:r.fulfill(content_type='application/json',body=json.dumps({'shares':[]} if 'owner-list' in (r.request.post_data or '') else {'shareId':'abc123'})))
    x.route('**/supabase-js@*',lambda r:r.fulfill(content_type='text/javascript',body="if(!localStorage.getItem('ses'))localStorage.setItem('ses','%s');"%OWNER+MOCK%(json.dumps(SEED),OWNER,OWNER)))
    g=x.new_page();g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(BASE+'dashboard.html');g.wait_for_timeout(1500)
    saved=lambda:json.loads(g.evaluate("JSON.stringify((JSON.parse(localStorage.getItem('db')||'{}').turner_dash_items||[]).find(r=>r.key=='biz')?.data||{})"))

    # He names his own kind of paper and it becomes a real paper.
    g.click('#mb');g.click('#dr [data-g=docs]');g.wait_for_timeout(600)
    g.click('summary:has-text("Another kind of paper")')
    g.fill('#kn2','warranty');g.click('form[data-s=kind] button');g.wait_for_timeout(900)
    ok('new warranty' in g.inner_text('body').lower(),'naming one starts a new warranty')
    g.fill('#an','Pat Example');g.fill('#aw','Back deck');g.fill('#ap','3345550186')
    g.click('form[data-s=pnew] button.p');g.wait_for_timeout(1200)
    ok('WARRANTY' in g.inner_text('.dv'),'the paper he sees says WARRANTY')
    ok('Warranty' in saved().get('docs',[]),'his kind is saved for next time')
    g.fill('#ni','Five year warranty on the deck');g.click('form[data-s=item] button');g.wait_for_timeout(400)
    g.fill('[data-v="0"]','75');g.wait_for_timeout(500);ok(g.is_visible('#tot') and '$75' in g.inner_text('.dv'),'putting a price on it shows a total')
    g.fill('[data-v="0"]','0');g.click('[data-d=keep]');g.wait_for_timeout(1500)

    # It is listed with the rest of his papers and can be filtered.
    print('--- papers screen ---',flush=True)
    g.click('#mb');g.click('#dr [data-g=docs]');g.wait_for_timeout(700)
    ok(g.is_visible('[data-np=Warranty]'),'Warranty is a button next to the built-in ones')
    ok(g.is_visible('[data-pf=Warranty]'),'he can filter his papers by Warranty')
    g.click('summary:has-text("Another kind of paper")')
    ok(g.is_visible('[data-kx=Warranty]'),'he can take his own kind off the list')
    body=g.inner_text('body')
    ok(all(k in body for k in ('Contract','Invoice','Receipt','Change Order')),'the five built-in kinds are still there')

    # Taking it off the list keeps the paper he already made.
    g.click('[data-kx=Warranty]');g.wait_for_timeout(900)
    ok(not g.is_visible('[data-np=Warranty]'),'it comes off the button list')
    ok(g.is_visible('[data-pf=Warranty]'),'the paper he already made keeps its kind')
    ok('Warranty' not in saved().get('docs',[]),'it is off his saved list')

    # The copy buttons, on a paper with no price at all.
    g.click('[data-pf=Warranty]');g.wait_for_timeout(400);g.click('[data-pj]');g.wait_for_timeout(900)
    ok('$' not in g.inner_text('.dv'),'a warranty shows no money at all')
    g.evaluate("()=>{const f=client.storage.from.bind(client.storage);client.storage.from=b=>{const o=f(b),u=o.upload;o.upload=async(p,body,opt)=>{if(b=='tcs-shared-documents')window.SENT=await body.text();return u(p,body,opt)};return o}}")
    g.click('text=Send it to them');g.wait_for_timeout(1500)
    sent=g.evaluate("window.SENT||''")
    ok('WARRANTY' in sent and 'Five year warranty on the deck' in sent,'the page she opens says WARRANTY and what it covers')
    ok('$' not in sent.split('<body')[-1] and 'Unit price' not in sent,'the page she opens shows no money')
    msg=g.input_value('#rm')
    ok('share=' in msg,'he can send one with no price on it')
    g.click('[data-cp=msg]');g.wait_for_timeout(600)
    ok(g.evaluate("navigator.clipboard.readText()")==msg,'Copy it copies the whole message')
    g.click('#bk');g.wait_for_timeout(900)
    cp=g.locator('[data-cp]:not([data-cp=msg])')
    ok(cp.count()>0,'a Copy the link button sits beside what he sent')
    g.screenshot(path=os.environ.get('SHOTS','/tmp')+'/paper-copy.png')
    box=cp.first.bounding_box();ok(box['x']>=0 and box['x']+box['width']<=390 and box['height']<=70,'the Copy button fits the phone: '+str(box))
    cp.first.click();g.wait_for_timeout(600)
    got=g.evaluate("navigator.clipboard.readText()")
    ok(got.startswith('https://joeyturner742-afk.github.io/turner-construction-services/document-viewer.html?share='),'it copies the real link: '+got)
    ok('Copied' in g.inner_text('#t'),'it tells him it copied')
    ok(not er,'page errors '+str(er))
    b.close()
print('FAILED' if fails else 'PASS',*fails,sep='\n');sys.exit(bool(fails))
