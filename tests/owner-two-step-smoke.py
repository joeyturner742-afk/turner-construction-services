"""Mock-only browser test. Uses a made-up account; no network or customer data."""
import pathlib
import re
from playwright.sync_api import sync_playwright

R = pathlib.Path(__file__).resolve().parents[1]
MOCK = '''window.T={q:0,out:0};window.supabase={createClient(){const user={id:"u",email:"owner@example.com"},session={user};let aal="aal1",fs=ENROLLED?[{id:"f",status:"verified",factor_type:"totp"}]:[],cb;
const q=()=>{T.q++;let p;p=new Proxy(function(){},{get(_,k){if(k==="then")return r=>r({data:[],error:null,count:0});return()=>p}});return p};
const c={on:()=>c,subscribe:()=>c};
const mfa={getAuthenticatorAssuranceLevel:async()=>({data:FAIL?null:{currentLevel:aal,nextLevel:fs.some(f=>f.status==="verified")?"aal2":"aal1"},error:FAIL?{message:"x"}:null}),
listFactors:async()=>({data:{totp:fs.filter(f=>f.status==="verified"),all:fs},error:null}),
challengeAndVerify:async({factorId,code})=>{if(code!=="123456")return{error:{message:"bad"}};aal="aal2";fs.find(f=>f.id===factorId).status="verified";return{error:null}},
enroll:async()=>{fs.push({id:"n",status:"unverified",factor_type:"totp"});return{data:{id:"n",totp:{qr_code:"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'/>",secret:"TESTKEY",uri:"otpauth://totp/x"}},error:null}},unenroll:async()=>({error:null})};
return{from:q,rpc:async()=>({data:null,error:null}),channel:()=>c,removeChannel(){},functions:{invoke:async()=>({data:{},error:null})},storage:{from:()=>new Proxy({},{get:()=>async()=>({data:[],error:null})})},
auth:new Proxy({},{get(_,k){if(k==="onAuthStateChange")return f=>{cb=f;setTimeout(()=>f("SIGNED_IN",session),50);return{data:{subscription:{unsubscribe(){}}}}};if(k==="mfa")return mfa;if(k==="signOut")return async()=>{T.out++;cb("SIGNED_OUT",null);return{error:null}};return async()=>({data:{session,user},error:null})}})}}};'''


def page(b, enrolled, fail=False):
    g = b.new_page(viewport={'width': 390, 'height': 844})
    g.errs = []
    g.on('pageerror', lambda e: g.errs.append(str(e)))

    def route(r):
        u = r.request.url
        if 'supabase-js' in u:
            body = MOCK.replace('ENROLLED', str(enrolled).lower()).replace('FAIL', str(fail).lower())
            return r.fulfill(body=body, content_type='application/javascript')
        if not u.startswith('https://t/'):
            return r.abort()
        f = R / u[10:].split('?')[0]
        if f.name == 'owner.html':
            html = re.sub(r"(const OWNER_EMAIL=')[^']+", r"\1owner@example.com", f.read_text())
            return r.fulfill(body=html, content_type='text/html')
        return r.fulfill(path=str(f)) if f.is_file() else r.abort()

    g.route('**/*', route)
    g.goto('https://t/owner.html?old=1')
    g.wait_for_timeout(900)
    return g


with sync_playwright() as p:
    b = p.chromium.launch()
    shown = lambda g: g.is_visible('#workspace')

    # Not set up yet: dashboard opens as before, then setup works.
    g = page(b, False)
    click = lambda s: g.eval_on_selector(s, 'e=>e.click()')
    assert shown(g) and not g.query_selector('#tcsTwoStepGate')
    assert g.locator('#tcsTwoStepCard').count() == 1
    click('#tcsTwoStepCard button')
    g.wait_for_timeout(200)
    g.evaluate("document.querySelector('#tcsTwoStepCard input').value='123456'")
    click('#tcsTwoStepCard button')
    g.wait_for_timeout(200)
    assert 'On. 1 authenticator is' in g.text_content('#tcsTwoStepCard')
    assert not g.errs, g.errs

    # Set up: nothing private is requested until the code is right.
    g = page(b, True)
    assert not shown(g) and g.evaluate('T.q') == 0, 'private data requested before code'
    g.fill('#tcsTwoStepCode', '999999')
    g.click('text=VERIFY CODE')
    g.wait_for_timeout(200)
    assert not shown(g) and g.evaluate('T.q') == 0
    g.fill('#tcsTwoStepCode', '123456')
    g.click('text=VERIFY CODE')
    g.wait_for_timeout(500)
    assert shown(g) and g.evaluate('T.q') > 0
    assert not g.errs, g.errs

    # Sign out from the code screen, and stay shut if the check itself fails.
    g = page(b, True)
    g.click('#tcsTwoStepGate .secondary')
    g.wait_for_timeout(300)
    assert not shown(g) and g.evaluate('T.out') == 1
    g = page(b, True, True)
    assert not shown(g), 'must stay shut when the check fails'
print('Two-step sign-in smoke test passed.')
