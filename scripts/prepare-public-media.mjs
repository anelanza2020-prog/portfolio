import fs from 'node:fs';

// Publish only media actually referenced by the portfolio, not every file in R2.
const manifest = JSON.parse(fs.readFileSync('src/data/media-manifest.json', 'utf8'));
const sources = [
  'src/components/BaseHead.astro',
  'src/components/portfolio/Intro.astro',
  'src/components/portfolio/Content.astro',
  'src/components/portfolio/Cases.astro',
  'src/components/portfolio/MoreVideos.astro',
];
const keys = new Set();
for (const file of sources) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/\/media\/([a-zA-Z0-9_./-]+\.(?:webp|jpg|jpeg|png|gif|svg|pdf|mp4|webm))/g)) {
    keys.add(match[1]);
  }
  if (file.endsWith('MoreVideos.astro')) {
    for (const match of source.matchAll(/slug:\s*'([^']+)'/g)) {
      keys.add(`videos/${match[1]}.mp4`);
      keys.add(`videos/posters/${match[1]}.webp`);
    }
  }
}
const missing = [...keys].filter((key) => !manifest[key]);
if (missing.length) throw new Error(`Mídias ausentes do manifesto: ${missing.join(', ')}`);
fs.writeFileSync('src/data/public-media.json', JSON.stringify([...keys].sort(), null, 2) + '\n');
console.log(`${keys.size} mídias autorizadas para acesso público.`);
