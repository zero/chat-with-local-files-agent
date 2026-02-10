import { Document } from "@langchain/core/documents";
import fs from "fs/promises";
import path from "path";

export async function loadTextFile(filePath: string): Promise<Document[]> {
  const content = await fs.readFile(filePath, "utf-8");
  const fileName = path.basename(filePath);

  return [
    new Document({
      pageContent: content,
      metadata: {
        source: filePath,
        fileName,
      },
    }),
  ];
}
