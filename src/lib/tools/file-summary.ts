import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getDocumentsByFileId } from "../vector-store";
import { getFileById } from "../db";

export const fileSummaryTool = tool(
  async ({ fileId }) => {
    try {
      const file = await getFileById(fileId);
      if (!file) {
        return `File with ID "${fileId}" not found.`;
      }

      const documents = await getDocumentsByFileId(fileId);
      if (documents.length === 0) {
        return `No content found for file "${file.name}".`;
      }

      // Combine document chunks (limit to avoid token overflow)
      const combinedContent = documents
        .slice(0, 20)
        .map((doc) => doc.pageContent)
        .join("\n\n");

      const truncated = combinedContent.slice(0, 8000);

      return `File: ${file.name} (${file.type})\nSize: ${formatSize(file.size)}\n\nContent preview:\n${truncated}${combinedContent.length > 8000 ? "\n\n[Content truncated...]" : ""}`;
    } catch (error) {
      return `Error getting file summary: ${error instanceof Error ? error.message : String(error)}`;
    }
  },
  {
    name: "file_summary",
    description:
      "Get the content of a specific uploaded file for summarization. Returns the file content for you to summarize. Use this when the user asks for a file summary or overview.",
    schema: z.object({
      fileId: z.string().describe("The ID of the file to summarize"),
    }),
  }
);

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
