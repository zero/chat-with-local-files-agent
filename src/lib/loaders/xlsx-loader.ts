import { Document } from "@langchain/core/documents";
import path from "path";
import * as XLSX from "xlsx";

export async function loadXlsxFile(filePath: string): Promise<Document[]> {
  const fileName = path.basename(filePath);
  const workbook = XLSX.readFile(filePath);
  const documents: Document[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];

    if (jsonData.length === 0) continue;

    const headers = (jsonData[0] as unknown[]).map(String);
    const rows = jsonData.slice(1);

    let textContent = `Sheet: ${sheetName}\n`;
    textContent += `Columns: ${headers.join(", ")}\n`;
    textContent += `Total rows: ${rows.length}\n\n`;

    // Include a sample of the data (first 100 rows for text representation)
    const sampleRows = rows.slice(0, 100);
    for (const row of sampleRows) {
      const rowData = headers
        .map((h, i) => `${h}: ${(row as unknown[])[i] ?? ""}`)
        .join(" | ");
      textContent += rowData + "\n";
    }

    if (rows.length > 100) {
      textContent += `\n... and ${rows.length - 100} more rows\n`;
    }

    documents.push(
      new Document({
        pageContent: textContent,
        metadata: {
          source: filePath,
          fileName,
          sheetName,
          rowCount: rows.length,
          columnCount: headers.length,
          columns: headers,
        },
      })
    );
  }

  return documents;
}

export function readXlsxData(
  filePath: string
): Record<string, Record<string, unknown>[]> {
  const workbook = XLSX.readFile(filePath);
  const result: Record<string, Record<string, unknown>[]> = {};

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    result[sheetName] = XLSX.utils.sheet_to_json(sheet) as Record<
      string,
      unknown
    >[];
  }

  return result;
}
