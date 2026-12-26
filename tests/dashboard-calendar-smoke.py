"""Calendar notes, quick papers, Save and Inbox on the owner dashboard. Everything is made up."""
import os,json,sys,datetime,functools,http.server,threading
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=open(os.path.join(ROOT,'tests/dashboard-smoke.py'),encoding='utf-8').read()
ns={};exec(src[src.index("OWNER="):src.index("SHARES=[]")],ns);MOCK,SEED,OWNER=ns['MOCK'],ns['SEED'],ns['OWNER']
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{srv.server_address[1]}/';OUT=os.environ.get('SHOTS');fails=[]
def ok(c,m):
    if not c:fails.append(m);print('x',m,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch();x=b.new_context(viewport={'width':360,'height':760},device_scale_factor=2 if OUT else 1);er=[]
    x.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
    x.route('**/supabase-js@*',lambda r:r.fulfill(content_type='text/javascript',body=MOCK%(json.dumps(SEED),OWNER,OWNER)))
    x.route('**/functions/v1/turner-assistant',lambda r:r.fulfill(status=503,body='{}'))
    x.route('**/functions/v1/tcs-document-share',lambda r:r.fulfill(content_type='application/json',body='{"shares":[]}'))
    g=x.new_page();g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(BASE+'dashboard.html');g.evaluate("localStorage.setItem('ses','%s')"%OWNER);g.reload();g.wait_for_selector('#app',state='visible')
    db=lambda:g.evaluate("JSON.parse(localStorage.getItem('db')||'{}')")
    cal=lambda:next((r['data']['list'] for r in db().get('turner_dash_items',[]) if r['key']=='cal'),[])
    main=lambda:g.inner_text('main');toast=lambda:g.inner_text('#t');save=lambda:g.wait_for_timeout(1200)
    shot=lambda n:OUT and (g.wait_for_timeout(100),g.screenshot(path=f'{OUT}/{n}.png'))
    today=g.evaluate("(()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()]})()");T=datetime.date(*today);iso=lambda n:(T+datetime.timedelta(n)).isoformat()
    wd=lambda i:iso((i-T.weekday()+7)%7 or 7) # Monday is 0
    save();ok(not db().get('turner_dash_items'),'opening writes nothing');shot('1-today')
    ok(all(g.evaluate("[...document.querySelectorAll('nav button')].map(b=>b.scrollWidth<=b.clientWidth+1)")),'bottom words are not cut off')
    # a note with no job
    g.click('nav >> text=Calendar');g.fill('#ct2','Pick up lumber <b>');g.click('[data-k] >> nth=0');ok(g.input_value('#ct2')=='Pick up lumber <b>','words stay when the day changes')
    g.fill('#cd',iso(20));g.dispatch_event('#cd','change');g.click('[data-s=cnote] button');ok('Pick up lumber <b>' in main() and 'Saved for' in toast(),'note shows');save()
    ok([(n['d'],n['t']) for n in cal()]==[(iso(20),'Pick up lumber <b>')],'note is saved '+str(cal()))
    g.reload();g.wait_for_selector('#app',state='visible');g.click('nav >> text=Calendar');ok('Pick up' not in main(),'only on its own day');g.fill('#cd',iso(20));g.dispatch_event('#cd','change');ok('Pick up lumber' in main(),'still there after reopening');shot('2-calendar')
    g.click('[data-cn=ok]');ok('Not done' in main(),'done');g.click('[data-cn=rm]');ok('Pick up' not in main(),'deleted');g.click('#t button');ok('Pick up' in main(),'undo')
    # talk
    def tell(s):g.click('#talk');g.fill('#tx',s);g.press('#tx','Enter');g.wait_for_timeout(250)
    has=lambda d,t:(save(),any(n['d']==d and n['t']==t for n in cal()))[1]
    for s,d,t in (('hey add pick up screws to my calendar tomorrow',iso(1),'Pick up screws'),('Put dentist on my calendar for Friday at 3',wd(4),'Dentist at 3'),('remind me to call the inspector on Monday',wd(0),'Call the inspector'),('put call Lee about the fence on my calendar tomorrow',iso(1),'Call Lee about the fence')):
        tell(s);ok(has(d,t),f'{s} -> {cal()[-1:]}')
    tell('add this to my calendar');ok('What should I put' in g.inner_text('#sm'),'asks what');g.fill('#tx','get gas today');g.press('#tx','Enter');ok(has(iso(0),'Get gas'),'answer lands '+str(cal()[-1:]))
    n=len(cal());tell("put Lee's fence on my calendar Monday");save();ok(len(cal())==n and any(r['data'].get('d')==wd(0) and r['kind']=='job' for r in db()['turner_dash_items']),'a real job is booked, not noted')
    tell("what's on my calendar tomorrow");ok('Pick up screws' in main() and len(cal())==n,'shows a day')
    tell('blah blah');ok('simple orders' in g.inner_text('#sm') and g.locator('#sm').is_visible(),'says what it knows');g.click('#sx')
    g.click('nav >> text=Today');ok('Get gas' in main(),'today shows notes')
    # contract in two taps, Save says so
    g.click('[data-np=Contract]');shot('3-new');g.fill('#an','Mike Smith');g.fill('#aw','Back deck');g.fill('#pp','4,200');g.click('[data-s=pnew] button');ok('CONTRACT' in g.inner_text('.doc') and '$4,200' in g.inner_text('.doc'),'contract opens')
    g.fill('#et','Half down');g.fill('#ni','Stairs');shot('4-paper');g.locator('[data-d=keep]').last.click();g.wait_for_timeout(500);ok('Saved. Find it' in toast() and 'Stairs' in main(),'save says so, keeps the line '+toast());shot('5-saved')
    job=lambda:next(r['data'] for r in db()['turner_dash_items'] if r['data'].get('w')=='Back deck');ok(job()['tm']=='Half down' and job()['i'][1][0]=='Stairs','saved for real')
    g.evaluate('FAIL=true');g.fill('#et','Third down');g.locator('[data-d=keep]').last.click();g.wait_for_timeout(9500);ok('Not saved yet' in toast(),'never says saved when it is not '+toast());g.evaluate('FAIL=false');save()
    g.fill('#dd',iso(2));save();ok(job()['d']==iso(2),'calendar from the paper');g.click('nav >> text=Calendar');g.fill('#cd',iso(2));g.dispatch_event('#cd','change');ok('Back deck' in main(),'job is on that day before it is booked')
    g.fill('#cd',iso(4));g.dispatch_event('#cd','change');g.click('summary');g.click('[data-jd] >> text=Mike Smith');save();ok(job()['d']==iso(4),'job picked from the calendar')
    g.click('nav >> text=Today');g.click('[data-np=Invoice]');g.click('[data-pj] >> text=Mike Smith');ok('INVOICE' in g.inner_text('.doc') and 'Mike Smith' in g.inner_text('.doc'),'paper from a job he has')
    tell('start a contract for Pat Jones 12 by 16 deck');ok('CONTRACT' in g.inner_text('.doc') and 'Pat Jones' in g.inner_text('.doc') and '$12' not in g.inner_text('.doc'),'contract by voice')
    # inbox is one tap away
    ok('(1)' in g.inner_text('#ib'),'count on the inbox');g.click('#ib');ok('Pat <b>Web' in main(),'message is there');shot('6-inbox');g.click('#mb');g.click('main [data-g=money]');ok('owed to you' in g.inner_text('#hd'),'money is in the menu')
    ok(g.evaluate('document.documentElement.scrollWidth')<=360,'fits the phone')
    h=x.new_page();h.goto(BASE+'index.html');ok(h.locator('footer a[href="#request"]').count()==1 and h.locator('#request').is_visible(),'website message link')
    ok(not er,'page errors '+str(er));print('FAILED' if fails else 'PASS',*fails,sep='\n');sys.exit(bool(fails))
