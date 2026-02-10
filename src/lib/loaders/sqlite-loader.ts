import { Document } from "@langchain/core/documents";
import path from "path";
import Database from "better-sqlite3";

export async function loadSqliteFile(filePath: string): Promise<Document[]> {
  const fileName = path.basename(filePath);
  const db = new Database(filePath, { readonly: true });
  const documents: Document[] = [];

  try {
    // Get all table names
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      )
      .all() as { name: string }[];

    for (const table of tables) {
      const tableName = table.name;

      // Get column info
      const columns = db.prepare(`PRAGMA table_info("${tableName}")`).all() as {
        name: string;
        type: string;
      }[];

      const columnNames = columns.map((c) => c.name);
      const columnTypes = columns.map((c) => `${c.name} (${c.type})`);

      // Get row count
      const countResult = db
        .prepare(`SELECT COUNT(*) as cnt FROM "${tableName}"`)
        .get() as { cnt: number };

      // Get sample data (first 50 rows)
      const sampleRows = db
        .prepare(`SELECT * FROM "${tableName}" LIMIT 50`)
        .all() as Record<string, unknown>[];

      let textContent = `Table: ${tableName}\n`;
      textContent += `Columns: ${columnTypes.join(", ")}\n`;
      textContent += `Total rows: ${countResult.cnt}\n\n`;

      // Format sample data
      for (const row of sampleRows) {
        const rowData = columnNames
          .map((col) => `${col}: ${row[col] ?? "NULL"}`)
          .join(" | ");
        textContent += rowData + "\n";
      }

      if (countResult.cnt > 50) {
        textContent += `\n... and ${countResult.cnt - 50} more rows\n`;
      }

      documents.push(
        new Document({
          pageContent: textContent,
          metadata: {
            source: filePath,
            fileName,
            tableName,
            rowCount: countResult.cnt,
            columnCount: columnNames.length,
            columns: columnNames,
          },
        })
      );
    }
  } finally {
    db.close();
  }

  return documents;
}

export function readSqliteData(
  filePath: string
): Record<string, { columns: string[]; rows: Record<string, unknown>[] }> {
  const db = new Database(filePath, { readonly: true });
  const result: Record<
    string,
    { columns: string[]; rows: Record<string, unknown>[] }
  > = {};

  try {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      )
      .all() as { name: string }[];

    for (const table of tables) {
      const columns = db
        .prepare(`PRAGMA table_info("${table.name}")`)
        .all() as { name: string }[];

      const rows = db
        .prepare(`SELECT * FROM "${table.name}" LIMIT 1000`)
        .all() as Record<string, unknown>[];

      result[table.name] = {
        columns: columns.map((c) => c.name),
        rows,
      };
    }
  } finally {
    db.close();
  }

  return result;
}
