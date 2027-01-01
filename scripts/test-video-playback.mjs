import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.env.PORTFOLIO_TEST_URL || 'https://portfolio.ane-lanza2020.workers.dev';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
const requests = [];
page.on('response', response => {
  if (response.url().includes('/media/videos/') && new URL(response.url()).pathname.endsWith('.mp4')) {
    requests.push(`${response.status()} ${new URL(response.url()).pathname}`);
  }
});

async function playing(video, name) {
  try {
    await page.waitForFunction(element => !element.paused && element.currentTime > 0.2, await video.elementHandle(), { timeout: 25000 });
  } catch (error) {
    console.log(name, await video.evaluate(element => ({
      paused: element.paused,
      currentTime: element.currentTime,
      readyState: element.readyState,
      networkState: element.networkState,
      currentSrc: element.currentSrc,
      error: element.error && { code: element.error.code, message: element.error.message },
    })));
    console.log('Respostas dos vídeos:', requests);
    throw error;
  }
  assert.equal(await video.evaluate(element => element.error), null, `${name}: erro no player`);
  console.log(`${name}: reprodução iniciada`);
}

async function startVideo(video, name, keyboard = false) {
  const start = video.locator('xpath=..').locator('.video-start');
  await start.scrollIntoViewIfNeeded();
  assert(await start.isVisible(), `${name}: botão de reprodução não visível`);
  if (keyboard) {
    await start.focus();
    await start.press('Enter');
  } else {
    await start.click();
  }
  await playing(video, name);
  assert(!(await start.isVisible()), `${name}: o botão continuou visível durante a reprodução`);
  await video.evaluate(element => element.pause());
  assert(await start.isVisible(), `${name}: o botão não reapareceu após pausar`);
}

try {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  const results = page.locator('#videos-com-resultados');
  const more = page.locator('#mais-producoes');
  const resultsVideo = results.locator('.monitor video');
  const moreVideo = more.locator('.monitor video');
  await startVideo(resultsVideo, 'vídeo com resultados');
  assert((await results.locator('.monitor figcaption').innerText()).includes('18,5 mil'), 'Os resultados do vídeo não apareceram');

  await results.locator('[data-file$="/seguro-protecao.mp4"]').click();
  await playing(resultsVideo, 'vídeo escolhido nos resultados');
  assert((await results.locator('.monitor figcaption').innerText()).includes('81,2 mil'), 'Os resultados não acompanharam o vídeo');

  await results.locator('[data-file$="/poupanca-43-ganhadores.mp4"]').click();
  await playing(resultsVideo, 'histórias dos 43 ganhadores');
  const campaignResults = await results.locator('.monitor figcaption').innerText();
  assert(campaignResults.includes('10,4 mil') && campaignResults.includes('7,1 mil'), 'Os resultados da campanha não apareceram');

  await startVideo(moreVideo, 'mais produções', true);
  assert(await resultsVideo.evaluate(element => element.paused), 'O outro vídeo continuou reproduzindo');

  const eventsFilter = more.locator('[data-filter="2"]');
  await eventsFilter.click();
  assert.equal(await eventsFilter.getAttribute('aria-pressed'), 'true', 'O filtro não foi selecionado');
  const opening = more.locator('[data-file$="/inauguracao-vila-nova.mp4"]');
  await opening.click();
  await playing(moreVideo, 'vídeo escolhido na lista');
  const next = more.locator('[data-file$="/movimento-batalhao-getulio-vargas.mp4"]');
  await next.focus();
  await next.press('Enter');
  await page.waitForFunction(() => document.querySelector('#mais-producoes .monitor video').currentSrc.endsWith('/movimento-batalhao-getulio-vargas.mp4'));
  await playing(moreVideo, 'próximo vídeo');
  await opening.click();
  await page.waitForFunction(() => document.querySelector('#mais-producoes .monitor video').currentSrc.endsWith('/inauguracao-vila-nova.mp4'));

  await results.locator('[data-file$="/encontro-parceiros-mapfre.mp4"]').click();
  await playing(resultsVideo, 'primeira parte da série');
  await results.locator('.clip-follow').click();
  await page.waitForFunction(() => document.querySelector('#videos-com-resultados .monitor video').currentSrc.endsWith('/seguro-vida-premiacao-50-mil.mp4'));
  await playing(resultsVideo, 'segunda parte da série');

  await page.goto(`${base}/projetos/expogestao/`, { waitUntil: 'domcontentloaded' });
  const caseVideo = page.locator('.portfolio-video').filter({ has: page.locator('source[src$="/expogestao-2025-estande.mp4"]') }).locator('video');
  await startVideo(caseVideo, 'página do projeto', true);

  await page.goto(`${base}/projetos/poupanca-sicredi-2024/`, { waitUntil: 'domcontentloaded' });
  await Promise.all([
    page.waitForURL(url => url.pathname === '/' && url.searchParams.get('video') === 'poupanca-43-ganhadores'),
    page.locator('a.watch-winners[href^="/?video=poupanca-43-ganhadores"]').click(),
  ]);
  await page.waitForFunction(() => document.querySelector('#videos-com-resultados .monitor video')?.src.endsWith('/poupanca-43-ganhadores.mp4'));
  await startVideo(page.locator('#videos-com-resultados .monitor video'), 'vídeo da campanha de Poupança');

  await page.goto(`${base}/projetos/live-emocoes/`, { waitUntil: 'domcontentloaded' });
  await startVideo(page.locator('.live-film video').first(), 'primeiro vídeo da live');
  await startVideo(page.locator('.live-film video').nth(1), 'segundo vídeo da live');

  await page.goto(`${base}/projetos/sicredi-e-jec-futsal/`, { waitUntil: 'domcontentloaded' });
  await Promise.all([
    page.waitForURL(url => url.pathname === '/' && url.searchParams.get('video') === 'jec-futsal-poupamigos'),
    page.locator('a[href^="/?video=jec-futsal-poupamigos"]').click(),
  ]);
  await page.waitForFunction(() => document.querySelector('#videos-com-resultados .monitor video')?.src.endsWith('/jec-futsal-poupamigos.mp4'));
  await startVideo(page.locator('#videos-com-resultados .monitor video'), 'vídeo do JEC');
} finally {
  await browser.close();
}
