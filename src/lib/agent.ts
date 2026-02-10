import {
  HumanMessage,
  AIMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";
import type { BaseMessage } from "@langchain/core/messages";
import { createLLM } from "./llm";
import { fileSearchTool } from "./tools/file-search";
import { fileSummaryTool } from "./tools/file-summary";
import { mindmapGeneratorTool } from "./tools/mindmap-gen";
import { dataAnalysisTool } from "./tools/data-analysis";
import { getFiles } from "./db";
import type { StreamEvent } from "@/types";
import Debug from "debug";

const log = Debug("app:agent");

const tools = [fileSearchTool, fileSummaryTool, mindmapGeneratorTool, dataAnalysisTool];

const SYSTEM_PROMPT = `You are a helpful AI assistant that helps users understand and analyze their uploaded files. You have access to the following tools:

- file_search: Search through uploaded file contents to find relevant information
- file_summary: Get file content for summarization
- mindmap_generator: Get file content to generate a mind map
- data_analyzer: Read and analyze data files (XLSX, CSV, SQLite) for insights and visualizations

IMPORTANT FORMATTING RULES:
1. Use markdown for all text formatting
2. When generating a mind map, wrap it in :::mindmap and ::: markers. The mind map should use markdown headings (# for root, ## for branches, ### for sub-branches, etc.)
3. When generating chart visualizations, wrap the chart JSON configuration in :::chart and ::: markers. Use this exact JSON format:
   {"type":"bar|line|pie|scatter|area","title":"Chart Title","data":[{"name":"A","value":1}],"xKey":"name","yKeys":["value"]}
4. You may include multiple charts and mind maps in a single response
5. Always provide clear analysis and explanations alongside visualizations

When the user asks about file content, use the file_search tool to find relevant information.
When asked to summarize, use the file_summary tool.
When asked for a mind map or content structure, use the mindmap_generator tool.
When asked to analyze data, use the data_analyzer tool.

Be thorough, accurate, and helpful. Respond in the same language as the user.`;

async function buildSystemMessage(): Promise<SystemMessage> {
  const files = await getFiles();

  let fileContext = "";
  if (files.length > 0) {
    fileContext = "\n\nCurrently uploaded files:\n";
    for (const file of files) {
      fileContext += `- [${file.id}] ${file.name} (${file.type}, ${formatSize(file.size)})${file.isDataFile ? " [DATA FILE]" : ""}\n`;
    }
    fileContext +=
      "\nUse the file IDs above when calling tools. If the user refers to a file by name, match it to the correct ID.";
  } else {
    fileContext = "\n\nNo files have been uploaded yet. Ask the user to upload files to get started.";
  }

  return new SystemMessage(SYSTEM_PROMPT + fileContext);
}

function convertMessages(
  messages: Array<{ role: string; content: string }>
): BaseMessage[] {
  return messages.map((msg) => {
    if (msg.role === "user") {
      return new HumanMessage(msg.content);
    }
    return new AIMessage(msg.content);
  });
}

export async function* runAgent(
  userMessages: Array<{ role: string; content: string }>
): AsyncGenerator<StreamEvent> {
  log("runAgent started, message count=%d", userMessages.length);
  const lastMsg = userMessages[userMessages.length - 1];
  if (lastMsg) {
    log("Last user message: role=%s, content=%s", lastMsg.role, lastMsg.content.slice(0, 200));
  }

  const llm = createLLM();
  const llmWithTools = llm.bindTools(tools);

  const systemMessage = await buildSystemMessage();
  const conversationMessages = convertMessages(userMessages);
  const currentMessages: BaseMessage[] = [systemMessage, ...conversationMessages];

  const MAX_ITERATIONS = 10;

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    log("LLM invoke iteration=%d, message count=%d", i + 1, currentMessages.length);
    const iterStart = Date.now();

    try {
      const response = await llmWithTools.invoke(currentMessages);
      const elapsed = Date.now() - iterStart;
      log("LLM response received in %dms, tool_calls=%d", elapsed, response.tool_calls?.length ?? 0);

      currentMessages.push(response);

      if (response.tool_calls && response.tool_calls.length > 0) {
        for (const toolCall of response.tool_calls) {
          log("Tool call: name=%s, args=%o", toolCall.name, toolCall.args);
          yield { type: "tool_start", name: toolCall.name };

          let result: string;
          const toolStart = Date.now();
          try {
            const toolMap: Record<string, (args: Record<string, unknown>) => Promise<string>> = {
              file_search: (args) => fileSearchTool.invoke(args as { query: string; fileId?: string }),
              file_summary: (args) => fileSummaryTool.invoke(args as { fileId: string }),
              mindmap_generator: (args) => mindmapGeneratorTool.invoke(args as { fileId: string }),
              data_analyzer: (args) => dataAnalysisTool.invoke(args as { fileId: string; analysisGoal?: string }),
            };
            const executeTool = toolMap[toolCall.name];
            if (executeTool) {
              result = await executeTool(toolCall.args as Record<string, unknown>);
            } else {
              result = `Unknown tool: ${toolCall.name}`;
            }
          } catch (error) {
            result = `Tool error: ${error instanceof Error ? error.message : String(error)}`;
            log("Tool error: name=%s, error=%s", toolCall.name, result);
          }

          const toolElapsed = Date.now() - toolStart;
          log("Tool result: name=%s, elapsed=%dms, result_length=%d", toolCall.name, toolElapsed, result.length);

          currentMessages.push(
            new ToolMessage({
              content: result,
              tool_call_id: toolCall.id!,
            })
          );

          yield { type: "tool_end", name: toolCall.name };
        }
        continue;
      }

      // Final response - no tool calls
      const content =
        typeof response.content === "string"
          ? response.content
          : Array.isArray(response.content)
            ? response.content
                .map((c) => {
                  if (typeof c === "string") return c;
                  if (typeof c === "object" && c !== null && "text" in c)
                    return (c as { text: string }).text;
                  return "";
                })
                .join("")
            : String(response.content);

      log("Final answer received, content_length=%d", content.length);
      yield { type: "answer", content };
      return;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      log("Agent error at iteration=%d: %s", i + 1, errMsg);
      yield {
        type: "error",
        content: `Agent error: ${errMsg}`,
      };
      return;
    }
  }

  log("Agent reached max iterations (%d)", MAX_ITERATIONS);
  yield { type: "error", content: "Agent reached maximum iterations without a final response." };
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
