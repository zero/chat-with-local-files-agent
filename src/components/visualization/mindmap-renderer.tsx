"use client";

import React, { useEffect, useRef, useState } from "react";

interface MindmapRendererProps {
  content: string;
}

export function MindmapRenderer({ content }: MindmapRendererProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function renderMindmap() {
      if (!svgRef.current || !content) return;

      try {
        const { Transformer } = await import("markmap-lib");
        const { Markmap } = await import("markmap-view");

        if (cancelled) return;

        const transformer = new Transformer();
        const { root } = transformer.transform(content);

        // Clear previous content
        svgRef.current.innerHTML = "";

        Markmap.create(svgRef.current, undefined, root);
        setIsLoaded(true);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "脑图渲染失败");
        }
      }
    }

    renderMindmap();

    return () => {
      cancelled = true;
    };
  }, [content]);

  if (error) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-destructive">
        {error}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">脑图</h3>
      <div className="relative min-h-[300px] w-full overflow-hidden rounded-lg border bg-background">
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
            加载中...
          </div>
        )}
        <svg
          ref={svgRef}
          className="h-full w-full"
          style={{ minHeight: "300px" }}
        />
      </div>
    </div>
  );
}
