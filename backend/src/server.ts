import { access, readFile } from 'node:fs/promises';
import { loadConfig } from './config.js';
import { connect } from './db.js';
import { parseDataset } from './domain.js';
import { MongoCatalog } from './catalog/mongo-catalog.js';
import { createApp } from './http/app.js';
import { seedDatabase } from './seed/seed.js';

async function main() {
  const cfg = loadConfig();
  const { client, db } = await connect(cfg.mongoUrl, cfg.mongoDb);

  // Primer arranque: si la base está vacía y hay dataset, se carga (así el stack son solo 3 contenedores).
  if (cfg.seedOnStart && (await db.collection('lyrics').estimatedDocumentCount()) === 0) {
    const exists = await access(cfg.datasetPath).then(() => true, () => false);
    if (exists) {
      console.log(`Base vacía: cargando ${cfg.datasetPath} ...`);
      console.log('Seed:', await seedDatabase(db, parseDataset(JSON.parse(await readFile(cfg.datasetPath, 'utf8')))));
    } else {
      console.warn(`Base vacía y sin dataset en ${cfg.datasetPath}; ejecuta el scraper.`);
    }
  }

  const app = createApp({ catalog: new MongoCatalog(db), corsOrigin: cfg.corsOrigin, quiet: false });
  const server = app.listen(cfg.port, () => {
    console.log(`API en http://localhost:${cfg.port}  ·  docs en /api-docs`);
  });

  const shutdown = () => { server.close(() => { client.close().finally(() => process.exit(0)); }); };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch(err => { console.error(err); process.exit(1); });
