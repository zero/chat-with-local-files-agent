import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import path from "path";
import { loadTextFile } from "./text-loader";
import { loadPdfFile } from "./pdf-loader";
import { loadDocxFile } from "./docx-loader";
import { loadPptxFile } from "./pptx-loader";
import { loadXlsxFile } from "./xlsx-loader";
import { loadCsvFile } from "./csv-loader";
import { loadSqliteFile } from "./sqlite-loader";

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

export async function loadFile(filePath: string): Promise<Document[]> {
  const ext = path.extname(filePath).toLowerCase();

  let documents: Document[];

  switch (ext) {
    case ".txt":
    case ".md":
    case ".log":
    case ".json":
    case ".xml":
    case ".html":
    case ".htm":
      documents = await loadTextFile(filePath);
      break;
    case ".pdf":
      documents = await loadPdfFile(filePath);
      break;
    case ".docx":
    case ".doc":
      documents = await loadDocxFile(filePath);
      break;
    case ".pptx":
    case ".ppt":
      documents = await loadPptxFile(filePath);
      break;
    case ".xlsx":
    case ".xls":
      documents = await loadXlsxFile(filePath);
      break;
    case ".csv":
      documents = await loadCsvFile(filePath);
      break;
    case ".sqlite":
    case ".db":
      documents = await loadSqliteFile(filePath);
      break;
    default:
      // Try as text
      documents = await loadTextFile(filePath);
  }

  // Split documents into chunks
  const splitDocs = await textSplitter.splitDocuments(documents);
  return splitDocs;
}
