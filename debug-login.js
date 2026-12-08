const { chromium } = require('playwright');

const TEST_PASSWORD = process.env.TEST_PASSWORD;

if (!TEST_PASSWORD) {
  console.error('TEST_PASSWORD environment variable is required');
  process.exit(1);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Capture console errors
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      consoleErrors.push(`${msg.type()}: ${msg.text()}`);
    }
  });

  // Capture network requests
  const requests = [];
  page.on('request', (req) => {
    if (req.url().includes('/api/auth') || req.url().includes('/login')) {
      requests.push({ type: 'REQUEST', url: req.url(), method: req.method() });
    }
  });
  page.on('response', async (res) => {
    if (res.url().includes('/api/auth') || res.url().includes('/login')) {
      const event = { type: 'RESPONSE', url: res.url(), status: res.status() };
      try { event.body = await res.json(); } catch { event.body = await res.text(); }
      requests.push(event);
    }
  });

  // Capture page errors
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  // Go to login page
  console.log('Navigating to /login...');
  await page.goto('http://localhost:3002/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  console.log('Current URL:', page.url());
  console.log('Page title:', await page.title());

  // Check if login form is visible
  const emailInput = page.locator('#email');
  const passwordInput = page.locator('#password');
  const submitBtn = page.getByRole('button', { name: 'Entrar' });

  console.log('Email input visible:', await emailInput.isVisible());
  console.log('Password input visible:', await passwordInput.isVisible());
  console.log('Submit button visible:', await submitBtn.isVisible());
  console.log('Submit button enabled:', await submitBtn.isEnabled());

  // Fill and submit
  await emailInput.fill('e2e-test@machinefacturas.test');
  await passwordInput.fill(TEST_PASSWORD);
  console.log('Filled credentials, clicking submit...');

  await submitBtn.click();
  await page.waitForTimeout(5000);

  console.log('URL after submit:', page.url());
  console.log('Console errors:', consoleErrors);
  console.log('Page errors:', pageErrors);

  // Check for error messages on the page
  const errorText = await page.locator('[role="alert"], .text-red, .destructive').allTextContents();
  console.log('Error messages on page:', errorText);

  // Check all text on page for error indicators
  const bodyText = await page.locator('body').textContent();
  console.log('Body contains "error" or "Erro":', /erro|error|invalid|inválido/i.test(bodyText ?? ''));

  // Network requests
  console.log('\nNetwork requests:');
  requests.forEach(r => console.log(JSON.stringify(r)));

  // Cookies
  const cookies = await context.cookies();
  console.log('\nCookies:', cookies.map(c => c.name));

  await browser.close();
})();
