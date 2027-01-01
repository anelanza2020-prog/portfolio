const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const pages = require('../src/data/project-pages.json');

const base = (process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:4321').replace(/\/$/, '');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  const errors = [];
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      page.on('pageerror', error => errors.push(`${width}px: ${error.message}`));
      if (process.env.PORTFOLIO_TEST_FIXTURES === '1') {
        await page.route('**/media/projects/fala-sicredi-podcast/vinheta.m4a', route => route.fulfill({
          path: 'tests/fixtures/video-test.mp4',
          contentType: 'audio/mp4',
        }));
      }

      await page.goto(base, { waitUntil: 'domcontentloaded' });
      const gallery = page.locator('#projetos-visuais');
      const groups = gallery.locator('.art-series');
      await groups.nth(1).click();
      assert.equal(await groups.nth(1).getAttribute('aria-pressed'), 'true');
      assert.match(await gallery.locator('.art-stage img').getAttribute('src'), /theo-01\.webp$/);
      await gallery.locator('figure:not(dialog figure) [data-step="1"]').click();
      assert.equal(await gallery.locator('figure:not(dialog figure) .art-position').innerText(), '02 / 04');
      await gallery.locator('.art-stage').click();
      assert.equal(await gallery.locator('.art-modal').evaluate(dialog => dialog.open), true);
      await page.keyboard.press('Escape');
      assert.equal(await gallery.locator('.art-modal').evaluate(dialog => dialog.open), false);
      await groups.last().click();
      assert.equal(await groups.last().getAttribute('aria-pressed'), 'true');
      assert(await gallery.locator('figure:not(dialog figure) .art-pager').isHidden());
      await groups.nth(3).click();
      assert.equal(await gallery.locator('figure:not(dialog figure) .art-position').innerText(), '01 / 06');
      assert(!await page.locator('button[data-file*="premiacao-associada-surpresa"]').count());
      const videoGroup = page.locator('#videos-com-resultados');
      if (width < 761) {
        await videoGroup.locator('.choose-clip').click();
        const pageButtons = videoGroup.locator('.clip-pages button');
        assert(await pageButtons.count() > 1);
        assert.equal(await videoGroup.locator('.playlist li:visible').count(), 4);
        await pageButtons.nth(1).click();
        assert.equal(await pageButtons.nth(1).getAttribute('aria-current'), 'page');
        assert.equal(await videoGroup.locator('.playlist li:visible').count(), 4);
      } else {
        assert.equal(await videoGroup.locator('.clip-pages').count(), 0);
        assert.equal(await videoGroup.locator('.playlist').evaluate(el => getComputedStyle(el).overflowX), 'auto');
        const rail = videoGroup.locator('.playlist');
        const selected = await videoGroup.locator('button[data-file][aria-pressed="true"]').getAttribute('data-file');
        await videoGroup.locator('.rail-step').last().click();
        await page.waitForFunction(el => el.scrollLeft > 0, await rail.elementHandle());
        assert.equal(await videoGroup.locator('button[data-file][aria-pressed="true"]').getAttribute('data-file'), selected);
        assert.equal(await page.locator('#mais-producoes .playlist').evaluate(el => getComputedStyle(el).overflowY), 'auto');
      }
      assert.equal(await page.locator('#audiovisual .playlist [data-file]').count(), 22);
      assert.equal(await page.locator('#marca-ane').getAttribute('href'), '/projetos/ane-beatriz/');

      await page.goto(`${base}/projetos/sicredi-e-jaragua-futsal/`, { waitUntil: 'domcontentloaded' });
      await page.waitForURL(url => url.pathname === '/' && url.hash === '#jaragua-futsal');
      assert.equal(await page.locator('#jaragua-futsal').getAttribute('aria-pressed'), 'true');

      await page.goto(`${base}/projetos/live-emocoes/`, { waitUntil: 'domcontentloaded' });
      const channelTabs = page.locator('.live-tabs [role="tab"]');
      await channelTabs.nth(1).click();
      assert(await page.locator('#artes-1').isVisible());
      const emails = page.locator('.lm-inbox');
      await emails.locator('.lm-controls button').last().click();
      assert.match(await emails.locator('.lm-controls span').innerText(), /2 de 3/);
      await channelTabs.first().click();
      await page.locator('#artes-0 .zoom').first().click();
      const viewer = page.locator('#viewer');
      assert.equal(await viewer.evaluate(dialog => dialog.open), true);
      assert(await viewer.locator('.gallery-pager').isVisible());
      await page.keyboard.press('ArrowRight');
      assert.match(await viewer.locator('.gallery-pager span').innerText(), /2 \/ 4/);
      await page.keyboard.press('Escape');
      assert.equal(await viewer.evaluate(dialog => dialog.open), false);
      assert.equal(await page.locator('.live-film video').count(), 2);

      await page.goto(`${base}/projetos/condominios/`, { waitUntil: 'domcontentloaded' });
      assert.equal(await page.locator('.cm-grid img').count(), 8);
      await page.locator('#cm-name').fill('Ana Teste');
      await page.locator('#cm-phone').fill('47999999999');
      assert.equal(await page.locator('.cm-final-page [data-cm-name]').innerText(), 'Ana Teste');
      assert.equal(await page.locator('.cm-final-page [data-cm-phone]').innerText(), '(47) 99999-9999');
      await page.locator('.cm-link').click();
      assert.equal(await page.locator('#cm-count').innerText(), '07 / 08');
      await page.locator('#cm-open').click();
      assert.equal(await page.locator('#viewer').evaluate(dialog => dialog.open), true);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#viewer').open);
      await page.locator('.languages button[data-locale="en"]').click();
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en-US');
      assert.match(await page.locator('.project-story .lead').innerText(), /brochure/i);
      await page.locator('.languages button[data-locale="pt-BR"]').click();

      await page.goto(`${base}/projetos/relatorio-anual/`, { waitUntil: 'domcontentloaded' });
      const reportTabs = page.locator('.report-tabs [role="tab"]');
      assert.equal(await reportTabs.count(), 3);
      await reportTabs.first().focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await reportTabs.nth(1).getAttribute('aria-selected'), 'true');
      assert(await page.locator('#secao-06').isVisible());

      await page.goto(`${base}/projetos/fala-sicredi-podcast/`, { waitUntil: 'domcontentloaded' });
      const sectionMenu = page.locator('.case-jump');
      await sectionMenu.locator('summary').click();
      assert.equal(await sectionMenu.evaluate(details => details.open), true);
      await sectionMenu.locator('a[href="#formato"]').click();
      assert.equal(new URL(page.url()).hash, '#formato');
      assert.equal(await sectionMenu.evaluate(details => details.open), false);
      const intro = page.locator('.fa-player .fa-play');
      await intro.click();
      await page.waitForFunction(() => {
        const audio = document.querySelector('#fa-vinheta');
        return audio && !audio.paused && audio.currentTime > 0;
      }, null, { timeout: 15000 });
      await intro.click();
      assert.equal(await page.locator('#fa-vinheta').evaluate(audio => audio.paused), true);
      await page.locator('.fa-cuts .zoom').first().click();
      assert(await page.locator('#viewer .gallery-copy.gallery-card-1').isVisible());
      await page.keyboard.press('ArrowRight');
      assert(await page.locator('#viewer .gallery-copy.gallery-card-2').isVisible());
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => {
        const viewer = document.querySelector('#viewer');
        return viewer && !viewer.open && document.activeElement === document.querySelector('.fa-cuts .zoom');
      });
      const podcastTabs = page.locator('.fa-tabs [role="tab"]');
      await podcastTabs.first().click();
      await podcastTabs.first().focus();
      await page.keyboard.press('End');
      assert.equal(await podcastTabs.last().getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('.fa-programs dt').count(), 4);
      await page.locator('.languages button[data-locale="en"]').click();
      assert.match(await page.locator('#fa-programs-title').innerText(), /Podcast segments/);
      await page.locator('.languages button[data-locale="pt-BR"]').click();
      if (width < 761) {
        const positions = await page.locator('.fa-cuts .fa-cut').evaluateAll(cards => cards.map(card => card.getBoundingClientRect().top));
        assert(positions[0] < positions[1] && positions[1] < positions[2], 'As três artes devem aparecer em coluna no celular');
      }

      await page.goto(`${base}/projetos/materiais-impressos/`, { waitUntil: 'domcontentloaded' });
      const questions = page.locator('.pj-question');
      await questions.first().focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await questions.nth(1).getAttribute('aria-pressed'), 'true');
      assert(await page.locator('#pj-answer-1').isVisible());
      await page.locator('.pj-zone').last().click();
      assert.equal(await questions.last().getAttribute('aria-pressed'), 'true');
      assert(await page.locator('#pj-answer-2').isVisible());
      await page.locator('.languages button[data-locale="en"]').click();
      assert.match(await page.locator('#pj-answer-2 p').innerText(), /toll tag/i);
      await page.locator('.languages button[data-locale="pt-BR"]').click();

      await page.goto(`${base}/projetos/projecta/`, { waitUntil: 'domcontentloaded' });
      await page.locator('#tab-tipografia').click();
      assert(await page.locator('#tipografia').isVisible());
      assert(await page.locator('#cores').isHidden());
      await page.locator('#tab-versoes').click();
      assert(await page.locator('#versoes').isVisible());
      await page.locator('[data-preview-launch]').click();
      assert.equal(await page.locator('#viewer').evaluate(dialog => dialog.open), true);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#viewer').open);
      await page.locator('[data-pj-target="equipe"]').click();
      assert(await page.locator('#equipe').isVisible());
      await page.locator('.languages button[data-locale="en"]').click();
      assert.match(await page.locator('#etapa-05').innerText(), /Brand details/);
      await page.locator('.languages button[data-locale="pt-BR"]').click();

      await page.goto(`${base}/projetos/ane-beatriz/`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-mark="0"]').click();
      assert(await page.locator('.ab-symbol').isVisible());
      await page.locator('[data-mark="2"]').click();
      assert(await page.locator('.ab-hand').isVisible());
      await page.waitForSelector('.ab-language-title .languages');
      await page.locator('.ab-language-title button[data-locale="en"]').click();
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en-US');
      assert.match(await page.locator('#marca-1').innerText(), /One flower/);
      assert.equal(await page.locator('.top .languages button[data-locale="en"]').getAttribute('aria-pressed'), 'true');
      await page.locator('.ab-language-title button[data-locale="pt-BR"]').click();

      for (const { slug } of pages.filter(project => !['sicredi-e-jaragua-futsal', 'aniversarios-das-cidades', 'theo-e-nps'].includes(project.slug))) {
        await page.goto(`${base}/projetos/${slug}/`, { waitUntil: 'domcontentloaded' });
        const missing = await page.locator('.case-jump-list a:not(.menu-shortcut)').evaluateAll(links => links
          .filter(link => link.hash && !document.getElementById(decodeURIComponent(link.hash.slice(1))))
          .map(link => link.hash));
        assert.deepEqual(missing, [], `${slug}: seções inexistentes`);
      }
      // Verify PT/EN toggle switches language and persists across navigation
      await page.goto(base, { waitUntil: 'domcontentloaded' });
      const enBtn = page.locator('.languages button[data-locale="en"]');
      const ptBtn = page.locator('.languages button[data-locale="pt-BR"]');
      await enBtn.click();
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en-US');
      assert.equal(await enBtn.getAttribute('aria-pressed'), 'true');
      assert.match(await page.locator('.byline').innerText(), /Marketing and Communications/);
      await page.locator('#poupanca-sicredi-2024').click();
      await page.waitForURL(url => url.pathname.includes('/projetos/poupanca-sicredi-2024'));
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en-US');
      assert.equal(new URL(page.url()).searchParams.get('lang'), 'en');
      await ptBtn.click();
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'pt-BR');
      // Verify Poupança Route 5 scene steps
      await page.locator('#moment-1').click();
      assert.equal(await page.locator('#scene1').isVisible(), true);
      // Verify Night Run 4-video grid
      await page.goto(`${base}/projetos/sicredi-night-run/`, { waitUntil: 'domcontentloaded' });
      assert.equal(await page.locator('#secao-06 video').count(), 4);
      // Verify Live Emoções participation section cleanup & YouTube link
      await page.goto(`${base}/projetos/live-emocoes/`, { waitUntil: 'domcontentloaded' });
      const liveText = await page.locator('#presenca').innerText();
      assert(!liveText.includes('Sicredi Empresas'), 'Sicredi Empresas deveria ter sido removido do gráfico');
      assert(!liveText.toLowerCase().includes('como interpretar os dados'), 'Como interpretar os dados deveria ter sido removido');
      assert.equal(await page.locator('.live-byline a[href*="QEl3JGMINtY"]').count(), 1);
      // Verify Illustrations collapsible drawer
      await page.goto(base, { waitUntil: 'domcontentloaded' });
      const drawer = page.locator('#ilustracoes details.study-drawer');
      assert.equal(await drawer.evaluate(el => el.open), false);
      await drawer.locator('summary').click();
      assert.equal(await drawer.evaluate(el => el.open), true);
      console.log(`Galeria, menus, áudio, idioma e guias em ${width}px: OK`);
      await page.close();
    }

    const noJS = await browser.newPage({ javaScriptEnabled: false });
    await noJS.goto(base, { waitUntil: 'domcontentloaded' });
    assert.equal(await noJS.locator('.art-no-script a').count(), 16, 'As artes devem ter links acessíveis sem JavaScript');
    assert.equal(await noJS.locator('.art-stage').isDisabled(), true);
    await noJS.goto(`${base}/projetos/fala-sicredi-podcast/`, { waitUntil: 'domcontentloaded' });
    assert.equal(await noJS.locator('#fa-vinheta').getAttribute('controls'), '', 'Áudio deve ter controles sem JavaScript');
    assert(await noJS.locator('#fa-vinheta').isVisible());
    await noJS.goto(`${base}/projetos/materiais-impressos/`, { waitUntil: 'domcontentloaded' });
    assert.equal(await noJS.locator('.pj-answer:visible').count(), 3);
    assert(await noJS.locator('.pj-questions').isHidden());
    await noJS.goto(`${base}/projetos/projecta/`, { waitUntil: 'domcontentloaded' });
    assert.equal(await noJS.locator('#sistema .pj-panel:visible').count(), 3);
    assert.equal(await noJS.locator('[data-preview-launch]').isDisabled(), true);
    await noJS.goto(`${base}/projetos/live-emocoes/`, { waitUntil: 'domcontentloaded' });
    assert(await noJS.locator('.live-tabs').isHidden());
    assert.equal(await noJS.locator('.live-panel:visible').count(), 3);
    assert.equal(await noJS.locator('.live-film video').count(), 2);
    for (const video of await noJS.locator('.live-film video').all()) assert.equal(await video.getAttribute('controls'), '');
    await noJS.goto(`${base}/projetos/condominios/`, { waitUntil: 'domcontentloaded' });
    assert.equal(await noJS.locator('.cm-grid img').count(), 8);
    assert(await noJS.locator('#cm-name').isDisabled());
    await noJS.goto(`${base}/projetos/relatorio-anual/`, { waitUntil: 'domcontentloaded' });
    await noJS.waitForLoadState('load');
    assert(await noJS.locator('.report-tabs').isHidden());
    assert.equal(await noJS.locator('.report-panel:visible').count(), 3);
    await noJS.close();
    assert.deepEqual(errors, [], 'Erros de JavaScript nas novas interações');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
