"""Website settings: every choice previews, nothing goes live until two taps, the public page obeys. All made up."""
import functools,http.server,json,os,re,sys,threading
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{srv.server_address[1]}/'
src=open(os.path.join(ROOT,'tests/dashboard-smoke.py'),encoding='utf-8').read()
OWNER=re.search(r"OWNER='(.+?)'",src)[1];MOCK=re.search(r"MOCK='''(.*?)'''",src,re.S)[1]
SEED={'turner_customer_requests':[],'turner_customer_documents':[],'turner_customer_contacts':[],'turner_owner_calendar_events':[],'turner_site_content':[{'id':'public','content':{'phone':'334-322-6149'}}],'turner_project_photos':[]}
SHOTS=os.environ.get('SHOTS','/tmp')
fails=[]
def ok(c,m):
    print('ok ' if c else 'NOT',m,flush=True)
    if not c:fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch();x=b.new_context(viewport={'width':390,'height':844});er=[]
    x.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
    x.route('**/supabase-js@*',lambda r:r.fulfill(content_type='text/javascript',body="if(!localStorage.getItem('ses'))localStorage.setItem('ses','%s');"%OWNER+MOCK%(json.dumps(SEED),OWNER,OWNER)))
    g=x.new_page();g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(BASE+'dashboard.html');g.wait_for_timeout(1500)
    site=lambda:g.evaluate("(JSON.parse(localStorage.getItem('db')||'null')?.turner_site_content?.[0]?.content)||{}")
    frame=lambda:[f for f in g.frames if 'preview=1' in f.url][0]
    css=lambda f,sel,prop:f.evaluate("([s,p])=>getComputedStyle(document.querySelector(s))[p]",[sel,prop])
    openL=lambda:(g.click('#mb'),g.click('#dr [data-g=look]'),g.wait_for_timeout(900))
    openL();g.screenshot(path=SHOTS+'/look-menu.png')
    g.click('text="Crimson" >> nth=0');g.wait_for_timeout(1500);f=frame()
    ok(css(f,'body','backgroundColor')=='rgb(155, 20, 40)' and css(f,'body','color')=='rgb(255, 255, 255)','crimson background with white letters')
    ok(css(f,'#start .go','backgroundColor')=='rgb(20, 20, 20)','buttons stand out on crimson')
    ok('paper' not in json.dumps(site()),'customers see nothing yet')
    g.screenshot(path=SHOTS+'/look-crimson.png')
    g.click('#wB');g.wait_for_timeout(400);g.click('summary:has-text("Colors")')
    g.fill('[data-lk-name=title]','gold');g.eval_on_selector('[data-lk=text]',"e=>{e.value='#00ffcc';e.dispatchEvent(new Event('input',{bubbles:true}))}");g.wait_for_timeout(500);g.click('[data-lk-see]');g.wait_for_timeout(900);f=frame()
    ok(css(f,'#start h2','color')=='rgb(255, 215, 0)' and css(f,'body','color')=='rgb(0, 255, 204)','any color, typed or picked');g.click('#wB');g.wait_for_timeout(400);openL()
    for t in ['Letters and size','Buttons','Top picture','Show or hide parts','Phone number and license','All the words']:g.click(f'summary:has-text("{t}")')
    g.select_option('[data-lk=head]','oswald');g.select_option('[data-lk=size]','big');g.select_option('[data-lk=shape]','pill')
    g.click('[data-lk-part=agents]');g.fill('[data-lk=phone]','334-555-0142');g.fill('[data-lk=license]','AB1')
    g.fill('[data-lk-word=headline]','Built right the first time');g.fill('[data-lk-word=work-i-ve-done]','My jobs')
    g.click('#lkpics button >> nth=2');g.wait_for_timeout(600);g.click('[data-lk-see]');g.wait_for_timeout(900);f=frame()
    ok(f.inner_text('h1')=='Built right the first time' and f.locator('[data-c=work-i-ve-done]').inner_text()=='My jobs','words change')
    ok('Oswald' in css(f,'h1','fontFamily') and css(f,'#start .go','borderTopLeftRadius')=='999px' and css(f,'main','zoom')=='1.12','letters, buttons and size change')
    ok(not f.is_visible('#agents') and f.locator('[data-phone]').last.inner_text()=='334-555-0142' and 'boat' in f.get_attribute('.hero img','src'),'hide a part, phone and top picture')
    g.click('#pub');ok('paper' not in json.dumps(site()),'one tap does not publish');g.click('#pub');g.wait_for_timeout(700)
    pg=site().get('page',{});ok(pg.get('paper')=='#9b1428' and pg.get('words',{}).get('work-i-ve-done')=='My jobs' and pg.get('hide')==['agents'],'second tap publishes')
    h=x.new_page();h.on('pageerror',lambda e:er.append(str(e)));h.goto(BASE+'index.html');h.wait_for_timeout(1200)
    ok(h.inner_text('h1')=='Built right the first time' and css(h,'body','backgroundColor')=='rgb(155, 20, 40)' and not h.is_visible('#agents') and h.get_attribute('a[href^="tel:"]','href')=='tel:+13345550142','the public page obeys')
    ok(h.evaluate('document.documentElement.scrollWidth')<=390,'fits the phone')
    h.screenshot(path=SHOTS+'/look-public.png',full_page=True);h.close()
    g.click('#wB');g.wait_for_timeout(300);openL();g.click('summary:has-text("All the words")');g.fill('[data-lk-word=work-i-ve-done]','');g.wait_for_timeout(500)
    g.click('[data-lk-reset]');g.click('[data-lk-reset]');g.wait_for_timeout(500);g.click('[data-lk-see]');g.wait_for_timeout(900);f=frame()
    ok(f.inner_text('h1').startswith('Need a deck') and f.locator('[data-c=work-i-ve-done]').inner_text()=="Work I've done" and css(f,'body','backgroundColor')=='rgb(255, 255, 255)' and f.is_visible('#agents') and 'hero' in f.get_attribute('.hero img','src'),'back to the original look')
    g.click('#wB');g.wait_for_timeout(300);openL();g.click('summary:has-text("Colors")')
    for i,v in ((0,120),(1,100),(2,25)):g.evaluate("([i,v])=>{const e=document.querySelector(`[data-bars=accent] [data-bar='${i}']`);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",[i,v])
    ok(g.input_value('[data-lk=accent]')=='#008000','the bars make any color')
    g.locator('[data-bars=accent]').screenshot(path=SHOTS+'/look-color.png');g.wait_for_timeout(500);g.click('[data-lk-see]');g.wait_for_timeout(900);f=frame()
    ok(css(f,'#start .go','backgroundColor')=='rgb(0, 128, 0)','the site shows that exact color')
    ok(not er,'page errors '+str(er));b.close()
print('FAILED' if fails else 'PASS',*fails,sep='\n');sys.exit(bool(fails))
