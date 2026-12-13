const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  try {
    for (const viewport of [{ width: 390, height: 844, name: 'mobile' }, { width: 1365, height: 900, name: 'desktop' }]) {
      const page = await browser.newPage({ viewport });
      page.on('pageerror', error => failures.push(viewport.name + ' page error: ' + error.message));
      const response = await page.goto(process.env.OWNER_URL, { waitUntil: 'domcontentloaded' });
      if (!response || !response.ok()) throw new Error(viewport.name + ': owner page did not return HTTP 200');
      await page.waitForSelector('#workspace.owner-shell .owner-sidebar', { state: 'attached', timeout: 10000 });
      const securityHeaders = await page.evaluate(() => ({
        robots: document.querySelector('meta[name="robots"]')?.content,
        csp: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || ''
      }));
      if (securityHeaders.robots !== 'noindex,nofollow' || !securityHeaders.csp.includes("object-src 'none'")) {
        throw new Error(viewport.name + ': owner page security metadata is missing or weakened');
      }
      const hiddenBeforeAuth = await page.locator('#workspace').evaluate(el => el.classList.contains('hidden') && getComputedStyle(el).display === 'none');
      if (!hiddenBeforeAuth) throw new Error(viewport.name + ': private workspace is visible before authentication');
      await page.locator('#workspace').evaluate(el => el.classList.remove('hidden')); // Simulate the authenticated UI state without accessing real customer data.
      const sidebarVisible = await page.locator('.owner-sidebar').isVisible();
      if (!sidebarVisible) throw new Error(viewport.name + ': owner navigation sidebar is not visible');
      const legacyMenuVisible = await page.locator('#ownerMenuToggle').evaluate(el => getComputedStyle(el).display !== 'none' && !el.hidden);
      if (legacyMenuVisible) throw new Error(viewport.name + ': legacy MENU control is still visible');
      await page.locator('.owner-nav-category').nth(1).click();
      const expanded = await page.locator('.owner-nav-category').nth(1).getAttribute('aria-expanded');
      if (expanded !== 'true') throw new Error(viewport.name + ': sidebar accordion did not open');
      await page.locator('[data-owner-target="dashboardHome"]').click();
      const active = await page.locator('[data-owner-target="dashboardHome"]').evaluate(el => el.classList.contains('active'));
      if (!active) throw new Error(viewport.name + ': navigation selection did not activate');
      await page.locator('#sidebarLockButton').click();
      const locked = await page.evaluate(() => localStorage.getItem('tcs_owner_locked') === '1');
      const hiddenAfterLock = await page.locator('#workspace').evaluate(el => el.classList.contains('hidden') && getComputedStyle(el).display === 'none');
      if (!locked || !hiddenAfterLock) throw new Error(viewport.name + ': sidebar lock did not re-hide the private workspace');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      if (viewport.name === 'mobile' && overflow) throw new Error('mobile: horizontal page overflow detected');
      await page.close();
      console.log(viewport.name + ': auth-hidden state, sidebar, legacy-menu removal, accordion, navigation, and layout passed');
    }
    if (failures.length) throw new Error(failures.join('\n'));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
