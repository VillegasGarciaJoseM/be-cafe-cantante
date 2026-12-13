export interface Config {
  port: number;
  mongoUrl: string;
  mongoDb: string;
  datasetPath: string;
  seedOnStart: boolean;
  corsOrigin: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: Number(env.PORT ?? 3000),
    mongoUrl: env.MONGO_URL ?? 'mongodb://localhost:27017',
    mongoDb: env.MONGO_DB ?? 'cafe_cantante',
    datasetPath: env.DATASET_PATH ?? '../data/flamenco-dataset.json',
    seedOnStart: (env.SEED_ON_START ?? 'true') !== 'false',
    corsOrigin: env.CORS_ORIGIN ?? '*',
  };
}
