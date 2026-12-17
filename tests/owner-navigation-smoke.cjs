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
      if (!(await page.locator('#ownerSidebarNewJob').isVisible())) throw new Error(viewport.name + ': New Job & Photos shortcut is missing from the slide-out menu');
      const photoInput = page.locator('#newJobPhotoFiles');
      if (!(await photoInput.evaluate(el => el.hasAttribute('multiple'))) || await photoInput.getAttribute('accept') !== 'image/*') {
        throw new Error(viewport.name + ': job photo picker must accept multiple phone images');
      }
      if (!(await page.locator('#ownerBackButton').evaluate(el => el.classList.contains('hidden')))) {
        throw new Error(viewport.name + ': Back button should be hidden on Dashboard Home');
      }
      await page.evaluate(() => { currentUser = { id: '45063d8c-806b-48c1-af9e-239917056488', email: 'joeyturner742@gmail.com' }; });
      const categoryLabels = (await page.locator('.owner-nav-category').allTextContents()).map(x => x.replace(/\\s+/g, ' ').trim());
      if (categoryLabels.length !== 5 || !['Overview','Customers','Orders / Bookings','Messages','Settings'].every(label => categoryLabels.some(value => value.includes(label)))) {
        throw new Error(viewport.name + ': requested five-section owner menu is incomplete');
      }
      const menuLabels = (await page.locator('.owner-nav-link').allTextContents()).map(x => x.trim());
      for (const label of ['Dashboard Summary','Website Activity & Traffic','Customer Contacts','Estimate Requests','Project Photos','All Documents','Estimates','Receipts','Contracts','Invoices','Change Orders','Inbox','Sent','Drafts','Archived','All Settings','Appearance','Phone Notifications','Refresh & Account']) {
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
      if (await customerCategory.getAttribute('aria-expanded') !== 'true' ||
          await page.locator('.owner-nav-category').nth(0).getAttribute('aria-expanded') !== 'false') {
        throw new Error(viewport.name + ': opening Customers did not close Overview');
      }
      const ordersCategory = page.locator('.owner-nav-category').nth(2);
      await ordersCategory.click();
      if (await ordersCategory.getAttribute('aria-expanded') !== 'true' ||
          await customerCategory.getAttribute('aria-expanded') !== 'false' ||
          await page.locator('.owner-nav-category[aria-expanded="true"]').count() !== 1) {
        throw new Error(viewport.name + ': only one sidebar section should be open at a time');
      }
      await page.locator('.owner-nav-category').nth(0).click();
      await page.locator('[data-owner-target="analyticsPanel"]').first().click();
      await page.waitForFunction(() => !document.getElementById('analyticsPanel')?.classList.contains('hidden'));
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      if (!(await page.locator('#ownerBackButton').isVisible())) throw new Error(viewport.name + ': single-step Back button did not appear');
      await page.locator('#ownerBackButton').click();
      await page.waitForFunction(() => !document.getElementById('dashboardHome')?.classList.contains('hidden') &&
        document.getElementById('analyticsPanel')?.classList.contains('hidden'));
      await toggle.click();
      await page.mouse.click(viewport.width - 8, 8);
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      await toggle.click();
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      // Both New Job & Photos shortcuts trigger the hidden multi-photo picker.
      await page.evaluate(() => {
        const input = document.getElementById('newJobPhotoFiles');
        input.click = () => { input.dataset.testPickerOpened = 'yes'; };
      });
      await page.locator('#newJobPhotosTop').click();
      await page.waitForFunction(() => document.getElementById('newJobPhotoFiles')?.dataset.testPickerOpened === 'yes');
      await page.locator('#newJobPhotoFiles').evaluate(el => { delete el.dataset.testPickerOpened; });
      await toggle.click();
      await page.locator('#ownerSidebarNewJob').click();
      await page.waitForFunction(() => document.getElementById('newJobPhotoFiles')?.dataset.testPickerOpened === 'yes');
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));

      // Open the real estimate editor with a sample photo reference; this does not upload or save anything.
      await page.route('**/storage/v1/object/sign/**', route => route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ signedURL: 'https://example.invalid/sample-job-photo.jpg' })
      }));
      await page.evaluate(() => window.TCSOpenEstimateEditor({
        job: {
          id: 'test-job-id', owner_id: '45063d8c-806b-48c1-af9e-239917056488',
          job_name: 'Sample Test Job', folder_path: 'owner-jobs/test/test'
        },
        photos: [{ path: 'owner-jobs/test/test/01-sample.jpg', name: 'sample.jpg' }]
      }));
      await page.waitForFunction(() => document.body.innerText.includes('JOB PHOTOS ATTACHED (1)'));
      const editorText = await page.locator('body').innerText();
      const editorOverlay = page.locator('body > div').filter({ hasText: 'JOB PHOTOS ATTACHED (1)' });
      const prefilledJobTitle = await editorOverlay.locator('input').first().inputValue();
      if (!editorText.includes('NEW JOB ESTIMATE') || prefilledJobTitle !== 'Sample Test Job') {
        throw new Error(viewport.name + ': new job estimate did not open with the selected job details');
      }
      const itemTextSize = await page.locator('textarea').nth(1).evaluate(el => getComputedStyle(el).fontSize);
      if (parseFloat(itemTextSize) < 16) throw new Error(viewport.name + ': estimate line items are too small to type comfortably on a phone');
      page.once('dialog', dialog => dialog.accept());
      await page.locator('button').filter({ hasText: '← BACK' }).last().click();
      await editorOverlay.waitFor({ state: 'detached' });

      // Opening a saved contact should offer Start Estimate and prefill the customer fields.
      await page.evaluate(() => window.TCSOpenCustomerContact({
        name: 'Saved Test Customer', phone: '334-555-0188',
        email: 'saved-customer@example.com', project: 'Decks & Porches',
        location: 'Prattville, AL'
      }));
      await page.locator('#tcsContactDetailOverlay').waitFor({ state: 'visible' });
      if (!(await page.locator('#tcsContactDetailOverlay').innerText()).includes('Saved Test Customer')) {
        throw new Error(viewport.name + ': contact details did not open');
      }
      await page.locator('#tcsContactStartEstimate').click();
      await page.locator('#estimateCustomerName').waitFor({ state: 'visible' });
      const contactPrefill = await page.evaluate(() => ({
        name: document.getElementById('estimateCustomerName')?.value,
        phone: document.getElementById('estimateCustomerPhone')?.value,
        email: document.getElementById('estimateCustomerEmail')?.value,
        project: document.getElementById('estimateProjectType')?.value,
        location: document.getElementById('estimateJobLocation')?.value,
        list: document.getElementById('estimateCustomerName')?.getAttribute('list'),
        options: document.querySelectorAll('#tcsSavedCustomerOptions option').length
      }));
      if (contactPrefill.name !== 'Saved Test Customer' ||
          contactPrefill.phone !== '334-555-0188' ||
          contactPrefill.email !== 'saved-customer@example.com' ||
          contactPrefill.project !== 'Decks & Porches' ||
          contactPrefill.location !== 'Prattville, AL' ||
          contactPrefill.list !== 'tcsSavedCustomerOptions' ||
          contactPrefill.options < 1) {
        throw new Error(viewport.name + ': contact did not prefill the estimate or populate customer suggestions');
      }

      // Typing the saved name should restore matching details; manual edits must be preserved.
      await page.locator('#estimateCustomerPhone').fill('');
      await page.locator('#estimateCustomerEmail').fill('');
      await page.locator('#estimateProjectType').fill('');
      await page.locator('#estimateJobLocation').fill('');
      await page.locator('#estimateCustomerName').fill('Saved Test Customer');
      await page.waitForFunction(() =>
        document.getElementById('estimateCustomerPhone')?.value === '334-555-0188' &&
        document.getElementById('estimateCustomerEmail')?.value === 'saved-customer@example.com' &&
        document.getElementById('estimateProjectType')?.value === 'Decks & Porches' &&
        document.getElementById('estimateJobLocation')?.value === 'Prattville, AL'
      );
      await page.locator('#estimateCustomerPhone').fill('334-555-0199');
      await page.locator('#estimateCustomerName').fill('Saved Test Customer');
      if (await page.locator('#estimateCustomerPhone').inputValue() !== '334-555-0199') {
        throw new Error(viewport.name + ': customer autocomplete overwrote a manual phone edit');
      }
      page.once('dialog', dialog => dialog.accept());
      const contactEstimateOverlay = page.locator('body > div').filter({ has: page.locator('#estimateCustomerName') });
      await contactEstimateOverlay.locator('button').filter({ hasText: '← BACK' }).click();
      await contactEstimateOverlay.waitFor({ state: 'detached' });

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
