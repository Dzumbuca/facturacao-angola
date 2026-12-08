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

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') consoleErrors.push(`${msg.type()}: ${msg.text()}`);
  });
  page.on('pageerror', (err) => consoleErrors.push('PAGE ERROR: ' + err.message));

  const allRequests = [];
  const allResponses = [];
  page.on('request', (req) => {
    allRequests.push({ url: req.url(), method: req.method() });
  });
  page.on('response', async (res) => {
    const body = await res.text().catch(() => '(no body)');
    allResponses.push({ url: res.url(), status: res.status(), body: body.substring(0, 300) });
  });

  await page.goto('http://localhost:3002/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  await page.fill('#email', 'e2e-test@machinefacturas.test');
  await page.fill('#password', TEST_PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();

  await page.waitForTimeout(5000);

  console.log('Final URL:', page.url());
  console.log('Console errors:', consoleErrors);
  console.log('\nAll requests:');
  allRequests.forEach(r => console.log('  ', r.method, r.url));
  console.log('\nAll responses:');
  allResponses.forEach(r => console.log('  ', r.status, r.url, '|', r.body.substring(0, 100)));

  const cookies = await context.cookies();
  console.log('\nCookies:', cookies.map(c => c.name));

  const isLogin = page.url().includes('/login');
  console.log('Still on login page:', isLogin);

  if (isLogin) {
    const alert = await page.locator('[role="alert"]').textContent().catch(() => null);
    console.log('Alert:', alert);
    const loading = await page.locator('button[type="submit"]').getAttribute('disabled');
    console.log('Button disabled:', loading);
  }

  await browser.close();
})();
