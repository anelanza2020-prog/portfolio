const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright-core');
const pages = require('../src/data/project-pages.json');

const base = (process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4321').replace(/\/$/, '');
const routes = ['/', ...pages
  .filter(({ slug }) => !['aniversarios-das-cidades', 'sicredi-e-jaragua-futsal', 'theo-e-nps'].includes(slug))
  .map(({ slug }) => `/projetos/${slug}/`)];

async function checkPage(browser, browserName, width, route) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const response = await page.goto(base + route, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200, `${route}: página indisponível`);
    await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every(link => link.sheet));
    if (route === '/') {
      assert.equal(await page.locator('.sun canvas').evaluate(el => getComputedStyle(el).animationName), 'sun-bloom');
    } else if (await page.locator('.digit-page .rays').count()) {
      assert.equal(await page.locator('.digit-page .rays').evaluate(el => getComputedStyle(el).animationName), 'rays-bloom');
    }

    // Saltos rápidos reproduzem navegação por âncoras e rolagem acelerada.
    for (let fraction of [0.25, 0.5, 0.75, 1]) {
      await page.evaluate(value => window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * value, behavior: 'instant' }), fraction);
      await page.waitForFunction(() => ![...document.querySelectorAll('.reveal-pending')].some(el => {
        const rect = el.getBoundingClientRect();
        return !el.closest('[hidden],details:not([open])') && rect.width > 0 && rect.height > 0 && rect.top < innerHeight - 20 && rect.bottom > 20;
      }), null, { timeout: 5000 }).catch(() => {});
      const stuck = await page.locator('.reveal-pending').evaluateAll(nodes => nodes.filter(el => {
        const rect = el.getBoundingClientRect();
        return !el.closest('[hidden],details:not([open])') && rect.width > 0 && rect.height > 0 && rect.top < innerHeight - 20 && rect.bottom > 20;
      }).map(el => `${el.tagName}.${el.className}`));
      assert.deepEqual(stuck, [], `${route} ${width}px: conteúdo visível preso na animação`);
    }
    const hidden = await page.locator('.reveal-pending').evaluateAll(nodes => nodes.filter(el => el.closest('[hidden],details:not([open])')).length);
    assert.equal(hidden, 0, `${route} ${width}px: elementos de painéis fechados não devem ficar ocultos pela animação`);
    assert.deepEqual(errors, [], `${route} ${width}px: erros de JavaScript`);
    console.log(`${browserName} ${width}px ${route}: OK`);
  } finally {
    await page.close();
  }
}

async function checkFallback(browser, browserName, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'no-preference' });
  // Simula um observador que perde a notificação de entrada durante um salto.
  await page.addInitScript(() => {
    window.IntersectionObserver = class {
      observe() {} unobserve() {} disconnect() {} takeRecords() { return []; }
    };
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (...args) => args[0] === 'animation-timeline: view()' ? false : supports(...args);
  });
  try {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.reveal-pending');
    const target = page.locator('.section h2.reveal-pending').first();
    assert.equal(await target.count(), 1, 'Não encontrou título para testar a recuperação da animação');
    const targetElement = await target.elementHandle();
    await targetElement.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(el => !el.classList.contains('reveal-pending'), targetElement);

    await page.goto(`${base}/projetos/projecta/`, { waitUntil: 'domcontentloaded' });
    const chapter = page.locator('.story .spread-top.reveal-pending, .story .stage>header.reveal-pending, .story .chapter>header.reveal-pending, .story .pj-mock.reveal-pending').first();
    await chapter.waitFor({ state: 'attached' });
    const chapterElement = await chapter.elementHandle();
    await chapterElement.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(el => !el.classList.contains('reveal-pending'), chapterElement);

    await page.goto(`${base}/projetos/poupanca-sicredi-2024/`, { waitUntil: 'domcontentloaded' });
    const carousel = page.locator('.scene .carousel');
    await carousel.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(() => document.querySelector('.scene')?.classList.contains('ready'));
    assert.equal(await page.locator('.scene-slide:not([hidden]) .burst').evaluate(el => getComputedStyle(el).animationName), 'burst-bloom');
    await page.locator('.scene-steps button').nth(1).click();
    assert(await page.locator('#scene1').isVisible(), 'A segunda cena não foi exibida');
    assert.equal(await page.locator('#scene1 .burst').evaluate(el => getComputedStyle(el).animationName), 'burst-bloom');
    console.log(`${browserName} ${width}px recuperação de rolagem e cenas: OK`);
  } finally {
    await page.close();
  }
}

async function checkReducedMotion(browser, browserName) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    await page.goto(`${base}/projetos/poupanca-sicredi-2024/`, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('.digit-page .rays').evaluate(el => getComputedStyle(el).animationName), 'none');
    await page.locator('.scene .carousel').scrollIntoViewIfNeeded();
    assert.equal(await page.locator('.scene-slide:not([hidden]) .burst').evaluate(el => getComputedStyle(el).animationName), 'none');
    assert.equal(await page.locator('.reveal-pending').count(), 0);
    await page.goto(`${base}/projetos/fala-sicredi-podcast/`, { waitUntil: 'domcontentloaded' });
    await page.locator('.fa-cuts').scrollIntoViewIfNeeded();
    assert.equal(await page.locator('.fa-cut .fa-illustration').first().evaluate(el => getComputedStyle(el).animationName), 'none');
    assert.equal(await page.locator('.fa-lower .zoom').evaluate(el => getComputedStyle(el).animationName), 'none');
    console.log(`${browserName} preferência por movimento reduzido: OK`);
  } finally {
    await page.close();
  }
}

async function checkPodcastMotion(browser, browserName, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'no-preference' });
  try {
    await page.goto(`${base}/projetos/fala-sicredi-podcast/`, { waitUntil: 'domcontentloaded' });
    const cards = page.locator('.fa-cut');
    for (let index = 0; index < 3; index++) {
      const card = await cards.nth(index).elementHandle();
      await card.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(el => el.classList.contains('fa-run'), card, { timeout: 6000 });
      assert.equal(await cards.nth(index).locator('.fa-illustration').evaluate(el => getComputedStyle(el).animationName), 'fa-illustration-in');
    }
    await page.locator('.fa-lower .shots').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(() => document.querySelector('.fa-lower .shots')?.classList.contains('fa-run'), null, { timeout: 6000 });
    assert.equal(await page.locator('.fa-lower .zoom').evaluate(el => getComputedStyle(el).animationName), 'fa-guest-in');
    console.log(`${browserName} ${width}px artes do podcast: OK`);
  } finally {
    await page.close();
  }
}

async function checkResize(browser, browserName) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(350);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `Rolagem lateral após redimensionar para ${width}px`);
    }
    assert.deepEqual(errors, [], `${browserName}: erros ao redimensionar a página inicial`);
    console.log(`${browserName} redimensionamento da página inicial: OK`);
  } finally {
    await page.close();
  }
}

(async () => {
  const engines = [];
  if (process.env.PORTFOLIO_TEST_WEBKIT !== 'only') engines.push({ name: 'Chrome', type: chromium, options: { channel: 'chrome', args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });
  if (['1', 'only'].includes(process.env.PORTFOLIO_TEST_WEBKIT)) engines.push({ name: 'WebKit', type: webkit, options: {} });
  for (const engine of engines) {
    const browser = await engine.type.launch({ headless: true, ...engine.options });
    try {
      for (const width of [390, 1440]) {
        for (const route of routes) await checkPage(browser, engine.name, width, route);
        await checkFallback(browser, engine.name, width);
        await checkPodcastMotion(browser, engine.name, width);
      }
      await checkReducedMotion(browser, engine.name);
      await checkResize(browser, engine.name);
    } finally {
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
