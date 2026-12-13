/* Turner Construction Services — responsive Gmail-style owner navigation.
   Existing owner authentication, dashboard panels and exit-screen lockdown are untouched. */
(function () {
  'use strict';

  function mountOwnerNavigation() {
    const workspace = document.getElementById('workspace');
    if (!workspace || workspace.dataset.sidebarReady === '1') return;
    workspace.dataset.sidebarReady = '1';
    workspace.classList.add('owner-shell');

    const style = document.createElement('style');
    style.id = 'tcs-owner-sidebar-styles';
    style.textContent = `
      #workspace.owner-shell{display:flex!important;align-items:stretch;min-height:70vh;position:relative;gap:0}
      #workspace.owner-shell.hidden{display:none!important}
      .owner-sidebar{width:278px;flex:0 0 278px;background:#172116;color:#f4f7ef;display:flex;flex-direction:column;min-height:70vh;height:calc(100vh - 24px);max-height:calc(100vh - 24px);position:sticky;top:12px;align-self:flex-start;border:1px solid #34432d;border-radius:12px;overflow:hidden;z-index:30}
      .owner-sidebar-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:15px 13px;border-bottom:1px solid #394733}
      .owner-sidebar-brand{display:flex;align-items:center;gap:10px;min-width:0}.owner-sidebar-mark{width:42px;height:42px;object-fit:contain;background:#fff;border-radius:8px;padding:3px}
      .owner-sidebar-brand strong{display:block;font-size:11px;line-height:1.35;letter-spacing:.04em;color:#fff}.owner-sidebar-brand small{display:block;color:#b5e82a;font-size:9px;letter-spacing:.08em;margin-top:4px}
      .owner-sidebar-close{display:none;background:transparent!important;color:#fff!important;font-size:25px;padding:4px 9px;margin:0}
      .owner-sidebar-scroll{overflow-y:auto;overscroll-behavior:contain;padding:12px 9px;flex:1;min-height:0}
      .owner-sidebar-label{padding:5px 11px 10px;color:#aab69f;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}
      #ownerAccordionNav{display:block}.owner-nav-group{margin:3px 0;border-radius:8px;overflow:hidden}
      .owner-nav-category{width:100%;display:flex;align-items:center;gap:11px;text-align:left;background:transparent!important;color:#f5f7f1!important;border:0;border-radius:7px;padding:12px 11px;margin:0;font-size:13px;font-weight:800;min-height:44px}
      .owner-nav-category:hover,.owner-nav-group.open>.owner-nav-category{background:#293725!important}
      .owner-nav-icon{width:20px;text-align:center;color:#b5e82a;font-size:17px}.owner-chevron{margin-left:auto;color:#aeb99f;transition:transform .22s ease}.owner-nav-group.open .owner-chevron{transform:rotate(180deg)}
      .owner-nav-submenu{display:grid;grid-template-rows:0fr;transition:grid-template-rows .24s ease}.owner-nav-group.open .owner-nav-submenu{grid-template-rows:1fr}
      .owner-nav-submenu-inner{min-height:0;overflow:hidden;display:flex;flex-direction:column;padding-left:30px}
      .owner-nav-link{width:100%;text-align:left;background:transparent!important;color:#d6dfcf!important;border:0;border-radius:6px;padding:10px 11px;margin:1px 0;font-size:12px;font-weight:600;min-height:37px}
      .owner-nav-link:hover,.owner-nav-link.active{background:#35472d!important;color:#fff!important}.owner-nav-link.active{box-shadow:inset 3px 0 #b5e82a}
      .owner-nav-footer{padding:11px;border-top:1px solid #394733}.owner-nav-lock{width:100%;margin:0;background:#b5e82a!important;color:#172116!important;font-size:12px}
      .owner-main{min-width:0;flex:1;padding-left:14px}
      #ownerMenuToggle{display:inline-flex!important;align-items:center;justify-content:center;min-height:42px;margin:0 0 12px;background:#172116!important;color:#b5e82a!important;border:1px solid #35452e}
      .owner-menu-backdrop{display:none}
      @media(max-width:760px){
        #workspace.owner-shell{display:block!important;min-height:0}
        .owner-sidebar{position:fixed;top:0;left:0;bottom:0;width:min(310px,86vw);height:100dvh;max-height:100dvh;min-height:100dvh;border-radius:0 12px 12px 0;transform:translateX(-105%);transition:transform .25s ease;z-index:10020}
        .owner-sidebar.is-open{transform:translateX(0)}.owner-sidebar-close{display:block}
        .owner-menu-backdrop{display:block;position:fixed;inset:0;background:#071006a8;opacity:0;z-index:10010;transition:opacity .22s ease}
        .owner-menu-backdrop[hidden]{display:none}.owner-menu-backdrop.is-open{opacity:1}
        .owner-main{padding-left:0}.owner-menu-open{overflow:hidden}
      }
      @media(min-width:761px){.owner-sidebar{position:sticky;top:12px;left:auto;bottom:auto;width:278px;max-width:278px;height:calc(100vh - 24px);max-height:calc(100vh - 24px);min-height:0;transform:none!important;visibility:visible!important;box-shadow:none}.owner-sidebar-close{display:none!important}}
      .owner-nav-category:focus-visible,.owner-nav-link:focus-visible,.owner-nav-lock:focus-visible,#ownerMenuToggle:focus-visible{outline:3px solid #d6ff70!important;outline-offset:2px}
    `;
    document.head.appendChild(style);

    const sidebar = document.createElement('aside');
    sidebar.className = 'owner-sidebar';
    sidebar.id = 'ownerGmailDrawer';
    sidebar.setAttribute('aria-label', 'Owner dashboard menu');
    sidebar.setAttribute('aria-hidden', window.matchMedia('(max-width: 760px)').matches ? 'true' : 'false');
    sidebar.innerHTML =
      '<div class="owner-sidebar-head"><div class="owner-sidebar-brand"><img class="owner-sidebar-mark" src="./turner-construction-services-logo.svg" alt="" width="42" height="42"><div><strong>TURNER CONSTRUCTION<br>SERVICES</strong><small>PRIVATE OWNER WORKSPACE</small></div></div><button class="owner-sidebar-close" id="ownerMenuClose" type="button" aria-label="Close menu">×</button></div>' +
      '<div class="owner-sidebar-scroll"><div class="owner-sidebar-label">Dashboard navigation</div><nav id="ownerAccordionNav">' +
      '<section class="owner-nav-group open"><button class="owner-nav-category" type="button" aria-expanded="true"><span class="owner-nav-icon">⌂</span><span>Overview</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link active" type="button" data-owner-target="dashboardHome">Dashboard Home</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel">Website Activity</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel" data-owner-scroll="trafficSources">Visitor Sources</button><button class="owner-nav-link" type="button" data-owner-target="gallery">Project Photo Gallery</button>' +
      '</div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">♙</span><span>Customers</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link" type="button" data-owner-target="customerContactsView">Customer Contacts</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="inbox">New Requests / Bookings</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="unread">Unread Requests</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="archived">Archived Requests</button>' +
      '</div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">▣</span><span>Orders/Bookings</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link" type="button" data-owner-target="ownerDocuments">All Documents</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newEstimate">New Estimate</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newInvoice">New Invoice</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newReceipt">New Receipt</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newContract">New Contract</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newChangeOrder">New Change Order</button>' +
      '</div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">✉</span><span>Messages</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="inbox">Inbox</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="unread">Unread</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="sent">Sent</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="drafts">Drafts</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="archived">Archived</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="spam">Spam / Security Review</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="trash">Trash</button>' +
      '</div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">⚙</span><span>Settings</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link" type="button" data-owner-target="ownerSettings">Appearance &amp; Settings</button><button class="owner-nav-link" type="button" data-owner-target="ownerSettings" data-owner-action="refreshAll">Refresh Dashboard</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel" data-owner-action="enableAlerts">Phone Activity Alerts</button><button class="owner-nav-link" type="button" data-owner-target="gallery" data-owner-action="galleryFiles">Upload Project Photos</button><button class="owner-nav-link" type="button" data-owner-target="ownerSettings" data-owner-action="fullSignOutTop">Full Sign Out</button>' +
      '</div></div></section></nav></div><div class="owner-nav-footer"><button class="owner-nav-lock" id="sidebarLockButton" type="button">🔒 Lock Owner Dashboard</button></div>';

    const backdrop = document.createElement('div');
    backdrop.className = 'owner-menu-backdrop';
    backdrop.id = 'ownerMenuBackdrop';
    backdrop.hidden = true;
    backdrop.setAttribute('aria-hidden', 'true');

    const main = document.createElement('div');
    main.className = 'owner-main';
    const existingNodes = Array.from(workspace.childNodes);
    workspace.append(sidebar, backdrop, main);
    existingNodes.forEach(node => main.appendChild(node));

    const toggle = document.getElementById('ownerMenuToggle');
    const legacyMenu = document.getElementById('ownerMenu');
    if (legacyMenu) legacyMenu.classList.add('hidden');

    function openMenu() {
      sidebar.classList.add('is-open');
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add('is-open'));
      sidebar.setAttribute('aria-hidden', 'false');
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('owner-menu-open');
      document.getElementById('ownerMenuClose').focus();
    }
    function closeMenu() {
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      sidebar.setAttribute('aria-hidden', 'true');
      if (toggle) { toggle.setAttribute('aria-expanded', 'false'); }
      document.body.classList.remove('owner-menu-open');
      window.setTimeout(() => { if (!sidebar.classList.contains('is-open')) backdrop.hidden = true; }, 260);
    }
    if (toggle) {
      toggle.hidden = false;
      toggle.textContent = '☰ MENU';
      toggle.setAttribute('aria-controls', 'ownerGmailDrawer');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.addEventListener('click', () => sidebar.classList.contains('is-open') ? closeMenu() : openMenu());
    }
    document.getElementById('ownerMenuClose').addEventListener('click', closeMenu);
    backdrop.addEventListener('click', closeMenu);
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && sidebar.classList.contains('is-open')) closeMenu(); });

    sidebar.querySelectorAll('.owner-nav-category').forEach(button => {
      button.addEventListener('click', () => {
        const group = button.closest('.owner-nav-group');
        const expanded = button.getAttribute('aria-expanded') === 'true';
        group.classList.toggle('open', !expanded);
        button.setAttribute('aria-expanded', String(!expanded));
      });
    });

    sidebar.querySelectorAll('[data-owner-target]').forEach(link => {
      link.addEventListener('click', () => {
        const target = link.dataset.ownerTarget;
        if (typeof window.showOwnerView === 'function') window.showOwnerView(target);
        if (target === 'customerRequestsPanel' && typeof window.setMailFolder === 'function') {
          window.setMailFolder(link.dataset.mailFolder || 'inbox');
        }
        if (link.dataset.ownerAction === 'refreshAll') {
          const action = document.getElementById('refreshAll');
          if (action) action.click();
        }
        if (link.dataset.ownerAction === 'enableAlerts') {
          const action = document.getElementById('enableAlerts');
          if (action) action.click();
        }
        if (link.dataset.ownerAction === 'galleryFiles') {
          const input = document.getElementById('galleryFiles');
          if (input) input.click();
        } else if (link.dataset.ownerAction && !['refreshAll', 'enableAlerts'].includes(link.dataset.ownerAction)) {
          const action = document.getElementById(link.dataset.ownerAction);
          if (action) action.click();
        }
        if (link.dataset.ownerScroll) {
          const section = document.getElementById(link.dataset.ownerScroll);
          if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        sidebar.querySelectorAll('.owner-nav-link').forEach(item => item.classList.toggle('active', item === link));
        if (window.matchMedia('(max-width: 760px)').matches) closeMenu();
      });
    });

    const lock = document.getElementById('sidebarLockButton');
    if (lock) lock.addEventListener('click', () => {
      const existing = document.getElementById('lockDashboardQuick');
      if (existing) existing.click();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountOwnerNavigation, { once: true });
  else mountOwnerNavigation();
})();
