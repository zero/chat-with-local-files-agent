import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchDocuments } from "../vector-store";

export const fileSearchTool = tool(
  async ({ query, fileId }) => {
    try {
      const results = await searchDocuments(query, 5, fileId || undefined);

      if (results.length === 0) {
        return "No relevant content found for the query.";
      }

      const formattedResults = results
        .map((doc, i) => {
          const source = doc.metadata.fileName || doc.metadata.source || "unknown";
          return `[Result ${i + 1}] (Source: ${source})\n${doc.pageContent}`;
        })
        .join("\n\n---\n\n");

      return formattedResults;
    } catch (error) {
      return `Error searching documents: ${error instanceof Error ? error.message : String(error)}`;
    }
  },
  {
    name: "file_search",
    description:
      "Search through uploaded file contents using semantic similarity to find relevant information. Use this when the user asks questions about file content.",
    schema: z.object({
      query: z.string().describe("The search query to find relevant content"),
      fileId: z
        .string()
        .optional()
        .describe("Optional file ID to search within a specific file"),
    }),
  }
);
