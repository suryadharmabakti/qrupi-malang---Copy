import React from "react";

export default function SchoolsTable({ schools, editSchool, deleteSchool, percent }) {
  return (
    <section className="admin-section schools-section">
      <div className="card table-card">
        <div className="section-block">
          <div className="section-title">
            <p className="section-eyebrow">Ringkasan sekolah</p>
            <h2>Daftar sekolah</h2>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Sekolah</th>
                  <th>Kecamatan</th>
                  <th>Siswa</th>
                  <th>Bulan terisi</th>
                  <th>Rata-rata</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {schools.map((school, index) => (
                  <tr key={school.name}>
                    <td>{index + 1}</td>
                    <td>{school.name}</td>
                    <td>{school.kecamatan || "–"}</td>
                    <td>{new Intl.NumberFormat("id-ID").format(school.jumlah_siswa)}</td>
                    <td>{school.monthlyDetails ? Object.keys(school.monthlyDetails).length : 0}</td>
                    <td>{percent(school.average)}</td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="table-button" onClick={() => editSchool(school)}>Edit</button>
                        <button type="button" className="table-button danger" onClick={() => deleteSchool(school)}>Hapus</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
