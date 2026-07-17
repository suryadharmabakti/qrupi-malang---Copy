import React from "react";
import SectionHeader from "../ui/SectionHeader.jsx";
import { validValues, percent } from "./dashboardUtils.js";

export default function ReportsPanel({ schools }) {
  const strong = schools.filter((school) => Number(school.average) >= 40);
  const growing = schools.filter((school) => Number(school.average) >= 15 && Number(school.average) < 40);
  const support = schools.filter((school) => Number(school.average) < 15);
  const active = schools.filter((school) => validValues(school).some((value) => value > 0));

  return (
    <div className="dashboard-panel">
      <SectionHeader title="Laporan" description="Tinjauan kategori dan rekomendasi tindak lanjut." />
      <div className="report-grid">
        {[
          { label: "Terbiasa kuat", value: strong.length, description: "Contoh sekolah dengan praktik baik." },
          { label: "Mulai terbentuk", value: growing.length, description: "Sekolah dengan peningkatan awal." },
          { label: "Perlu pendampingan", value: support.length, description: "Prioritas bagi sekolah rentan." },
          { label: "Pernah aktif", value: active.length, description: "Sekolah yang pernah tercatat aktif." },
        ].map((item) => (
          <div className="report-card" key={item.label}>
            <strong>{item.value}</strong>
            <h3>{item.label}</h3>
            <p>{item.description}</p>
          </div>
        ))}
      </div>
      <div className="panel-card stretch">
        <h3>Rekomendasi tindak lanjut</h3>
        <ol className="actions-list">
          <li><strong>Replikasi praktik baik</strong> - dukung sekolah kuat sebagai contoh.</li>
          <li><strong>Pendampingan terarah</strong> - prioritaskan sekolah dengan capaian rendah.</li>
          <li><strong>Jaga input data</strong> - perbarui catatan bulanan untuk analisis akurat.</li>
        </ol>
      </div>
    </div>
  );
}
