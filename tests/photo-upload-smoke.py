"""Adding pictures from the phone: every kind opens, and a failure says why. Made-up pictures only."""
import base64,functools,http.server,json,os,re,sys,threading,urllib.request
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{srv.server_address[1]}/'
src=open(os.path.join(ROOT,'tests/dashboard-smoke.py'),encoding='utf-8').read()
OWNER=re.search(r"OWNER='(.+?)'",src)[1];MOCK=re.search(r"MOCK='''(.*?)'''",src,re.S)[1]
CDN=re.search(r"https://cdn[^']+heic-to[^']+",open(os.path.join(ROOT,'dashboard.js'),encoding='utf-8').read())[0]
CONV=urllib.request.urlopen(CDN).read()
HEIC=base64.b64decode('AAAAHGZ0eXBoZWljAAAAAG1pZjFoZWljbWlhZgAAAX1tZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAABoQABAAAAAAAAAGEAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABodmMxAAAAAA5waXRtAAAAAAABAAAA/WlwcnAAAADdaXBjbwAAAHZodmNDAQNwAAAAkAAAAAAAHvAA/P34+AAADwNgAAEAGEABDAH//wNwAAADAJAAAAMAAAMAHroCQGEAAQAqQgEBA3AAAAMAkAAAAwAAAwAeoCCBBZbq5Ka5uAhoMCAAAAMDIAAAAwAhYgABAAZEAcFzwIkAAAATY29scm5jbHgAAQANAAaAAAAAFGlzcGUAAAAAAAAAQAAAAEAAAAAoY2xhcAAAAEAAAAABAAAAMAAAAAEAAAAAAAAAAv////AAAAACAAAAEHBpeGkAAAAAAwgICAAAABhpcG1hAAAAAAAAAAEAAQWBAgMFhAAAAGltZGF0AAAAXSgBrxOA9SeBP//gpUf/utZ4fg8NMT/+88Yj+gax/+L1d24DHYsoDCeJRFN4ju5YyxTWGlKz3AqVo6vSar2TaFL+E2j/4CPCeB8gQ94nsb48Udt6v1rvqjKULjKHbg==')
SEED={k:[] for k in ['turner_customer_requests','turner_customer_documents','turner_customer_contacts','turner_owner_calendar_events','turner_project_photos']}
SEED['turner_site_content']=[{'id':'public','content':{}}]
SEED['turner_dash_items']=[{'owner_id':OWNER,'key':'p:a','kind':'contact','data':{'n':'Pat Test','p':'','e':'','t':'','q':'','x':0},'gone':False},{'owner_id':OWNER,'key':'j:a','kind':'job','data':{'w':'Deck','s':0,'why':'','m':'','i':[['Deck',100]],'q':[],'ph':[],'c':'p:a','x':0},'gone':False}]
fails=[]
def ok(c,m):
    print('ok ' if c else 'NOT',m,flush=True)
    if not c:fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=b.new_context(viewport={'width':360,'height':780},is_mobile=True,has_touch=True);er=[];net=[True]
    x.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
    x.route(CDN,lambda r:r.fulfill(content_type='text/javascript',headers={'access-control-allow-origin':'*'},body=CONV) if net[0] else r.abort())
    x.route('**/supabase-js@*',lambda r:r.fulfill(content_type='text/javascript',body="localStorage.setItem('ses','%s');"%OWNER+MOCK%(json.dumps(SEED),OWNER,OWNER)+"""
;(()=>{const c=supabase.createClient;supabase.createClient=(...a)=>{const k=c(...a),f=k.storage.from;k.storage.from=n=>{const s=f(n),u=s.upload;return {...s,upload:async(path,blob,o)=>{if(window.UPERR)return{error:window.UPERR};const m=await createImageBitmap(blob);(window.UP||=[]).push([n,m.width,m.height,blob.type]);return u(path,blob,o)}}};return k}})()"""))
    g=x.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(BASE+'dashboard.html');g.wait_for_timeout(1300)
    jpg=lambda w,h:{'name':'a.jpg','mimeType':'image/jpeg','buffer':base64.b64decode(g.evaluate(f"(()=>{{const c=document.createElement('canvas');c.width={w};c.height={h};c.getContext('2d').fillRect(0,0,50,50);return c.toDataURL('image/jpeg',.9).split(',')[1]}})()"))}
    heic=lambda n='IMG.heic',m='image/heic':{'name':n,'mimeType':m,'buffer':HEIC}
    def put(files,sel='[data-d=gup]',wait=2600):
        g.evaluate("window.UP=[]");g.click('#mb');g.click('#dr [data-g=photos]');g.wait_for_timeout(300)
        with g.expect_file_chooser() as fc:g.click(sel)
        fc.value.set_files(files);g.wait_for_timeout(wait)
        t=g.inner_text('#t span') if g.is_visible('#t') else '';print('   said:',t);return t,g.evaluate("UP")
    t,u=put([jpg(1600,1200)]);ok('on your website' in t and u==[['turner-project-gallery',1600,1200,'image/jpeg']],'an ordinary photo goes up')
    net[0]=False;t,u=put([heic()]);ok('did not go up' in t and 'signal' in t and not u,'no signal for the converter says signal');net[0]=True
    t,u=put([heic()]);ok('on your website' in t and u==[['turner-project-gallery',64,48,'image/jpeg']],'a HEIC photo is changed to JPEG and goes up')
    t,u=put([heic('IMG.jpg','image/jpeg')]);ok('on your website' in t and len(u)==1,'a HEIC photo named .jpg goes up too')
    t,u=put([jpg(400,300)]*15,wait=5000);ok('15 pictures' in t and len(u)==15,'15 at once all go up')
    t,u=put([jpg(400,300),{'name':'x.raw','mimeType':'image/x-raw','buffer':b'nope'*50},jpg(400,300)]);ok('2 of 3' in t and 'screenshot' in t and len(u)==2,'one bad picture does not stop the others, and it says what to do')
    g.wait_for_timeout(7000);ok(g.is_visible('#t'),'the reason stays up long enough to read');g.click('#t span');ok(not g.is_visible('#t'),'tapping it closes it')
    g.evaluate("window.A0=File.prototype.arrayBuffer||Blob.prototype.arrayBuffer;window.RD=2;File.prototype.arrayBuffer=function(){return RD-->0?Promise.reject(new DOMException('x','NotReadableError')):A0.call(this)};0")
    t,u=put([jpg(400,300)],wait=3500);ok('on your website' in t and len(u)==1,'a photo that is slow to come down is tried again')
    g.evaluate("window.RD=99");t,u=put([jpg(400,300)],wait=3500);ok('Google Photos' in t and not u,'a photo the phone will not hand over says so');g.evaluate("window.RD=0")
    g.evaluate("window.UPERR={message:'new row violates row-level security policy',statusCode:'403'}");t,u=put([jpg(400,300)]);ok('signed out' in t and not u,'signed out says sign in');g.evaluate("window.UPERR=null")
    t,u=put([heic()],'[data-pa]',4000);ok(t=='Picture saved.' and u[0][0]=='turner-customer-uploads','a HEIC photo saves on a job too')
    ok(not er,'page errors '+str(er));b.close()
print('FAILED' if fails else 'PASS',*fails,sep='\n');sys.exit(bool(fails))
