import { LibSQLVectorStore } from "@langchain/community/vectorstores/libsql";
import { Document } from "@langchain/core/documents";
import { getDbClient } from "./db";
import { createEmbeddings } from "./llm";
import Debug from "debug";

const log = Debug("app:vector-store");

const TABLE_NAME = "documents";
const EMBEDDING_COLUMN = "embedding";

let _vectorStore: LibSQLVectorStore | null = null;
let _embeddingAvailable: boolean | null = null;

export function getVectorStore(): LibSQLVectorStore {
  if (_vectorStore) return _vectorStore;

  log("Initializing LibSQLVectorStore (table=%s, column=%s)", TABLE_NAME, EMBEDDING_COLUMN);
  const db = getDbClient();
  const embeddings = createEmbeddings();

  _vectorStore = new LibSQLVectorStore(embeddings, {
    db,
    table: TABLE_NAME,
    column: EMBEDDING_COLUMN,
  });

  return _vectorStore;
}

/**
 * Pre-flight check: test if the embedding service is reachable and working.
 * Caches the result so we only test once per process.
 */
async function isEmbeddingAvailable(): Promise<boolean> {
  if (_embeddingAvailable !== null) return _embeddingAvailable;

  try {
    log("Testing embedding service availability...");
    const embeddings = createEmbeddings();
    const result = await embeddings.embedQuery("test");
    if (result && Array.isArray(result) && result.length > 0) {
      log("Embedding service OK: dim=%d", result.length);
      _embeddingAvailable = true;
    } else {
      log("Embedding service returned empty result");
      _embeddingAvailable = false;
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    log("Embedding service unavailable: %s", msg);
    log("HINT: OpenRouter does not support the /embeddings endpoint. " +
      "Set EMBEDDING_BASE_URL to a provider that supports embeddings (e.g. https://api.openai.com/v1) " +
      "and provide the corresponding EMBEDDING_API_KEY.");
    _embeddingAvailable = false;
  }

  return _embeddingAvailable;
}

/**
 * Store documents in the database without embeddings (text-only fallback).
 */
async function addDocumentsTextOnly(
  documents: Document[],
  fileId: string
): Promise<void> {
  const db = getDbClient();
  for (const doc of documents) {
    const metadata = JSON.stringify({ ...doc.metadata, file_id: fileId });
    await db.execute({
      sql: `INSERT INTO ${TABLE_NAME} (file_id, content, metadata) VALUES (?, ?, ?)`,
      args: [fileId, doc.pageContent, metadata],
    });
  }
}

export async function addDocuments(
  documents: Document[],
  fileId: string
): Promise<void> {
  log("addDocuments: fileId=%s, doc_count=%d", fileId, documents.length);
  const start = Date.now();

  const embeddingOk = await isEmbeddingAvailable();

  if (embeddingOk) {
    try {
      const vectorStore = getVectorStore();
      const docsWithMetadata = documents.map(
        (doc) =>
          new Document({
            pageContent: doc.pageContent,
            metadata: {
              ...doc.metadata,
              file_id: fileId,
            },
          })
      );
      await vectorStore.addDocuments(docsWithMetadata);
      log("addDocuments (vector) completed: fileId=%s, elapsed=%dms", fileId, Date.now() - start);
      return;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      log("addDocuments vector insert failed, falling back to text-only: %s", msg);
      _embeddingAvailable = false;
    }
  }

  // Fallback: store as text without embeddings
  log("addDocuments (text-only fallback): fileId=%s", fileId);
  await addDocumentsTextOnly(documents, fileId);
  log("addDocuments (text-only) completed: fileId=%s, elapsed=%dms", fileId, Date.now() - start);
}

export async function searchDocuments(
  query: string,
  k: number = 5,
  fileId?: string
): Promise<Document[]> {
  log("searchDocuments: query=%s, k=%d, fileId=%s", query.slice(0, 100), k, fileId ?? "all");
  const start = Date.now();

  const embeddingOk = await isEmbeddingAvailable();

  if (embeddingOk) {
    try {
      const vectorStore = getVectorStore();
      const results = await vectorStore.similaritySearch(query, k);
      log("searchDocuments (vector): raw_results=%d, elapsed=%dms", results.length, Date.now() - start);

      if (fileId) {
        const filtered = results.filter((doc) => doc.metadata.file_id === fileId);
        log("searchDocuments: filtered_results=%d (by fileId=%s)", filtered.length, fileId);
        return filtered;
      }
      return results;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      log("searchDocuments vector search failed, falling back to text search: %s", msg);
    }
  }

  // Fallback: text-based search using SQL LIKE
  log("searchDocuments (text fallback): query=%s", query.slice(0, 100));
  return searchDocumentsTextFallback(query, k, fileId);
}

/**
 * Text-based search fallback when embeddings are not available.
 * Uses SQL LIKE for basic keyword matching.
 */
async function searchDocumentsTextFallback(
  query: string,
  k: number,
  fileId?: string
): Promise<Document[]> {
  const db = getDbClient();
  const keywords = query
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 5);

  if (keywords.length === 0) return [];

  const likeClauses = keywords.map(() => `content LIKE ?`).join(" OR ");
  const likeArgs = keywords.map((w) => `%${w}%`);

  let sql = `SELECT content, metadata FROM ${TABLE_NAME} WHERE (${likeClauses})`;
  const args: (string | number)[] = [...likeArgs];

  if (fileId) {
    sql += ` AND json_extract(metadata, '$.file_id') = ?`;
    args.push(fileId);
  }

  sql += ` LIMIT ?`;
  args.push(k);

  const result = await db.execute({ sql, args });
  log("searchDocumentsTextFallback: matched=%d", result.rows.length);

  return result.rows.map(
    (row) =>
      new Document({
        pageContent: row.content as string,
        metadata: JSON.parse((row.metadata as string) || "{}"),
      })
  );
}

export async function getDocumentsByFileId(
  fileId: string
): Promise<Document[]> {
  log("getDocumentsByFileId: fileId=%s", fileId);
  const db = getDbClient();
  const result = await db.execute({
    sql: `SELECT content, metadata FROM ${TABLE_NAME} WHERE json_extract(metadata, '$.file_id') = ?`,
    args: [fileId],
  });

  log("getDocumentsByFileId: rows=%d", result.rows.length);
  return result.rows.map(
    (row) =>
      new Document({
        pageContent: row.content as string,
        metadata: JSON.parse((row.metadata as string) || "{}"),
      })
  );
}
