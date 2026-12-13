import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { buildDataset } from './build-dataset.js';

const DEFAULT_URL = 'https://www.canteytoque.es/letrastodas.htm';
const DEFAULT_OUT = '../data/flamenco-dataset.json';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const url = arg('url') ?? DEFAULT_URL;
  const out = resolve(arg('out') ?? DEFAULT_OUT);
  const fromFile = arg('from-file');

  let html: string;
  if (fromFile) {
    console.log(`Leyendo HTML local: ${fromFile}`);
    html = await readFile(fromFile, 'utf8');
  } else {
    console.log(`Descargando ${url} ...`);
    const res = await fetch(url, { headers: { 'User-Agent': 'cafe-cantante-scraper/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status} al descargar ${url}`);
    html = await res.text();
  }

  const dataset = buildDataset(html, { sourceUrl: url, scrapedAt: new Date().toISOString() });
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(dataset, null, 1) + '\n', 'utf8');

  console.log('Dataset escrito en', out);
  console.log(dataset.meta.counts);
  if (dataset.meta.warnings.length) {
    console.warn(`${dataset.meta.warnings.length} avisos (ver meta.warnings), p. ej.:`);
    dataset.meta.warnings.slice(0, 5).forEach(w => console.warn(' -', w));
  }
}

main().catch(err => { console.error(err); process.exit(1); });
