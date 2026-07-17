import React from "react";

function ResultCard({ label, value, text }) {
  return (
    <div className="result-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{text}</p>
    </div>
  );
}

export default function AdminSummary({ monthPct, previewAvg, percent }) {
  return (
    <aside className="admin-summary">
      <div className="card summary-card">
        <h3>Hasil perhitungan</h3>
        <ResultCard label="Persentase bulan ini" value={percent(monthPct)} text="Siswa terbiasa dibagi jumlah siswa." />
        <ResultCard label="Perkiraan rata-rata" value={percent(previewAvg())} text="Rata-rata total termasuk perubahan bulan ini." />
      </div>
    </aside>
  );
}
