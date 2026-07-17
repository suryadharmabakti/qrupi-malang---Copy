import React, { useEffect, useState } from "react";
import AdminBulkUpload from "../components/admin/AdminBulkUpload.jsx";
import AdminForm from "../components/admin/AdminForm.jsx";
import AdminSummary from "../components/admin/AdminSummary.jsx";
import SchoolsTable from "../components/admin/SchoolsTable.jsx";

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const initialForm = {
  provinsi: "",
  nama_wilayah: "",
  nama_program: "Implementasi QRUPI",
  tanggal_mulai_program: "",
  tanggal_selesai_program: "",
  nama_sekolah: "",
  npsn: "",
  jenjang: "",
  status_sekolah: "",
  kecamatan: "",
  desa_kelurahan: "",
  jumlah_siswa: "",
  status_program: "Aktif",
  tahun_data: String(new Date().getFullYear()),
  bulan_data: "November",
  jumlah_siswa_dinilai: "",
  jumlah_siswa_terbiasa: "",
  jumlah_hari_aktif: "",
  catatan_bulanan: "",
};

const num = (value) => Number(value) || 0;
const percent = (value) => `${(Math.round((value || 0) * 10) / 10).toLocaleString("id-ID")} %`;

const api = async (url, options) => {
  const response = await fetch(url, options);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Permintaan gagal");
  return payload;
};

function hasValue(value) {
  return value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
}

function schoolMonths(school) {
  const MONTH_ORDER = {
    januari: 0,
    februari: 1,
    maret: 2,
    april: 3,
    mei: 4,
    juni: 5,
    juli: 6,
    agustus: 7,
    september: 8,
    oktober: 9,
    november: 10,
    desember: 11,
  };
  return MONTH_NAMES.map((name, index) => {
    const detail = school.monthlyDetails?.[name.toLowerCase()];
    if (detail) {
      if (Number.isFinite(Number(detail.persentase))) return Number(detail.persentase);
      const total = num(school.jumlah_siswa);
      return total > 0 ? (num(detail.jumlah_siswa_terbiasa) / total) * 100 : null;
    }
    const legacy = {
      0: school.nov,
      1: school.des,
      2: school.m?.[0],
      3: school.m?.[1],
      4: school.m?.[2],
      5: school.m?.[3],
      6: school.m?.[4],
      7: school.m?.[5],
    };
    return legacy[index] ?? null;
  });
}

function Field({ label, name, form, update, type = "text", textarea, required, min }) {
  return (
    <label className="field">
      <span>
        {label}
        {required && " *"}
      </span>
      {textarea ? (
        <textarea rows="3" value={form[name]} onChange={(e) => update(name, e.target.value)} />
      ) : (
        <input
          type={type}
          min={min}
          required={required}
          value={form[name]}
          onChange={(e) => update(name, e.target.value)}
        />
      )}
    </label>
  );
}

function SelectField({ label, name, options, form, update, required }) {
  return (
    <label className="field">
      <span>
        {label}
        {required && " *"}
      </span>
      <select value={form[name]} onChange={(e) => update(name, e.target.value)} required={required}>
        <option value="">Pilih</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

function RegionSelect({ label, value, onChange, items, disabled, placeholder, required }) {
  return (
    <label className="field">
      <span>
        {label}
        {required && " *"}
      </span>
      <select
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
      >
        <option value="">{placeholder}</option>
        {items.map((item) => (
          <option key={item.code} value={item.name} data-code={item.code}>
            {item.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function AdminPage() {
  const [form, setForm] = useState(initialForm);
  const [schools, setSchools] = useState([]);
  const [original, setOriginal] = useState("");
  const [regions, setRegions] = useState({ provinces: [], regencies: [], districts: [], villages: [] });
  const [message, setMessage] = useState(null);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkMessage, setBulkMessage] = useState(null);
  const [uploading, setUploading] = useState(false);

  const update = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const loadSchools = async () => {
    const data = await api("/api/schools");
    setSchools(data);
  };

  useEffect(() => {
    loadSchools();
    api("/api/regions/provinces")
      .then((result) => {
        setRegions((current) => ({ ...current, provinces: result.data }));
        const jatim = result.data.find((item) => item.name === "Jawa Timur");
        if (jatim) {
          update("provinsi", jatim.name);
          loadRegencies(jatim.code);
        }
      })
      .catch((error) => setMessage({ type: "error", text: error.message }));
  }, []);

  const loadRegencies = async (code) => {
    update("nama_wilayah", "");
    update("kecamatan", "");
    update("desa_kelurahan", "");
    const result = await api(`/api/regions/regencies/${code}`);
    setRegions((current) => ({ ...current, regencies: result.data, districts: [], villages: [] }));
  };

  const loadDistricts = async (code) => {
    update("kecamatan", "");
    update("desa_kelurahan", "");
    const result = await api(`/api/regions/districts/${code}`);
    setRegions((current) => ({ ...current, districts: result.data, villages: [] }));
  };

  const loadVillages = async (code) => {
    update("desa_kelurahan", "");
    const result = await api(`/api/regions/villages/${code}`);
    setRegions((current) => ({ ...current, villages: result.data }));
  };

  const selectRegion = (level, nextLoader) => async (event) => {
    const option = event.target.selectedOptions[0];
    update(level, event.target.value);
    if (option?.dataset.code) {
      try {
        await nextLoader(option.dataset.code);
      } catch (error) {
        setMessage({ type: "error", text: error.message });
      }
    }
  };

  const monthPct = num(form.jumlah_siswa)
    ? (num(form.jumlah_siswa_terbiasa) / num(form.jumlah_siswa)) * 100
    : 0;

  const previewAvg = () => {
    const school = schools.find((item) => item.name === (original || form.nama_sekolah));
    let values = school ? schoolMonths(school) : Array(12).fill(null);
    if (MONTH_NAMES.includes(form.bulan_data)) {
      const index = MONTH_NAMES.indexOf(form.bulan_data);
      values[index] = monthPct;
    }
    const valid = values.filter((value) => value !== null && value !== undefined && value !== "").map(Number).filter(Number.isFinite);
    return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setMessage(null);
    try {
      const saved = await api(
        original ? `/api/schools/${encodeURIComponent(original)}` : "/api/schools",
        {
          method: original ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      setOriginal(saved.name);
      setMessage({ type: "ok", text: "Data berhasil disimpan." });
      loadSchools();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  };

  const resetForm = () => {
    setForm({ ...initialForm, provinsi: form.provinsi });
    setOriginal("");
    setMessage(null);
  };

  const editSchool = async (school) => {
    try {
      const province = regions.provinces.find((item) => item.name === (school.provinsi || "Jawa Timur"));
      const regencyData = province ? await api(`/api/regions/regencies/${province.code}`) : { data: [] };
      const regency = regencyData.data.find((item) => item.name === school.nama_wilayah);
      const districtData = regency ? await api(`/api/regions/districts/${regency.code}`) : { data: [] };
      const district = districtData.data.find((item) => item.name === school.kecamatan);
      const villageData = district ? await api(`/api/regions/villages/${district.code}`) : { data: [] };

      setRegions((current) => ({
        ...current,
        regencies: regencyData.data,
        districts: districtData.data,
        villages: villageData.data,
      }));

      setForm({
        ...initialForm,
        ...school,
        nama_sekolah: school.name,
        provinsi: school.provinsi || "",
        nama_wilayah: school.nama_wilayah || "",
        kecamatan: school.kecamatan || "",
        desa_kelurahan: school.desa_kelurahan || "",
        jumlah_siswa: String(school.jumlah_siswa || ""),
      });
      setOriginal(school.name);
      setMessage(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  };

  const deleteSchool = async (school) => {
    if (!window.confirm(`Hapus ${school.name}?`)) return;
    try {
      await api(`/api/schools/${encodeURIComponent(school.name)}`, { method: "DELETE" });
      if (original === school.name) resetForm();
      loadSchools();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  };

  const uploadBulk = async () => {
    if (!bulkFile) {
      setBulkMessage({ type: "error", text: "Pilih file Excel terlebih dahulu." });
      return;
    }
    setUploading(true);
    setBulkMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", bulkFile);
      const result = await api("/api/upload-excel", { method: "POST", body: formData });
      setBulkMessage({ type: "ok", text: `Berhasil impor ${result.importedRows} baris dari ${result.importedSchools} sekolah.` });
      setBulkFile(null);
      const input = document.getElementById("bulkFile");
      if (input) input.value = "";
      loadSchools();
    } catch (error) {
      setBulkMessage({ type: "error", text: error.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="page-container admin-page">
      <div className="admin-topbar">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Input dan manajemen data</h1>
          <p className="page-copy">Form terstruktur, data sekolah, dan impor massal tanpa mengubah logika backend.</p>
        </div>
        <div className="topbar-actions">
          <a className="button ghost" href="/">Kembali ke Dashboard</a>
        </div>
      </div>

      <AdminBulkUpload
        bulkMessage={bulkMessage}
        uploading={uploading}
        onFileChange={setBulkFile}
        onUpload={uploadBulk}
      />

      <section className="admin-section admin-layout">
        <AdminForm
          form={form}
          regions={regions}
          update={update}
          selectRegion={selectRegion}
          loadRegencies={loadRegencies}
          loadDistricts={loadDistricts}
          loadVillages={loadVillages}
          Field={Field}
          SelectField={SelectField}
          RegionSelect={RegionSelect}
          MONTH_NAMES={MONTH_NAMES}
          submitForm={submitForm}
          message={message}
          resetForm={resetForm}
        />

        <AdminSummary monthPct={monthPct} previewAvg={previewAvg} percent={percent} />
      </section>

      <SchoolsTable
        schools={schools}
        editSchool={editSchool}
        deleteSchool={deleteSchool}
        percent={percent}
      />
    </div>
  );
}
