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

  const responses = [];
  page.on('response', async (res) => {
    if (res.url().includes('/api/auth/callback/credentials')) {
      const body = await res.text().catch(() => '(no body)');
      responses.push({ url: res.url(), status: res.status(), body: body.substring(0, 500) });
    }
  });

  await page.goto('http://localhost:3002/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  await page.fill('#email', 'e2e-test@machinefacturas.test');
  await page.fill('#password', TEST_PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();

  await page.waitForTimeout(5000);

  console.log('Final URL:', page.url());
  console.log('Console errors:', consoleErrors);
  console.log('Auth callback responses:', JSON.stringify(responses, null, 2));

  const cookies = await context.cookies();
  console.log('Cookies:', cookies.map(c => c.name + '=' + (c.value ? '[HIDDEN]' : '')));

  // Check if we're still on login
  const isLogin = page.url().includes('/login');
  console.log('Still on login page:', isLogin);

  if (isLogin) {
    const errorMsg = await page.locator('[role="alert"]').textContent().catch(() => null);
    const bodyText = await page.locator('body').textContent().catch(() => '');
    console.log('Alert message:', errorMsg);
    console.log('Body contains error:', /erro|error|invalid|inválido|credenciais/i.test(bodyText ?? ''));
  }

  await browser.close();
})();
