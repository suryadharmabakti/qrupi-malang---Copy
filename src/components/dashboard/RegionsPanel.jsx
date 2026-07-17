import React, { useMemo } from "react";
import ChartPanel from "../ui/ChartPanel.jsx";
import SectionHeader from "../ui/SectionHeader.jsx";
import { MONTHS, numberId, percent, hasValue, schoolMonths } from "./dashboardUtils.js";

export default function RegionsPanel({ schools }) {
  const names = useMemo(() => [...new Set(schools.map((school) => school.kecamatan).filter(Boolean))].sort(), [schools]);
  const rows = useMemo(
    () =>
      names.map((name) => {
        const list = schools.filter((school) => school.kecamatan === name);
        const monthly = MONTHS.map((_, index) => {
          const values = list
            .map((school) => schoolMonths(school)[index])
            .filter(hasValue)
            .map(Number);
          return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
        });
        const avg = list.length ? list.reduce((sum, school) => sum + Number(school.average), 0) / list.length : 0;
        return { name, list, monthly, avg };
      }),
    [names, schools],
  );

  return (
    <div className="dashboard-panel">
      <SectionHeader title="Wilayah" description="Ringkasan per kecamatan dan tren capaian." />
      <div className="region-grid">
        {rows.map((row) => (
          <div className="region-card" key={row.name}>
            <span>{row.name}</span>
            <strong>{numberId(row.list.length)}</strong>
            <small>{percent(row.avg)}</small>
          </div>
        ))}
      </div>
      <div className="panel-card chart-card stretch">
        <h3>Tren per kecamatan</h3>
        <ChartPanel
          type="line"
          data={{
            labels: MONTHS,
            datasets: rows.slice(0, 5).map((row, index) => ({
              label: row.name,
              data: row.monthly,
              borderColor: ["#2563eb", "#0f766e", "#f59e0b", "#7c3aed", "#dc2626"][index],
              tension: 0.35,
              spanGaps: false,
            })),
          }}
          options={{ scales: { y: { beginAtZero: true } } }}
        />
      </div>
      <div className="panel-card stretch">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Kecamatan</th>
                <th>Sekolah</th>
                {MONTHS.map((month) => (<th key={month}>{month}</th>))}
                <th>Rata-rata</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td>{numberId(row.list.length)}</td>
                  {row.monthly.map((value, index) => (
                    <td key={index}>{value == null ? "–" : percent(value)}</td>
                  ))}
                  <td>{percent(row.avg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
