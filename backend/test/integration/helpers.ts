import { readFileSync } from 'node:fs';
import { MongoClient, type Db } from 'mongodb';
import { parseDataset } from '../../src/domain.js';

export const MONGO_URL = process.env.MONGO_URL ?? 'mongodb://localhost:27017';
export const miniDataset = () =>
  parseDataset(JSON.parse(readFileSync(new URL('../fixtures/mini-dataset.json', import.meta.url), 'utf8')));

/** Base temporal por fichero de test; se borra al terminar. */
export async function withTestDb(name: string) {
  const client = await new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 5000 }).connect();
  const db: Db = client.db(`cafe_cantante_test_${name}`);
  await db.dropDatabase();
  return { client, db, close: async () => { await db.dropDatabase(); await client.close(); } };
}
