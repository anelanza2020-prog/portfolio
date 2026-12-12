#!/usr/bin/env node
// Gera prévias e ampliações para as peças impressas; não modifica os PDFs originais.
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas } from '@napi-rs/canvas';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import sharp from 'sharp';

const jobs = [
  { source: 'Arquivos_PDF_Unidos (12) (1).pdf', prefix: 'solucoes-financeiras' },
  { source: 'Relatório 2025 Final (1).pdf', prefix: 'relatorio-resultados-2025' },
];
const outputDir = 'media/portfolio/projetos/materiais-institucionais';
fs.mkdirSync(outputDir, { recursive: true });

for (const job of jobs) {
  const source = path.join('_raw', job.source);
  if (!fs.existsSync(source)) throw new Error(`PDF original ausente: ${source}`);
  const task = pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(source)), verbosity: 0 });
  const document = await task.promise;
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
    const page = await document.getPage(pageNumber);
    const original = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(2000 / original.width, 2000 / original.height) });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
    const pixels = await canvas.encode('png');
    const name = `${job.prefix}-${String(pageNumber).padStart(2, '0')}`;
    await sharp(pixels).webp({ lossless: true, effort: 6 }).toFile(path.join(outputDir, `${name}-ampliada.webp`));
    await sharp(pixels).resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true })
      .webp({ lossless: true, effort: 6 }).toFile(path.join(outputDir, `${name}.webp`));
    console.log(`${name}: ${canvas.width} × ${canvas.height}`);
    page.cleanup();
  }
  await task.destroy();
}
