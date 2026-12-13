const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of [{ width: 390, height: 844, name: 'mobile' }, { width: 1365, height: 900, name: 'desktop' }]) {
      const page = await browser.newPage({ viewport });
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      const response = await page.goto(process.env.OWNER_URL, { waitUntil: 'domcontentloaded' });
      if (!response || !response.ok()) throw new Error(viewport.name + ': owner page did not return HTTP 200');
      await page.waitForSelector('#workspace.owner-shell #ownerGmailDrawer', { state: 'attached', timeout: 10000 });
      const security = await page.evaluate(() => ({
        robots: document.querySelector('meta[name="robots"]')?.content,
        csp: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || ''
      }));
      if (security.robots !== 'noindex,nofollow' || !security.csp.includes("object-src 'none'")) {
        throw new Error(viewport.name + ': owner page security metadata missing or weakened');
      }
      const hiddenBeforeAuth = await page.locator('#workspace').evaluate(el =>
        el.classList.contains('hidden') && getComputedStyle(el).display === 'none');
      if (!hiddenBeforeAuth) throw new Error(viewport.name + ': private workspace visible before authentication');

      // Simulate only the authenticated presentation state; do not access or alter customer data.
      await page.locator('#workspace').evaluate(el => el.classList.remove('hidden'));
      if (await page.locator('#ownerMenu').count()) throw new Error(viewport.name + ': legacy dashboard menu still exists');
      const logoChecks = await page.evaluate(() => ({
        headerLogo: document.querySelector('.owner-header-logo')?.getAttribute('src'),
        drawerLogo: document.querySelector('#ownerGmailDrawer .owner-sidebar-mark')?.getAttribute('src')
      }));
      if (logoChecks.headerLogo !== './turner-construction-services-logo.svg' || logoChecks.drawerLogo !== './turner-construction-services-logo.svg') {
        throw new Error(viewport.name + ': official logo missing from private dashboard');
      }
      const toggle = page.locator('#ownerMenuToggle');
      if (!(await toggle.isVisible())) throw new Error(viewport.name + ': Gmail menu button is not visible');
      const categoryLabels = (await page.locator('.owner-nav-category').allTextContents()).map(x => x.replace(/\\s+/g, ' ').trim());
      if (categoryLabels.length !== 5 || !['Overview','Customers','Orders / Bookings','Messages','Settings'].every(label => categoryLabels.some(value => value.includes(label)))) {
        throw new Error(viewport.name + ': requested five-section owner menu is incomplete');
      }
      const menuLabels = (await page.locator('.owner-nav-link').allTextContents()).map(x => x.trim());
      for (const label of ['Dashboard Home','Website Activity','Customer Contacts','Estimate Requests','Project Photos','Estimates','Documents','New Estimates','Invoices','Receipts','Inbox','Sent','Drafts','Archived','Account','Appearance','Refresh']) {
        if (!menuLabels.includes(label)) throw new Error(viewport.name + ': missing menu item ' + label);
      }
      if (await page.locator('#ownerGmailDrawer').getAttribute('aria-hidden') !== 'true') {
        throw new Error(viewport.name + ': drawer should start closed');
      }
      await toggle.click();
      await page.waitForFunction(() => document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      await page.waitForFunction(() => {
        const backdrop = document.getElementById('ownerMenuBackdrop');
        return backdrop && backdrop.classList.contains('is-open') &&
          getComputedStyle(backdrop).visibility === 'visible' &&
          Number(getComputedStyle(backdrop).opacity) > 0.5;
      });
      await page.waitForFunction(() => { const box = document.getElementById('ownerGmailDrawer')?.getBoundingClientRect(); return box && Math.abs(box.left) < 1; });
      const drawerBox = await page.locator('#ownerGmailDrawer').boundingBox();
      if (!drawerBox || Math.abs(drawerBox.x) > 1 || drawerBox.width > viewport.width || drawerBox.width < 240) {
        throw new Error(viewport.name + ': slide-out drawer geometry is incorrect');
      }
      const customerCategory = page.locator('.owner-nav-category').nth(1);
      await customerCategory.scrollIntoViewIfNeeded();
      await customerCategory.click();
      if (await page.locator('.owner-nav-category').nth(1).getAttribute('aria-expanded') !== 'true') {
        throw new Error(viewport.name + ': accordion did not expand');
      }
      await page.locator('[data-owner-target="analyticsPanel"]').first().click();
      await page.waitForFunction(() => !document.getElementById('analyticsPanel')?.classList.contains('hidden'));
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      await toggle.click();
      await page.mouse.click(viewport.width - 8, 8);
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      await toggle.click();
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      // A new message row must stay in the inbox; no decorative close button may hide it.
      const fakeRow = await page.evaluate(() => {
        const row = document.createElement('div');
        row.className = 'inbox-row';
        row.textContent = 'Test message — must remain visible';
        row.dataset.testRow = 'true';
        document.getElementById('requests').append(row);
        return row.dataset.testRow;
      });
      await page.waitForTimeout(150);
      const rowCheck = await page.evaluate(() => {
        const row = document.querySelector('#requests [data-test-row="true"]');
        return { exists: !!row, closeButtons: row?.querySelectorAll('.tcs-row-close').length || 0 };
      });
      if (!rowCheck.exists || rowCheck.closeButtons !== 0) throw new Error(viewport.name + ': inbox row was hidden by an extra close button');
      await page.locator('#requests [data-test-row="true"]').evaluate(el => el.remove());

      await toggle.click();
      await page.locator('#sidebarLockButton').click();
      const lockState = await page.evaluate(() => ({
        locked: localStorage.getItem('tcs_owner_locked') === '1',
        hidden: document.getElementById('workspace')?.classList.contains('hidden')
      }));
      if (!lockState.locked || !lockState.hidden) throw new Error(viewport.name + ': drawer lock failed to hide workspace');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      if (viewport.name === 'mobile' && overflow) throw new Error('mobile: horizontal overflow detected');
      if (pageErrors.length) throw new Error(viewport.name + ': JavaScript errors: ' + pageErrors.join('; '));
      console.log(viewport.name + ': authentication-hidden state, Gmail drawer, backdrop, accordion, navigation, Escape close, lock and layout passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
