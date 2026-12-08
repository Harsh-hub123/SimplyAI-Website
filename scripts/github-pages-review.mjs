import assert from 'node:assert/strict';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const base = '/SimplyAI-Website';
const mime = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.svg', 'image/svg+xml'], ['.png', 'image/png'],
  ['.woff2', 'font/woff2'], ['.woff', 'font/woff'],
]);

const server = createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end(); return; }
  if (pathname === base) pathname = `${base}/`;
  if (!pathname.startsWith(`${base}/`)) { res.writeHead(404).end('Outside GitHub Pages base'); return; }
  let relative = pathname.slice(base.length + 1);
  if (!relative || relative.endsWith('/')) relative += 'index.html';
  let target = path.resolve(root, relative);
  if (!target.startsWith(`${root}${path.sep}`) || !existsSync(target) || !statSync(target).isFile()) {
    res.writeHead(404).end('Not found'); return;
  }
  res.writeHead(200, { 'content-type': mime.get(path.extname(target)) ?? 'application/octet-stream' });
  createReadStream(target).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
page.on('response', response => { if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`); });
const url = `http://127.0.0.1:${port}${base}/`;
const results = { url, pages: [], widths: [], errors };
const clickDocumentLink = async locator => {
  const href = await locator.getAttribute('href');
  const destination = new URL(href, url).href;
  const responsePromise = page.waitForResponse(response => response.url() === destination && response.request().isNavigationRequest());
  const [response] = await Promise.all([responsePromise, locator.click()]);
  return response;
};

try {
  await page.goto(url, { waitUntil: 'networkidle' });
  assert.match(await page.title(), /Simply AI/);
  assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex,nofollow');
  await page.waitForFunction(() => window.hero);
  await page.waitForFunction(() => document.querySelector('[data-artwork]')?.dataset.ready === 'true');
  assert.equal(await page.evaluate(() => window.hero.state().failed), false, 'WebGL renderer should initialize');
  const logo = await page.locator('header .brand-logo img').evaluate(img => ({ loaded: img.complete && img.naturalWidth > 0, src: img.currentSrc }));
  assert(logo.loaded, 'Logo should load from the repository base path');
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      inter: document.fonts.check('16px "Inter Variable"'),
      manrope: document.fonts.check('700 32px "Manrope Variable"'),
      instrumentSerif: document.fonts.check('italic 24px "Instrument Serif"'),
    };
  });
  assert(Object.values(fonts).every(Boolean), 'All brand fonts should load');
  const favicon = await context.request.get(`${url}assets/brand/simply-ai-mark.png`);
  assert.equal(favicon.status(), 200);
  assert.equal(await page.getByRole('link', { name: 'Resources' }).first().getAttribute('href'), `${base}/resources/`);
  assert.equal(await page.getByRole('link', { name: 'About Us' }).first().getAttribute('href'), `${base}/about/`);
  results.pages.push({ path: '/', status: 200, noindex: true, logo, fonts, favicon: favicon.status(), hero: await page.evaluate(() => window.hero.state()) });

  for (const route of ['resources/', 'about/']) {
    const navTarget = route === 'resources/' ? page.getByRole('link', { name: 'Explore Resources' }) : page.getByRole('link', { name: 'About Us' }).first();
    const response = await clickDocumentLink(navTarget);
    assert(response, `Navigation to ${route} should load a document`);
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex,nofollow');
    assert.equal(await page.locator('main.placeholder').count(), 1);
    assert.equal(await page.locator('header .brand-logo img').evaluate(img => img.complete && img.naturalWidth > 0), true);
    results.pages.push({ path: route, status: response.status(), noindex: true, placeholder: true });
    if (route === 'resources/') {
      await clickDocumentLink(page.getByRole('link', { name: 'Home', exact: true }));
    }
  }

  await page.goto(url, { waitUntil: 'networkidle' });
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 600 ? 900 : 1000 });
    const layout = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, artwork: document.querySelector('[data-artwork]')?.getBoundingClientRect().width }));
    assert.equal(layout.document > width, false, `Horizontal overflow at ${width}px`);
    results.widths.push({ width, overflow: false, artworkWidth: layout.artwork });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const toggle = page.getByRole('button', { name: 'Open navigation' });
  await toggle.click();
  assert.equal(await page.locator('.site-nav').getAttribute('data-open'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.site-nav').getAttribute('data-open'), 'false');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Open navigation');
  results.navigation = 'open, Escape close, and focus restoration passed';

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => window.hero.state().reduced);
  await page.waitForTimeout(80);
  const reducedTime = await page.evaluate(() => window.hero.state().time);
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => window.hero.state().time), reducedTime);
  results.reducedMotion = 'reduction detected and hero animation suspended';

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  results.accessibility = { violations: axe.violations.map(issue => ({ id: issue.id, impact: issue.impact, count: issue.nodes.length })), incomplete: axe.incomplete.map(issue => issue.id) };
  assert.deepEqual(axe.violations.map(issue => issue.id), [], 'Definite axe violations should be absent');
  assert.deepEqual(errors, [], 'Browser console and asset/network errors should be absent');
  console.log(JSON.stringify(results, null, 2));
} finally {
  await context.close();
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
