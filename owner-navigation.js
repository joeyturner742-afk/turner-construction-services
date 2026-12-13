/* Turner Construction Services — Gmail-style owner dashboard drawer.
   Navigation only: existing dashboard panels, visitor analytics and data actions remain intact. */
(function () {
  'use strict';
  function mountOwnerNavigation() {
    const workspace = document.getElementById('workspace');
    if (!workspace || workspace.dataset.sidebarReady === '1') return;
    workspace.dataset.sidebarReady = '1';
    workspace.classList.add('owner-shell');

    const sidebar = document.createElement('aside');
    sidebar.className = 'owner-sidebar';
    sidebar.id = 'ownerGmailDrawer';
    sidebar.setAttribute('aria-label', 'Owner dashboard menu');
    sidebar.setAttribute('aria-hidden', 'true');
    sidebar.innerHTML =
      '<div class="owner-sidebar-head"><div class="owner-sidebar-brand"><img class="owner-sidebar-mark" src="./turner-construction-services-logo.svg" alt="Turner Construction Services logo" width="48" height="48"><div><strong>TURNER CONSTRUCTION<br>SERVICES</strong><small>PRIVATE OWNER WORKSPACE</small></div></div><button class="owner-sidebar-close" id="ownerMenuClose" type="button" aria-label="Close menu">×</button></div>' +
      '<div class="owner-sidebar-scroll"><div class="owner-sidebar-label">All dashboard tools</div>' +
      '<nav id="ownerAccordionNav">' +
      '<section class="owner-nav-group open"><button class="owner-nav-category" type="button" aria-expanded="true"><span class="owner-nav-icon">⌂</span><span>Overview</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link active" type="button" data-owner-target="dashboardHome">Dashboard Home</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel">Website Activity</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel" data-owner-scroll="trafficSources">Where Visitors Came From</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel" data-owner-scroll="trackedLinks">Trackable Website Links</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel" data-owner-action="refreshAnalytics">Refresh Activity</button></div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">♙</span><span>Customers</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="inbox">Customer Requests / Inbox</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="unread">Unread Requests</button><button class="owner-nav-link" type="button" data-owner-target="customerContactsView">Customer Contacts</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="archived">Archived Requests</button></div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">▣</span><span>Documents &amp; Estimates</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments">My Documents</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newEstimate">New Estimate</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newInvoice">New Invoice</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newReceipt">New Receipt</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newContract">New Contract</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newChangeOrder">New Change Order</button></div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">✉</span><span>Mail</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-compose="1">＋ Compose Message</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="inbox">Inbox</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="unread">Unread</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="sent">Sent</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="drafts">Drafts</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="archived">Archived</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="spam">Spam / Security Review</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="trash">Trash</button></div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">▧</span><span>Project Photos</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="gallery">Photo Gallery</button><button class="owner-nav-link" type="button" data-owner-target="gallery" data-owner-action="galleryFiles">Upload Project Photos</button><button class="owner-nav-link" type="button" data-owner-target="gallery" data-owner-action="galleryDetails">Manage Published Photos</button></div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">⚙</span><span>Settings &amp; Account</span><span class="owner-chevron">⌄</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="ownerSettings">Screen Appearance</button><button class="owner-nav-link" type="button" data-owner-target="ownerSettings" data-owner-action="refreshAll">Refresh Dashboard</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel" data-owner-action="enableAlerts">Phone Activity Alerts</button><button class="owner-nav-link" type="button" data-owner-target="ownerSettings" data-owner-action="fullSignOutTop">Full Sign Out</button></div></div></section>' +
      '</nav></div><div class="owner-nav-footer"><button class="owner-nav-lock" id="sidebarLockButton" type="button">🔒 Lock Owner Dashboard</button></div>';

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
      if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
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

    sidebar.querySelectorAll('[data-owner-target], [data-owner-compose]').forEach(link => {
      link.addEventListener('click', () => {
        if (link.dataset.ownerCompose) {
          const compose = document.querySelector('[data-compose="estimate"]');
          if (compose) compose.click();
          closeMenu();
          return;
        }
        const target = link.dataset.ownerTarget;
        if (typeof window.showOwnerView === 'function') window.showOwnerView(target);
        if (target === 'customerRequestsPanel' && typeof window.setMailFolder === 'function') {
          window.setMailFolder(link.dataset.mailFolder || 'inbox');
        }
        if (target === 'ownerDocuments' && link.dataset.ownerAction) {
          const action = document.getElementById(link.dataset.ownerAction);
          if (action) action.click();
        }
        if (link.dataset.ownerAction === 'refreshAll') {
          const action = document.getElementById('refreshAll');
          if (action) action.click();
        }
        if (target === 'analyticsPanel' && link.dataset.ownerAction) {
          const action = document.getElementById(link.dataset.ownerAction);
          if (action) action.click();
        }
        if (target === 'gallery' && link.dataset.ownerAction === 'galleryFiles') {
          const input = document.getElementById('galleryFiles');
          if (input) input.click();
        }
        if (target === 'gallery' && link.dataset.ownerAction === 'galleryDetails') {
          const details = document.getElementById('galleryDetails');
          if (details) details.open = true;
        }
        if (link.dataset.ownerScroll) {
          const section = document.getElementById(link.dataset.ownerScroll);
          if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
