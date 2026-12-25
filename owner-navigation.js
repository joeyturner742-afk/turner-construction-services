/* Turner Construction Services — unified owner control center.
   Keeps existing private data views and authentication; this file only reorganizes navigation. */
(function () {
  'use strict';
  function mountOwnerNavigation() {
    const workspace=document.getElementById('workspace');
    if(!workspace||workspace.dataset.sidebarReady==='1')return;
    workspace.dataset.sidebarReady='1';
    workspace.classList.add('owner-shell');

    const style=document.createElement('style');
    style.id='tcs-owner-sidebar-styles';
    style.textContent=`
      #workspace.owner-shell{display:block!important;position:relative;min-height:100vh;max-width:none!important;padding-top:74px}
      #workspace.owner-shell.hidden{display:none!important}
      .owner-main{width:min(1120px,100%);margin:0 auto;padding:16px 16px 40px}
      .owner-main>.owner-legacy-header{display:none!important}
      .owner-chrome{position:fixed;z-index:10005;top:0;left:0;right:0;min-height:64px;display:flex;align-items:center;gap:12px;padding:9px 14px;background:#191919;color:#fff;border-bottom:3px solid #9b1428;box-shadow:0 3px 15px #0002}
      .owner-chrome #ownerBackButton{min-height:42px;margin:0;padding:9px 12px;border-radius:7px;font-size:12px;font-weight:900}\n      .owner-chrome-brand{display:flex;align-items:center;gap:9px;min-width:0;flex:1}
      .owner-chrome-brand img{width:38px;height:38px;object-fit:contain;border:1px solid #9b1428;border-radius:6px;background:#070503}
      .owner-chrome-brand strong{display:block;color:#ffffff;font-size:12px;letter-spacing:.05em;line-height:1.25}
      .owner-chrome-brand small{display:block;color:#d9d7d5;font-size:10px;margin-top:3px}
      #ownerMenuToggle{display:inline-flex!important;align-items:center;justify-content:center;min-height:44px;min-width:48px;margin:0!important;padding:10px 14px!important;background:#9b1428!important;color:#fff!important;border:0!important;border-radius:7px!important;font-weight:950!important}
      .owner-sidebar[hidden],.owner-menu-backdrop[hidden]{display:none!important}
      .owner-sidebar{position:fixed;z-index:10020;left:0;top:0;bottom:0;width:min(86vw,370px);max-width:370px;height:100dvh;display:flex;flex-direction:column;background:#f7f5f3;color:#191919;box-shadow:8px 0 28px #0006;overflow:hidden;transform:translateX(-105%);transition:transform .24s ease,visibility .24s ease;visibility:hidden;border:0;border-right:4px solid #9b1428;border-radius:0 12px 12px 0}
      .owner-sidebar.is-open{transform:translateX(0);visibility:visible}
      .owner-sidebar-scroll{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;flex:1;min-height:0;padding:12px 10px 20px}
      .owner-sidebar-scroll::-webkit-scrollbar{width:6px}.owner-sidebar-scroll::-webkit-scrollbar-thumb{background:#aaa8a6;border-radius:8px}
      .owner-sidebar-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 12px;border-bottom:4px solid #9b1428;margin:0;background:#191919;color:#fff}
      .owner-sidebar-brand{display:flex;align-items:center;gap:11px;min-width:0}.owner-sidebar-mark{width:50px;height:50px;flex:0 0 50px;object-fit:contain;border-radius:8px;background:#070503;border:2px solid #9b1428}
      .owner-sidebar-brand strong{display:block;font-size:13px;line-height:1.3;letter-spacing:.045em;color:#ffffff}.owner-sidebar-brand small{display:block;color:#e9e7e5;font-size:10px;margin-top:4px;letter-spacing:.08em}
      .owner-sidebar-close{width:42px;height:42px;flex:0 0 42px;margin:0;padding:0;border-radius:50%;background:#2c2a28!important;color:#ffffff!important;border:1px solid #9b1428!important;font-size:25px}
      .owner-sidebar-label{padding:12px 13px 6px;color:#5a5550;font-size:11px;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
      .owner-nav-new-job{display:block;width:calc(100% - 8px);min-height:48px;margin:8px 4px 12px;padding:12px 14px;border:0;border-radius:9px;background:#9b1428!important;color:#fff!important;text-align:left;font-size:14px;font-weight:950}\n      .owner-nav-calendar{display:block;width:calc(100% - 8px);min-height:48px;margin:0 4px 12px;padding:12px 14px;border:2px solid #9b1428;border-radius:9px;background:#f3efed!important;color:#191919!important;text-align:left;font-size:14px;font-weight:950}\n      .owner-nav-group{margin:5px 0;border:1px solid #dcd8d4;border-radius:9px;overflow:hidden;background:#fff}
      .owner-nav-category{display:flex;align-items:center;gap:12px;width:100%;min-height:50px;padding:11px 14px;margin:0;text-align:left;background:#fff!important;color:#191919!important;border:0;border-radius:0;font-size:14px;font-weight:850}
      .owner-nav-category:hover,.owner-nav-category[aria-expanded=true]{background:#f3efed!important}
      .owner-nav-icon{width:23px;flex:0 0 23px;text-align:center;color:#9b1428;font-size:19px}
      .owner-chevron{margin-left:auto;color:#575553;transition:transform .2s ease}.owner-nav-group.open .owner-chevron{transform:rotate(180deg)}
      .owner-nav-submenu{display:grid;grid-template-rows:0fr;transition:grid-template-rows .24s ease}.owner-nav-group.open .owner-nav-submenu{grid-template-rows:1fr}
      .owner-nav-submenu-inner{min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:3px 8px 8px 36px;background:#f7f5f3}
      .owner-nav-link{width:100%;min-height:42px;text-align:left;background:transparent!important;color:#333333!important;border:0;border-left:3px solid transparent;border-radius:6px;padding:10px 11px;margin:2px 0;font-size:13px;font-weight:700}
      .owner-nav-link:hover,.owner-nav-link.active{background:#f3efed!important;color:#191919!important}
      .owner-nav-link.active{border-left-color:#9b1428;font-weight:900}
      .owner-nav-footer{display:grid;grid-template-columns:1fr;gap:8px;padding:12px;border-top:1px solid #dcd8d4;background:#191919}
      .owner-nav-lock,.owner-nav-signout{width:100%;min-height:46px;margin:0;border:0;border-radius:26px;font-size:13px;font-weight:900}
      .owner-nav-lock{background:#9b1428!important;color:#fff!important}.owner-nav-signout{background:#3b3937!important;color:#fff!important;border:1px solid #8e8c8a!important}
      .owner-menu-backdrop{display:block!important;position:fixed;inset:0;z-index:10010;background:#071006b8;opacity:0;visibility:hidden;transition:opacity .22s ease,visibility .22s ease}
      .owner-menu-backdrop.is-open{opacity:1;visibility:visible}
      body.owner-menu-open{overflow:hidden!important}
      .owner-nav-category:focus-visible,.owner-nav-link:focus-visible,.owner-nav-lock:focus-visible,.owner-nav-signout:focus-visible,#ownerMenuToggle:focus-visible{outline:3px solid #9b1428!important;outline-offset:2px}
      #ownerLanding{display:none!important}
      #ownerLanding h1{font-size:clamp(24px,5vw,34px);margin:0 0 9px;color:#191919}
      #ownerLanding p{margin:0;color:#5a5550}
      #ownerLanding .landing-tip{margin-top:20px;padding:14px;border-left:4px solid #9b1428;background:#f7f5f3;border-radius:6px;font-size:13px;color:#333333}
      #ownerSettings{margin:0 0 18px!important;padding:22px!important;border:1px solid #dcd8d4!important;border-radius:10px!important;background:#fff!important}
      #ownerSettings>h2{font-size:24px}
      #ownerSettings .settings-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:16px 0}
      #ownerSettings .settings-card,#ownerSecurity .settings-card{padding:15px;border:1px solid #dcd8d4;border-radius:9px;background:#f7f5f3}
      #ownerSettings .settings-card h3,#ownerSecurity .settings-card h3{margin:0 0 7px;font-size:14px;color:#333333}
      #ownerSettings .settings-card p,#ownerSecurity .settings-card p{margin:0 0 10px;font-size:12px}
      #ownerSettings .settings-card button,#ownerSecurity .settings-card button{width:100%;margin:5px 0 0}
      @media(max-width:560px){.owner-main{padding:12px 10px 30px}#ownerLanding{margin:18px 0;padding:20px}.owner-chrome{padding:8px 10px}}
      @media(prefers-reduced-motion:reduce){.owner-sidebar,.owner-menu-backdrop,.owner-nav-submenu{transition:none!important}}
    `;
    document.head.appendChild(style);

    const main=document.createElement('div');main.className='owner-main';main.id='ownerMain';
    const chrome=document.createElement('div');chrome.className='owner-chrome';
    const toggle=document.getElementById('ownerMenuToggle');
    const brand=document.createElement('div');brand.className='owner-chrome-brand';
    brand.innerHTML='<img src="./turner-construction-services-logo.svg" alt=""><div><strong>TURNER CONSTRUCTION SERVICES</strong><small>PRIVATE OWNER CONTROL CENTER</small></div>';
    if(toggle){toggle.hidden=false;toggle.textContent='☰ MENU';toggle.setAttribute('aria-controls','ownerGmailDrawer');toggle.setAttribute('aria-expanded','false');}
    chrome.append(toggle||document.createElement('span'),brand);
    const backButton=document.getElementById('ownerBackButton');if(backButton)chrome.insertBefore(backButton,brand);

    const sidebar=document.createElement('aside');sidebar.className='owner-sidebar';sidebar.id='ownerGmailDrawer';sidebar.setAttribute('aria-label','Private owner menu');sidebar.setAttribute('aria-hidden','true');
    sidebar.innerHTML=
      '<div class="owner-sidebar-head"><div class="owner-sidebar-brand"><img class="owner-sidebar-mark" src="./turner-construction-services-logo.svg" alt=""><div><strong>TURNER CONSTRUCTION<br>SERVICES</strong><small>PRIVATE OWNER AREA</small></div></div><button class="owner-sidebar-close" id="ownerMenuClose" type="button" aria-label="Close menu">×</button></div>'+
      '<div class="owner-sidebar-scroll"><div class="owner-sidebar-label">Control Center Navigation</div><button class="owner-nav-new-job" id="ownerSidebarNewJob" type="button">＋ New Job &amp; Photos</button><button class="owner-nav-calendar" type="button" data-owner-target="ownerCalendar">📅 Work Calendar</button>'+[['ownerToday','Today'],['ownerCalculator','Calculator'],['ownerNotes','Notes'],['ownerMaterials','Materials list'],['ownerOwed','Who owes me']].map(x=>'<button class="owner-nav-calendar" type="button" data-owner-target="'+x[0]+'">'+x[1]+'</button>').join('')+'<nav id="ownerAccordionNav">'+
      '<section class="owner-nav-group open"><button class="owner-nav-category" type="button" aria-expanded="true"><span class="owner-nav-icon">⌂</span><span>Overview</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="dashboardHome">Dashboard Summary</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel">Website Activity &amp; Traffic</button></div></div></section>'+
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">♙</span><span>Customers &amp; Contacts</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="customerContactsView">Customer Contacts</button></div></div></section>'+
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">▣</span><span>Estimates &amp; Documents</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="all">All Documents</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Estimate">Estimates</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Receipt">Receipts</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Contract">Contracts</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Invoice">Invoices</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Change Order">Change Orders</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newEstimate">＋ New Estimate</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newReceipt">＋ New Receipt</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newContract">＋ New Contract</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newInvoice">＋ New Invoice</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newChangeOrder">＋ New Change Order</button></div></div></section>'+
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">✉</span><span>Messages</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="inbox">Inbox</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="unread">Unread</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="sent">Sent</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="drafts">Drafts</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="archived">Archived</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="spam">Spam / Security Review</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="trash">Trash</button></div></div></section>'+
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">▤</span><span>Website Management</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="gallery">Manage Project Gallery</button><button class="owner-nav-link" type="button" data-owner-target="ownerSettings">Edit Public Website</button><a class="owner-nav-link" href="./index.html" target="_blank" rel="noopener noreferrer">Open Public Website ↗</a></div></div></section>'+
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">⚙</span><span>Settings &amp; Security</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="ownerSettings" data-owner-action="themeLight">Appearance</button><button class="owner-nav-link" type="button" data-owner-target="ownerSecurity">Security &amp; Password</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel" data-owner-action="enableAlerts">Phone Notifications</button><button class="owner-nav-link" type="button" data-owner-target="ownerSecurity" data-owner-action="refreshAll">Refresh &amp; Account</button></div></div></section>'+
      '</nav></div><div class="owner-nav-footer"><button class="owner-nav-lock" id="sidebarLockButton" type="button">🔒 Lock Owner Access</button><button class="owner-nav-signout" id="sidebarSignOutButton" type="button">Sign Out of This Device</button></div>';

    const backdrop=document.createElement('div');backdrop.className='owner-menu-backdrop';backdrop.id='ownerMenuBackdrop';backdrop.hidden=true;backdrop.setAttribute('aria-hidden','true');

    const existing=Array.from(workspace.childNodes);
    workspace.append(chrome,sidebar,backdrop,main);
    existing.forEach(node=>main.appendChild(node));

    const legacyHeader=main.querySelector(':scope > section.panel:first-child');
    const settings=document.getElementById('ownerSettings');
    if(settings)main.insertBefore(settings,main.firstChild);
    const security=document.createElement('section');security.id='ownerSecurity';security.className='panel hidden';security.innerHTML='<h2>Security</h2><p class="meta">Owner-only account security. Customer accounts cannot access these controls.</p>';
    const passwordCard=document.getElementById('ownerPasswordCard');if(passwordCard)security.append(passwordCard);const passkeyCard=document.getElementById('ownerPasskeyCard');if(passkeyCard)security.append(passkeyCard);
    const securityActions=document.createElement('div');securityActions.className='settings-card';securityActions.innerHTML='<h3>SESSION CONTROLS</h3><p class="meta">Locking protects this dashboard. Full sign out ends this device session.</p>';
    [['LOCK DASHBOARD','lockDashboardQuick'],['FULL SIGN OUT','fullSignOutTop']].forEach(([label,id])=>{const button=document.createElement('button');button.type='button';button.className=id==='fullSignOutTop'?'danger':'secondary';button.textContent=label;button.addEventListener('click',()=>document.getElementById(id)?.click());securityActions.append(button);});security.append(securityActions);main.insertBefore(security,main.firstChild);
    if(settings&&!settings.querySelector('.settings-grid')){
      const grid=document.createElement('div');grid.className='settings-grid';
      const addCard=(title,description,actions)=>{
        const card=document.createElement('section');card.className='settings-card';
        const h=document.createElement('h3');h.textContent=title;
        const p=document.createElement('p');p.textContent=description;card.append(h,p);
        actions.forEach(([label,target])=>{
          const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;
          b.addEventListener('click',()=>{if(target==='refreshAll'){document.getElementById('refreshAll')?.click();return;}if(target==='lockDashboardQuick'||target==='fullSignOutTop'){document.getElementById(target)?.click();return;}if(target==='themeLight'){document.querySelector('[data-theme="light"]')?.click();return;}if(typeof window.showOwnerView==='function')window.showOwnerView(target);});
          card.append(b);
        });
        grid.append(card);
      };
      addCard('Website appearance','Change the private owner workspace between light, dark, and compact layouts.',[['Light appearance','themeLight']]);
      addCard('Project gallery','Manage the photos shown in the public project gallery.',[['Manage project photos','gallery']]);
      addCard('Customers & estimate requests','Review incoming customer requests and saved customer contact details.',[['Open estimate requests','customerRequestsPanel']]);
      addCard('Estimates & documents','Create and manage estimates, receipts, contracts, invoices, and change orders.',[['Open documents','ownerDocuments']]);
      addCard('Website activity','Review page views, visitor sessions, and traffic sources.',[['View website activity','analyticsPanel']]);
      addCard('Account security','Lock your private workspace or fully sign out of this device.',[['Lock owner access','lockDashboardQuick'],['Full sign out','fullSignOutTop']]);
      settings.append(grid);
    }
    if(legacyHeader)legacyHeader.classList.add('owner-legacy-header');

    const landing=document.createElement('section');landing.id='ownerLanding';
    landing.innerHTML='<h1>Owner Control Center</h1><p>Your private business workspace is ready.</p><div class="landing-tip">Open the ☰ MENU to reach customers, estimate requests, documents, messages, website activity, gallery management, and settings. Choose a section to open it here.</div>';
    main.appendChild(landing);

    function openMenu(){sidebar.classList.add('is-open');backdrop.hidden=false;requestAnimationFrame(()=>backdrop.classList.add('is-open'));sidebar.setAttribute('aria-hidden','false');backdrop.setAttribute('aria-hidden','false');if(toggle)toggle.setAttribute('aria-expanded','true');document.body.classList.add('owner-menu-open');document.getElementById('ownerMenuClose').focus();}
    function closeMenu(){sidebar.classList.remove('is-open');backdrop.classList.remove('is-open');sidebar.setAttribute('aria-hidden','true');backdrop.setAttribute('aria-hidden','true');if(toggle)toggle.setAttribute('aria-expanded','false');document.body.classList.remove('owner-menu-open');window.setTimeout(()=>{if(!sidebar.classList.contains('is-open'))backdrop.hidden=true;},260);if(toggle&&!workspace.classList.contains('hidden'))toggle.focus();}
    if(toggle)toggle.addEventListener('click',()=>sidebar.classList.contains('is-open')?closeMenu():openMenu());
    document.getElementById('ownerMenuClose').addEventListener('click',closeMenu);
    backdrop.addEventListener('click',closeMenu);
    // Close on outside interaction even when another fixed page layer intercepts the backdrop.
    document.addEventListener('pointerdown',event=>{
      if(!sidebar.classList.contains('is-open'))return;
      if(sidebar.contains(event.target)||toggle?.contains(event.target))return;
      closeMenu();
    },true);
    document.getElementById('ownerSidebarNewJob').addEventListener('click',()=>{closeMenu();document.getElementById('newJobPhotosTop')?.click();});
    const addCustomerContact=document.getElementById('addCustomerContact');
    if(addCustomerContact)addCustomerContact.addEventListener('click',event=>{event.preventDefault();if(typeof window.TCSOpenContactEditor==='function')window.TCSOpenContactEditor();else console.error('Customer contact editor is unavailable.');});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sidebar.classList.contains('is-open'))closeMenu();});
    sidebar.querySelectorAll('.owner-nav-category').forEach(button=>button.addEventListener('click',()=>{const group=button.closest('.owner-nav-group'),expanded=button.getAttribute('aria-expanded')==='true';sidebar.querySelectorAll('.owner-nav-group').forEach(other=>{if(other===group)return;other.classList.remove('open');other.querySelector('.owner-nav-category')?.setAttribute('aria-expanded','false');});group.classList.toggle('open',!expanded);button.setAttribute('aria-expanded',String(!expanded));}));
    sidebar.querySelectorAll('[data-owner-target]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();const target=link.dataset.ownerTarget;const action=link.dataset.ownerAction;sidebar.querySelectorAll('.owner-nav-link').forEach(item=>item.classList.toggle('active',item===link));closeMenu();requestAnimationFrame(()=>{if(typeof window.showOwnerView==='function')window.showOwnerView(target);if(target==='customerRequestsPanel'&&typeof window.setMailFolder==='function')window.setMailFolder(link.dataset.mailFolder||'inbox');if(target==='ownerDocuments'&&typeof window.setOwnerDocumentType==='function'){const actionTypes={newEstimate:'Estimate',newReceipt:'Receipt',newContract:'Contract',newInvoice:'Invoice',newChangeOrder:'Change Order'};window.setOwnerDocumentType(link.dataset.docType||actionTypes[action]||'all');}if(action==='refreshAll')document.getElementById('refreshAll')?.click();else if(action==='themeLight'||action==='themeDark')document.querySelector('[data-theme="'+(action==='themeDark'?'dark':'light')+'"]')?.click();else if(action)document.getElementById(action)?.click();});}));
    document.getElementById('sidebarLockButton').addEventListener('click',()=>document.getElementById('lockDashboardQuick')?.click());
    document.getElementById('sidebarSignOutButton').addEventListener('click',()=>document.getElementById('fullSignOutTop')?.click());
    if(legacyHeader){const toggleParent=legacyHeader.querySelector('#ownerMenuToggle');if(toggleParent)chrome.append(toggleParent);}
    const legacyMenu=document.getElementById('ownerMenu');if(legacyMenu)legacyMenu.remove();
    document.getElementById('dashboardHome')?.classList.add('hidden');
    document.getElementById('ownerCalendar')?.classList.remove('hidden');
    document.getElementById('customerRequestsPanel')?.classList.add('hidden');
    document.getElementById('ownerDocuments')?.classList.add('hidden');
    document.getElementById('ownerSecurity')?.classList.add('hidden');
    document.getElementById('customerContactsView')?.classList.add('hidden');
    document.getElementById('gallery')?.classList.add('hidden');
    document.getElementById('analyticsPanel')?.classList.add('hidden');
    if(settings)settings.classList.add('hidden');security.classList.add('hidden');
    landing.classList.add('hidden');
    sidebar.querySelector('[data-owner-target="dashboardHome"]')?.classList.remove('active');
    sidebar.querySelector('[data-owner-target="ownerCalendar"]')?.classList.add('active');
    if(typeof window.showOwnerView==='function')window.showOwnerView('ownerCalendar');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountOwnerNavigation,{once:true});else mountOwnerNavigation();
})();
