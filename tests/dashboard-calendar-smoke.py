"""The combined owner dashboard: calendar, documents, photos, materials, money, menu and Talk. Everything is made up.
PART=1, 2 or 3 runs a third of it, so the parts can run at the same time."""
import os,json,sys,datetime,functools,http.server,threading
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=open(os.path.join(ROOT,'tests/dashboard-smoke.py'),encoding='utf-8').read()
ns={};exec(src[src.index("OWNER="):src.index("SHARES=[]")],ns);MOCK,SEED,OWNER=ns['MOCK'],ns['SEED'],ns['OWNER']
NOW=datetime.datetime.now(datetime.timezone.utc);SEED['turner_project_photos']=[{'id':'old1','title':'Old pier','category':'Decks & Porches','storage_path':'projects/old1.jpg','sort_order':3,'is_active':True,'created_at':'2026-12-08T10:00:00Z'}];SEED['turner_customer_documents'].append({'id':'d9','request_id':None,'doc_type':'Estimate','title':'Barn','status':'Archived','created_at':'2026-12-01T15:00:00Z','updated_at':'2026-12-02T15:00:00Z','content':{'customer':{'name':'Olive Old','phone':'334-555-0188','project':'Barn doors'},'items':[{'description':'Doors','qty':2,'price':150}],'total':300,'scope':'<p>Hang</p><p>doors</p>'}});SEED['turner_site_events']=[{'id':i,'session_id':s,'source':o,'created_at':(NOW-datetime.timedelta(days=d)).isoformat()} for i,(s,o,d) in enumerate([('a','Facebook',0),('a','Facebook',1),('b','Google',2),('c','Direct / unknown',3),('d','Nextdoor',60)])]
MOCK=MOCK.replace("return Promise.resolve().then(()=>{","return new Promise(r=>setTimeout(r,op=='select'&&window.SLOW||0)).then(()=>{",1);assert 'window.SLOW' in MOCK
# the photo order has to be tested against a database that sorts
MOCK=MOCK.replace('out=d[t].filter(r=>f.every(g=>g(r)));',"out=d[t].filter(r=>f.every(g=>g(r)));if(t=='turner_project_photos')out=[...out].sort((x,y)=>x.sort_order-y.sort_order);",1);assert 'x.sort_order-y' in MOCK
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{srv.server_address[1]}/';OUT=os.environ.get('SHOTS');PART=os.environ.get('PART');fails=[]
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
    g.wait_for_timeout(100);ok(all(g.evaluate("[...document.querySelectorAll('nav button')].map(b=>b.scrollWidth<=b.clientWidth+1)")),'bottom words are not cut off')
    def tell(s):g.click('#talk');g.fill('#tx',s);g.press('#tx','Enter');g.wait_for_timeout(250)
    has=lambda d,t:(save(),any(n['d']==d and n['t']==t for n in cal()))[1]
    menu=lambda k:(g.click('#mb'),g.click(f'#dr [data-g={k}]'));nv=lambda s:g.click(f'nav >> text={s}');hd=lambda:g.inner_text('#hd')
    rows=lambda:{r['key']:r['data'] for r in db().get('turner_dash_items',[]) if not r.get('gone')};biz=lambda:rows().get('biz',{'mats':[],'cost':[]})
    def goto(k):g.fill('#cd',k);g.dispatch_event('#cd','change')
    pics=lambda *f:(g.evaluate("document.querySelector('#t span').textContent=''"),g.set_input_files('#pf',[ROOT+'/'+y for y in f]),g.wait_for_function("/saved/.test(document.querySelector('#t span').textContent)",timeout=8000),g.wait_for_timeout(150))
    def notes():
        # a note with no job, from the month
        nv('Calendar');shot('2-calendar');ok(g.locator('.mo button').count() in (28,35,42) and g.locator('.mo .td').count()==1,'whole month shows');g.click('.mo .td');ok(g.is_visible('#ct2'),'one tap opens the day')
        goto(iso(20));g.fill('#ct2','Pick up lumber <b>');g.click('[data-s=cnote] button');ok('Pick up lumber <b>' in main() and 'Saved for' in toast(),'note shows');save();shot('3-day')
        ok([(n['d'],n['t']) for n in cal()]==[(iso(20),'Pick up lumber <b>')],'note is saved '+str(cal()))
        g.reload();g.wait_for_selector('#app',state='visible');nv('Calendar');ok('Pick up lumber' in main(),'coming up shows it after reopening');g.click('.mo .td');ok('Pick up' not in main(),'only on its own day');goto(iso(20));ok('Pick up lumber' in main(),'on its day')
        g.click('[data-cn=ok]');ok('Not done' in main(),'done');g.click('[data-cn=rm]');ok('Pick up' not in main(),'deleted');g.click('#t button');ok('Pick up' in main(),'undo')
        g.click('[data-cn=ed]');ok(g.input_value('#ct2').startswith('Pick up'),'a note opens to change');g.fill('#ct2','Pick up nails');g.fill('#cnd',iso(3));g.click('[data-s=cnote] button');ok(has(iso(3),'Pick up nails') and len(cal())==1,'note is changed and moved, not doubled')
        g.click('[data-cn=job]');g.fill('#an','Day Person');g.fill('#aw','Gate');g.click('[data-s=job] button >> nth=0');save();ok(any(r.get('w')=='Gate' and r.get('d')==iso(3) for r in rows().values()),'job started from a day lands on it');nv('Calendar');ok('Day Person' in main(),'month shows the job')
        # old calendar entries show in the same place
        g.click('.mo .td');goto('2026-12-25');ok('Old calendar note' in main(),'entry from the old dashboard')
        # talk
        for s,d,t in (('hey add pick up screws to my calendar tomorrow',iso(1),'Pick up screws'),('Put dentist on my calendar for Friday at 3',wd(4),'Dentist at 3'),('remind me to call the inspector on Monday',wd(0),'Call the inspector'),('put call Lee about the fence on my calendar tomorrow',iso(1),'Call Lee about the fence')):
            tell(s);ok(has(d,t),f'{s} -> {cal()[-1:]}')
        tell('add this to my calendar');ok('What should I put' in g.inner_text('#sm'),'asks what');g.fill('#tx','get gas today');g.press('#tx','Enter');ok(has(iso(0),'Get gas'),'answer lands '+str(cal()[-1:]))
        n=len(cal());tell("put Lee's fence on my calendar Monday");save();ok(len(cal())==n and any(r.get('d')==wd(0) and r.get('w') for r in rows().values()),'a real job is booked, not noted')
        tell("what's on my calendar tomorrow");ok('Pick up screws' in main() and len(cal())==n,'shows a day')
        tell('blah blah');ok('I heard' in g.inner_text('#sm') and 'blah blah' in g.inner_text('#sm'),'says what it heard');g.click('[data-sv=note]');ok('blah blah' in main() and 'Saved to your notes' in toast(),'one tap keeps it')
        # said on his phone, December 26
        n=len(cal());tell('Go to calendar');ok(len(cal())==n and '2026' in hd(),'go to calendar only opens it '+hd()+str(cal()[-1:]))
        for s,d,t in (('Pick up four 2x4s for Monday',wd(0),'Pick up four 2x4s'),('call Mike Friday at 3',wd(4),'Call Mike at 3'),('I need to pick up lumber tomorrow',iso(1),'Pick up lumber')):
            tell(s);ok(has(d,t),f'{s} -> {cal()[-1:]}')
        for s,m in (('Buy me a boat','A boat'),('I need 10 deck screws','10 deck screws')):tell(s);ok('Materials' in hd() and m in main(),f'{s} -> {toast()}')
        tell('Draw me a 16 by 16 patio cover');ok('Patio cover, 16 by 16' in hd(),'drawing '+hd());n=len(cal());tell('calendar');tell('open my photos');ok('Photos' in hd() and len(cal())==n,'places')
        nv('Today');ok('Get gas' in main() and 'Tomorrow' in main(),'today shows notes and what is next')
    def papers():
        # paper in two taps, Save says so
        nv('Documents');shot('4-documents');ok('Lee Fence' in main() and 'Olive Old' not in g.locator('main .li').first.inner_text(),'papers listed');g.click('[data-np=Contract]');g.fill('#an','Mike Smith');g.fill('#aw','Back deck');g.fill('#pp','4,200');g.click('[data-s=pnew] button');ok('CONTRACT' in g.inner_text('.doc') and '$4,200' in g.inner_text('.doc'),'contract opens')
        g.fill('#et','Half down');g.fill('#ni','Stairs');g.locator('[data-d=keep]').last.click();g.wait_for_timeout(500);ok('Saved. Find it under Documents' in toast() and g.input_value('[data-n="1"]')=='Stairs','save says so, keeps the line '+toast())
        job=lambda:next(r for r in rows().values() if r.get('w')=='Back deck');ok(job()['tm']=='Half down' and job()['i'][1][0]=='Stairs' and list(job()['pp'])==['Contract'],'saved for real')
        g.evaluate('FAIL=true');g.fill('#et','Third down');g.locator('[data-d=keep]').last.click();g.wait_for_timeout(9500);ok('Not saved yet' in toast(),'never says saved when it is not '+toast());g.evaluate('FAIL=false');save()
        nv('Documents');ok('Contract, Back deck' in main() and 'Not sent yet' in main(),'saved paper is listed');g.click('[data-pf=Contract]');ok('Lee Fence' not in g.locator('main .li').first.inner_text(),'filter');g.click('[data-pj] >> text=Mike Smith');ok('CONTRACT' in g.inner_text('.doc'),'opens as what it is')
        # change order lists only what changed
        g.click('[data-t="Change Order"]');ok('Stairs' not in g.inner_text('.doc') and '$4,200' in g.inner_text('.doc'),'starts from the price before');g.fill('#ni','Bigger steps');g.click('[data-s=item] button');g.locator('[data-v]').last.fill('300');x=g.inner_text('.doc');ok('Bigger steps' in x and '$4,500' in x,'change order adds up '+x[-200:]);save();ok(job()['i'][-1]==['Bigger steps',300,1],'change is kept '+str(job()['i']));shot('5-change-order')
        # photos from the paper and the job
        pics('icon-192.png');ok('saved' in toast() and g.locator('.pk button').count()==1 and 'On it' in main(),'photo goes on the paper '+toast())
        g.fill('#dd',iso(2));save();ok(job()['d']==iso(2),'calendar from the paper')
        nv('Calendar');ok('Mike Smith' in main(),'job is on the calendar');g.click('.mo .td');goto(iso(4));g.click('summary');g.click('[data-jd] >> text=Mike Smith');save();ok(job()['d']==iso(4),'job picked from the calendar')
        menu('photos');shot('6-photos');g.click('main >> text=Mike Smith');ok(g.locator('main h2').first.inner_text()=='Pictures','photos are at the top of the job');pics('icon-192.png','badge-96.png');ok(g.locator('#phs img').count()==3 and len(job()['ph'])==3,'more photos on the job '+toast());shot('7-job')
        g.click('#phs button >> nth=0');g.click('[data-d=xpic]');ok(len(job()['ph'])==3,'asks twice');g.click('[data-d=xpic]');g.wait_for_timeout(150);save();ok(len(job()['ph'])==2,'picture deleted')
        # coming back from the phone's photo picker reloads the records; the photo must survive that
        save();g.evaluate("SLOW=250;document.dispatchEvent(new Event('visibilitychange'))");pics('icon-192.png');g.evaluate('SLOW=0');save();ok(len(job()['ph'])==3 and g.locator('#phs img').count()==3,'photo survives coming back from the picker')
        # new job and photos in one go
        g.click('#mb');g.click('#dr .dl .p');g.fill('#an','Photo Person');g.fill('#aw','Door')
        with g.expect_file_chooser() as fc:g.click('button[value=ph]')
        fc.value.set_files(ROOT+'/icon-192.png');g.wait_for_function("/Picture saved/.test(document.querySelector('#t span').textContent)",timeout=8000);g.wait_for_timeout(150);ok(g.locator('#phs img').count()==1 and 'Door' in hd(),'job and photo in one go '+hd()+str(g.locator('#phs img').count())+toast())
        # old papers stay reachable and can be used again
        nv('Documents');g.click('text=Older papers');g.click('[data-od]');ok('Barn doors' in main() and '$300' in main(),'older paper opens');g.click('[data-oc]');ok('Olive Old' in g.inner_text('.doc') and '$300' in g.inner_text('.doc'),'used again');save();ok(db()['turner_customer_documents'][-1]['status']=='Archived','old one is untouched')
        g.evaluate('window.print=()=>window.PRN=1');g.click('[data-d=print]');ok(g.evaluate('PRN')==1,'print');g.emulate_media(media='print');ok(g.is_visible('.doc') and not g.is_visible('nav') and not g.is_visible('#edb'),'prints only the paper');g.emulate_media(media='screen')
        # the phone's Back button
        nv('Today');nv('Documents');g.click('[data-pj] >> nth=0');g.go_back();g.wait_for_timeout(150);ok('Documents' in hd(),'phone Back goes back one screen '+hd());g.click('#mb');g.go_back();g.wait_for_timeout(150);ok(not g.is_visible('#dr') and 'Documents' in hd(),'phone Back closes the menu')
        tell('start a contract for Pat Jones 12 by 16 deck');ok('CONTRACT' in g.inner_text('.doc') and 'Pat Jones' in g.inner_text('.doc') and '$12' not in g.inner_text('.doc'),'contract by voice')
    def rest():
        # menu, inbox, find
        ok('1' in g.inner_text('#ib i'),'count on the inbox');g.click('#ib');ok('Pat <b>Web' in main(),'message is there');shot('8-inbox');g.click('#mb');g.wait_for_timeout(300);shot('9-menu');g.keyboard.press('Escape');ok(not g.is_visible('#dr'),'Escape closes the menu')
        menu('find');g.fill('#ff','lee');ok('Lee Fence' in main() and 'People' in main(),'find '+main());g.fill('#ff','5550102');ok('Lee Fence' in main(),'find by phone');g.fill('#ff','zzz');ok('Nothing by that name' in main(),'find nothing')
        # materials
        menu('mats');g.select_option('#mj',index=1);g.fill('#mt','10 deck boards');g.press('#mt','Enter');g.fill('#mt','Screws');g.press('#mt','Enter');g.click('[data-mat=ok] >> nth=0');shot('10-materials');save();m=biz()['mats'];ok([x['t'] for x in m]==['10 deck boards','Screws'] and m[0]['ok']==1 and m[0]['j'],'materials saved '+str(m))
        g.reload();g.wait_for_selector('#app',state='visible');menu('mats');h=g.locator('main h2').first.inner_text();ok(',' in h,'still under its job after reopening '+h);g.click('[data-mat=clear]');ok('deck boards' not in main() and 'Screws' in main(),'clears what he has')
        g.evaluate("navigator.share=async d=>{window.SHR=d}");g.click('[data-mat=send]');ok(g.evaluate('SHR.text')=='Screws','list can be texted');tell('add 2 boxes of nails to my materials list');ok('2 boxes of nails' in main(),'materials by voice')
        # money
        menu('money');g.fill('#bw','=Gas');g.fill('#bn','45.50');g.click('[data-s=bcost] button');ok('$45.50' in main(),'business cost');shot('11-money')
        with g.expect_download() as dl:g.click('[data-d=csv]')
        c=open(dl.value.path(),encoding='utf-8-sig').read();ok('Money out' in c and '"45.5"' in c and "\"'=Gas\"" in c,'tax list '+c)
        # website pictures and reviews
        menu('web');g.click('[data-g=gal]');g.wait_for_timeout(300);ok('0 on your website, 1 hidden' in main() and 'Old pier' in main(),'older picture is listed as hidden');g.click('[data-gp=old1]');g.wait_for_timeout(200);ok('1 on your website' in main() and db()['turner_project_photos'][0]['sort_order']>=1000,'older picture turned on')
        g.fill('#gt','Back deck')
        with g.expect_file_chooser() as fc:g.click('[data-d=gup]')
        g.evaluate("document.querySelector('#t span').textContent=''");fc.value.set_files(ROOT+'/icon-192.png');g.wait_for_function("/on your website|saved/.test(document.querySelector('#t span').textContent)",timeout=8000);g.wait_for_timeout(150);q=db()['turner_project_photos'];ok('2 on your website' in main() and q[-1]['title']=='Back deck' and q[-1]['category']=='Other Projects','picture added to the website '+toast());shot('12-website-pictures')
        h=x.new_page();h.goto(BASE+'index.html');h.wait_for_timeout(500);ok('Old pier' in h.inner_html('#projectGallery') and 'Back deck' in h.inner_html('#projectGallery'),'website shows both')
        names=lambda:h.evaluate("[...document.querySelectorAll('#projectGallery button')].map(b=>b.textContent).slice(0,3)");ok(names()[:2]==['Back deck','Old pier'],'new one is first, his come before the built-in ones '+str(names()))
        g.click('[data-gm=old1]');g.click('.gp [data-gt]');g.wait_for_timeout(300);h.reload();h.wait_for_timeout(500);ok('Moved' in toast() and names()[:2]==['Old pier','Back deck'],'moved on the website '+str(names()));g.click('#t button');g.wait_for_timeout(300);h.reload();h.wait_for_timeout(500);ok(names()[0]=='Back deck','move can be undone');shot('12-website-pictures')
        menu('photos');shot('6-photos')
        with g.expect_file_chooser() as fc:g.click('[data-d=gup]')
        g.evaluate("document.querySelector('#t span').textContent=''");fc.value.set_files([ROOT+'/icon-192.png',ROOT+'/badge-96.png']);g.wait_for_function("/on your website|saved/.test(document.querySelector('#t span').textContent)",timeout=8000);g.wait_for_timeout(150);ok('4 on your website' in main(),'straight from Photos to the website '+toast())
        menu('photos')
        with g.expect_file_chooser() as fc:g.click('[data-pa] >> nth=0')
        g.evaluate("document.querySelector('#t span').textContent=''");fc.value.set_files(ROOT+'/icon-192.png');g.wait_for_function("/on your website|saved/.test(document.querySelector('#t span').textContent)",timeout=8000);g.wait_for_timeout(150);ok('saved' in toast() and g.locator('#phs img').count()>0,'straight from Photos to a job '+toast());menu('web');g.click('[data-g=gal]')
        h.close();g.click('[data-gp=old1]');g.wait_for_timeout(200);ok('3 on your website, 1 hidden' in main(),'taken off');g.click('[data-ga]');g.wait_for_timeout(300);ok('4 on your website' in main() and 'hidden' not in main(),'show all of them')
        menu('web');g.click('[data-g=revs]');g.fill('#vn','Test Name');g.fill('#vt','Good <b>work');g.click('[data-s=rev] button');g.wait_for_timeout(200);pc=db()['turner_site_content'][0]['content'];ok(pc['page']['reviews']==[{'name':'Test Name','text':'Good <b>work'}] and pc['page']['license']=='X1' and pc['phone'],'review saved, the rest kept '+str(pc));g.click('[data-rv="0"]');g.wait_for_timeout(200);ok(db()['turner_site_content'][0]['content']['page']['reviews']==[],'review taken off')
        # visits
        nv('Today');g.wait_for_timeout(300);ok('4 website visits in 7 days' in main(),'visits on Today');g.click('main [data-g=stats]');g.wait_for_timeout(300);ok('Facebook' in main() and '3 different' in main() and 'may be you' not in main(),'visits by source '+main()[:300]);shot('13-visits');g.click('[data-vl="0"]');ok('Nextdoor' in main(),'all time shows the old one')
        # free orders
        tell('add pick up screws to my calendar tomorrow');tell('how many visits did I get?');ok('Website visits' in hd(),'visits by voice');tell('show my messages');ok('Inbox' in hd(),'inbox by voice');tell('what do I have tomorrow');ok('Pick up screws' in main(),'day by voice');tell('show my photos');ok('Photos' in hd(),'photos by voice')
        tell('add a contact Bob Ray 334-555-0177');ok('Bob Ray' in main() and '334-555-0177' in main(),'contact by voice '+main()[:200]);tell('text Bob Ray');ok('Tap Call or Text' in toast(),'opens the person')
        tell('Bob Ray wants to talk about a thing');ok(g.locator('#sm').is_visible(),'does not guess');g.click('#sx')
        # one microphone at a time
        g.add_init_script("window.SRn=0;window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){SRn++;window.SRi=this;if(window.DENY)setTimeout(()=>{this.onerror({error:'not-allowed'});this.onend()},20)}stop(){}abort(){}}");g.reload();g.wait_for_selector('#app',state='visible')
        foc=lambda:g.evaluate("document.activeElement.id=='tx'")
        g.click('#talk');ok('Just talk' in g.inner_text('#ss') and not foc(),'page listens, keyboard stays down');shot('9-listening');g.evaluate("SRi.onresult({results:[[{transcript:'put call Ed on my calendar tomorrow'}]]})");g.wait_for_timeout(3400);ok(has(iso(1),'Call Ed'),'spoken order runs by itself')
        # a pause does not cut him off
        g.click('#talk');g.evaluate("SRi.onresult({results:[[{transcript:'put two bags of concrete and'}]]});SRi.onend()");g.wait_for_timeout(1200);g.evaluate("SRi.onresult({results:[[{transcript:'a post on my calendar tomorrow'}]]});SRi.onend()");g.wait_for_timeout(3400);ok(has(iso(1),'Two bags of concrete and a post'),'a pause does not cut him off '+str(cal()[-1:]))
        g.click('#talk');g.evaluate('SRi.onend()');ok(g.inner_text('#mic')=='Stop','keeps listening once');g.evaluate('SRi.onend()');ok('No sound' in g.inner_text('#ss') and 'recording' in g.inner_text('#sm') and g.is_visible('#sh'),'says why it heard nothing');g.click('#sx')
        g.click('#talk');g.click('#tx');ok(g.inner_text('#mic')=='Talk' and 'keyboard' in g.inner_text('#ss'),'page stops when he uses the keyboard');g.click('#sx')
        n0=g.evaluate('SRn');g.click('#talk');g.click('#mk');g.click('#sx');g.click('#talk');ok(g.evaluate('SRn')==n0+1 and foc() and not g.is_visible('#mic'),'listening stays off once turned off');g.click('#mk');ok('Just talk' in g.inner_text('#ss'),'and back on');g.click('#sx')
        g.evaluate('DENY=1');g.click('#talk');g.wait_for_timeout(150);ok('turned off' in g.inner_text('#ss') and foc() and not g.is_visible('#mic'),'says the microphone is blocked');g.click('#mk');ok('Permissions' in g.inner_text('#sm'),'says how to turn it on');g.click('#sx')
        # nothing sends him back to the old dashboard, and every screen fits
        for k in ('jobs','cust','money','photos','mats','notes','calc','draws','stats','web','alerts','safe','find','gal','revs','docs','cal','inbox'):
            g.evaluate(f"(()=>{{const b=document.createElement('button');b.dataset.g='{k}';document.querySelector('main').append(b);b.click()}})()");g.wait_for_timeout(60);ok(g.evaluate('document.documentElement.scrollWidth')<=360 and 'owner.html' not in g.inner_html('main') and g.inner_text('#hd h1'),'screen '+k)
    for n,f in (('1',notes),('2',papers),('3',rest)):
        if PART in (None,n):f()
    ok(g.evaluate('document.documentElement.scrollWidth')<=360,'fits the phone')
    h=x.new_page();h.goto(BASE+'index.html');ok(h.locator('footer a[href="#request"]').count()==1 and h.locator('#request').is_visible(),'website message link')
    ok(not er,'page errors '+str(er));print('FAILED' if fails else 'PASS',*fails,sep='\n');sys.exit(bool(fails))
