import React from "react";
import ChartPanel from "../ui/ChartPanel.jsx";
import KpiCard from "../ui/KpiCard.jsx";
import SectionHeader from "../ui/SectionHeader.jsx";
import { MONTHS, COLORS, numberId, percent } from "./dashboardUtils.js";

export default function OverviewPanel({ month, setMonth, counts, monthAverages, top, visibleSchools, districts, students, period, areaLabel }) {
  return (
    <div className="dashboard-panel">
      <SectionHeader
        title="Ringkasan"
        description="Capaian bulanan, komposisi status, dan sekolah terbaik."
        actions={
          <div className="compact-actions">
            <label className="select-label">
              Bulan
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {MONTHS.map((monthShort, index) => (
                  <option key={monthShort} value={index}>{monthShort}</option>
                ))}
              </select>
            </label>
          </div>
        }
      />
      <div className="panel-grid">
        <div className="panel-card">
          <h3>Ringkasan wilayah</h3>
          <p className="panel-copy">{numberId(visibleSchools.length)} sekolah · {numberId(districts)} kecamatan · {numberId(students)} siswa tercatat.</p>
          <div className="summary-info">
            <span>{areaLabel}</span>
            <strong>{period.long}</strong>
          </div>
        </div>
        <div className="panel-card chart-card">
          <h3>Status sekolah bulan {MONTHS[month]}</h3>
          <ChartPanel
            type="doughnut"
            data={{
              labels: Object.keys(counts),
              datasets: [{ data: Object.values(counts), backgroundColor: COLORS, borderWidth: 0 }],
            }}
            options={{ cutout: "70%", plugins: { legend: { position: "bottom", labels: { boxWidth: 10 } } } }}
          />
        </div>
      </div>
      <div className="section-subtitle">KPI utama</div>
      <div className="kpi-grid">
        <KpiCard label="Sekolah" value={numberId(visibleSchools.length)} detail="Total sekolah yang terdaftar" />
        <KpiCard label="Kecamatan" value={numberId(districts)} detail="Wilayah tercover" />
        <KpiCard label="Siswa" value={numberId(students)} detail="Jumlah siswa yang tercatat" />
        <KpiCard label="Periode terakhir" value={period.short} detail="Rentang data tersedia" />
      </div>
      <div className="section-subtitle">Sekolah terbaik</div>
      <div className="ranking-grid">
        {top.map((school, index) => (
          <div className="ranking-card" key={school.name || index}>
            <div>
              <span className="rank-badge">#{index + 1}</span>
              <strong>{school.name}</strong>
              <small>{school.kecamatan || "–"}</small>
            </div>
            <span>{percent(school.average)}</span>
          </div>
        ))}
      </div>
      <div className="info-note">Sekolah terbaik diurutkan berdasarkan rata-rata capaian bulanan.</div>
    </div>
  );
}
