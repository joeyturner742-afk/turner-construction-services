const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of [{ width: 390, height: 844, name: 'mobile' }, { width: 1365, height: 900, name: 'desktop' }]) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const response = await page.goto(process.env.OWNER_URL, { waitUntil: 'domcontentloaded' });
      if (!response || !response.ok()) throw new Error(viewport.name + ': owner page did not return HTTP 200');
      await page.waitForSelector('#ownerGmailDrawer', { state: 'attached' });
      const security = await page.evaluate(() => ({
        robots: document.querySelector('meta[name="robots"]')?.content,
        csp: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || ''
      }));
      if (security.robots !== 'noindex,nofollow' || !security.csp.includes("object-src 'none'")) {
        throw new Error(viewport.name + ': owner security metadata missing or weakened');
      }
      if (!(await page.locator('#workspace').evaluate(el => el.classList.contains('hidden') && getComputedStyle(el).display === 'none'))) {
        throw new Error(viewport.name + ': private workspace is visible before authentication');
      }

      // Simulate the authenticated presentation only. No customer records are accessed or changed.
      await page.locator('#workspace').evaluate(el => el.classList.remove('hidden'));
      await page.waitForFunction(() => document.getElementById('ownerCalendar') && !document.getElementById('ownerCalendar').classList.contains('hidden') && document.getElementById('dashboardHome')?.classList.contains('hidden'));
      if (!(await page.locator('#ownerCalendar').isVisible())) throw new Error(viewport.name + ': Work Calendar is not the default owner landing page');
      if (await page.locator('#ownerMenu').count()) throw new Error(viewport.name + ': legacy dashboard menu still exists');
      if (!(await page.locator('.owner-legacy-header').evaluate(el => getComputedStyle(el).display === 'none'))) {
        throw new Error(viewport.name + ': old dashboard header is still visible');
      }
      if (!(await page.locator('#publicWebsiteEditor').count())) throw new Error(viewport.name + ': public website editor did not mount');
      for (const id of ['site_heroTitle','site_heroEmphasis','site_heroCopy','site_phone','site_email','site_servicesHeading','site_serviceArea','site_aboutHeading','site_galleryHeading','site_stepsText','site_faqsText','site_footerTagline','siteQuoteEnabled']) {
        if (!(await page.locator('#' + id).count())) throw new Error(viewport.name + ': missing public website setting ' + id);
      }
      const toggle = page.locator('#ownerMenuToggle');
      if (!(await toggle.isVisible())) throw new Error(viewport.name + ': owner menu trigger is not visible');
      const expectedSections = ['Overview','Customers & Contacts','Estimates & Documents','Messages','Website Management','Settings & Security'];
      const categories = page.locator('.owner-nav-category');
      if (await categories.count() !== 6) throw new Error(viewport.name + ': expected six owner menu sections');
      const labels = (await categories.allTextContents()).join(' ');
      for (const label of expectedSections) if (!labels.includes(label)) throw new Error(viewport.name + ': missing menu section ' + label);
      for (const label of ['Dashboard Summary','Customer Contacts','All Documents','New Estimate','Inbox','Drafts','Edit Public Website','Appearance','Phone Notifications']) {
        if (!(await page.locator('.owner-nav-link').filter({ hasText: label }).count())) throw new Error(viewport.name + ': missing menu item ' + label);
      }

      await toggle.click();
      await page.waitForFunction(() => document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      await page.waitForFunction(() => {
        const backdrop = document.getElementById('ownerMenuBackdrop');
        return backdrop && backdrop.classList.contains('is-open') && getComputedStyle(backdrop).visibility === 'visible';
      });
      if (!(await page.locator('#ownerSidebarNewJob').isVisible())) throw new Error(viewport.name + ': new job shortcut is not visible');
      await page.waitForFunction(() => {
        const box = document.getElementById('ownerGmailDrawer')?.getBoundingClientRect();
        return box && box.x >= -2 && box.x <= 3;
      }, { timeout: 1500 });
      const drawer = await page.locator('#ownerGmailDrawer').boundingBox();
      if (!drawer || drawer.x < -2 || drawer.x > 3 || drawer.width > viewport.width + 5 || drawer.width < 180) {
        throw new Error(viewport.name + ': slide-out drawer geometry is incorrect: ' + JSON.stringify(drawer));
      }

      const customers = categories.nth(1);
      await customers.click();
      if (await customers.getAttribute('aria-expanded') !== 'true') throw new Error(viewport.name + ': customer section did not expand');
      const docs = categories.nth(2);
      await docs.click();
      if (await docs.getAttribute('aria-expanded') !== 'true' || await categories.nth(1).getAttribute('aria-expanded') !== 'false') {
        throw new Error(viewport.name + ': accordion did not keep one section open');
      }

      // Verify each document type opens a focused view and only its matching create action.
      const reopenOwnerMenu = async () => { await toggle.click(); await page.waitForFunction(() => document.getElementById('ownerGmailDrawer')?.classList.contains('is-open')); };
      let documentTypeIndex = 0;
      for (const [type, heading, visibleButton, hiddenButton] of [
        ['Estimate', 'My Estimates', '#newEstimate', '#newReceipt'],
        ['Receipt', 'My Receipts', '#newReceipt', '#newEstimate'],
        ['Contract', 'My Contracts', '#newContract', '#newInvoice'],
        ['Invoice', 'My Invoices', '#newInvoice', '#newContract'],
        ['Change Order', 'My Change Orders', '#newChangeOrder', '#newInvoice']
      ]) {
        if (documentTypeIndex++ > 0) await reopenOwnerMenu();
        await page.locator('[data-owner-target="ownerDocuments"][data-doc-type="' + type + '"]').click();
        await page.waitForFunction(expected => {
          const panel = document.getElementById('ownerDocuments');
          return panel && !panel.classList.contains('hidden') && panel.querySelector('.top-actions h2')?.textContent === expected;
        }, heading);
        if (!(await page.locator(visibleButton).isVisible()) || await page.locator(hiddenButton).isVisible()) {
          throw new Error(viewport.name + ': document controls did not filter correctly for ' + type);
        }
      }
      await reopenOwnerMenu();
      await page.locator('[data-owner-target="ownerDocuments"][data-doc-type="all"]').click();
      await page.waitForFunction(() => document.getElementById('ownerDocuments')?.querySelector('.top-actions h2')?.textContent === 'My Documents');
      await page.waitForFunction(() => document.getElementById('newEstimate') && !document.getElementById('newEstimate').classList.contains('hidden') &&
        document.getElementById('newReceipt') && !document.getElementById('newReceipt').classList.contains('hidden'));
      if (!(await page.locator('#newEstimate').isVisible()) || !(await page.locator('#newReceipt').isVisible())) {
        throw new Error(viewport.name + ': All Documents did not restore all creation controls');
      }

      // Verify the private calendar navigation and touch-writing editor without saving test data.
      await reopenOwnerMenu();
      await page.locator('[data-owner-target="ownerCalendar"]').click();
      await page.waitForFunction(() => {
        const panel = document.getElementById('ownerCalendar');
        return panel && !panel.classList.contains('hidden') && document.getElementById('tcsCalGrid');
      });
      if (!(await page.locator('#ownerCalendar').isVisible()) || !(await page.locator('#tcsCalGrid').count())) {
        throw new Error(viewport.name + ': full-screen owner calendar did not render');
      }
      // Stub only the calendar/contact tables so the save test cannot write production data.
      await page.evaluate(async () => {
        currentUser = { id: 'calendar-smoke-test-owner' };
        window.__tcsCalendarOriginalFrom = client.from.bind(client);
        client.from = function(table) {
          if (table === 'turner_customer_contacts') {
            const q = { select(){return this;}, eq(){return this;}, order(){return this;},
              limit(){return Promise.resolve({data:[{id:'calendar-smoke-contact',name:'Calendar Smoke Customer',phone:'555-0100',email:'smoke@example.invalid',project:'Decks',location:''}],error:null});} };
            return q;
          }
          if (table === 'turner_owner_calendar_events') {
            const q = { select(){return this;}, gte(){return this;}, lte(){return this;}, order(){return this;},
              then(resolve,reject){return Promise.resolve({data:[],error:null}).then(resolve,reject);},
              insert(payload){window.__tcsCalendarSaved=payload;return Promise.resolve({error:null});} };
            return q;
          }
          return window.__tcsCalendarOriginalFrom(table);
        };
        await window.TCSCalendarLoad();
      });
      await page.locator('#tcsCalAdd').click();
      if (!(await page.locator('#tcsCalEditor').isVisible()) || !(await page.locator('#tcsCalCanvas').count()) ||
          !(await page.locator('#tcsCalContact option').count())) {
        throw new Error(viewport.name + ': calendar editor, handwriting area, or saved-contact selector is missing');
      }
      await page.locator('#tcsCalContact').selectOption('calendar-smoke-contact');
      await page.locator('#tcsCalNotes').fill('Calendar save smoke test');
      await page.locator('#tcsCalCanvas').evaluate(() => window.TCSCalendarInk.set([{erase:false,points:[[20,20],[80,45],[140,25]]}]));
      await page.locator('#tcsCalText').click();
      page.once('dialog', dialog => dialog.accept('Smoke test typed calendar note'));
      await page.locator('#tcsCalCanvas').click({ position: { x: 180, y: 90 } });
      await page.locator('#tcsCalSave').click();
      await page.waitForFunction(() => !!window.__tcsCalendarSaved);
      const savedCalendarEntry = await page.evaluate(() => window.__tcsCalendarSaved);
      if (savedCalendarEntry.owner_id !== 'calendar-smoke-test-owner' ||
          savedCalendarEntry.contact_id !== 'calendar-smoke-contact' ||
          savedCalendarEntry.contact_name !== 'Calendar Smoke Customer' ||
          savedCalendarEntry.title !== 'Calendar Smoke Customer — Decks' ||
          savedCalendarEntry.notes !== 'Calendar save smoke test' ||
          !Array.isArray(savedCalendarEntry.ink_strokes) || savedCalendarEntry.ink_strokes.length !== 2 || savedCalendarEntry.ink_strokes[1]?.type !== 'text' || savedCalendarEntry.ink_strokes[1]?.text !== 'Smoke test typed calendar note') {
        throw new Error(viewport.name + ': calendar save did not preserve date, contact, notes, and handwriting');
      }
      await page.evaluate(() => { client.from = window.__tcsCalendarOriginalFrom; });
      

      // Password controls must live only in Security, not Appearance.
      await reopenOwnerMenu();
      await categories.nth(5).click();
      await page.locator('[data-owner-target="ownerSecurity"]').first().click();
      await page.waitForFunction(() => !document.getElementById('ownerSecurity')?.classList.contains('hidden'));
      if (!(await page.locator('#ownerSecurity #ownerPasswordForm').count()) ||
          await page.locator('#ownerSettings #ownerPasswordForm').count()) {
        throw new Error(viewport.name + ': password form is not isolated in the Security view');
      }
      if (!(await page.locator('#ownerSecurity #ownerPasskeyCard').count()) ||
          await page.locator('#ownerSettings #ownerPasskeyCard').count()) {
        throw new Error(viewport.name + ': passkey enrollment is not isolated in the Security view');
      }
      await reopenOwnerMenu();
      await page.getByRole('button', { name: 'Appearance', exact: true }).click();
      await page.waitForFunction(() => !document.getElementById('ownerSettings')?.classList.contains('hidden'));
      if (!(await page.locator('#ownerSettings [data-theme="light"]').count()) ||
          await page.locator('#ownerSettings #ownerPasswordForm').count()) {
        throw new Error(viewport.name + ': Appearance view is missing theme controls or still contains password controls');
      }
      const categorySource = require('fs').readFileSync(require('path').join(process.cwd(), 'owner.html'), 'utf8');
      const allowedCategories = "['Decks','Porches','Decks & Porches','Piers & Docks','Boathouses','Screen Rooms','Patio Covers','Screen Rooms & Patio Covers','Repairs & Remodeling','Other Projects']";
      if (categorySource.split(allowedCategories).length - 1 < 2) {
        throw new Error(viewport.name + ': photo category editor options and validation do not both preserve legacy categories');
      }
      if (!(await page.locator('#saveSiteContentTop').count())) {
        throw new Error(viewport.name + ': visible top-of-editor Save Website Changes control is missing');
      }
      const documentSource = require('fs').readFileSync(require('path').join(process.cwd(), 'owner-documents.js'), 'utf8');
      for (const required of ["copyLabels={estimate:'COPY ESTIMATE',receipt:'COPY RECEIPT',contract:'COPY CONTRACT',invoice:'COPY INVOICE','change order':'COPY CHANGE ORDER'}", "if(copyMode)type.disabled=true", "existing?.id&&!copyMode", "status:copyMode?'Draft'", "job_id:copyMode?null"]) {
        if (!documentSource.includes(required)) throw new Error(viewport.name + ': safe copy-as-new-draft estimate workflow is incomplete: ' + required);
      }

      await reopenOwnerMenu();
      await categories.nth(0).click();
      await page.locator('[data-owner-target="dashboardHome"]').click();
      await page.waitForFunction(() => !document.getElementById('dashboardHome')?.classList.contains('hidden'));
      await reopenOwnerMenu();
      await categories.nth(1).click();
      await page.locator('[data-owner-target="customerContactsView"]').click();
      await page.waitForFunction(() => !document.getElementById('customerContactsView')?.classList.contains('hidden'));
      if (!(await page.evaluate(() => typeof window.TCSOpenContactEditor === 'function'))) throw new Error(viewport.name + ': customer contact editor did not load');
      await page.locator('#addCustomerContact').click();
      await page.waitForSelector('#tcsContactEditorOverlay input[name="name"]');
      await page.locator('#tcsContactEditorOverlay button[type="button"]').last().click();
      await page.locator('#ownerBackButton').click();
      await page.waitForFunction(() => !document.getElementById('dashboardHome')?.classList.contains('hidden'));

      // Navigation closes the drawer; reopen it before testing another menu section.
      await toggle.click();
      await page.waitForFunction(() => document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      await categories.nth(0).click();
      await page.locator('[data-owner-target="analyticsPanel"]').first().click();
      await page.waitForFunction(() => !document.getElementById('analyticsPanel')?.classList.contains('hidden'));
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      if (!(await page.locator('#ownerBackButton').isVisible())) throw new Error(viewport.name + ': Back button is not available in the top bar');
      await page.locator('#ownerBackButton').click();
      await page.waitForFunction(() => !document.getElementById('dashboardHome')?.classList.contains('hidden') &&
        document.getElementById('analyticsPanel')?.classList.contains('hidden'));

      await toggle.click();
      await page.mouse.click(viewport.width - 8, 80);
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));
      await toggle.click();
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.getElementById('ownerGmailDrawer')?.classList.contains('is-open'));

      await page.evaluate(() => {
        // Model a valid owner session without connecting to Supabase or touching customer data.
        currentUser = { id: 'navigation-smoke-test-owner' };
        const input = document.getElementById('newJobPhotoFiles');
        input.click = () => { input.dataset.testPickerOpened = 'yes'; };
      });
      // Exercise the new customer-reply composer without sending mail or touching Supabase.
      const composer = await page.evaluate(() => {
        if (typeof window.openTurnerMailComposer !== 'function') return { available: false };
        window.openTurnerMailComposer({
          to_name: 'Smoke Test Customer',
          to_email: 'smoke-test@example.invalid',
          subject: 'Turner Construction Services — Deck request',
          body: ''
        });
        const dialog = [...document.querySelectorAll('section')].find(el => el.querySelector('h2')?.textContent === 'Reply to customer' && el.querySelector('textarea'));
        if (!dialog) return { available: true, dialog: false };
        const fields = [...dialog.querySelectorAll('input,textarea')];
        return {
          available: true,
          dialog: true,
          title: dialog.querySelector('h2')?.textContent,
          values: fields.map(el => el.value),
          textareaCount: dialog.querySelectorAll('textarea').length,
          sendControls: [...dialog.querySelectorAll('button')].map(el => el.textContent.trim())
        };
      });
      if (!composer.available || !composer.dialog) throw new Error(viewport.name + ': customer reply composer did not open');
      if (composer.title !== 'Reply to customer' || composer.textareaCount !== 1) throw new Error(viewport.name + ': reply composer title/message field incorrect');
      if (composer.values[0] !== 'smoke-test@example.invalid' || composer.values[1] !== 'Smoke Test Customer' || composer.values[3] !== '') {
        throw new Error(viewport.name + ': reply composer recipient or blank message body incorrect: ' + JSON.stringify(composer.values));
      }
      if (!composer.sendControls.includes('SAVE DRAFT') || !composer.sendControls.includes('OPEN EMAIL DRAFT')) {
        throw new Error(viewport.name + ': branded reply composer draft/email actions missing');
      }
      await page.evaluate(() => [...document.querySelectorAll('section')].find(el => el.querySelector('h2')?.textContent === 'Reply to customer' && el.querySelector('textarea'))?.parentElement?.remove());
      const docScript = await page.locator('script[src*="owner-documents.js"]').count();
      if (!docScript) throw new Error(viewport.name + ': owner document workflow script missing');
      await toggle.click();
      await page.locator('#ownerSidebarNewJob').click();
      await page.waitForFunction(() => document.getElementById('newJobPhotoFiles')?.dataset.testPickerOpened === 'yes');

      await toggle.click();
      await page.locator('#sidebarLockButton').click();
      const lock = await page.evaluate(() => ({
        locked: localStorage.getItem('tcs_owner_locked') === '1',
        hidden: document.getElementById('workspace')?.classList.contains('hidden')
      }));
      if (!lock.locked || !lock.hidden) throw new Error(viewport.name + ': lock control failed');
      if (viewport.name === 'mobile' && await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)) {
        throw new Error('mobile: horizontal overflow detected');
      }
      if (errors.length) throw new Error(viewport.name + ': JavaScript errors: ' + errors.join('; '));
      console.log(viewport.name + ': private-state gate, calendar landing, six-section drawer, contact editor, accordion, navigation, Back, outside tap, Escape, new-job shortcut, lock, and responsive layout passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
