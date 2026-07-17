import React from "react";

export default function AdminForm({ form, regions, update, selectRegion, submitForm, message, resetForm, Field, SelectField, RegionSelect, MONTH_NAMES, loadRegencies, loadDistricts, loadVillages }) {
  return (
    <form className="card admin-form" onSubmit={submitForm}>
      <div className="section-block">
        <div className="section-title">
          <p className="section-eyebrow">Form sekolah</p>
          <h2>Data bulanan sekolah</h2>
        </div>
        <div className="form-grid">
          <RegionSelect
            label="Provinsi"
            value={form.provinsi}
            items={regions.provinces}
            placeholder="Pilih provinsi"
            required
            onChange={selectRegion("provinsi", loadRegencies)}
          />
          <RegionSelect
            label="Kabupaten/Kota"
            value={form.nama_wilayah}
            items={regions.regencies}
            placeholder="Pilih kabupaten/kota"
            disabled={!form.provinsi}
            required
            onChange={selectRegion("nama_wilayah", loadDistricts)}
          />
          <Field label="Nama Sekolah" name="nama_sekolah" form={form} update={update} required />
          <Field label="NPSN" name="npsn" form={form} update={update} />
          <SelectField label="Jenjang" name="jenjang" options={["SD", "SMP", "SMA", "SMK"]} form={form} update={update} />
          <SelectField label="Status Sekolah" name="status_sekolah" options={["Negeri", "Swasta"]} form={form} update={update} />
          <RegionSelect
            label="Kecamatan"
            value={form.kecamatan}
            items={regions.districts}
            placeholder="Pilih kecamatan"
            disabled={!form.nama_wilayah}
            required
            onChange={selectRegion("kecamatan", loadVillages)}
          />
          <RegionSelect
            label="Desa/Kelurahan"
            value={form.desa_kelurahan}
            items={regions.villages}
            placeholder="Pilih desa/kelurahan"
            disabled={!form.kecamatan}
            onChange={(e) => update("desa_kelurahan", e.target.value)}
          />
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">
          <p className="section-eyebrow">Periode dan hasil</p>
          <h2>Detail input bulanan</h2>
        </div>
        <div className="form-grid">
          <Field label="Tahun Data" name="tahun_data" form={form} update={update} type="number" required />
          <SelectField label="Bulan Data" name="bulan_data" options={MONTH_NAMES} form={form} update={update} required />
          <Field label="Jumlah Siswa" name="jumlah_siswa" type="number" form={form} update={update} required min="1" />
          <Field label="Jumlah Siswa Terbiasa" name="jumlah_siswa_terbiasa" type="number" form={form} update={update} required min="0" />
          <Field label="Jumlah Siswa Dinilai" name="jumlah_siswa_dinilai" type="number" form={form} update={update} />
          <Field label="Jumlah Hari Aktif" name="jumlah_hari_aktif" type="number" form={form} update={update} />
          <Field label="Catatan Bulanan" name="catatan_bulanan" textarea form={form} update={update} />
        </div>
      </div>

      {message && <div className={`alert ${message.type}`}>{message.text}</div>}

      <div className="form-actions">
        <button className="button primary" type="submit">Simpan</button>
        <button className="button ghost" type="button" onClick={resetForm}>Reset</button>
      </div>
    </form>
  );
}
