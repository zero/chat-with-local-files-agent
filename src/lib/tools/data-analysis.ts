import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getFileById } from "../db";
import { readXlsxData } from "../loaders/xlsx-loader";
import { readCsvData } from "../loaders/csv-loader";
import { readSqliteData } from "../loaders/sqlite-loader";
import fs from "fs/promises";
import path from "path";

export const dataAnalysisTool = tool(
  async ({ fileId, analysisGoal }) => {
    try {
      const file = await getFileById(fileId);
      if (!file) {
        return `File with ID "${fileId}" not found.`;
      }

      if (!file.isDataFile) {
        return `File "${file.name}" is not a data file. This tool only works with XLSX, CSV, and SQLite files.`;
      }

      const ext = path.extname(file.name).toLowerCase();
      let dataDescription = "";

      if (ext === ".xlsx" || ext === ".xls") {
        const data = readXlsxData(file.path);
        dataDescription = formatXlsxData(data);
      } else if (ext === ".csv") {
        const content = await fs.readFile(file.path, "utf-8");
        const data = readCsvData(content);
        dataDescription = formatCsvData(data);
      } else if (ext === ".sqlite" || ext === ".db") {
        const data = readSqliteData(file.path);
        dataDescription = formatSqliteData(data);
      } else {
        return `Unsupported data file format: ${ext}`;
      }

      return `Analyze the following data and generate insights with chart visualizations. Wrap chart configurations in :::chart and ::: markers using this JSON format: {"type":"bar|line|pie|scatter|area","title":"Chart Title","data":[...],"xKey":"fieldName","yKeys":["field1","field2"]}\n\nAnalysis goal: ${analysisGoal || "General data analysis and insights"}\n\nData:\n${dataDescription}`;
    } catch (error) {
      return `Error analyzing data: ${error instanceof Error ? error.message : String(error)}`;
    }
  },
  {
    name: "data_analyzer",
    description:
      "Read and analyze data files (XLSX, CSV, SQLite) to generate analytical insights with chart visualizations. Wrap chart configs in :::chart and ::: markers. Use this when the user wants data analysis, statistics, or visualizations of data files.",
    schema: z.object({
      fileId: z.string().describe("The ID of the data file to analyze"),
      analysisGoal: z
        .string()
        .optional()
        .describe("Specific analysis goal or question about the data"),
    }),
  }
);

function formatXlsxData(data: Record<string, Record<string, unknown>[]>): string {
  let result = "";
  for (const [sheetName, rows] of Object.entries(data)) {
    result += `\n## Sheet: ${sheetName}\n`;
    result += `Rows: ${rows.length}\n`;

    if (rows.length > 0) {
      const columns = Object.keys(rows[0]);
      result += `Columns: ${columns.join(", ")}\n\n`;

      // Include sample data as JSON (first 50 rows)
      const sample = rows.slice(0, 50);
      result += "Sample data (JSON):\n```json\n";
      result += JSON.stringify(sample, null, 2);
      result += "\n```\n";

      if (rows.length > 50) {
        result += `\n(${rows.length - 50} more rows not shown)\n`;
      }

      // Basic statistics for numeric columns
      result += "\nColumn statistics:\n";
      for (const col of columns) {
        const values = rows
          .map((r) => r[col])
          .filter((v) => typeof v === "number") as number[];
        if (values.length > 0) {
          const sum = values.reduce((a, b) => a + b, 0);
          const mean = sum / values.length;
          const min = Math.min(...values);
          const max = Math.max(...values);
          result += `- ${col}: min=${min}, max=${max}, mean=${mean.toFixed(2)}, count=${values.length}\n`;
        }
      }
    }
  }
  return result;
}

function formatCsvData(data: {
  headers: string[];
  rows: Record<string, string>[];
}): string {
  let result = `Columns: ${data.headers.join(", ")}\n`;
  result += `Rows: ${data.rows.length}\n\n`;

  const sample = data.rows.slice(0, 50);
  result += "Sample data (JSON):\n```json\n";
  result += JSON.stringify(sample, null, 2);
  result += "\n```\n";

  if (data.rows.length > 50) {
    result += `\n(${data.rows.length - 50} more rows not shown)\n`;
  }

  // Basic statistics for numeric columns
  result += "\nColumn statistics:\n";
  for (const col of data.headers) {
    const values = data.rows
      .map((r) => parseFloat(r[col]))
      .filter((v) => !isNaN(v));
    if (values.length > data.rows.length * 0.5) {
      const sum = values.reduce((a, b) => a + b, 0);
      const mean = sum / values.length;
      const min = Math.min(...values);
      const max = Math.max(...values);
      result += `- ${col}: min=${min}, max=${max}, mean=${mean.toFixed(2)}, count=${values.length}\n`;
    }
  }

  return result;
}

function formatSqliteData(
  data: Record<string, { columns: string[]; rows: Record<string, unknown>[] }>
): string {
  let result = "";
  for (const [tableName, tableData] of Object.entries(data)) {
    result += `\n## Table: ${tableName}\n`;
    result += `Columns: ${tableData.columns.join(", ")}\n`;
    result += `Rows: ${tableData.rows.length}\n\n`;

    const sample = tableData.rows.slice(0, 50);
    result += "Sample data (JSON):\n```json\n";
    result += JSON.stringify(sample, null, 2);
    result += "\n```\n";

    if (tableData.rows.length > 50) {
      result += `\n(${tableData.rows.length - 50} more rows not shown)\n`;
    }

    // Basic statistics
    result += "\nColumn statistics:\n";
    for (const col of tableData.columns) {
      const values = tableData.rows
        .map((r) => r[col])
        .filter((v) => typeof v === "number") as number[];
      if (values.length > 0) {
        const sum = values.reduce((a, b) => a + b, 0);
        const mean = sum / values.length;
        const min = Math.min(...values);
        const max = Math.max(...values);
        result += `- ${col}: min=${min}, max=${max}, mean=${mean.toFixed(2)}, count=${values.length}\n`;
      }
    }
  }
  return result;
}
