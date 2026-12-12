import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.env.PORTFOLIO_TEST_URL || 'https://portfolio.ane-lanza2020.workers.dev';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
const requests = [];
page.on('response', (response) => {
  if (response.url().includes('/media/videos/') && response.url().endsWith('.mp4')) {
    requests.push(`${response.status()} ${new URL(response.url()).pathname}`);
  }
});

async function checkVideo(video, name) {
  await video.scrollIntoViewIfNeeded();
  const box = await video.boundingBox();
  assert(box, `${name}: vídeo não visível`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.screenshot({ path: `video-${name}.png` });
  await video.click({ position: { x: 22, y: box.height - 22 } });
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
  console.log(`${name}: reprodução iniciada`);
}

try {
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await checkVideo(page.locator('#audiovisual video').first(), 'pagina');
  await page.locator('[data-tpl="case-poupanca"]').click();
  await checkVideo(page.locator('#dlg video').first(), 'projeto');
} finally {
  await browser.close();
}
