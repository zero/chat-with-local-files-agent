import { Document } from "@langchain/core/documents";
import path from "path";

export async function loadDocxFile(filePath: string): Promise<Document[]> {
  const officeparser = await import("officeparser");
  const fileName = path.basename(filePath);

  const content = await officeparser.parseOffice(filePath);

  return [
    new Document({
      pageContent: typeof content === "string" ? content : String(content),
      metadata: {
        source: filePath,
        fileName,
      },
    }),
  ];
}
