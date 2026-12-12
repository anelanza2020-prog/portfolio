import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const base = process.env.PORTFOLIO_TEST_URL || 'https://portfolio.ane-lanza2020.workers.dev';
const artifacts = process.env.PORTFOLIO_TEST_ARTIFACTS || os.tmpdir();
fs.mkdirSync(artifacts, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
const requests = [];
page.on('response', (response) => {
  if (response.url().includes('/media/videos/') && response.url().endsWith('.mp4')) {
    requests.push(`${response.status()} ${new URL(response.url()).pathname}`);
  }
});

async function checkVideo(video, name) {
  const figure = video.locator('xpath=ancestor::figure');
  const start = figure.locator('.portfolio-video-start');
  await start.scrollIntoViewIfNeeded();
  assert(await start.isVisible(), `${name}: botão de reprodução não visível`);
  await page.screenshot({ path: path.join(artifacts, `video-${name}.png`) });
  if (name === 'projeto') {
    await start.focus();
    await start.press('Enter');
  } else {
    await start.click();
  }
  try {
    await page.waitForFunction((element) => !element.paused && element.currentTime > 0.2, await video.elementHandle(), { timeout: 25000 });
  } catch (error) {
    console.log(name, await video.evaluate((element) => ({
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
  assert(!(await start.isVisible()), `${name}: a capa não desapareceu durante a reprodução`);
  assert.equal(await video.evaluate((element) => element.error), null, `${name}: erro no player`);
  console.log(`${name}: reprodução iniciada`);
}

try {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.locator('.more-videos summary').click();
  const source = 'source[src$="/expogestao-2025-estande.mp4"]';
  const mainVideo = page.locator('.more-videos .portfolio-video').filter({ has: page.locator(source) }).locator('video');
  await checkVideo(mainVideo, 'pagina');
  await page.locator('[data-tpl="case-expogestao"]').click();
  const caseVideo = page.locator('#dlg .portfolio-video').filter({ has: page.locator(source) }).locator('video');
  await checkVideo(caseVideo, 'projeto');
  await page.locator('#dclose').click();
  assert(await caseVideo.evaluate((element) => element.paused), 'Projeto: o vídeo não pausou ao fechar');
} finally {
  await browser.close();
}
