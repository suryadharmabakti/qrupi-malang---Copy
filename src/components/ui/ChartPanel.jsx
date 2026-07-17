import React, { useEffect, useRef, useState } from "react";
import Chart from "chart.js/auto";

export default function ChartPanel({ type, data, options, className }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const [themeVersion, setThemeVersion] = useState(0);

  useEffect(() => {
    const updateTheme = () => setThemeVersion((version) => version + 1);
    window.addEventListener("qrupi-theme-change", updateTheme);
    return () => window.removeEventListener("qrupi-theme-change", updateTheme);
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current;
    const styles = getComputedStyle(document.documentElement);
    const textColor = styles.getPropertyValue("--text").trim();
    const mutedColor = styles.getPropertyValue("--muted").trim();
    const gridColor = styles.getPropertyValue("--chart-grid").trim();
    chartRef.current?.destroy();

    chartRef.current = new Chart(ctx, {
      type,
      data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        ...options,
        plugins: {
          ...options?.plugins,
          legend: {
            display: false,
            position: "bottom",
            ...options?.plugins?.legend,
            labels: { color: textColor, ...options?.plugins?.legend?.labels },
          },
          tooltip: { mode: "index", intersect: false, ...options?.plugins?.tooltip },
        },
        scales: {
          ...options?.scales,
          x: {
            ...options?.scales?.x,
            ticks: { color: mutedColor, ...options?.scales?.x?.ticks },
            grid: { color: gridColor, ...options?.scales?.x?.grid },
          },
          y: {
            ...options?.scales?.y,
            ticks: { color: mutedColor, ...options?.scales?.y?.ticks },
            grid: { color: gridColor, ...options?.scales?.y?.grid },
          },
        },
        interaction: { mode: "nearest", intersect: false },
        layout: { padding: 8 },
      },
    });

    return () => chartRef.current?.destroy();
  }, [type, JSON.stringify(data), JSON.stringify(options), themeVersion]);

  return (
    <div className={`chart-panel ${className || ""}`}>
      <canvas ref={canvasRef} />
    </div>
  );
}
