#!/usr/bin/env node
/**
 * Otimiza e organiza mídias para publicação no Cloudflare R2.
 *
 * Modos:
 *   node scripts/optimize-media.mjs --from-raw   -> Migra, renomeia e otimiza os arquivos de _raw/ para media/
 *   node scripts/optimize-media.mjs              -> Otimiza novos arquivos colocados em media-inbox/ para media/ e atualiza src/data/media-manifest.json
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, '_raw');
const MEDIA_DIR = path.join(ROOT, 'media');
const INBOX_DIR = path.join(ROOT, 'media-inbox');
const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'media-manifest.json');

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.tiff']);
const VIDEO_EXTS = new Set(['.mp4', '.mov', '.webm', '.m4v']);

function slugify(name) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function ensureDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function sha256Short(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex').slice(0, 12);
}

function probeVideo(inputPath) {
  const out = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-show_entries', 'stream=codec_type,codec_name,width,height,pix_fmt:format=duration',
      '-of', 'json',
      inputPath,
    ],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(out);
  const video = parsed.streams?.find((s) => s.codec_type === 'video') || {};
  const audio = parsed.streams?.find((s) => s.codec_type === 'audio') || {};
  const duration = Number.parseFloat(parsed.format?.duration || '0') || 0;
  return { video, audio, duration };
}

async function optimizeImage(srcPath, destPath, options = {}) {
  ensureDir(destPath);
  const { crop } = options;

  // Preserve image detail and animation. The untouched originals remain in _raw/.
  let pipeline = sharp(srcPath, { animated: true }).rotate();
  if (crop) {
    pipeline = pipeline.resize(crop.width, crop.height, {
      fit: 'cover',
      position: crop.position || 'top',
    });
  }

  await pipeline.webp({ lossless: true, effort: 6 }).toFile(destPath);
}

function optimizeVideo(srcPath, destPath, posterDestPath) {
  ensureDir(destPath);
  ensureDir(posterDestPath);

  const info = probeVideo(srcPath);
  const { video, audio, duration } = info;
  const isWebH264 =
    video.codec_name === 'h264' &&
    video.pix_fmt === 'yuv420p' &&
    (!audio.codec_name || audio.codec_name === 'aac');

  if (!fs.existsSync(destPath)) {
    if (isWebH264) {
      execFileSync(
        'ffmpeg',
        ['-y', '-i', srcPath, '-c', 'copy', '-movflags', '+faststart', destPath],
        { stdio: 'pipe' }
      );
    } else {
      const scaleFilter =
        (video.width || 0) > (video.height || 0)
          ? "scale='min(1920,iw)':-2"
          : "scale='min(1080,iw)':-2";

      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-i', srcPath,
          '-vf', scaleFilter,
          '-c:v', 'libx264',
          '-preset', 'medium',
          '-crf', '18',
          '-pix_fmt', 'yuv420p',
          '-c:a', 'aac',
          '-b:a', '128k',
          '-movflags', '+faststart',
          destPath,
        ],
        { stdio: 'pipe' }
      );
    }
  }

  if (!fs.existsSync(posterDestPath)) {
    const tmpJpg = `${posterDestPath}.tmp.jpg`;
    const seekTime = Math.min(2, Math.max(0.2, duration * 0.15));
    execFileSync(
      'ffmpeg',
      ['-y', '-ss', seekTime.toFixed(2), '-i', destPath, '-frames:v', '1', '-q:v', '3', tmpJpg],
      { stdio: 'pipe' }
    );
    return sharp(tmpJpg)
      .resize(720, 1280, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 5 })
      .toFile(posterDestPath)
      .then(() => {
        fs.rmSync(tmpJpg, { force: true });
      });
  }
  return Promise.resolve();
}

function copyFile(srcPath, destPath) {
  ensureDir(destPath);
  fs.copyFileSync(srcPath, destPath);
}

const RAW_IMAGE_JOBS = [
  // Perfil & currículo
  { src: 'download (1).png', dest: 'profile/ane-beatriz-portrait.webp', crop: { width: 1000, height: 1250, position: 'top' }, quality: 88 },
  { src: '_from_html/asset-15-391f758cb7a6.pdf', dest: 'docs/ane-beatriz-lanza-curriculo.pdf', type: 'copy' },

  // Case: Poupança no Sicredi Rende Mais 2024
  { src: 'Capa do projeto Poupança Premiada 2024.png', dest: 'projects/poupanca-rende-mais/cover.webp', quality: 88 },
  { src: '_from_html/asset-31-5f4085aa81c3.jpg', dest: 'projects/poupanca-rende-mais/thumb-mini-bike.webp', quality: 85 },
  { src: '_from_html/asset-32-30003c3b0015.jpg', dest: 'projects/poupanca-rende-mais/thumb-como-participar.webp', quality: 85 },
  { src: '_from_html/asset-33-e100e92e1e3c.jpg', dest: 'projects/poupanca-rende-mais/thumb-poupanca-programada.webp', quality: 85 },

  // Case: Sicredi Night Run
  { src: '_from_html/asset-3-db29572b9824.webp', dest: 'projects/sicredi-night-run/cover.webp', quality: 88 },
  { src: '_from_html/asset-8-b3e97d5678ba.jpg', dest: 'projects/sicredi-night-run/thumb-joinville-volei.webp', quality: 85 },
  { src: '_from_html/asset-9-544758a34833.jpg', dest: 'projects/sicredi-night-run/thumb-lote-3a-edicao.webp', quality: 85 },
  { src: '_from_html/asset-10-be6a0ccbf20b.jpg', dest: 'projects/sicredi-night-run/thumb-2a-edicao.webp', quality: 85 },

  // Case: Calendário de eventos nas redes sociais
  { src: '_from_html/asset-4-686891b607c3.webp', dest: 'projects/calendario-eventos/cover.webp', quality: 88 },
  { src: 'Agenda-de-Eventos_01.gif', dest: 'projects/calendario-eventos/carrossel-01-capa.webp', quality: 86 },
  { src: 'Agenda-de-Eventos_02.gif', dest: 'projects/calendario-eventos/carrossel-02-joinville.webp', quality: 86 },
  { src: 'Agenda-de-Eventos_03.gif', dest: 'projects/calendario-eventos/carrossel-03-schroeder-corupa.webp', quality: 86 },
  { src: 'Carrossel-Agenda-de-Eventos_01.png', dest: 'projects/calendario-eventos/stories-01-capa.webp', quality: 86 },
  { src: 'Carrossel-Agenda-de-Eventos_02.gif', dest: 'projects/calendario-eventos/stories-02-semana.webp', quality: 86 },
  { src: 'Carrossel-Agenda-de-Eventos_03.png', dest: 'projects/calendario-eventos/stories-03-joinville.webp', quality: 86 },

  // Case: Projecta
  { src: 'LOGO PROJECTA_capacete.png', dest: 'projects/projecta/cover.webp', maxWidth: 1000, maxHeight: 1000, quality: 88 },
  { src: '_from_html/asset-40-f1b629194640.jpg', dest: 'projects/projecta/logo-antigo.webp', maxWidth: 1200, quality: 86 },
  { src: '_from_html/asset-41-150f545783fb.svg', dest: 'projects/projecta/logo-principal.svg', type: 'copy' },
  { src: '_from_html/asset-42-743ed16bd066.svg', dest: 'projects/projecta/logo-branco.svg', type: 'copy' },
  { src: '_from_html/asset-43-6005ffff4e7b.svg', dest: 'projects/projecta/logo-cinza.svg', type: 'copy' },
  { src: 'Foto de perfil.png', dest: 'projects/projecta/logo-icone.webp', quality: 88 },
  { src: 'Post Chegou a Projecta - Metros quadrados/Post 1.png', dest: 'projects/projecta/post-lancamento-01.webp', quality: 86 },
  { src: 'Post Mão de Obra/Post-2---Mão-de-obra_02.png', dest: 'projects/projecta/carrossel-mao-de-obra-01.webp', quality: 86 },
  { src: 'Post Mão de Obra/Post-2---Mão-de-obra_03.png', dest: 'projects/projecta/carrossel-mao-de-obra-02.webp', quality: 86 },
  { src: 'Post Mão de Obra/Post-2---Mão-de-obra_04.png', dest: 'projects/projecta/carrossel-mao-de-obra-03.webp', quality: 86 },
  { src: 'Post Mão de Obra/Post-2---Mão-de-obra_05.png', dest: 'projects/projecta/carrossel-mao-de-obra-04.webp', quality: 86 },
  { src: 'Post Máquina/Post 3 - Apresentação  (1).png', dest: 'projects/projecta/carrossel-maquina-01.webp', quality: 86 },
  { src: 'Post Máquina/Post 3 - Apresentação  (2).png', dest: 'projects/projecta/carrossel-maquina-02.webp', quality: 86 },
  { src: 'Post Máquina/Post 3 - Apresentação  (3).png', dest: 'projects/projecta/carrossel-maquina-03.webp', quality: 86 },
  { src: 'Post Máquina/Post 3 - Apresentação  (4).png', dest: 'projects/projecta/carrossel-maquina-04.webp', quality: 86 },
  { src: 'Marketplace/Cronograma - Aluguel (Marketplace)/Artboard 2 copy.png', dest: 'projects/projecta/feed-01-cronograma.webp', quality: 86 },
  { src: 'Marketplace/Cronograma - Aluguel (Marketplace)/Artboard 2 copy.png', dest: 'portfolio/projetos/projecta/feed-cronograma.webp', crop: { width: 520, height: 520 } },
  { src: 'Marketplace/Menos gente mais metros (Marketplace)/Artboard 2.png', dest: 'projects/projecta/feed-02-menos-gente.webp', quality: 86 },
  { src: 'Marketplace/Máquina Disponível (Marketplace)/Artboard 4.png', dest: 'projects/projecta/feed-03-maquina-disponivel.webp', quality: 86 },
  { src: 'Marketplace/Reboco projetado (Marketplace)/Artboard 3.png', dest: 'projects/projecta/feed-04-reboco-projetado.webp', quality: 86 },

  // Case: Podcast Fala, Sicredi!
  { src: 'Logo-07.svg', dest: 'projects/fala-sicredi-podcast/logo-verde.svg', type: 'copy' },
  { src: 'Logo-06.svg', dest: 'projects/fala-sicredi-podcast/logo-transparente.svg', type: 'copy' },
  { src: '_from_html/asset-57-27bd380f6f1c.webp', dest: 'projects/fala-sicredi-podcast/cover.webp', quality: 88 },
  { src: 'Versão Perfil.png', dest: 'projects/fala-sicredi-podcast/icone-perfil.webp', quality: 90 },
  { src: 'Lower thirds.png', dest: 'projects/fala-sicredi-podcast/lower-third.webp', quality: 90 },

  // Case: Aniversários das cidades (16 municípios)
  { src: 'Stories - Aniversários de cidades/77 anos - Guaramirim.png', dest: 'projects/aniversarios-cidades/guaramirim-77.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/34 anos - Barra do Sul.png', dest: 'projects/aniversarios-cidades/barra-do-sul-34.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/34 anos - São João do Itaperiú 1.png', dest: 'projects/aniversarios-cidades/sao-joao-do-itaperiu-34.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/37 anos - Itapoá.png', dest: 'projects/aniversarios-cidades/itapoa-37.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/62 anos - Schroeder.png', dest: 'projects/aniversarios-cidades/schroeder-62.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/63 anos - Balneário Piçaras.png', dest: 'projects/aniversarios-cidades/balneario-picarras-63.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/63 anos - Garuva.png', dest: 'projects/aniversarios-cidades/garuva-63.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/65 anos - Barra Velha.png', dest: 'projects/aniversarios-cidades/barra-velha-65.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/65 anos - Massaranduba.png', dest: 'projects/aniversarios-cidades/massaranduba-65.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/68 anos - Penha.png', dest: 'projects/aniversarios-cidades/penha-68.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/129 anos - Campo Alegre.png', dest: 'projects/aniversarios-cidades/campo-alegre-129.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/129 anos - Corupá.png', dest: 'projects/aniversarios-cidades/corupa-129.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/150 anos - Jaraguá do Sul.png', dest: 'projects/aniversarios-cidades/jaragua-do-sul-150.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/153 anos - São Bento do Sul.png', dest: 'projects/aniversarios-cidades/sao-bento-do-sul-153.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/175 anos - Joinville.png', dest: 'projects/aniversarios-cidades/joinville-175.webp', quality: 85 },
  { src: 'Stories - Aniversários de cidades/367 anos - São Francisco.png', dest: 'projects/aniversarios-cidades/sao-francisco-do-sul-367.webp', quality: 85 },

  // Ilustrações e peças extras
  { src: 'AULA_01[1] Foguete.png', dest: 'illustrations/foguete.webp', quality: 88 },
  { src: 'caveira.png', dest: 'illustrations/caveira.webp', quality: 88 },
  { src: 'morceguito.png', dest: 'illustrations/morceguito.webp', quality: 88 },
  { src: 'stormtrooper.png', dest: 'illustrations/stormtrooper.webp', quality: 88 },
  { src: 'postagem jaraguá estilo animação.png', dest: 'illustrations/sicredi-jaragua-futsal.webp', maxWidth: 1600, quality: 86 },
  { src: 'postagem jaraguá estilo animação.png', dest: 'portfolio/projetos/jaragua-futsal/parceria-renovada.webp', crop: { width: 1200, height: 750 } },
];

const RAW_VIDEO_JOBS = [
  { src: 'Depois de quase um ano de Ação de Poupança, os 43 ganhadores das mini bike elétricas foram revelados.mp4', slug: 'poupanca-43-ganhadores' },
  { src: 'Poupe com o Sicredi e concorra a prêmios!.mp4', slug: 'poupanca-concorra-premios' },
  { src: 'Concorra a prêmios fazendo uma Poupança programada no Sicredi.mp4', slug: 'poupanca-programada' },
  { src: 'Associado contemplado pelo sorteio do Seguro de Vida Sicredi.mp4', slug: 'seguro-vida-contemplado' },
  { src: 'Como participar da Assembleia Digital do Sicredi_.mp4', slug: 'assembleia-digital-sicredi' },
  { src: 'Inauguração no Vila Nova_ nosso escritório virou uma linda agência.mp4', slug: 'inauguracao-vila-nova' },
  { src: 'Movimento Sicredi Norte SC nas agências Batalhão e Getúlio Vargas.mp4', slug: 'movimento-batalhao-getulio-vargas' },
  { src: 'copy_A3BA363D-EEA9-402C-9034-45D5B84E83B8.MOV', slug: 'premiacao-associada-surpresa' },
  { src: 'copy_D6B6C282-B70D-427C-9D3A-2F41757299C5.MOV', slug: 'cartao-empresarial-sicredi' },
  { src: 'AQMpyUgewdzsqEAg3WB2GCZAzfzWdcPLQ-pUFMcPWzwqC6OPlhPUIRWO_wmRsCIR5QSBSnpFak88KT3xLOOug9w6BDWje75EE4U.mp4', slug: 'night-run-joinville-volei' },
  { src: 'AQPXODzW-jQiZ1wY26mqbM2J51tS0YitL-Zkk1i8yWA3v71Z3r4Ykh2s0DJXHA6RgbRK5JD_Zccvvjiy9Wi-rjQf1jPDjhpZJnM.mp4', slug: 'night-run-2-edicao' },
  { src: 'AQMeC7kee6yLByYoywC-N2BTzcmdMFJwcAMY3z346XIhK45YrIQmHokJcyhBIQyWmhg7R1-xuoH1r-9SYSNLpVPV9T2hXhUHBNOvYJc.mp4', slug: 'expogestao-2025-estande' },
  { src: 'AQOSPtYT-Yb3iWgrfF5kGSmWdMu-9nSvHK3ZxAqlrCEc97gf-nIGIg4T0p-BstH-Q3YWzW3wDLXxTNrG7QzWLXcHb4ZXSfetKbA.mp4', slug: 'jaragua-futsal-dia-de-jogo' },
  { src: 'AQO7SuIq9mlYwTHqvz3bQ9te4gUC6NeDwCZi4BDsmG0uvK9Xr0bbNJht5uEZtrH88tkGkLB4gkyU6HwuKowvGNDI7ChE7sUJpYccQTQ.mp4', slug: 'premio-jeep-sicredi' },
  { src: 'AQOpHETJ96EF7WbQwsCGvsI4CvqhOlasnaTz4O426vDjpp2CXF89BlL4m_Djcw_5xKCijv3SKPpvZiSwGqy3WIY2_IS39W6b4OlefpVv6YyUCg.mp4', slug: 'previdencia-privada-imposto-de-renda' },
  { src: 'AQMVGfWRZE2pNvYwuOy-kRvLHMZpt_nL5EvszH5pYyBu8bytePoajfmGnf0rjoq9iywT48oACF7C0ralo1WUSO_VXbEWK57vzh0.mp4', slug: 'poupanca-como-participar' },
  { src: 'AQNm0q7d3b0vU9Z7qMAdvTaq4n7F6agLZbf59B94PNRNnsH9UrnMzk3sFUUTD66jQWwRAfzYEC3BWhShzG3YyiCsp-gsY1UvP54.mp4', slug: 'distribuicao-resultados-sicredi' },
  { src: 'AQNTtuFpUNDMx1dVz3BtPy9xiOERQkBsSqo6MToefIsmiQv-d4UwdJ4w2Q1vq4h5q8gZKFDbtSYWH0NlAPz37ElZ_COTfl0GgLy_XL4WYU_IEw.mp4', slug: 'consorcio-depoimento-contemplada' },
  { src: 'AQNTgILtVgdxy0tJ1exF2D1n9wToVigfEBOchNOkpCOpK0e7aZdWMkeTmX8LWFa4zlRWUiDEHMNjauDM7J0wG8I-cy8Cw_aRHrJDRE3wKSG1Bw.mp4', slug: 'seguro-protecao' },
  { src: 'AQNcXQBu9y4cxnTPzJGEjtN0fV51oqcX64DTXpYm9c0XsGTnHLsRj1FWA2Ib9NmpFWzjCUiAuZm3Mli2QI49sGheGadYFc15jDpeAiVUtg6HyQ.mp4', slug: 'seguro-vida-premiacao-100-mil' },
  { src: 'AQMRsyZ-EcqnnbYj0Ecw3vI5SaJDXu2ATctwmOg5qAAivybH6R_D-1jbzY9skgsaWrqTGsG5ec96qJ39UtQK0MfbeaSE0Ig7yVDAtJ6ZUVlvsg.mp4', slug: 'historia-associado-veiculo' },
  { src: 'AQPIS7LHnJZtghmr6VOMzBf159ANZf6qeZNqFbUpgn9oqO7INn1ICavCW5SBQTkWhFxERS0FSZt-uAMeaKj-RefjKI2ZtQWOME_5LdU.mp4', slug: 'encontro-cooperativismo' },
  { src: 'AQNSLhzTyAeSSTH76_zXfQnysKtvaY8MQbbEvFhbARV9dHxHso89r1907B40j1F7R4ba0R4Iti_9RI3j00akp5JakMbVgxduTjvjKwcgQQ.mp4', slug: 'projeto-esporte-infantil' },
  { src: 'AQPQfUOcKmBrqnKag58FQjl5VkPNvhRVsQzYz9PitoOiPZSMUHeQeLC_lgR8D5X2k7I1eEBDev2YQt9V-FIhLz6kVDMhLUeoxRaJJE2Hlg.mp4', slug: 'premio-jeep-depoimento' },
  { src: 'AQP_PznFgc0AnOjbUshO8FH5NkeOssZR_RGrYl6Jv2Ynuwfvnlpf9l3TmQ0xvDuC10WcyOoHyBz2jnp5PBrIi-38LbOF-6h7WVkzyOdVcQ.mp4', slug: 'historia-associada-sicredi' },
  { src: 'AQPBq0HCdu7HHlk28q-EWXVI08CJ9AWirWfRU1CUZ58vYU7XSi4S_K3s2sPLxZVan25ljVfzD2sgOh-pVlbJdelzmHgojETqwZM2I6L68Q.mp4', slug: 'seguro-vida-premiacao-50-mil' },
  { src: 'AQPZ-NT4m-6DrMeDoOXihe14sfLjg1OyQtIOIOdYiEG_IPgLZAVaAp0YS5QpOLru-Y-DmjYAe-Md-Xd2_u5TR5NVXBQVJKMCnUgx47ibdA.mp4', slug: 'encontro-parceiros-mapfre' },
  { src: 'AQMqrNRFmg6BIUCG6u6NlYXHFm3NFXRlF_J3KxvCepiCt00Dy3QHoWZzs1-49KqxHYbNZmfAiOdTyjIcxvxJljx312qhvYVCJZSC5FJYVg.mp4', slug: 'depoimento-clinica-veterinaria' },
  { src: 'AQPP91BG--JIs9ibV6DVxo21LoGZdg0RW_xiWnrZDCjBTgnVGrmjl34V48XBcS-HQGOtjpElCdJzIj7ng_PbBvXme9N-2XpKZNoZ0SM.mp4', slug: 'expogestao-cobertura' },
];

async function runFromRaw() {
  if (!fs.existsSync(RAW_DIR)) {
    throw new Error('Pasta _raw/ não encontrada para migração inicial.');
  }

  console.log(`Otimizando ${RAW_IMAGE_JOBS.length} imagens/documentos de _raw/ -> media/...`);
  for (const job of RAW_IMAGE_JOBS) {
    const src = path.join(RAW_DIR, job.src);
    const dest = path.join(MEDIA_DIR, job.dest);
    if (!fs.existsSync(src)) {
      console.warn('AVISO: arquivo não encontrado:', job.src);
      continue;
    }
    if (job.type === 'copy') {
      copyFile(src, dest);
    } else {
      await optimizeImage(src, dest, job);
    }
  }

  console.log(`Otimizando ${RAW_VIDEO_JOBS.length} vídeos para H.264 MP4 + posters WebP...`);
  for (let i = 0; i < RAW_VIDEO_JOBS.length; i++) {
    const job = RAW_VIDEO_JOBS[i];
    const src = path.join(RAW_DIR, job.src);
    const dest = path.join(MEDIA_DIR, 'videos', `${job.slug}.mp4`);
    const posterDest = path.join(MEDIA_DIR, 'videos', 'posters', `${job.slug}.webp`);
    if (!fs.existsSync(src)) {
      console.warn('AVISO: vídeo não encontrado:', job.src);
      continue;
    }
    console.log(`[${i + 1}/${RAW_VIDEO_JOBS.length}] Processando ${job.slug}.mp4...`);
    await optimizeVideo(src, dest, posterDest);
  }
}

async function runFromInbox() {
  if (!fs.existsSync(INBOX_DIR)) {
    console.log('Pasta media-inbox/ vazia ou inexistente. Nada novo para converter.');
    return;
  }

  const walk = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else out.push(full);
    }
    return out;
  };

  const files = walk(INBOX_DIR);
  for (const src of files) {
    const rel = path.relative(INBOX_DIR, src);
    const parsed = path.parse(rel);
    const ext = parsed.ext.toLowerCase();
    const cleanDir = parsed.dir
      .split(path.sep)
      .filter(Boolean)
      .map(slugify)
      .join('/');
    const cleanName = slugify(parsed.name);

    if (IMAGE_EXTS.has(ext)) {
      const destRel = path.posix.join(cleanDir || 'misc', `${cleanName}.webp`);
      await optimizeImage(src, path.join(MEDIA_DIR, destRel));
      console.log(`Imagem otimizada: media/${destRel}`);
    } else if (VIDEO_EXTS.has(ext)) {
      const destRel = path.posix.join('videos', cleanDir, `${cleanName}.mp4`);
      const posterRel = path.posix.join('videos', 'posters', cleanDir, `${cleanName}.webp`);
      await optimizeVideo(src, path.join(MEDIA_DIR, destRel), path.join(MEDIA_DIR, posterRel));
      console.log(`Vídeo otimizado: media/${destRel}`);
    } else if (ext === '.svg' || ext === '.pdf' || ext === '.m4a') {
      const destRel = path.posix.join(cleanDir || 'docs', `${cleanName}${ext}`);
      copyFile(src, path.join(MEDIA_DIR, destRel));
      console.log(`Arquivo copiado: media/${destRel}`);
    }
  }
}

async function buildManifest() {
  const manifest = {};
  if (!fs.existsSync(MEDIA_DIR)) return;

  const walk = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else out.push(full);
    }
    return out;
  };

  const files = walk(MEDIA_DIR).sort();
  for (const full of files) {
    const key = path.relative(MEDIA_DIR, full).split(path.sep).join('/');
    const ext = path.extname(full).toLowerCase();
    const size = fs.statSync(full).size;
    const entry = {
      key,
      size,
      hash: sha256Short(full),
      contentType:
        ext === '.webp' ? 'image/webp' :
        ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' :
        ext === '.png' ? 'image/png' :
        ext === '.gif' ? 'image/gif' :
        ext === '.svg' ? 'image/svg+xml' :
        ext === '.mp4' ? 'video/mp4' :
        ext === '.m4a' ? 'audio/mp4' :
        ext === '.pdf' ? 'application/pdf' :
        'application/octet-stream',
    };
    if (ext === '.webp') {
      try {
        const meta = await sharp(full).metadata();
        entry.width = meta.width;
        entry.height = meta.height;
      } catch {}
    }
    manifest[key] = entry;
  }

  ensureDir(MANIFEST_PATH);
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`Manifesto atualizado: src/data/media-manifest.json (${Object.keys(manifest).length} arquivos)`);
}

const fromRaw = process.argv.includes('--from-raw');
if (fromRaw) {
  await runFromRaw();
} else {
  await runFromInbox();
}
await buildManifest();
