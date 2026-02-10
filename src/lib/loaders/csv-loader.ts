import { Document } from "@langchain/core/documents";
import path from "path";
import fs from "fs/promises";

export async function loadCsvFile(filePath: string): Promise<Document[]> {
  const fileName = path.basename(filePath);
  const content = await fs.readFile(filePath, "utf-8");
  const lines = content.trim().split("\n");

  if (lines.length === 0) {
    return [
      new Document({
        pageContent: "Empty CSV file",
        metadata: { source: filePath, fileName },
      }),
    ];
  }

  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const dataLines = lines.slice(1);

  let textContent = `CSV File: ${fileName}\n`;
  textContent += `Columns: ${headers.join(", ")}\n`;
  textContent += `Total rows: ${dataLines.length}\n\n`;

  // Include sample data
  const sample = dataLines.slice(0, 100);
  for (const line of sample) {
    textContent += line + "\n";
  }

  if (dataLines.length > 100) {
    textContent += `\n... and ${dataLines.length - 100} more rows\n`;
  }

  return [
    new Document({
      pageContent: textContent,
      metadata: {
        source: filePath,
        fileName,
        rowCount: dataLines.length,
        columnCount: headers.length,
        columns: headers,
      },
    }),
  ];
}

export function readCsvData(
  content: string
): { headers: string[]; rows: Record<string, string>[] } {
  const lines = content.trim().split("\n");
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const rows = lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = values[i] || "";
    });
    return row;
  });

  return { headers, rows };
}
