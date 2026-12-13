import { readFile } from 'node:fs/promises';
import { MongoClient } from 'mongodb';
import { loadConfig } from '../config.js';
import { parseDataset } from '../domain.js';
import { seedDatabase } from './seed.js';

/** `npm run seed` — fuerza la recarga completa del dataset en Mongo. */
async function main() {
  const cfg = loadConfig();
  const dataset = parseDataset(JSON.parse(await readFile(cfg.datasetPath, 'utf8')));
  const client = await new MongoClient(cfg.mongoUrl).connect();
  try {
    console.log('Seed:', await seedDatabase(client.db(cfg.mongoDb), dataset));
  } finally {
    await client.close();
  }
}

main().catch(err => { console.error(err); process.exit(1); });
