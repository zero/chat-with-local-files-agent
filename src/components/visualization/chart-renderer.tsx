"use client";

import React from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { ChartConfig } from "@/types";

interface ChartRendererProps {
  config: ChartConfig;
}

const DEFAULT_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export function ChartRenderer({ config }: ChartRendererProps) {
  const { type, title, data, xKey, yKeys, colors } = config;
  const chartColors = colors || DEFAULT_COLORS;

  if (!data || data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
        暂无数据
      </div>
    );
  }

  const renderChart = () => {
    switch (type) {
      case "bar":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey={xKey || "name"}
                className="text-xs"
                tick={{ fontSize: 12 }}
              />
              <YAxis className="text-xs" tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Legend />
              {(yKeys || Object.keys(data[0]).filter((k) => k !== (xKey || "name"))).map(
                (key, i) => (
                  <Bar
                    key={key}
                    dataKey={key}
                    fill={chartColors[i % chartColors.length]}
                    radius={[4, 4, 0, 0]}
                  />
                )
              )}
            </BarChart>
          </ResponsiveContainer>
        );

      case "line":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey={xKey || "name"}
                className="text-xs"
                tick={{ fontSize: 12 }}
              />
              <YAxis className="text-xs" tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Legend />
              {(yKeys || Object.keys(data[0]).filter((k) => k !== (xKey || "name"))).map(
                (key, i) => (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={chartColors[i % chartColors.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                )
              )}
            </LineChart>
          </ResponsiveContainer>
        );

      case "pie":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data}
                dataKey={yKeys?.[0] || "value"}
                nameKey={xKey || "name"}
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={({ name, percent }: { name?: string; percent?: number }) => {
                  return `${name ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%`;
                }}
                labelLine={true}
              >
                {data.map((_, i) => (
                  <Cell
                    key={`cell-${i}`}
                    fill={chartColors[i % chartColors.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );

      case "scatter":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey={xKey || "x"}
                className="text-xs"
                tick={{ fontSize: 12 }}
                name={xKey || "x"}
              />
              <YAxis
                dataKey={yKeys?.[0] || "y"}
                className="text-xs"
                tick={{ fontSize: 12 }}
                name={yKeys?.[0] || "y"}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Scatter
                data={data}
                fill={chartColors[0]}
              />
            </ScatterChart>
          </ResponsiveContainer>
        );

      case "area":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey={xKey || "name"}
                className="text-xs"
                tick={{ fontSize: 12 }}
              />
              <YAxis className="text-xs" tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Legend />
              {(yKeys || Object.keys(data[0]).filter((k) => k !== (xKey || "name"))).map(
                (key, i) => (
                  <Area
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={chartColors[i % chartColors.length]}
                    fill={chartColors[i % chartColors.length]}
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                )
              )}
            </AreaChart>
          </ResponsiveContainer>
        );

      default:
        return (
          <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
            不支持的图表类型: {type}
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col gap-2 w-full max-w-2xl">
      {title && <h3 className="text-sm font-semibold">{title}</h3>}
      {renderChart()}
    </div>
  );
}
