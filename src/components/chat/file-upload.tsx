"use client";

import React, { useCallback, useState } from "react";
import { Upload, X, FileText, Table, Database, FileImage, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { FileRecord } from "@/types";
import { SUPPORTED_EXTENSIONS } from "@/types";

interface FileUploadProps {
  files: FileRecord[];
  isUploading: boolean;
  onUpload: (file: File) => Promise<boolean>;
  onDelete: (id: string) => Promise<void>;
}

export function FileUpload({ files, isUploading, onUpload, onDelete }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      setError(null);

      const droppedFiles = Array.from(e.dataTransfer.files);
      for (const file of droppedFiles) {
        try {
          await onUpload(file);
        } catch (err) {
          setError(err instanceof Error ? err.message : "上传失败");
        }
      }
    },
    [onUpload]
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      setError(null);
      const selectedFiles = Array.from(e.target.files || []);
      for (const file of selectedFiles) {
        try {
          await onUpload(file);
        } catch (err) {
          setError(err instanceof Error ? err.message : "上传失败");
        }
      }
      e.target.value = "";
    },
    [onUpload]
  );

  const getFileIcon = (name: string) => {
    const ext = name.split(".").pop()?.toLowerCase();
    if (["xlsx", "xls", "csv"].includes(ext || "")) return Table;
    if (["sqlite", "db"].includes(ext || "")) return Database;
    if (["pdf"].includes(ext || "")) return FileImage;
    return FileText;
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const acceptTypes = SUPPORTED_EXTENSIONS.map((ext) => ext).join(",");

  return (
    <div className="flex flex-col gap-3">
      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors",
          isDragging
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-muted-foreground/50",
          isUploading && "pointer-events-none opacity-50"
        )}
      >
        {isUploading ? (
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        ) : (
          <Upload className="h-8 w-8 text-muted-foreground" />
        )}
        <p className="mt-2 text-sm text-muted-foreground">
          {isUploading ? "上传中..." : "拖拽文件到此处或点击上传"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground/70">
          支持 TXT, PDF, DOCX, PPTX, XLSX, CSV, SQLite 等格式
        </p>
        <input
          type="file"
          className="absolute inset-0 cursor-pointer opacity-0"
          accept={acceptTypes}
          multiple
          onChange={handleFileSelect}
          disabled={isUploading}
        />
      </div>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            已上传 ({files.length})
          </p>
          {files.map((file) => {
            const Icon = getFileIcon(file.name);
            return (
              <div
                key={file.id}
                className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm"
              >
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate" title={file.name}>
                  {file.name}
                </span>
                {file.isDataFile && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                    数据
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {formatSize(file.size)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 shrink-0"
                  onClick={() => onDelete(file.id)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
