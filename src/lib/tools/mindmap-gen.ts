import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getDocumentsByFileId } from "../vector-store";
import { getFileById } from "../db";

export const mindmapGeneratorTool = tool(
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

      const combinedContent = documents
        .slice(0, 15)
        .map((doc) => doc.pageContent)
        .join("\n\n");

      const truncated = combinedContent.slice(0, 6000);

      return `Please generate a mind map in markdown format for the following file content. The mind map should use markdown heading hierarchy (# for root, ## for main branches, ### for sub-branches, etc.).\n\nFile: ${file.name}\n\nContent:\n${truncated}`;
    } catch (error) {
      return `Error generating mindmap data: ${error instanceof Error ? error.message : String(error)}`;
    }
  },
  {
    name: "mindmap_generator",
    description:
      "Get file content to generate a mind map. Returns the file content for you to create a hierarchical mind map in markdown format. Wrap the mind map output in :::mindmap and ::: markers. Use this when the user asks for a mind map or content structure visualization.",
    schema: z.object({
      fileId: z.string().describe("The ID of the file to generate a mind map for"),
    }),
  }
);
