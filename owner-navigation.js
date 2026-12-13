/* Turner Construction Services — integrated private owner dashboard navigation.
   Reuses the existing owner dashboard panels, data, document editors and authentication. */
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
      #workspace.owner-shell{display:block!important;position:relative;min-height:0;max-width:none!important}
      #workspace.owner-shell.hidden{display:none!important}
      #ownerMenuToggle{display:inline-flex!important;align-items:center;justify-content:center;min-height:48px;margin:0 0 12px;background:#172116!important;color:#b5e82a!important;border:2px solid #b5e82a!important;border-radius:9px;font-weight:900}
      .owner-sidebar[hidden],.owner-menu-backdrop[hidden]{display:none!important}
      .owner-sidebar{position:fixed;z-index:10020;left:0;top:0;bottom:0;width:min(84vw,370px);max-width:370px;height:100dvh;min-height:100dvh;max-height:100dvh;display:flex;flex-direction:column;background:#f7f9f3;color:#172116;box-shadow:8px 0 28px #0006;overflow:hidden;transform:translateX(-105%);transition:transform .24s ease,visibility .24s ease;visibility:hidden;border:0;border-right:4px solid #b5e82a;border-radius:0 12px 12px 0}
      .owner-sidebar.is-open{transform:translateX(0);visibility:visible}
      .owner-sidebar-scroll{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;flex:1;min-height:0;padding:12px 10px 20px}
      .owner-sidebar-scroll::-webkit-scrollbar{width:6px}.owner-sidebar-scroll::-webkit-scrollbar-thumb{background:#a9b39f;border-radius:8px}
      .owner-sidebar-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 12px;border-bottom:4px solid #b5e82a;margin:0;background:#172116;color:#fff}
      .owner-sidebar-brand{display:flex;align-items:center;gap:11px;min-width:0}.owner-sidebar-mark{width:54px;height:54px;flex:0 0 54px;display:block;object-fit:contain;border-radius:8px;background:#050705;border:2px solid #b5e82a}
      .owner-sidebar-brand strong{display:block;font-size:13px;line-height:1.3;letter-spacing:.045em;color:#b5e82a}.owner-sidebar-brand small{display:block;color:#e8eee2;font-size:10px;margin-top:4px;letter-spacing:.08em}
      .owner-sidebar-close{width:42px;height:42px;flex:0 0 42px;margin:0;padding:0;border-radius:50%;background:#263323!important;color:#b5e82a!important;border:1px solid #b5e82a!important;font-size:25px}
      .owner-sidebar-label{padding:12px 13px 6px;color:#58634f;font-size:11px;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
      .owner-nav-new-job{display:block;width:calc(100% - 8px);min-height:50px;margin:8px 4px 12px;padding:12px 14px;border:0;border-radius:9px;background:#b5e82a!important;color:#172116!important;text-align:left;font-size:15px;font-weight:950;box-shadow:0 3px 10px #17211620}
      .owner-nav-group{margin:4px 0;border:1px solid #dce4d4;border-radius:9px;overflow:hidden;background:#fff}
      .owner-nav-category{display:flex;align-items:center;gap:13px;width:100%;min-height:50px;padding:11px 14px;margin:0;text-align:left;background:#fff!important;color:#172116!important;border:0;border-radius:0;font-size:15px;font-weight:850}
      .owner-nav-category:hover,.owner-nav-category[aria-expanded=true]{background:#edf4e3!important}
      .owner-nav-category .owner-nav-icon{width:24px;flex:0 0 24px;text-align:center;color:#719b16;font-size:20px}.owner-nav-category .owner-chevron{margin-left:auto;color:#53634a;transition:transform .2s ease}.owner-nav-group.open .owner-chevron{transform:rotate(180deg)}
      .owner-nav-submenu{display:grid;grid-template-rows:0fr;transition:grid-template-rows .24s ease}.owner-nav-group.open .owner-nav-submenu{grid-template-rows:1fr}
      .owner-nav-submenu-inner{min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:3px 8px 8px 36px;background:#f7f9f3}
      .owner-nav-link{width:100%;min-height:42px;text-align:left;background:transparent!important;color:#34402d!important;border:0;border-left:3px solid transparent;border-radius:6px;padding:10px 11px;margin:2px 0;font-size:13px;font-weight:700}
      .owner-nav-link:hover{background:#edf4e3!important;color:#172116!important}.owner-nav-link.active{background:#b5e82a!important;color:#172116!important;border-left-color:#172116;font-weight:900}
      .owner-nav-footer{padding:12px;border-top:1px solid #d4ddca;background:#172116}
      .owner-nav-lock{width:100%;min-height:50px;margin:0;background:#b5e82a!important;color:#172116!important;border:0;border-radius:28px;font-size:14px;font-weight:900}
      .owner-menu-backdrop{display:block!important;position:fixed;inset:0;z-index:10010;background:#071006b8;opacity:0;visibility:hidden;transition:opacity .22s ease,visibility .22s ease}
      .owner-menu-backdrop.is-open{opacity:1;visibility:visible}
      body.owner-menu-open{overflow:hidden!important}
      .owner-nav-category:focus-visible,.owner-nav-link:focus-visible,.owner-nav-lock:focus-visible,#ownerMenuToggle:focus-visible{outline:3px solid #719b16!important;outline-offset:2px}
      @media(prefers-reduced-motion:reduce){.owner-sidebar,.owner-menu-backdrop,.owner-nav-submenu{transition:none!important}}
    `;
    document.head.appendChild(style);

    const sidebar = document.createElement('aside');
    sidebar.className = 'owner-sidebar';
    sidebar.id = 'ownerGmailDrawer';
    sidebar.setAttribute('aria-label', 'Private owner menu');
    sidebar.setAttribute('aria-hidden', 'true');
    sidebar.innerHTML =
      '<div class="owner-sidebar-head"><div class="owner-sidebar-brand"><img class="owner-sidebar-mark" src="./turner-construction-services-logo.svg" alt="" width="54" height="54"><div><strong>TURNER CONSTRUCTION<br>SERVICES</strong><small>PRIVATE OWNER AREA</small></div></div><button class="owner-sidebar-close" id="ownerMenuClose" type="button" aria-label="Close menu">×</button></div>' +
      '<div class="owner-sidebar-scroll"><div class="owner-sidebar-label">Owner Dashboard</div><button class="owner-nav-new-job" id="ownerSidebarNewJob" type="button">＋ New Job &amp; Photos</button><nav id="ownerAccordionNav">' +
      '<section class="owner-nav-group open"><button class="owner-nav-category" type="button" aria-expanded="true"><span class="owner-nav-icon">⌂</span><span>Overview</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link active" type="button" data-owner-target="dashboardHome">Dashboard Home</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel">Website Activity</button>' +
      '</div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">♙</span><span>Customers</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link" type="button" data-owner-target="customerContactsView">Customer Contacts</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="inbox">Estimate Requests</button><button class="owner-nav-link" type="button" data-owner-target="gallery">Project Photos</button>' +
      '</div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">▣</span><span>Orders / Bookings</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="all">Documents</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Estimate">Estimates</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Receipt">Receipts</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Contract">Contracts</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Invoice">Invoices</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-doc-type="Change Order">Change Orders</button>' +
      '<button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newEstimate">New Estimates</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newReceipt">＋ New Receipt</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newContract">＋ New Contract</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newInvoice">＋ New Invoice</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newChangeOrder">＋ New Change Order</button>' +
      '</div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">✉</span><span>Messages</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="inbox">Inbox</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="unread">Unread</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="sent">Sent</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="drafts">Drafts</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="archived">Archived</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="spam">Spam / Security Review</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="trash">Trash</button>' +
      '</div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">⚙</span><span>Settings</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner">' +
      '<button class="owner-nav-link" type="button" data-owner-target="ownerSettings">Account</button><button class="owner-nav-link" type="button" data-owner-target="ownerSettings" data-owner-action="themeLight">Appearance</button><button class="owner-nav-link" type="button" data-owner-target="ownerSettings" data-owner-action="refreshAll">Refresh</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel" data-owner-action="enableAlerts">Phone Notifications</button>' +
      '</div></div></section></nav></div><div class="owner-nav-footer"><button class="owner-nav-lock" id="sidebarLockButton" type="button">🔒 Lock Owner Access</button></div>';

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
    if (legacyMenu) legacyMenu.remove();

    function openMenu() {
      sidebar.classList.add('is-open');
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add('is-open'));
      sidebar.setAttribute('aria-hidden', 'false');
      backdrop.setAttribute('aria-hidden', 'false');
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('owner-menu-open');
      document.getElementById('ownerMenuClose').focus();
    }
    function closeMenu() {
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      sidebar.setAttribute('aria-hidden', 'true');
      backdrop.setAttribute('aria-hidden', 'true');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('owner-menu-open');
      window.setTimeout(() => { if (!sidebar.classList.contains('is-open')) backdrop.hidden = true; }, 260);
      if (toggle && !workspace.classList.contains('hidden')) toggle.focus();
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
    document.addEventListener('pointerdown', event => {
      if (!sidebar.classList.contains('is-open')) return;
      if (sidebar.contains(event.target) || (toggle && toggle.contains(event.target))) return;
      closeMenu();
    }, true);
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && sidebar.classList.contains('is-open')) closeMenu(); });

    sidebar.querySelectorAll('.owner-nav-category').forEach(button => {
      button.addEventListener('click', () => {
        const group = button.closest('.owner-nav-group');
        const expanded = button.getAttribute('aria-expanded') === 'true';
        sidebar.querySelectorAll('.owner-nav-group').forEach(other => {
          if (other === group) return;
          other.classList.remove('open');
          const otherButton = other.querySelector('.owner-nav-category');
          if (otherButton) otherButton.setAttribute('aria-expanded', 'false');
        });
        group.classList.toggle('open', !expanded);
        button.setAttribute('aria-expanded', String(!expanded));
      });
    });

    const newJobButton = document.getElementById('ownerSidebarNewJob');
    if (newJobButton) newJobButton.addEventListener('click', () => {
      closeMenu();
      const trigger = document.getElementById('newJobPhotosTop');
      if (trigger) trigger.click();
    });

    sidebar.querySelectorAll('[data-owner-target]').forEach(link => {
      link.addEventListener('click', () => {
        const target = link.dataset.ownerTarget;
        if (typeof window.showOwnerView === 'function') window.showOwnerView(target);
        if (target === 'customerRequestsPanel' && typeof window.setMailFolder === 'function') {
          window.setMailFolder(link.dataset.mailFolder || 'inbox');
        }
        if (target === 'ownerDocuments' && typeof window.setOwnerDocumentType === 'function') {
          window.setOwnerDocumentType(link.dataset.docType || 'all');
        }
        const actionName = link.dataset.ownerAction;
        if (actionName === 'refreshAll') {
          const action = document.getElementById('refreshAll');
          if (action) action.click();
        } else if (actionName === 'themeLight' || actionName === 'themeDark') {
          const themeButton = document.querySelector('[data-theme="' + (actionName === 'themeDark' ? 'dark' : 'light') + '"]');
          if (themeButton) themeButton.click();
        } else if (actionName) {
          const action = document.getElementById(actionName);
          if (action) action.click();
        }
        sidebar.querySelectorAll('.owner-nav-link').forEach(item => item.classList.toggle('active', item === link));
        closeMenu();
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
