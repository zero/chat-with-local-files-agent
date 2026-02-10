"use client";

import React, { useEffect } from "react";
import { MessageList } from "./message-list";
import { ChatInput } from "./chat-input";
import { FileUpload } from "./file-upload";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Trash2, PanelLeftClose, PanelLeft } from "lucide-react";
import { useChat, useFiles } from "@/hooks/use-chat";
import { cn } from "@/lib/utils";

export function ChatInterface() {
  const { messages, isLoading, toolStatus, sendMessage, stopGeneration, clearMessages } =
    useChat();
  const { files, isUploading, fetchFiles, uploadFile, deleteFile } = useFiles();
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div
        className={cn(
          "flex flex-col border-r bg-card transition-all duration-300",
          sidebarOpen ? "w-80" : "w-0 overflow-hidden"
        )}
      >
        <div className="flex items-center justify-between p-4">
          <h2 className="text-sm font-semibold">文件管理</h2>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setSidebarOpen(false)}
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        </div>
        <Separator />
        <div className="flex-1 overflow-y-auto p-4">
          <FileUpload
            files={files}
            isUploading={isUploading}
            onUpload={uploadFile}
            onDelete={deleteFile}
          />
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex flex-1 flex-col">
        {/* Header */}
        <div className="flex items-center gap-2 border-b px-4 py-3">
          {!sidebarOpen && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setSidebarOpen(true)}
            >
              <PanelLeft className="h-4 w-4" />
            </Button>
          )}
          <h1 className="text-lg font-semibold">Chat with Files</h1>
          <div className="flex-1" />
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearMessages}
              className="text-muted-foreground"
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              清空对话
            </Button>
          )}
        </div>

        {/* Messages */}
        <MessageList messages={messages} isLoading={isLoading} />

        {/* Input */}
        <ChatInput
          onSend={sendMessage}
          onStop={stopGeneration}
          isLoading={isLoading}
          toolStatus={toolStatus}
        />
      </div>
    </div>
  );
}
