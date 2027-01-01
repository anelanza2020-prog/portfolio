const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const pages = require('../src/data/project-pages.json');
const videos = require('../src/data/videos.json');
const media = require('../src/data/public-media.json');
const base = process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4321';
async function checkHeader(page, label) {
  await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }));
  const header = await page.evaluate(() => {
    const element = document.querySelector('.top');
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const texture = getComputedStyle(document.body, '::before');
    return { top:rect.top, left:rect.left, right:rect.right, height:rect.height,
      width:document.documentElement.clientWidth, background:style.backgroundColor,
      rootBackground:getComputedStyle(document.documentElement).backgroundColor,
      headerLayer:Number(style.zIndex), textureLayer:Number(texture.zIndex), textureTop:parseFloat(texture.top) };
  });
  assert(Math.abs(header.top) < 1 && Math.abs(header.left) < 1 && Math.abs(header.right - header.width) < 1, `${label}: o cabeçalho não cobre o topo da tela`);
  assert.equal(header.background, 'rgb(248, 248, 241)', `${label}: o fundo do cabeçalho deve ser opaco`);
  assert.equal(header.rootBackground, header.background, `${label}: a cor de fundo deve alcançar as bordas da tela`);
  assert(header.headerLayer > header.textureLayer && header.textureTop >= header.height - 1, `${label}: a textura não deve cobrir o cabeçalho`);
}
async function waitForStyles(page) {
  await page.waitForFunction(() =>
    [...document.querySelectorAll('link[rel="stylesheet"]')].every(link => link.sheet) &&
    getComputedStyle(document.documentElement).getPropertyValue('--wrap').trim()
  );
}
async function homeGrid(page) {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await waitForStyles(page);
  return page.locator('.hero.wrap').evaluate(element => {
    const { left, right } = element.getBoundingClientRect();
    return { left, right };
  });
}
async function checkProjectGrid(page, expected, label) {
  await waitForStyles(page);
  const isRoute5 = await page.evaluate(() => document.body.classList.contains('route-5'));
  if (isRoute5) {
    const boxes = await page.evaluate(() => ['.mast', '.story', '.next.wrap'].map(selector => {
      const element = document.querySelector(selector);
      if (!element) return { selector, missing: true };
      const { left, right } = element.getBoundingClientRect();
      return { selector, left, right };
    }));
    const nextBox = boxes.find(b => b.selector === '.next.wrap');
    assert(nextBox && !nextBox.missing, `${label}: não encontrou .next.wrap`);
    assert(Math.abs(nextBox.left - expected.left) < 1 && Math.abs(nextBox.right - expected.right) < 1,
      `${label}: .next.wrap desalinhado em relação à página inicial: ${JSON.stringify({ expected, nextBox })}`);
    return;
  }
  const containers = await page.evaluate(() => {
    const selectors = ['.case-lead .intro.wrap', '.story.wrap', '.next.wrap'];
    return selectors.map(selector => {
      const element = document.querySelector(selector);
      if (!element) return { selector, missing: true };
      const { left, right } = element.getBoundingClientRect();
      return { selector, left, right };
    });
  });
  for (const container of containers) {
    if (container.missing && container.selector === '.story.wrap') continue;
    assert(!container.missing, `${label}: não encontrou ${container.selector}`);
    assert(Math.abs(container.left - expected.left) < 1 && Math.abs(container.right - expected.right) < 1,
      `${label}: ${container.selector} desalinhado em relação à página inicial: ${JSON.stringify({ expected, container })}`);
  }
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const failures = [];
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    page.on('pageerror', error => failures.push(`${width}: ${error.message}`));
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const result = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, links: document.querySelectorAll('#projetos a').length, clips: document.querySelectorAll('.playlist button').length, background: getComputedStyle(document.querySelector('.sun')).backgroundImage }));
    assert(result.scroll <= result.width, `Página inicial com rolagem lateral em ${width}px: ${JSON.stringify(result)}`);
    assert.equal(result.links, 11, 'A seleção deve incluir a marca pessoal e o projeto de condomínios');
    assert.equal(await page.locator('#projetos-visuais .art-series').count(), 5, 'A galeria deve mostrar as cinco séries visuais');
    assert.equal(result.clips, videos.length);
    assert(result.background.includes('girassol-estatico'));
    assert.equal(await page.locator('.band .loop').evaluate(el => getComputedStyle(el).animationName), 'none', 'A faixa deve respeitar a preferência por movimento reduzido');
    if (await page.locator('#menu').isVisible()) {
      await page.locator('#menu').click();
      assert.equal(await page.locator('#menu').getAttribute('aria-expanded'), 'true');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#menu').getAttribute('aria-expanded'), 'false');
    }
    await checkHeader(page, `Página inicial ${width}px`);
    if (width > 760) {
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
  for (const [width, height] of [[1024,600], [1280,600], [1280,720], [1366,625], [1366,768], [1440,760], [1536,864], [1600,900], [1920,900]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    page.on('pageerror', error => failures.push(`${width}x${height}: ${error.message}`));
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    const result = await page.evaluate(() => {
      const rect = selector => {
        const { top, bottom, left, right } = document.querySelector(selector).getBoundingClientRect();
        return { top, bottom, left, right };
      };
      return {
        width: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
        name: rect('.name'), byline: rect('.byline'), button: rect('.introduction .pill'),
        flower: rect('.sun'), hero: rect('.hero'), band: rect('.band'),
      };
    });
    assert(result.scroll <= result.width, `Entrada com rolagem lateral em ${width}x${height}`);
    assert(result.name.bottom <= result.byline.top + 1, `Título e apresentação sobrepostos em ${width}x${height}`);
    assert(result.byline.bottom <= result.button.top + 1, `Apresentação e botão sobrepostos em ${width}x${height}`);
    assert(result.button.bottom <= result.band.top + 1, `Botão fora da entrada em ${width}x${height}`);
    assert(result.band.bottom <= height + 1, `Entrada não cabe na tela em ${width}x${height}`);
    assert(result.flower.left >= result.name.right - 1 && result.flower.bottom <= result.hero.bottom + 1, `Girassol fora da coluna em ${width}x${height}`);
    console.log(`Entrada em ${width}x${height}: OK`);
    await page.close();
  }
  const resized = await browser.newPage({ viewport: { width:1366, height:625 }, reducedMotion:'reduce' });
  await resized.goto(base, { waitUntil:'domcontentloaded' });
  await resized.evaluate(() => document.fonts.ready);
  const fontSize = () => resized.locator('.name').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  const originalSize = await fontSize();
  await resized.setViewportSize({ width:1440, height:900 });
  await resized.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert(await fontSize() > originalSize, 'O título não se adaptou à janela maior');
  await resized.setViewportSize({ width:1366, height:625 });
  await resized.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert(Math.abs(await fontSize() - originalSize) < 1, 'O título não voltou ao tamanho da janela menor');
  console.log('Redimensionamento da janela: OK');
  await resized.close();
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    page.on('pageerror', error => failures.push(`${width}: ${error.message}`));
    const grid = await homeGrid(page);
    for (const project of pages.filter(project => !['sicredi-e-jaragua-futsal', 'aniversarios-das-cidades', 'theo-e-nps'].includes(project.slug))) {
      const response = await page.goto(`${base}/projetos/${project.slug}/`, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, project.slug);
      await page.evaluate(() => document.fonts.ready);
      const result = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, title: document.querySelector('h1')?.textContent, broken: [...document.querySelectorAll('a[href]')].filter(a => new URL(a.href).origin === location.origin && new URL(a.href).pathname.endsWith('.html')).map(a => a.getAttribute('href')) }));
      assert(result.scroll <= result.width, `${project.slug} com rolagem lateral em ${width}px: ${JSON.stringify(result)}`);
      assert(result.title, `${project.slug} sem título`);
      assert.deepEqual(result.broken, [], `${project.slug}: links antigos`);
      await checkProjectGrid(page, grid, `${project.slug} ${width}px`);
      if (project === pages[0]) await checkHeader(page, `Ficha de projeto ${width}px`);
    }
    await page.goto(`${base}/projetos/theo-e-nps/`, { waitUntil: 'domcontentloaded' });
    await page.waitForURL(url => url.pathname === '/' && url.hash === '#theo-e-nps');
    await page.goto(`${base}/projetos/aniversarios-das-cidades/`, { waitUntil: 'domcontentloaded' });
    await page.waitForURL(url => url.pathname === '/' && url.hash === '#aniversarios-das-cidades');
    await page.goto(`${base}/projetos/projecta/`, { waitUntil: 'domcontentloaded' });
    const zoom = page.locator('.zoom').first();
    await zoom.click();
    assert.equal(await page.locator('#viewer').evaluate(el => el.open), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#viewer').evaluate(el => el.open), false);
    console.log(`${pages.length} projetos ${width}px e ampliação de imagem: OK`);
    await page.close();
  }
  for (const width of [320, 768, 850, 851, 1024, 1366, 1920, 2560]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const grid = await homeGrid(page);
    for (const slug of ['expogestao', 'projecta', 'sicredi-e-jec-futsal', 'live-emocoes']) {
      await page.goto(`${base}/projetos/${slug}/`, { waitUntil: 'domcontentloaded' });
      await checkProjectGrid(page, grid, `${slug} ${width}px`);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${slug} com rolagem lateral em ${width}px`);
    }
    console.log(`Margens dos projetos ${width}px: OK`);
    await page.close();
  }
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport:{ width, height:900 }, reducedMotion:'reduce' });
    page.on('pageerror', error => failures.push(`projetos interativos ${width}px: ${error.message}`));
    await page.goto(`${base}/projetos/poupanca-sicredi-2024/`, { waitUntil:'domcontentloaded' });
    await page.waitForSelector('#mapa-campanha.map-ready');
    if (width < 700) {
      await page.locator('#mapa-campanha select').selectOption('9');
      assert((await page.locator('.town-value').innerText()).includes('Joinville'));
      await page.locator('[data-move="1"]').click();
      assert((await page.locator('.town-value').innerText()).includes('Massaranduba'));
    } else {
      const towns = page.locator('.town-list button');
      await towns.nth(9).click();
      assert.equal(await towns.nth(9).getAttribute('aria-pressed'), 'true');
      assert((await page.locator('.town-value').innerText()).includes('Joinville'));
      await page.keyboard.press('Escape');
      assert.equal(await towns.nth(9).getAttribute('aria-pressed'), 'false');
    }
    assert.equal(await page.locator('.watch-winners[href*="poupanca-43-ganhadores"]').count(), 1);
    await page.locator('#moment-2').click();
    assert.equal(await page.locator('#scene2').isVisible(), true);

    await page.goto(`${base}/projetos/sicredi-night-run/`, { waitUntil:'domcontentloaded' });
    await page.locator('.run-track').waitFor({ state:'visible' });
    const runTabs = page.locator('.run-stops [role=tab]');
    await runTabs.nth(1).click();
    assert(await page.locator('#run-design').isVisible());
    await page.keyboard.press('ArrowRight');
    assert.equal(await runTabs.nth(2).getAttribute('aria-selected'), 'true');
    assert(await page.locator('#run-parcerias').isVisible());

    await page.goto(`${base}/projetos/projecta/`, { waitUntil:'domcontentloaded' });
    await page.locator('.pj-library .pj-tabs').waitFor({ state:'visible' });
    await page.locator('[data-part="letra"] summary').click();
    assert.equal(await page.locator('.pj-demo').getAttribute('data-step'), 'letra');
    await page.locator('.pj-demo [data-zone="capacete"]').focus();
    await page.keyboard.press('Enter');
    assert(await page.locator('#pj-note-capacete').isVisible());
    assert.equal(await page.locator('.pj-demo').getAttribute('data-step'), 'capacete');
    await page.keyboard.press('Escape');
    assert(await page.locator('#pj-note-capacete').isHidden());
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value:{ writeText:async value => { window.__copiedColor = value; } }, configurable:true }));
    await page.locator('[data-hex="#0F2A44"]').click();
    assert.equal(await page.evaluate(() => window.__copiedColor), '#0F2A44');
    const projectTabs = page.locator('.pj-library .pj-tabs [role=tab]');
    await projectTabs.first().focus();
    await page.keyboard.press('End');
    assert.equal(await projectTabs.last().getAttribute('aria-selected'), 'true');
    assert(await page.locator('#marketplace').isVisible());
    await page.locator('#marketplace .zoom').first().click();
    assert.equal(await page.locator('#viewer').evaluate(element => element.open), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#viewer').evaluate(element => element.open), false);
    console.log(`Mapa, percurso e manual interativos ${width}px: OK`);
    await page.close();
  }
  const touch = await browser.newPage({ viewport:{ width:390, height:844 }, hasTouch:true, isMobile:true, reducedMotion:'reduce' });
  await touch.goto(base, { waitUntil:'domcontentloaded' });
  await touch.locator('#projetos-visuais .art-series').nth(1).click();
  await touch.locator('#projetos-visuais .art-stage').evaluate(el => {
    const point = x => new Touch({ identifier:1, target:el, clientX:x, clientY:200 });
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles:true, touches:[point(300)] }));
    el.dispatchEvent(new TouchEvent('touchend', { bubbles:true, changedTouches:[point(180)] }));
  });
  assert.equal(await touch.locator('#projetos-visuais figure:not(dialog figure) .art-position').innerText(), '02 / 04');
  console.log('Carrossel por toque: OK');
  await touch.close();
  const delayed = await browser.newPage({ viewport:{ width:1440, height:900 }, reducedMotion:'reduce' });
  await delayed.route('**/media/projects/expogestao/**', async route => {
    await new Promise(resolve => setTimeout(resolve, 700));
    await route.continue();
  });
  await delayed.goto(`${base}/projetos/expogestao/`, { waitUntil:'domcontentloaded' });
  await delayed.evaluate(() => document.fonts.ready);
  await delayed.waitForFunction(() => document.querySelector('.shots.expo-duo .zoom'));
  await delayed.evaluate(() => document.querySelectorAll('.story img').forEach(img => { img.loading = 'eager'; }));
  const imageGridHeights = () => delayed.locator('.shots.expo-duo').evaluateAll(grids => grids.map(grid => Math.round(grid.getBoundingClientRect().height)));
  const reserved = await imageGridHeights();
  await delayed.evaluate(async () => Promise.all([...document.querySelectorAll('.story img')].map(img => img.decode())));
  assert.deepEqual(await imageGridHeights(), reserved, 'O espaço das imagens mudou durante o carregamento');
  assert(reserved.every(height => height > 0), 'O espaço das imagens não foi reservado');
  console.log('Espaço das imagens durante o carregamento: OK');
  await delayed.close();
  for (const viewport of [{ width:1440, height:900 }, { width:1366, height:625 }]) {
    const motion = await browser.newPage({ viewport, reducedMotion: 'no-preference' });
    motion.on('pageerror', error => failures.push(`animação: ${error.message}`));
    await motion.goto(base, { waitUntil: 'domcontentloaded' });
    await motion.waitForFunction(() => document.querySelector('.sun.is-ready:not(:disabled)'), null, { timeout: 25000 });
    assert(await motion.locator('.sun canvas').evaluate(canvas => canvas.width > 300 && canvas.height > 150));
    await motion.locator('.sun').click();
    assert.equal(await motion.locator('.band .loop').evaluate(el => getComputedStyle(el).animationName), 'ribbon-flow');
    await motion.locator('#sobre').scrollIntoViewIfNeeded();
    await motion.waitForFunction(() => document.querySelector('.band').classList.contains('is-away'));
    assert.equal(await motion.locator('.band .loop').evaluate(el => getComputedStyle(el).animationPlayState), 'paused', 'A faixa deve pausar quando está fora da tela');
    await motion.close();
  }
  console.log('Animações e preferência por movimento reduzido: OK');
  for (const viewport of [{ width:390, height:844 }, { width:1366, height:625 }]) {
    const noJS = await browser.newPage({ viewport, javaScriptEnabled: false });
    await noJS.goto(base, { waitUntil: 'domcontentloaded' });
    const videos = noJS.locator('.monitor video');
    assert.equal(await videos.count(), 2);
    for (const video of await videos.all()) assert.equal(await video.getAttribute('controls'), '');
    assert((await noJS.locator('.sun').evaluate(el => getComputedStyle(el).backgroundImage)).includes('girassol-estatico'));
    assert(await noJS.locator('.resume-tabs').isHidden());
    assert(await noJS.locator('#formacao summary').isVisible());
    await noJS.goto(`${base}/projetos/projecta/`, { waitUntil:'domcontentloaded' });
    await waitForStyles(noJS);
    assert.equal(await noJS.locator('.pj-tabs:visible').count(), 0);
    assert.equal(await noJS.locator('.pj-set:visible').count(), 4);
    await noJS.goto(`${base}/projetos/sicredi-night-run/`, { waitUntil:'domcontentloaded' });
    await waitForStyles(noJS);
    assert(await noJS.locator('.run-track').isHidden());
    assert.equal(await noJS.locator('.run-leg:visible').count(), 4);
    await noJS.goto(`${base}/projetos/poupanca-sicredi-2024/`, { waitUntil:'domcontentloaded' });
    await waitForStyles(noJS);
    assert(await noJS.locator('.town-list').isVisible());
    assert.equal(await noJS.locator('.town-list button').count(), 16);
    await noJS.close();
  }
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
