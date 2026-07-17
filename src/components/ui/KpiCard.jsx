import React from "react";

export default function KpiCard({ label, value, detail, accent = "default" }) {
  return (
    <div className={`kpi-card kpi-${accent}`}>
      <div className="kpi-content">
        <span className="kpi-label">{label}</span>
        <strong className="kpi-value">{value}</strong>
      </div>
      {detail ? <p className="kpi-detail">{detail}</p> : null}
    </div>
  );
}
