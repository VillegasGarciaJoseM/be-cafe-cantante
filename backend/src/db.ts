import { MongoClient, type Db } from 'mongodb';

export async function connect(url: string, dbName: string): Promise<{ client: MongoClient; db: Db }> {
  const client = await new MongoClient(url, { serverSelectionTimeoutMS: 10_000 }).connect();
  return { client, db: client.db(dbName) };
}
