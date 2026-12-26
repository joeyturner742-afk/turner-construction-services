"""Mock-only browser test of the public page and owner tools. Made-up data; no real network."""
import json, pathlib, re, sys, urllib.parse as U
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parents[1]
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
OLD = {"heroTitle": "Old headline", "accentColor": "#a8e600", "phone": "334-322-6149", "socialLinks": {}}
MOCK = '''window.supabase={createClient(){const user={id:"u",email:"owner@example.com"},session={user};const T=window.DB=window.DB||DBJSON;window.OPS=window.OPS||[];
const q=t=>{const f=[];let op="select",val,one=false;const p=new Proxy(function(){},{get(_,k){if(k==="then")return r=>{let rows=T[t]=T[t]||[];
if(op!=="select")OPS.push([t,op,val]);if(op==="insert"){val={id:String(Math.random()),done:false,trashed:false,created_at:new Date().toISOString(),...val};rows.unshift(val);return r({data:[val],error:null})}
if(op==="upsert"){T[t]=[val];return r({data:null,error:null})}
let hit=rows.filter(x=>f.every(([a,b,c])=>a==="eq"?(x[b]===undefined||x[b]===c):c.includes(x[b])));if(op==="update"){hit.forEach(x=>Object.assign(x,val));return r({data:hit,error:null})}
hit=hit.map(x=>({...x}));return r({data:one?(hit[0]||null):hit,error:null,count:hit.length})};
return(...a)=>{if(k==="eq"||k==="in")f.push([k,...a]);if(["insert","update","upsert"].includes(k)){op=k;val=a[0]}if(k==="single"||k==="maybeSingle")one=true;return p}}});return p};
const c={on:()=>c,subscribe:()=>c};
return{from:q,rpc:async()=>({data:null,error:null}),channel:()=>c,removeChannel(){},functions:{invoke:async()=>({data:{},error:null})},storage:{from:()=>({getPublicUrl:x=>({data:{publicUrl:"https://t/images/work/"+x}}),list:async()=>({data:[],error:null}),createSignedUrl:async()=>({data:{signedUrl:""}}),createSignedUrls:async()=>({data:[]})})},
auth:new Proxy({},{get(_,k){if(k==="onAuthStateChange")return f=>{setTimeout(()=>f("SIGNED_IN",session),50);return{data:{subscription:{unsubscribe(){}}}}};if(k==="mfa")return{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:"aal1",nextLevel:"aal1"},error:null}),listFactors:async()=>({data:{totp:[],all:[]},error:null})};return async()=>({data:{session,user},error:null})}})}}};'''
REQ = [{"id": "1", "status": "New", "customer_name": "Sample Customer A", "phone": "334-555-0100", "email": "a@example.com", "project_type": "New deck", "project_location": "Prattville", "details": "Back deck <b>12 x 16</b>", "photo_paths": [], "security_status": "clear", "security_reasons": [], "is_read": False, "created_at": "2026-12-25T12:00:00Z"},
       {"id": "2", "status": "Quoted", "customer_name": "Sample Agent B", "phone": "334-555-0101", "email": "", "project_type": "Punch list", "project_location": "Montgomery", "details": "Three items", "photo_paths": [], "security_status": "clear", "security_reasons": [], "is_read": True, "created_at": "2026-12-24T12:00:00Z"},
       {"id": "3", "status": "New", "customer_name": "Odd Request", "phone": "1", "email": "", "project_type": "", "details": "http://bad.example", "photo_paths": [], "security_status": "flagged", "security_reasons": ["link"], "is_read": False, "created_at": "2026-12-23T12:00:00Z"}]
def page(b, name, db, w=390):
    g = b.new_page(viewport={'width': w, 'height': 844}); g.errs = []; g.posts = []; g.fail = False
    g.on('pageerror', lambda e: g.errs.append(str(e)))
    g.on('console', lambda m: g.errs.append(m.text) if 'Content Security' in m.text else None)
    def route(r):
        u = r.request.url
        if 'supabase-js' in u: return r.fulfill(body=MOCK.replace('DBJSON', json.dumps(db)), content_type='application/javascript')
        if '/functions/v1/' in u:
            g.posts.append((u.split('/')[-1], r.request.post_data_buffer or b''))
            return r.fulfill(status=500 if g.fail else 200, body='{"error":"Nope"}' if g.fail else '{"ok":true}', content_type='application/json', headers={'access-control-allow-origin': '*'})
        if not u.startswith('https://t/'): return r.abort()
        f = R / u[10:].split('?')[0]
        if f.name == 'owner.html': return r.fulfill(body=re.sub(r"(const OWNER_EMAIL=')[^']+", r"\1owner@example.com", f.read_text()), content_type='text/html')
        return r.fulfill(path=str(f)) if f.is_file() else r.abort()
    g.route('**/*', route); g.goto('https://t/' + name); g.wait_for_timeout(900); return g
def snap(g, n, full=False):
    assert g.evaluate('document.documentElement.scrollWidth') <= g.viewport_size['width'], n + ' is too wide'
    if OUT: g.screenshot(path=str(OUT / (n + '.png')), full_page=full)
with sync_playwright() as p:
    b = p.chromium.launch()
    photos = [{"id": i, "title": f"Job {i}", "category": "Decks", "storage_path": x, "is_active": True, "created_at": "2026-12-20T00:00:00Z" if i < 5 else "2027-01-05T00:00:00Z"} for i, x in enumerate(['hero.jpg', 'red.jpg', 'boat.jpg', 'gable-2.jpg', 'after.jpg', 'start.jpg', 'door.jpg', 'gone.jpg'])]
    g = page(b, 'index.html', {"turner_project_photos": photos, "turner_site_content": [{"id": "public", "content": OLD}]})
    assert 'Text me a picture' in g.inner_text('h1'), 'old saved words replaced the new headline'
    assert g.evaluate("document.documentElement.dataset.siteContentLoaded") == 'true'
    snap(g, 'pub1'); g.click('text=I want a deck'); g.fill('#town', 'Millbrook')
    m = U.unquote(g.get_attribute('#t1', 'href')); assert m.startswith('sms:+13343226149?body=Hi Joey, I want a new deck in Millbrook'), m
    assert g.locator('#projectGallery button:visible').count() == 6 and 'Job 1' in g.inner_text('#projectGallery') and 'Job 5' in g.inner_text('#projectGallery'); g.click('#moreAll'); assert 'Lake deck' in g.inner_text('#projectGallery'); g.locator('#projectGallery').scroll_into_view_if_needed(); g.wait_for_timeout(500)
    g.click('#projectGallery button >> nth=0'); assert g.is_visible('dialog'); g.click('dialog button')
    g.fill('#name', 'Test Person'); g.fill('#phone', '334-555-0100'); g.fill('#details', 'Test only')
    g.set_input_files('#photosTop', [str(R / 'images/work/door.jpg')] * 2); g.wait_for_timeout(300); g.click('.photo-preview-card button >> nth=0'); assert g.locator('.photo-preview-card').count() == 1
    g.fail = True; g.click('#submitRequest'); g.wait_for_timeout(700); assert 'Nope' in g.inner_text('#formStatus') and g.input_value('#name') == 'Test Person'
    g.fail = False; g.click('#submitRequest'); g.wait_for_timeout(700); assert g.is_visible('#estimateSuccess') and not g.is_visible('#estimateForm'); d = g.inner_text('#estimateSuccess'); assert all(t in d for t in ('was sent', 'New deck', 'Millbrook', '1 picture', '334-555-0100', 'Sent ')), d; snap(g, 'sent')
    sent = [x for x in g.posts if x[0] == 'turner-customer-request'][-1][1]
    for part in (b'name="name"', b'Test Person', b'name="phone"', b'name="type"', b'New deck', b'name="location"', b'Millbrook', b'name="photos"', b'name="company_website"'): assert part in sent, part
    assert sent.count(b'name="photos"') == 1 and any(x[0] == 'turner-site-analytics' for x in g.posts)
    g.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); g.wait_for_timeout(500)
    assert g.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.src).length") == 0
    snap(g, 'pubfull', True); assert not g.errs, g.errs
    assert U.unquote(g.get_attribute('#t2', 'href')).endswith('Here is a picture of it.')
    page_ = {"headline": "<img src=x onerror=alert(1)>", "reviews": [{"text": "Good <b>work</b>", "name": "Pat, Prattville"}], "license": "12345"}
    g = page(b, 'index.html', {"turner_site_content": [{"id": "public", "content": {"phone": "334-999-0000", "page": page_, "quoteFormEnabled": False}}]})
    assert g.inner_text('h1') == page_["headline"] and 'Good <b>work</b>' in g.inner_text('#reviews') and '12345' in g.inner_text('footer')
    assert g.get_attribute('#t1', 'href').startswith('sms:+13349990000?') and g.get_attribute('.top a', 'href') == 'tel:+13349990000'
    assert not g.is_visible('#request') and g.locator('#projectGallery button').count() == 4 and not g.locator('a[href="#request"]:visible').count(); assert not g.errs, g.errs
    g = page(b, 'index.html', {}, 1100); snap(g, 'pubwide'); assert not g.errs, g.errs

    db = {"turner_customer_requests": REQ, "turner_site_content": [{"id": "public", "content": OLD}], "turner_owner_items": []}
    g = page(b, 'owner.html?old=1', db); assert g.is_visible('#ownerToday'); t = g.inner_text('#ownerToday')
    assert 'Back deck <b>12 x 16</b>' in t and 'Held for a safety check' in t and 'bad.example' not in t; snap(g, 'own1')
    g.click('#ownerToday >> text=I talked to them'); g.wait_for_timeout(300); assert ["turner_customer_requests", "update", {"status": "Contacted"}] in g.evaluate('OPS')
    show = lambda i: (g.evaluate(f"showOwnerView('{i}')"), g.wait_for_timeout(350))
    show('ownerCalculator')
    def calc(q):
        for k in 'C' + q: g.click(f'.calc-pad button:text-is("{k}")')
        return g.inner_text('.calc-screen')
    assert [calc(x) for x in ('12.5×4=', '100+10%=', '2+3×4=', '0.1+0.2=', '8÷0=', '50−10%=')] == ['50', '110', '14', '0.3', 'Error', '45']
    calc(''); I = g.locator('#ownerCalculator input')
    for i, x in enumerate(('12', '16', '10', '1000', '20')): I.nth(i).fill(x)
    t = g.inner_text('#ownerCalculator'); assert '192 sq ft. Buy for 212' in t and 'Charge $1,200.00' in t; snap(g, 'own2')
    show('ownerNotes'); g.fill('#ownerNotes textarea', 'Gate code\n<i>dog</i>'); g.click('#ownerNotes form button'); g.wait_for_timeout(300); assert '<i>dog</i>' in g.inner_text('#ownerNotes'); snap(g, 'own3')
    g.click('#ownerNotes >> text=Trash >> nth=0'); g.wait_for_timeout(300); g.click('#ownerNotes summary'); g.click('text=Put back'); g.wait_for_timeout(300); assert 'Gate code' in g.inner_text('#ownerNotes')
    show('ownerOwed'); g.fill('#ownerOwed input >> nth=0', 'Sample D'); g.fill('#ownerOwed input >> nth=1', '$1,250.50'); g.click('#ownerOwed form button'); g.wait_for_timeout(300); assert 'Still owed: $1,250.50' in g.inner_text('#ownerOwed'); snap(g, 'own4')
    g.click('text=Mark paid'); g.wait_for_timeout(300); assert 'Still owed: $0.00' in g.inner_text('#ownerOwed')
    for i, v in enumerate(('customerRequestsPanel', 'ownerCalendar', 'ownerDocuments', 'dashboardHome')): show(v); g.evaluate('scrollTo(0,0)'); snap(g, f'own{5+i}')
    show('ownerSettings'); assert 'Text me a picture' in g.input_value('#site_headline'); g.fill('#site_review1', 'Great job'); g.click('#saveSiteContent'); assert 'first name' in g.inner_text('#siteContentStatus')
    g.fill('#site_reviewer1', 'Pat, Prattville'); g.click('#saveSiteContent'); g.wait_for_timeout(300); c = g.evaluate("DB.turner_site_content[0].content"); assert c['heroTitle'] == 'Old headline' and c['page']['reviews'][0]['name'] == 'Pat, Prattville'
    g.evaluate("document.getElementById('publicWebsiteEditor').scrollIntoView()"); snap(g, 'own9')
    show('ownerDocuments'); g.click('#newEstimate'); g.wait_for_timeout(500); snap(g, 'own10'); g.reload(); g.wait_for_timeout(900); g.click('.owner-bar button:text-is("More")'); g.wait_for_timeout(500); snap(g, 'own11'); assert not g.errs, g.errs
print('Full site smoke test passed.')
