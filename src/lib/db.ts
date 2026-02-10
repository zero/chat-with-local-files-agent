import { createClient, type Client } from "@libsql/client";
import path from "path";
import fs from "fs";
import Debug from "debug";

const log = Debug("app:db");
const DATA_DIR = path.join(process.cwd(), "data");

/**
 * Embedding vector dimensions. Must match the model configured in EMBEDDING_MODEL.
 * Common values: 1024 (bge-m3), 1536 (OpenAI small), 768 (bge-base), 384 (minilm).
 */
export const EMBEDDING_DIMENSIONS = parseInt(
  process.env.EMBEDDING_DIMENSIONS || "1024",
  10
);

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

let _client: Client | null = null;

export function getDbClient(): Client {
  if (_client) return _client;

  ensureDataDir();

  _client = createClient({
    url: `file:${path.join(DATA_DIR, "app.db")}`,
  });

  return _client;
}

export async function initDatabase(): Promise<void> {
  const client = getDbClient();
  log("Initializing database (embedding_dimensions=%d)", EMBEDDING_DIMENSIONS);

  await client.batch([
    {
      sql: `CREATE TABLE IF NOT EXISTS files (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        size INTEGER NOT NULL,
        path TEXT NOT NULL,
        uploaded_at TEXT NOT NULL,
        is_data_file INTEGER DEFAULT 0
      )`,
      args: [],
    },
    {
      sql: `CREATE TABLE IF NOT EXISTS documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_id TEXT,
        content TEXT NOT NULL,
        metadata TEXT,
        embedding F32_BLOB(${EMBEDDING_DIMENSIONS})
      )`,
      args: [],
    },
    {
      sql: `CREATE INDEX IF NOT EXISTS idx_documents_embedding
        ON documents(libsql_vector_idx(embedding))`,
      args: [],
    },
  ]);
  log("Database initialized");
}

export async function insertFile(file: {
  id: string;
  name: string;
  type: string;
  size: number;
  path: string;
  isDataFile: boolean;
}): Promise<void> {
  const client = getDbClient();
  await client.execute({
    sql: `INSERT INTO files (id, name, type, size, path, uploaded_at, is_data_file)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      file.id,
      file.name,
      file.type,
      file.size,
      file.path,
      new Date().toISOString(),
      file.isDataFile ? 1 : 0,
    ],
  });
}

export async function getFiles(): Promise<
  Array<{
    id: string;
    name: string;
    type: string;
    size: number;
    path: string;
    uploadedAt: string;
    isDataFile: boolean;
  }>
> {
  const client = getDbClient();
  const result = await client.execute({
    sql: "SELECT * FROM files ORDER BY uploaded_at DESC",
    args: [],
  });

  return result.rows.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    type: row.type as string,
    size: row.size as number,
    path: row.path as string,
    uploadedAt: row.uploaded_at as string,
    isDataFile: (row.is_data_file as number) === 1,
  }));
}

export async function getFileById(
  id: string
): Promise<{
  id: string;
  name: string;
  type: string;
  size: number;
  path: string;
  uploadedAt: string;
  isDataFile: boolean;
} | null> {
  const client = getDbClient();
  const result = await client.execute({
    sql: "SELECT * FROM files WHERE id = ?",
    args: [id],
  });

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id as string,
    name: row.name as string,
    type: row.type as string,
    size: row.size as number,
    path: row.path as string,
    uploadedAt: row.uploaded_at as string,
    isDataFile: (row.is_data_file as number) === 1,
  };
}

export async function deleteFile(id: string): Promise<void> {
  const client = getDbClient();
  await client.batch([
    { sql: "DELETE FROM documents WHERE file_id = ?", args: [id] },
    { sql: "DELETE FROM files WHERE id = ?", args: [id] },
  ]);
}
