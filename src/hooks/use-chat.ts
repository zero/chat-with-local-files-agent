"use client";

import { useState, useCallback, useRef } from "react";
import { v4 as uuidv4 } from "uuid";
import type { ChatMessage, FileRecord, StreamEvent } from "@/types";

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toolStatus, setToolStatus] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: uuidv4(),
      role: "user",
      content: content.trim(),
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setToolStatus(null);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const allMessages = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: allMessages }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to send message");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";
      let assistantContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;

          try {
            const event: StreamEvent = JSON.parse(line);

            switch (event.type) {
              case "tool_start":
                setToolStatus(`正在${getToolLabel(event.name || "")}...`);
                break;
              case "tool_end":
                setToolStatus(null);
                break;
              case "answer":
                assistantContent = event.content || "";
                break;
              case "error":
                assistantContent = `错误: ${event.content}`;
                break;
            }
          } catch {
            // Skip malformed lines
          }
        }
      }

      if (assistantContent) {
        const assistantMessage: ChatMessage = {
          id: uuidv4(),
          role: "assistant",
          content: assistantContent,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") return;

      const errorMessage: ChatMessage = {
        id: uuidv4(),
        role: "assistant",
        content: `发生错误: ${error instanceof Error ? error.message : "未知错误"}`,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setToolStatus(null);
      abortControllerRef.current = null;
    }
  }, [messages, isLoading]);

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsLoading(false);
    setToolStatus(null);
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isLoading,
    toolStatus,
    sendMessage,
    stopGeneration,
    clearMessages,
  };
}

export function useFiles() {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const fetchFiles = useCallback(async () => {
    try {
      const res = await fetch("/api/files");
      const data = await res.json();
      setFiles(data.files || []);
    } catch (error) {
      console.error("Failed to fetch files:", error);
    }
  }, []);

  const uploadFile = useCallback(
    async (file: File) => {
      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const error = await res.json();
          throw new Error(error.error || "Upload failed");
        }

        await fetchFiles();
        return true;
      } catch (error) {
        console.error("Upload error:", error);
        throw error;
      } finally {
        setIsUploading(false);
      }
    },
    [fetchFiles]
  );

  const deleteFile = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/files?id=${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Failed to delete file");
        await fetchFiles();
      } catch (error) {
        console.error("Delete error:", error);
        throw error;
      }
    },
    [fetchFiles]
  );

  return {
    files,
    isUploading,
    fetchFiles,
    uploadFile,
    deleteFile,
  };
}

function getToolLabel(name: string): string {
  switch (name) {
    case "file_search":
      return "搜索文件内容";
    case "file_summary":
      return "获取文件内容";
    case "mindmap_generator":
      return "生成脑图";
    case "data_analyzer":
      return "分析数据";
    default:
      return "处理";
  }
}
