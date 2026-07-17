import React, { useMemo, useState } from "react";
import ChartPanel from "../ui/ChartPanel.jsx";
import SectionHeader from "../ui/SectionHeader.jsx";
import StatusBadge from "../ui/StatusBadge.jsx";
import { MONTHS, percent, schoolMonths, hasValue } from "./dashboardUtils.js";

export default function SchoolsPanel({ schools }) {
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState("ALL");
  const [selected, setSelected] = useState(null);

  const districts = useMemo(() => [...new Set(schools.map((school) => school.kecamatan).filter(Boolean))].sort(), [schools]);

  const filtered = useMemo(
    () =>
      schools.filter((school) =>
        (district === "ALL" || school.kecamatan === district) &&
        school.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [schools, district, query],
  );

  const selectedSchool = selected ? schools.find((school) => school.name === selected) : null;

  return (
    <div className="dashboard-panel">
      <SectionHeader title="Data Sekolah" description="Cari, filter, dan lihat detail sekolah." />
      <div className="table-tools">
        <input
          className="search-input"
          placeholder="Cari nama sekolah..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select value={district} onChange={(e) => setDistrict(e.target.value)}>
          <option value="ALL">Semua kecamatan</option>
          {districts.map((name) => (<option key={name} value={name}>{name}</option>))}
        </select>
      </div>
      <div className="school-explorer">
        <div className="table-scroll small-table">
          <table className="data-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Sekolah</th>
                <th>Kecamatan</th>
                <th>Status</th>
                <th>Rata-rata</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((school, index) => (
                <tr
                  key={school.name}
                  className={selected === school.name ? "selected-row" : ""}
                  onClick={() => setSelected(school.name)}
                >
                  <td>{index + 1}</td>
                  <td>{school.name}</td>
                  <td>{school.kecamatan || "–"}</td>
                  <td><StatusBadge value={school.average} /></td>
                  <td>{percent(school.average)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <aside className="school-detail-panel">
          {selectedSchool ? (
            <>
              <h3>{selectedSchool.name}</h3>
              <div className="detail-meta">
                <span>{selectedSchool.kecamatan || "–"}</span>
                <StatusBadge value={selectedSchool.average} />
              </div>
              <div className="detail-score">{percent(selectedSchool.average)}</div>
              <div className="detail-chart">
                <ChartPanel
                  type="line"
                  data={{
                    labels: MONTHS,
                    datasets: [
                      {
                        data: schoolMonths(selectedSchool),
                        borderColor: "#2563eb",
                        backgroundColor: "rgba(37, 99, 235, 0.12)",
                        fill: true,
                        tension: 0.35,
                        pointRadius: 3,
                      },
                    ],
                  }}
                  options={{ scales: { y: { beginAtZero: true } } }}
                />
              </div>
              <div className="detail-notes">
                {selectedSchool.noteJanJun || selectedSchool.noteRtf || "Belum ada catatan sekolah."}
              </div>
            </>
          ) : (
            <div className="empty-state-card">Pilih baris sekolah untuk melihat detail tren dan catatan.</div>
          )}
        </aside>
      </div>
    </div>
  );
}
