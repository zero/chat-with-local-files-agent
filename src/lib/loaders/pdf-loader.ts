import { Document } from "@langchain/core/documents";
import path from "path";
import fs from "fs/promises";

export async function loadPdfFile(filePath: string): Promise<Document[]> {
  const { PDFParse } = await import("pdf-parse");
  const buffer = await fs.readFile(filePath);
  const fileName = path.basename(filePath);

  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  const result = await parser.getText();

  const text = result.pages.map((p: { text: string }) => p.text).join("\n\n");

  return [
    new Document({
      pageContent: text,
      metadata: {
        source: filePath,
        fileName,
        totalPages: result.pages.length,
      },
    }),
  ];
}
