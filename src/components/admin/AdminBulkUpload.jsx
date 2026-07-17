import React from "react";

export default function AdminBulkUpload({ bulkMessage, uploading, onFileChange, onUpload }) {
  return (
    <section className="admin-section bulk-section">
      <div className="bulk-card">
        <div>
          <h2>Impor data Excel</h2>
          <p className="panel-copy">Unggah template Excel untuk menambahkan atau memperbarui data sekolah secara massal.</p>

          <div className="compact-actions">
            <a className="button secondary" href="/Template_Input_Massal_QRUPI.xlsx" download>Unduh template</a>
          </div>
        </div>
        <div className="bulk-actions">
          <input
            id="bulkFile"
            type="file"
            accept=".xlsx"
            onChange={(e) => onFileChange(e.target.files?.[0] || null)}
          />
          <button type="button" className="button primary" onClick={onUpload} disabled={uploading}>
            {uploading ? "Mengimpor..." : "Impor Excel"}
          </button>
        </div>
      </div>
      {bulkMessage && <div className={`alert ${bulkMessage.type}`}>{bulkMessage.text}</div>}
    </section>
  );
}
