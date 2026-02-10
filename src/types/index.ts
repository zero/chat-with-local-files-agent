export interface FileRecord {
  id: string;
  name: string;
  type: string;
  size: number;
  path: string;
  uploadedAt: string;
  isDataFile: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface StreamEvent {
  type: "tool_start" | "tool_end" | "answer" | "error";
  name?: string;
  content?: string;
}

export interface ChartConfig {
  type: "bar" | "line" | "pie" | "scatter" | "area";
  title: string;
  data: Record<string, unknown>[];
  xKey?: string;
  yKeys?: string[];
  colors?: string[];
}

export const DATA_FILE_EXTENSIONS = [".xlsx", ".xls", ".csv", ".sqlite", ".db"];

export const SUPPORTED_EXTENSIONS = [
  ".txt",
  ".md",
  ".pdf",
  ".docx",
  ".doc",
  ".pptx",
  ".ppt",
  ".xlsx",
  ".xls",
  ".csv",
  ".sqlite",
  ".db",
  ".json",
  ".xml",
  ".html",
  ".htm",
  ".log",
];
