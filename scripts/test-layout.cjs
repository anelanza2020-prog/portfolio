const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const pages = require('../src/data/project-pages.json');
const videos = require('../src/data/videos.json');
const media = require('../src/data/public-media.json');
const base = process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4321';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const failures = [];
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    page.on('pageerror', error => failures.push(`${width}: ${error.message}`));
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    const result = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, links: document.querySelectorAll('#projetos a').length, clips: document.querySelectorAll('.playlist button').length, background: getComputedStyle(document.querySelector('.sun')).backgroundImage }));
    assert(result.scroll <= result.width, `Página inicial com rolagem lateral em ${width}px: ${JSON.stringify(result)}`);
    assert.equal(result.links, pages.length);
    assert.equal(result.clips, videos.length);
    assert(result.background.includes('girassol-estatico'));
    if (await page.locator('#menu').isVisible()) {
      await page.locator('#menu').click();
      assert.equal(await page.locator('#menu').getAttribute('aria-expanded'), 'true');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#menu').getAttribute('aria-expanded'), 'false');
    }
    if (width > 850) {
      const tabs = page.locator('.resume-tabs [role="tab"]');
      await tabs.first().focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await tabs.nth(1).getAttribute('aria-selected'), 'true');
    } else {
      await page.locator('#formacao summary').click();
      assert.equal(await page.locator('#formacao').evaluate(el => el.open), true);
    }
    console.log(`Página inicial ${width}px: OK`);
    await page.close();
  }
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    page.on('pageerror', error => failures.push(`${width}: ${error.message}`));
    for (const project of pages) {
      const response = await page.goto(`${base}/projetos/${project.slug}/`, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, project.slug);
      await page.evaluate(() => document.fonts.ready);
      const result = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, title: document.querySelector('h1')?.textContent, broken: [...document.querySelectorAll('a[href]')].filter(a => new URL(a.href).origin === location.origin && new URL(a.href).pathname.endsWith('.html')).map(a => a.getAttribute('href')) }));
      assert(result.scroll <= result.width, `${project.slug} com rolagem lateral em ${width}px: ${JSON.stringify(result)}`);
      assert(result.title, `${project.slug} sem título`);
      assert.deepEqual(result.broken, [], `${project.slug}: links antigos`);
    }
    await page.goto(`${base}/projetos/projecta/`, { waitUntil: 'domcontentloaded' });
    const zoom = page.locator('.zoom').first();
    await zoom.click();
    assert.equal(await page.locator('#viewer').evaluate(el => el.open), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#viewer').evaluate(el => el.open), false);
    console.log(`${pages.length} projetos ${width}px e ampliação de imagem: OK`);
    await page.close();
  }
  const motion = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  motion.on('pageerror', error => failures.push(`animação: ${error.message}`));
  await motion.goto(base, { waitUntil: 'domcontentloaded' });
  await motion.waitForFunction(() => document.querySelector('.sun.is-ready:not(:disabled)'), null, { timeout: 25000 });
  assert(await motion.locator('.sun canvas').evaluate(canvas => canvas.width > 300 && canvas.height > 150));
  await motion.locator('.sun').click();
  console.log('Animação interativa do girassol: OK');
  await motion.close();
  const noJS = await browser.newPage({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  await noJS.goto(base, { waitUntil: 'domcontentloaded' });
  assert.equal(await noJS.locator('.monitor video').getAttribute('controls'), '');
  await noJS.close();
  assert.deepEqual(failures, [], 'Erros de JavaScript');
  let index = 0;
  const missing = [];
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (index < media.length) {
      const key = media[index++];
      const response = await fetch(`${base}/media/${key}`, { method: 'HEAD' });
      if (!response.ok) missing.push(`${response.status} ${key}`);
    }
  }));
  assert.deepEqual(missing, [], 'Mídias locais ausentes');
  console.log(`${media.length} URLs de mídia locais: OK`);
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
