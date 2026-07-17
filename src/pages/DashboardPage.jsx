import React, { useEffect, useMemo, useState } from "react";
import OverviewPanel from "../components/dashboard/OverviewPanel.jsx";
import JourneyPanel from "../components/dashboard/JourneyPanel.jsx";
import RegionsPanel from "../components/dashboard/RegionsPanel.jsx";
import SchoolsPanel from "../components/dashboard/SchoolsPanel.jsx";
import ReportsPanel from "../components/dashboard/ReportsPanel.jsx";
import { latestInputMonth, aggregateMonth, periodSummary, schoolMonths, hasValue, statusFor, STATUS } from "../components/dashboard/dashboardUtils.js";

const api = async (url, options) => {
  const response = await fetch(url, options);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Permintaan gagal");
  return payload;
};

export default function DashboardPage() {
  const [schools, setSchools] = useState([]);
  const [page, setPage] = useState("overview");
  const [month, setMonth] = useState(new Date().getMonth());
  const [province, setProvince] = useState("ALL");
  const [regency, setRegency] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api("/api/schools")
      .then((data) => {
        setSchools(data);
        setMonth(latestInputMonth(data));
      })
      .finally(() => setLoading(false));
  }, []);

  const provinces = useMemo(
    () => [...new Set(schools.map((school) => school.provinsi).filter(Boolean))].sort(),
    [schools],
  );

  const regencies = useMemo(
    () =>
      [...new Set(schools.filter((school) => province === "ALL" || school.provinsi === province).map((school) => school.nama_wilayah).filter(Boolean))].sort(),
    [schools, province],
  );

  const visibleSchools = useMemo(
    () =>
      schools.filter(
        (school) =>
          (province === "ALL" || school.provinsi === province) &&
          (regency === "ALL" || school.nama_wilayah === regency),
      ),
    [schools, province, regency],
  );

  const districts = useMemo(
    () => new Set(visibleSchools.map((school) => school.kecamatan).filter(Boolean)).size,
    [visibleSchools],
  );

  const students = useMemo(
    () => visibleSchools.reduce((sum, school) => sum + Number(school.jumlah_siswa || 0), 0),
    [visibleSchools],
  );

  const monthAverages = useMemo(
    () => Array.from({ length: 12 }, (_, index) => aggregateMonth(visibleSchools, index)),
    [visibleSchools],
  );

  const counts = useMemo(() => {
    const result = Object.fromEntries(STATUS.map((status) => [status, 0]));
    visibleSchools.forEach((school) => {
      const value = schoolMonths(school)[month];
      if (hasValue(value)) result[statusFor(Number(value))] += 1;
    });
    return result;
  }, [visibleSchools, month]);

  const top = useMemo(
    () => [...visibleSchools].sort((a, b) => Number(b.average || 0) - Number(a.average || 0)).slice(0, 8),
    [visibleSchools],
  );

  const period = useMemo(() => periodSummary(visibleSchools), [visibleSchools]);
  const areaLabel = regency !== "ALL" ? regency : province !== "ALL" ? province : "Seluruh Wilayah";

  const pages = [
    { id: "overview", label: "Ringkasan" },
    { id: "journey", label: "Perjalanan" },
    { id: "regions", label: "Wilayah" },
    { id: "schools", label: "Sekolah" },
    { id: "reports", label: "Laporan" },
  ];

  if (loading) {
    return <div className="page-loader">Memuat dashboard...</div>;
  }

  return (
    <div className="page-container dashboard-page">
      <div className="dashboard-topbar">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1>Profil implementasi QRUPI</h1>
          <p className="page-copy">Ringkasan capaian sekolah, wilayah, dan tren program dalam satu tampilan modern.</p>
        </div>
        <div className="topbar-actions">
          <div className="filter-pill">Area: {areaLabel}</div>
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              setLoading(true);
              api("/api/schools").then((data) => setSchools(data)).finally(() => setLoading(false));
            }}
          >
            Refresh
          </button>
          <a className="button ghost" href="/admin">Input Data</a>
        </div>
      </div>
      <div className="dashboard-shell">
        <aside className="dashboard-sidebar">
          <div className="sidebar-brand">
            <span>QRUPI</span>
            <small>Malang</small>
          </div>
          <nav className="sidebar-nav">
            {pages.map((item) => (
              <button
                key={item.id}
                className={page === item.id ? "nav-item active" : "nav-item"}
                onClick={() => setPage(item.id)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="sidebar-section">
            <p className="sidebar-label">Filter wilayah</p>
            <select value={province} onChange={(e) => { setProvince(e.target.value); setRegency("ALL"); }}>
              <option value="ALL">Semua provinsi</option>
              {provinces.map((item) => (<option key={item} value={item}>{item}</option>))}
            </select>
            <select value={regency} onChange={(e) => setRegency(e.target.value)}>
              <option value="ALL">Semua kabupaten/kota</option>
              {regencies.map((item) => (<option key={item} value={item}>{item}</option>))}
            </select>
          </div>
          <div className="sidebar-note">
            <strong>Periode data</strong>
            <p>{period.long}</p>
          </div>
        </aside>
        <main className="dashboard-main">
          <div className="page-tabs">
            {pages.map((item) => (
              <button
                key={item.id}
                className={page === item.id ? "tab-button active" : "tab-button"}
                onClick={() => setPage(item.id)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </div>
          <section className="dashboard-content">
            {page === "overview" && (
              <OverviewPanel
                month={month}
                setMonth={setMonth}
                counts={counts}
                monthAverages={monthAverages}
                top={top}
                visibleSchools={visibleSchools}
                districts={districts}
                students={students}
                period={period}
                areaLabel={areaLabel}
              />
            )}
            {page === "journey" && <JourneyPanel schools={visibleSchools} monthAverages={monthAverages} />}
            {page === "regions" && <RegionsPanel schools={visibleSchools} />}
            {page === "schools" && <SchoolsPanel schools={visibleSchools} />}
            {page === "reports" && <ReportsPanel schools={visibleSchools} />}
          </section>
        </main>
      </div>
    </div>
  );
}
