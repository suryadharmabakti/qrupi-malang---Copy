import React from "react";
import ChartPanel from "../ui/ChartPanel.jsx";
import SectionHeader from "../ui/SectionHeader.jsx";
import { buildJourneyCounts, MONTHS, STATUS } from "./dashboardUtils.js";

export default function JourneyPanel({ schools, monthAverages }) {
  const early = buildJourneyCounts(schools, [0, 1, 2, 3, 4, 5]);
  const advanced = buildJourneyCounts(schools, [6, 7, 8, 9, 10, 11]);

  return (
    <div className="dashboard-panel">
      <SectionHeader title="Perjalanan Program" description="Status kelompok sekolah pada dua semester." />
      <div className="panel-grid">
        {[
          { title: "Semester 1 · Jan–Jun", counts: early },
          { title: "Semester 2 · Jul–Des", counts: advanced },
        ].map((card) => (
          <div className="panel-card" key={card.title}>
            <h3>{card.title}</h3>
            <div className="metric-pill-grid">
              {STATUS.map((status) => (
                <div className="metric-pill" key={status}>
                  <span>{status}</span>
                  <strong>{card.counts[status]}</strong>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="panel-card chart-card stretch">
        <h3>Tren capaian bulanan</h3>
        <ChartPanel
          type="line"
          data={{
            labels: MONTHS,
            datasets: [
              {
                label: "Persentase akumulasi",
                data: monthAverages,
                borderColor: "#0f766e",
                backgroundColor: "rgba(15, 118, 110, 0.15)",
                borderWidth: 3,
                fill: true,
                tension: 0.35,
                pointRadius: 4,
              },
            ],
          }}
          options={{ scales: { y: { beginAtZero: true } } }}
        />
      </div>
    </div>
  );
}
