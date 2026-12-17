const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const fixture = {
      heroTitle: '<img src=x onerror=alert(1)>',
      heroEmphasis: 'Owner-controlled headline',
      heroCopy: 'Public content test copy.',
      phone: '334-999-0000',
      email: 'site-test@example.com',
      serviceArea: 'Prattville and nearby towns',
      servicesHeading: 'Updated services',
      servicesIntro: 'Updated services introduction.',
      services: [{ title: 'Test Deck Service', description: 'Test description from the public content record.' }],
      quoteFormEnabled: false,
      accentColor: '#123456',
      accentDark: '#234567',
      socialLinks: { facebook: 'https://facebook.com/example', nextdoor: '', instagram: '', google: '' }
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
      headline: document.querySelector('.hero h1')?.textContent || '',
      injectedImage: !!document.querySelector('.hero h1 img'),
      heroCopy: document.querySelector('.hero-copy')?.textContent || '',
      firstService: document.querySelector('.services .service h3')?.textContent || '',
      phoneHref: document.querySelector('a[href^="tel:"]')?.getAttribute('href') || '',
      emailHref: document.querySelector('a[href^="mailto:"]')?.getAttribute('href') || '',
      quoteHidden: document.getElementById('estimate-modal')?.hidden,
      accent: getComputedStyle(document.documentElement).getPropertyValue('--green').trim(),
      social: [...document.querySelectorAll('footer .footer-links a')].some(a => a.textContent === 'Facebook' && a.href.startsWith('https://facebook.com/example'))
    }));
    if (!state.headline.includes('<img src=x onerror=alert(1)>') || !state.headline.includes('Owner-controlled headline')) throw new Error('Published headline did not update as text');
    if (state.injectedImage) throw new Error('Untrusted website content was interpreted as HTML');
    if (state.heroCopy !== fixture.heroCopy || state.firstService !== 'Test Deck Service') throw new Error('Homepage text or service content did not update');
    if (state.phoneHref !== 'tel:3349990000' || state.emailHref !== 'mailto:site-test@example.com') throw new Error('Business contact links did not update');
    if (!state.quoteHidden) throw new Error('Disabled estimate form remains visible');
    if (state.accent !== '#123456' || !state.social) throw new Error('Brand color or safe social link did not update');
    if (errors.length) throw new Error('Public homepage JavaScript errors: ' + errors.join('; '));
    console.log('Public homepage content rendering, contact links, service updates, form visibility, branding, social links, and HTML-injection resistance passed.');
    await page.close();
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
