"use client";

import React, { useRef, useEffect } from "react";
import { MessageItem } from "./message-item";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ChatMessage } from "@/types";

interface MessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
}

export function MessageList({ messages, isLoading }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight">Chat with Files</h2>
          <p className="mt-2 text-muted-foreground">
            上传文件后，可以向 AI 提问关于文件内容的问题
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 text-left text-sm">
            <div className="rounded-lg border p-3">
              <p className="font-medium">总结文件</p>
              <p className="text-muted-foreground">&ldquo;帮我总结这个文件的内容&rdquo;</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">生成脑图</p>
              <p className="text-muted-foreground">&ldquo;生成这个文件的脑图&rdquo;</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">数据分析</p>
              <p className="text-muted-foreground">&ldquo;分析这份数据的趋势&rdquo;</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">内容问答</p>
              <p className="text-muted-foreground">&ldquo;文件中提到了哪些要点？&rdquo;</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea className="flex-1">
      <div className="flex flex-col">
        {messages.map((message) => (
          <MessageItem key={message.id} message={message} />
        ))}
        {isLoading && (
          <div className="flex gap-3 px-4 py-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <div className="h-4 w-4 animate-pulse rounded-full bg-primary/50" />
            </div>
            <div className="flex items-center gap-1.5 rounded-2xl bg-muted px-4 py-3">
              <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/50" style={{ animationDelay: "0ms" }} />
              <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/50" style={{ animationDelay: "150ms" }} />
              <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/50" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}
