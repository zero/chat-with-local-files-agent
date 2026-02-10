"use client";

import React, { useMemo } from "react";
import { User, Bot } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import { ChartRenderer } from "@/components/visualization/chart-renderer";
import { MindmapRenderer } from "@/components/visualization/mindmap-renderer";
import type { ChatMessage, ChartConfig } from "@/types";

interface MessageItemProps {
  message: ChatMessage;
}

interface ContentBlock {
  type: "text" | "chart" | "mindmap";
  content: string;
}

function parseContent(content: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  const regex = /:::(chart|mindmap)\n([\s\S]*?):::/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(content)) !== null) {
    // Add text before the block
    if (match.index > lastIndex) {
      const text = content.slice(lastIndex, match.index).trim();
      if (text) {
        blocks.push({ type: "text", content: text });
      }
    }

    blocks.push({
      type: match[1] as "chart" | "mindmap",
      content: match[2].trim(),
    });

    lastIndex = regex.lastIndex;
  }

  // Add remaining text
  if (lastIndex < content.length) {
    const text = content.slice(lastIndex).trim();
    if (text) {
      blocks.push({ type: "text", content: text });
    }
  }

  if (blocks.length === 0) {
    blocks.push({ type: "text", content });
  }

  return blocks;
}

export function MessageItem({ message }: MessageItemProps) {
  const isUser = message.role === "user";

  const contentBlocks = useMemo(
    () => (isUser ? [{ type: "text" as const, content: message.content }] : parseContent(message.content)),
    [message.content, isUser]
  );

  return (
    <div
      className={cn(
        "flex gap-3 px-4 py-4",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <Bot className="h-4 w-4 text-primary" />
        </div>
      )}

      <div
        className={cn(
          "flex max-w-[80%] min-w-0 flex-col gap-3 overflow-hidden",
          isUser ? "items-end" : "items-start"
        )}
      >
        {contentBlocks.map((block, index) => {
          if (block.type === "text") {
            return (
              <div
                key={index}
                className={cn(
                  "rounded-2xl px-4 py-3 text-sm",
                  isUser
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                )}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap">{block.content}</p>
                ) : (
                  <MarkdownRenderer content={block.content} />
                )}
              </div>
            );
          }

          if (block.type === "chart") {
            try {
              const chartConfig: ChartConfig = JSON.parse(block.content);
              return (
                <div key={index} className="w-full max-w-full overflow-x-auto rounded-xl border bg-card p-4">
                  <ChartRenderer config={chartConfig} />
                </div>
              );
            } catch {
              return (
                <div key={index} className="rounded-xl bg-muted px-4 py-3 text-sm">
                  <MarkdownRenderer content={`\`\`\`json\n${block.content}\n\`\`\``} />
                </div>
              );
            }
          }

          if (block.type === "mindmap") {
            return (
              <div key={index} className="w-full max-w-full overflow-x-auto rounded-xl border bg-card p-4">
                <MindmapRenderer content={block.content} />
              </div>
            );
          }

          return null;
        })}
      </div>

      {isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary">
          <User className="h-4 w-4 text-secondary-foreground" />
        </div>
      )}
    </div>
  );
}
