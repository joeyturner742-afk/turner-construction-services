/* Turner Construction Services — owner dashboard navigation.
   Loaded as a same-origin script so the navigation does not depend on a large inline script. */
(function () {
  'use strict';
  function mountOwnerNavigation() {
    const workspace = document.getElementById('workspace');
    if (!workspace || workspace.dataset.sidebarReady === '1') return;
    workspace.dataset.sidebarReady = '1';
    workspace.classList.add('owner-shell');

    const sidebar = document.createElement('aside');
    sidebar.className = 'owner-sidebar';
    sidebar.setAttribute('aria-label', 'Owner dashboard navigation');
    sidebar.innerHTML =
      '<div class="owner-sidebar-brand"><div class="owner-sidebar-mark">TCS</div><div><strong>TURNER CONSTRUCTION<br>SERVICES</strong><small>PRIVATE OWNER WORKSPACE</small></div></div>' +
      '<div class="owner-sidebar-label">Workspace</div>' +
      '<nav id="ownerAccordionNav">' +
      '<section class="owner-nav-group open"><button class="owner-nav-category" type="button" aria-expanded="true"><span class="owner-nav-icon">⌂</span><span>Overview</span><span class="owner-chevron">›</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link active" type="button" data-owner-target="dashboardHome">Dashboard Home</button><button class="owner-nav-link" type="button" data-owner-target="analyticsPanel">Website Activity</button></div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">♙</span><span>Customers</span><span class="owner-chevron">›</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="customerContactsView">Customer Contacts</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel">Estimate Requests</button><button class="owner-nav-link" type="button" data-owner-target="gallery">Customer / Project Photos</button></div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">▣</span><span>Orders / Bookings</span><span class="owner-chevron">›</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments">Estimates &amp; Documents</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newEstimate">Create Estimate</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newInvoice">Create Invoice</button><button class="owner-nav-link" type="button" data-owner-target="ownerDocuments" data-owner-action="newReceipt">Create Receipt</button></div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">✉</span><span>Messages</span><span class="owner-chevron">›</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="inbox">Inbox</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="sent">Sent</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="drafts">Drafts</button><button class="owner-nav-link" type="button" data-owner-target="customerRequestsPanel" data-mail-folder="archived">Archived</button></div></div></section>' +
      '<section class="owner-nav-group"><button class="owner-nav-category" type="button" aria-expanded="false"><span class="owner-nav-icon">⚙</span><span>Settings</span><span class="owner-chevron">›</span></button><div class="owner-nav-submenu"><div class="owner-nav-submenu-inner"><button class="owner-nav-link" type="button" data-owner-target="ownerSettings">Account &amp; Appearance</button><button class="owner-nav-link" type="button" data-owner-target="ownerSettings" data-owner-action="refreshAll">Refresh Dashboard</button></div></div></section>' +
      '</nav><div class="owner-nav-footer"><button class="owner-nav-lock" id="sidebarLockButton" type="button">🔒 Lock Owner Dashboard</button></div>';

    const main = document.createElement('div');
    main.className = 'owner-main';
    const existingNodes = Array.from(workspace.childNodes);
    workspace.append(sidebar, main);
    existingNodes.forEach(node => main.appendChild(node));

    const legacyToggle = document.getElementById('ownerMenuToggle');
    if (legacyToggle) legacyToggle.hidden = true;
    const legacyMenu = document.getElementById('ownerMenu');
    if (legacyMenu) legacyMenu.classList.add('hidden');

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
        if (target === 'customerRequestsPanel') {
          const folder = link.dataset.mailFolder || 'inbox';
          if (typeof window.setMailFolder === 'function') window.setMailFolder(folder);
          if (folder === 'inbox' && typeof window.loadRequests === 'function') window.loadRequests(false);
        }
        if (target === 'ownerDocuments' && link.dataset.ownerAction) {
          const action = document.getElementById(link.dataset.ownerAction);
          if (action) action.click();
        }
        if (target === 'ownerSettings' && link.dataset.ownerAction === 'refreshAll') {
          const refresh = document.getElementById('refreshAll');
          if (refresh) refresh.click();
        }
        sidebar.querySelectorAll('.owner-nav-link').forEach(item => item.classList.toggle('active', item === link));
      });
    });

    const lock = document.getElementById('sidebarLockButton');
    if (lock) lock.addEventListener('click', () => {
      const existing = document.getElementById('lockDashboardQuick');
      if (existing) existing.click();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountOwnerNavigation, { once: true });
  } else {
    mountOwnerNavigation();
  }
})();
