const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const fixture = {
      heroTitle: 'Old design headline that must not show',
      accentColor: '#a8e600',
      phone: '334-999-0000',
      page: { headline: '<img src=x onerror=alert(1)>', intro: 'Public content test copy.', towns: 'Test towns', license: 'TEST-1', reviews: [{ text: 'Good <b>work</b>', name: 'Pat, Prattville' }] },
      quoteFormEnabled: false,
      socialLinks: { facebook: 'https://facebook.com/example', nextdoor: 'javascript:alert(1)', google: '' }
    };
    await page.route('**/rest/v1/turner_site_content*', async route => {
      if (route.request().method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET,HEAD,OPTIONS',
          'access-control-allow-headers': 'apikey,authorization,content-type,x-client-info,accept'
        }});
      }
      return route.fulfill({ status: 200, headers: {
        'content-type': 'application/json',
        'access-control-allow-origin': '*'
      }, body: JSON.stringify({ content: fixture }) });
    });
    await page.route('**/rest/v1/turner_project_photos*', route => route.fulfill({
      status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: '[]'
    }));
    const response = await page.goto(process.env.PUBLIC_URL, { waitUntil: 'domcontentloaded' });
    if (!response || !response.ok()) throw new Error('Public homepage did not return HTTP 200');
    await page.waitForFunction(() => document.documentElement.dataset.siteContentLoaded === 'true', { timeout: 15000 });
    const state = await page.evaluate(() => ({
      headline: document.querySelector('h1')?.textContent || '',
      injected: !!document.querySelector('h1 img, #reviews b'),
      intro: document.querySelector('[data-c="intro"]')?.textContent || '',
      reviews: document.getElementById('reviews')?.textContent || '',
      footer: document.querySelector('footer')?.textContent || '',
      tel: document.querySelector('a[href^="tel:"]')?.getAttribute('href') || '',
      sms: document.getElementById('t1')?.getAttribute('href') || '',
      formHidden: document.getElementById('request')?.hidden,
      facebook: document.querySelector('[data-link="facebook"]')?.href || '',
      nextdoor: document.querySelector('[data-link="nextdoor"]')?.href || ''
    }));
    if (state.injected) throw new Error('Untrusted website content was interpreted as HTML');
    if (state.headline !== fixture.page.headline || state.intro !== fixture.page.intro) throw new Error('Published words did not update as text');
    if (!state.reviews.includes('Good <b>work</b>') || !state.footer.includes('TEST-1')) throw new Error('Reviews or license did not show');
    if (state.tel !== 'tel:+13349990000' || !state.sms.startsWith('sms:+13349990000?')) throw new Error('Phone links did not update');
    if (!state.formHidden) throw new Error('Disabled request form remains visible');
    if (state.facebook !== 'https://facebook.com/example' || !state.nextdoor.startsWith('https://')) throw new Error('Page links were not handled safely');
    if (errors.length) throw new Error('Public homepage JavaScript errors: ' + errors.join('; '));
    console.log('Public homepage content rendering, contact links, service updates, form visibility, branding, social links, and HTML-injection resistance passed.');
    await page.close();
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
