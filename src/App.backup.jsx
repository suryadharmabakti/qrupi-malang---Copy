import React, { useEffect, useMemo, useRef, useState } from "react";
import Chart from "chart.js/auto";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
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
const STATUS = [
  "Terbiasa Kuat",
  "Mulai Terbentuk",
  "Butuh Pendampingan",
  "Belum Terbentuk",
];
const COLORS = ["#0f766e", "#2563eb", "#f59e0b", "#475569"];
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
const numberId = (value) => new Intl.NumberFormat("id-ID").format(value || 0);
const percent = (value) =>
  `${(Math.round((value || 0) * 10) / 10).toLocaleString("id-ID")}%`;
const schoolMonths = (school) =>
  MONTH_NAMES.map((name, index) => {
    const detail = school.monthlyDetails?.[name.toLowerCase()];
    if (detail) {
      if (Number.isFinite(Number(detail.persentase)))
        return Number(detail.persentase);
      const total = num(school.jumlah_siswa);
      return total > 0
        ? (num(detail.jumlah_siswa_terbiasa) / total) * 100
        : null;
    }
    const legacy = {
      0: school.m?.[0],
      1: school.m?.[1],
      2: school.m?.[2],
      3: school.m?.[3],
      4: school.m?.[4],
      5: school.m?.[5],
      10: school.nov,
      11: school.des,
    };
    return legacy[index] ?? null;
  });
const validValues = (school) =>
  schoolMonths(school)
    .filter((v) => v !== null && v !== undefined && v !== "")
    .map(Number)
    .filter(Number.isFinite);
const statusFor = (value) =>
  value >= 40
    ? STATUS[0]
    : value >= 15
      ? STATUS[1]
      : value > 0
        ? STATUS[2]
        : STATUS[3];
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
const hasValue = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value));
function aggregateMonth(schools, index) {
  const key = MONTH_NAMES[index].toLowerCase();
  const raw = schools
    .map((s) => ({
      detail: s.monthlyDetails?.[key],
      total: num(s.jumlah_siswa),
    }))
    .filter((x) => x.detail && x.total > 0);
  if (raw.length) {
    const totalStudents = raw.reduce((sum, x) => sum + x.total, 0);
    const accustomed = raw.reduce(
      (sum, x) => sum + num(x.detail.jumlah_siswa_terbiasa),
      0,
    );
    return totalStudents ? (accustomed / totalStudents) * 100 : null;
  }
  const values = schools
    .map((s) => schoolMonths(s)[index])
    .filter(hasValue)
    .map(Number);
  return values.length
    ? values.reduce((a, b) => a + b, 0) / values.length
    : null;
}

function periodSummary(schools) {
  const periods = [];
  schools.forEach((s) =>
    Object.entries(s.monthlyDetails || {}).forEach(([month, detail]) => {
      const monthIndex = MONTH_ORDER[month.toLowerCase()],
        year = Number(detail.tahun_data);
      if (monthIndex !== undefined && year)
        periods.push({
          month: monthIndex,
          year,
          value: year * 12 + monthIndex,
        });
    }),
  );
  if (!periods.length) return { long: "Belum ada periode", short: "–" };
  periods.sort((a, b) => a.value - b.value);
  const first = periods[0],
    last = periods[periods.length - 1];
  const firstText = `${MONTH_NAMES[first.month]} ${first.year}`;
  const lastText = `${MONTH_NAMES[last.month]} ${last.year}`;
  return {
    long: first.value === last.value ? firstText : `${firstText} – ${lastText}`,
    short:
      first.value === last.value
        ? `${MONTH_NAMES[first.month].slice(0, 3)} ${first.year}`
        : `${MONTH_NAMES[first.month].slice(0, 3)} ${first.year}–${MONTH_NAMES[last.month].slice(0, 3)} ${last.year}`,
  };
}
function latestInputMonth(schools) {
  const periods = [];
  schools.forEach((s) =>
    Object.entries(s.monthlyDetails || {}).forEach(([month, detail]) => {
      const index = MONTH_ORDER[month.toLowerCase()],
        year = Number(detail.tahun_data);
      if (index !== undefined && year)
        periods.push({ index, value: year * 12 + index });
    }),
  );
  return periods.length
    ? periods.sort((a, b) => b.value - a.value)[0].index
    : new Date().getMonth();
}

async function api(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Permintaan gagal.");
  return result;
}

function ChartCanvas({ type, data, options }) {
  const ref = useRef(null);
  useEffect(() => {
    const chart = new Chart(ref.current, {
      type,
      data,
      options: { responsive: true, maintainAspectRatio: false, ...options },
    });
    return () => chart.destroy();
  }, [type, JSON.stringify(data)]);
  return <canvas ref={ref} />;
}

function Dashboard() {
  const [schools, setSchools] = useState([]);
  const [month, setMonth] = useState(new Date().getMonth());
  const [page, setPage] = useState("overview");
  const [province, setProvince] = useState("ALL");
  const [regency, setRegency] = useState("ALL");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api("/api/schools")
      .then((data) => {
        setSchools(data);
        setMonth(latestInputMonth(data));
      })
      .finally(() => setLoading(false));
  }, []);

  const provinces = useMemo(
    () => [...new Set(schools.map((s) => s.provinsi).filter(Boolean))].sort(),
    [schools],
  );
  const regencies = useMemo(
    () =>
      [
        ...new Set(
          schools
            .filter((s) => province === "ALL" || s.provinsi === province)
            .map((s) => s.nama_wilayah)
            .filter(Boolean),
        ),
      ].sort(),
    [schools, province],
  );
  const visibleSchools = useMemo(
    () =>
      schools.filter(
        (s) =>
          (province === "ALL" || s.provinsi === province) &&
          (regency === "ALL" || s.nama_wilayah === regency),
      ),
    [schools, province, regency],
  );
  const districts = useMemo(
    () => new Set(visibleSchools.map((s) => s.kecamatan).filter(Boolean)).size,
    [visibleSchools],
  );
  const students = useMemo(
    () => visibleSchools.reduce((sum, s) => sum + num(s.jumlah_siswa), 0),
    [visibleSchools],
  );
  const monthAverages = useMemo(
    () => MONTHS.map((_, i) => aggregateMonth(visibleSchools, i)),
    [visibleSchools],
  );
  const counts = useMemo(() => {
    const result = Object.fromEntries(STATUS.map((s) => [s, 0]));
    visibleSchools.forEach((s) => {
      const value = schoolMonths(s)[month];
      if (hasValue(value)) result[statusFor(Number(value))]++;
    });
    return result;
  }, [visibleSchools, month]);
  const top = useMemo(
    () =>
      [...visibleSchools]
        .sort((a, b) => num(b.average) - num(a.average))
        .slice(0, 8),
    [visibleSchools],
  );
  const period = periodSummary(visibleSchools);
  const schoolsInMonth = STATUS.reduce(
    (sum, status) => sum + counts[status],
    0,
  );
  const areaLabel =
    regency !== "ALL"
      ? regency
      : province !== "ALL"
        ? province
        : "Seluruh Wilayah";

  if (loading) return <div className="loading">Memuat dashboard...</div>;
  return (
    <div className="dashboard-shell">
      <header className="topbar">
        <div>
          <strong>QRUPI × Kota Malang</strong>
          <span>Dashboard implementasi</span>
        </div>
        <a className="button light" href="/admin">
          Input Data
        </a>
      </header>
      <nav className="dashboard-nav">
        {[
          ["overview", "Ringkasan"],
          ["journey", "Perjalanan Program"],
          ["regions", "Wilayah"],
          ["schools", "Data Sekolah"],
          ["reports", "Laporan"],
        ].map(([id, label]) => (
          <button
            className={page === id ? "active" : ""}
            onClick={() => setPage(id)}
            key={id}
          >
            {label}
          </button>
        ))}
      </nav>
      <section className="global-filter">
        <div>
          <b>Wilayah dashboard</b>
          <span>Semua ringkasan mengikuti wilayah yang dipilih.</span>
        </div>
        <select
          value={province}
          onChange={(e) => {
            setProvince(e.target.value);
            setRegency("ALL");
          }}
        >
          <option value="ALL">Semua provinsi</option>
          {provinces.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select value={regency} onChange={(e) => setRegency(e.target.value)}>
          <option value="ALL">Semua kabupaten/kota</option>
          {regencies.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </section>
      <main className="page-wrap">
        <section className="hero">
          <div className="pill">Data siswa terbiasa · {period.long}</div>
          <h1>Evaluasi Visual Implementasi Qrupi · {areaLabel}</h1>
          <p>
            {numberId(visibleSchools.length)} sekolah · {numberId(districts)}{" "}
            kecamatan · {numberId(students)} jumlah siswa tercatat.
          </p>
          <div className="kpis">
            <Kpi value={numberId(visibleSchools.length)} label="Sekolah" />
            <Kpi value={numberId(districts)} label="Kecamatan" />
            <Kpi value={numberId(students)} label="Jumlah siswa" />
            <Kpi value={period.short} label="Periode data" />
          </div>
        </section>
        {page === "overview" && (
          <>
            <section className="two-col section-gap">
              <div className="card">
                <h2>Distribusi status siswa terbiasa</h2>
                <p className="muted">
                  Komposisi {schoolsInMonth} sekolah yang memiliki data bulan{" "}
                  {MONTHS[month]}. Sekolah tanpa data tidak ikut dihitung.
                </p>
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                >
                  {MONTHS.map((m, i) => (
                    <option value={i} key={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <div className="metrics">
                  {STATUS.map((s, i) => (
                    <div className="mini-metric" key={s}>
                      <b style={{ color: COLORS[i] }}>{counts[s]}</b>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
                <div className="chart">
                  <ChartCanvas
                    type="doughnut"
                    data={{
                      labels: STATUS,
                      datasets: [
                        {
                          data: STATUS.map((s) => counts[s]),
                          backgroundColor: COLORS,
                          borderWidth: 0,
                        },
                      ],
                    }}
                    options={{
                      cutout: "68%",
                      plugins: { legend: { position: "bottom" } },
                    }}
                  />
                </div>
              </div>
              <div className="card">
                <h2>Arah perkembangan seluruh sekolah</h2>
                <p className="muted">
                  Persentase akumulasi dihitung dari total siswa terbiasa dibagi
                  total siswa pada sekolah yang mengisi bulan tersebut.
                </p>
                <div className="chart tall">
                  <ChartCanvas
                    type="line"
                    data={{
                      labels: MONTHS,
                      datasets: [
                        {
                          data: monthAverages,
                          label: "Persentase akumulasi",
                          borderColor: "#2563eb",
                          backgroundColor: "#2563eb18",
                          borderWidth: 3,
                          pointRadius: 5,
                          pointHoverRadius: 7,
                          fill: true,
                          tension: 0.4,
                          spanGaps: true,
                        },
                      ],
                    }}
                    options={{
                      plugins: { legend: { display: false } },
                      scales: { y: { beginAtZero: true } },
                    }}
                  />
                </div>
              </div>
            </section>
            <section className="card section-gap">
              <h2>Sekolah capaian terbaik</h2>
              <div className="rank-grid">
                {top.map((s, i) => (
                  <div className="rank" key={s.name}>
                    <i>{i + 1}</i>
                    <div>
                      <b>{s.name}</b>
                      <span>{s.kecamatan || "–"}</span>
                    </div>
                    <strong>{percent(s.average)}</strong>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
        {page === "journey" && (
          <Journey schools={visibleSchools} monthAverages={monthAverages} />
        )}
        {page === "regions" && <Regions schools={visibleSchools} />}
        {page === "schools" && <SchoolExplorer schools={visibleSchools} />}
        {page === "reports" && <Reports schools={visibleSchools} />}
      </main>
    </div>
  );
}

function Journey({ schools, monthAverages }) {
  const phase = (indexes) => {
    const values = schools
      .map((s) => {
        const v = indexes
          .map((i) => schoolMonths(s)[i])
          .filter(hasValue)
          .map(Number);
        return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
      })
      .filter(hasValue);
    return Object.fromEntries(
      STATUS.map((st) => [
        st,
        values.filter((v) => statusFor(v) === st).length,
      ]),
    );
  };
  const early = phase([0, 1, 2, 3, 4, 5]),
    advanced = phase([6, 7, 8, 9, 10, 11]);
  return (
    <div className="feature-page">
      <section className="two-col section-gap">
        <PhaseCard title="Semester 1 · Januari–Juni" counts={early} />
        <PhaseCard title="Semester 2 · Juli–Desember" counts={advanced} />
      </section>
      <section className="card section-gap">
        <h2>Perjalanan bulanan program</h2>
        <p className="muted">
          Perubahan akumulasi siswa terbiasa sepanjang Januari–Desember.
        </p>
        <div className="chart tall">
          <ChartCanvas
            type="line"
            data={{
              labels: MONTHS,
              datasets: [
                {
                  label: "Persentase akumulasi",
                  data: monthAverages,
                  borderColor: "#0f766e",
                  backgroundColor: "#0f766e18",
                  borderWidth: 3,
                  pointRadius: 5,
                  pointHoverRadius: 7,
                  fill: true,
                  tension: 0.4,
                  spanGaps: true,
                },
              ],
            }}
            options={{ scales: { y: { beginAtZero: true } } }}
          />
        </div>
      </section>
    </div>
  );
}

function PhaseCard({ title, counts }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <div className="metrics phase-metrics">
        {STATUS.map((st, i) => (
          <div className="mini-metric" key={st}>
            <b style={{ color: COLORS[i] }}>{counts[st]}</b>
            <span>{st}</span>
          </div>
        ))}
      </div>
      <div className="chart">
        <ChartCanvas
          type="doughnut"
          data={{
            labels: STATUS,
            datasets: [
              {
                data: STATUS.map((s) => counts[s]),
                backgroundColor: COLORS,
                borderWidth: 0,
              },
            ],
          }}
          options={{
            cutout: "65%",
            plugins: { legend: { position: "bottom" } },
          }}
        />
      </div>
    </div>
  );
}

function Regions({ schools }) {
  const names = [
    ...new Set(schools.map((s) => s.kecamatan).filter(Boolean)),
  ].sort();
  const rows = names.map((name) => {
    const list = schools.filter((s) => s.kecamatan === name);
    const monthly = MONTHS.map((_, i) => {
      const values = list
        .map((s) => schoolMonths(s)[i])
        .filter((v) => v !== null && v !== undefined && v !== "")
        .map(Number);
      return values.length
        ? values.reduce((a, b) => a + b, 0) / values.length
        : null;
    });
    const avg = list.length
      ? list.reduce((a, s) => a + num(s.average), 0) / list.length
      : 0;
    return { name, list, monthly, avg };
  });
  return (
    <div className="feature-page">
      <section className="region-cards section-gap">
        {rows.map((r) => (
          <div className="card region-card" key={r.name}>
            <span>{r.name}</span>
            <strong>{r.list.length}</strong>
            <small>sekolah · rata-rata {percent(r.avg)}</small>
          </div>
        ))}
      </section>
      <section className="card section-gap">
        <h2>Arah perkembangan per kecamatan</h2>
        <div className="chart tall">
          <ChartCanvas
            type="line"
            data={{
              labels: MONTHS,
              datasets: rows.map((r, i) => ({
                label: r.name,
                data: r.monthly,
                borderColor: [
                  "#2563eb",
                  "#0f766e",
                  "#f59e0b",
                  "#7c3aed",
                  "#dc2626",
                ][i % 5],
                tension: 0.35,
                spanGaps: false,
              })),
            }}
            options={{ scales: { y: { beginAtZero: true } } }}
          />
        </div>
      </section>
      <section className="card section-gap">
        <h2>Ringkasan angka per kecamatan</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Kecamatan</th>
                <th>Sekolah</th>
                {MONTHS.map((m) => (
                  <th key={m}>{m}</th>
                ))}
                <th>Rata-rata</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name}>
                  <td>
                    <b>{r.name}</b>
                  </td>
                  <td>{r.list.length}</td>
                  {r.monthly.map((v, i) => (
                    <td key={i}>{v == null ? "–" : percent(v)}</td>
                  ))}
                  <td>
                    <b>{percent(r.avg)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function SchoolExplorer({ schools }) {
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState("ALL");
  const [selected, setSelected] = useState(null);
  const districts = [
    ...new Set(schools.map((s) => s.kecamatan).filter(Boolean)),
  ].sort();
  const filtered = schools.filter(
    (s) =>
      (district === "ALL" || s.kecamatan === district) &&
      s.name.toLowerCase().includes(query.toLowerCase()),
  );
  const current = selected && schools.find((s) => s.name === selected);
  return (
    <div className="feature-page">
      <section className="card section-gap">
        <h2>School Explorer</h2>
        <p className="muted">
          Cari sekolah dan klik baris untuk melihat tren serta catatan lengkap.
        </p>
        <div className="explorer-controls">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama sekolah..."
          />
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          >
            <option value="ALL">Semua kecamatan</option>
            {districts.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div className="explorer-layout">
          <div className="table-scroll">
            <table>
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
                {filtered.map((s, i) => (
                  <tr
                    className={selected === s.name ? "selected-row" : ""}
                    onClick={() => setSelected(s.name)}
                    key={s.name}
                  >
                    <td>{i + 1}</td>
                    <td>
                      <b>{s.name}</b>
                    </td>
                    <td>{s.kecamatan || "–"}</td>
                    <td>
                      <StatusBadge value={s.average} />
                    </td>
                    <td>{percent(s.average)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SchoolDetail school={current} />
        </div>
      </section>
    </div>
  );
}

function StatusBadge({ value }) {
  const status = statusFor(num(value));
  return (
    <span className={`status status-${STATUS.indexOf(status)}`}>{status}</span>
  );
}
function SchoolDetail({ school }) {
  if (!school)
    return (
      <aside className="school-detail empty-detail">
        Pilih sekolah untuk melihat detail.
      </aside>
    );
  return (
    <aside className="school-detail">
      <h3>{school.name}</h3>
      <p>
        {school.kecamatan || "–"} · <StatusBadge value={school.average} />
      </p>
      <strong className="detail-average">{percent(school.average)}</strong>
      <small>Rata-rata periode</small>
      <div className="detail-chart">
        <ChartCanvas
          type="line"
          data={{
            labels: MONTHS,
            datasets: [
              {
                data: schoolMonths(school),
                borderColor: "#2563eb",
                backgroundColor: "#2563eb15",
                fill: true,
                tension: 0.35,
                spanGaps: false,
              },
            ],
          }}
          options={{
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } },
          }}
        />
      </div>
      <div className="note-box">
        {school.noteJanJun || school.noteRtf || "Belum ada catatan sekolah."}
      </div>
    </aside>
  );
}

function Reports({ schools }) {
  const strong = schools.filter((s) => num(s.average) >= 40),
    growing = schools.filter(
      (s) => num(s.average) >= 15 && num(s.average) < 40,
    ),
    support = schools.filter((s) => num(s.average) < 15);
  const active = schools.filter((s) => validValues(s).some((v) => v > 0));
  return (
    <div className="feature-page">
      <section className="report-grid section-gap">
        <ReportCard
          value={strong.length}
          title="Terbiasa kuat"
          text="Sekolah yang dapat menjadi contoh praktik baik."
        />
        <ReportCard
          value={growing.length}
          title="Mulai terbentuk"
          text="Sekolah dengan pola pembiasaan yang mulai terlihat."
        />
        <ReportCard
          value={support.length}
          title="Perlu pendampingan"
          text="Prioritas validasi kendala dan penguatan rutin."
        />
        <ReportCard
          value={active.length}
          title="Pernah aktif"
          text="Sekolah yang sudah memiliki capaian pada data bulanan."
        />
      </section>
      <section className="card section-gap">
        <h2>Rekomendasi tindak lanjut</h2>
        <div className="action-list">
          <div>
            <b>1. Replikasi praktik baik</b>
            <p>
              Libatkan {strong.length} sekolah kuat sebagai contoh untuk sekolah
              lain.
            </p>
          </div>
          <div>
            <b>2. Pendampingan terarah</b>
            <p>
              Prioritaskan {support.length} sekolah dengan capaian di bawah 15%.
            </p>
          </div>
          <div>
            <b>3. Jaga konsistensi input</b>
            <p>
              Pastikan data siswa terbiasa dan aktivitas diperbarui setiap
              bulan.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
function ReportCard({ value, title, text }) {
  return (
    <div className="card report-card">
      <strong>{value}</strong>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

function Kpi({ value, label }) {
  return (
    <div className="kpi">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function RegionSelect({
  label,
  value,
  onChange,
  items,
  disabled,
  placeholder,
  required,
}) {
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
        {items.map((x) => (
          <option key={x.code} value={x.name} data-code={x.code}>
            {x.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Admin() {
  const [form, setForm] = useState(initialForm);
  const [schools, setSchools] = useState([]);
  const [original, setOriginal] = useState("");
  const [regions, setRegions] = useState({
    provinces: [],
    regencies: [],
    districts: [],
    villages: [],
  });
  const [message, setMessage] = useState(null);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkMessage, setBulkMessage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const update = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const loadSchools = () => api("/api/schools").then(setSchools);
  useEffect(() => {
    loadSchools();
    api("/api/regions/provinces")
      .then((r) => {
        setRegions((x) => ({ ...x, provinces: r.data }));
        const jatim = r.data.find((x) => x.name === "Jawa Timur");
        if (jatim) {
          update("provinsi", jatim.name);
          loadRegencies(jatim.code);
        }
      })
      .catch((e) => setMessage({ type: "error", text: e.message }));
  }, []);
  const loadRegencies = async (code) => {
    update("nama_wilayah", "");
    update("kecamatan", "");
    update("desa_kelurahan", "");
    const r = await api(`/api/regions/regencies/${code}`);
    setRegions((x) => ({
      ...x,
      regencies: r.data,
      districts: [],
      villages: [],
    }));
  };
  const loadDistricts = async (code) => {
    update("kecamatan", "");
    update("desa_kelurahan", "");
    const r = await api(`/api/regions/districts/${code}`);
    setRegions((x) => ({ ...x, districts: r.data, villages: [] }));
  };
  const loadVillages = async (code) => {
    update("desa_kelurahan", "");
    const r = await api(`/api/regions/villages/${code}`);
    setRegions((x) => ({ ...x, villages: r.data }));
  };
  const selectRegion = (level, nextLevel) => (e) => {
    const option = e.target.selectedOptions[0];
    update(level, e.target.value);
    if (option?.dataset.code)
      nextLevel(option.dataset.code).catch((err) =>
        setMessage({ type: "error", text: err.message }),
      );
  };
  const monthPct = num(form.jumlah_siswa)
    ? (num(form.jumlah_siswa_terbiasa) / num(form.jumlah_siswa)) * 100
    : 0;
  const previewAvg = () => {
    const school = schools.find(
      (s) => s.name === (original || form.nama_sekolah),
    );
    let values = school ? schoolMonths(school) : Array(8).fill(null);
    values = [...values];
    values[MONTH_NAMES.indexOf(form.bulan_data)] = monthPct;
    const valid = values
      .filter((v) => v !== null && v !== undefined && v !== "")
      .map(Number)
      .filter(Number.isFinite);
    return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;
  };
  const submit = async (e) => {
    e.preventDefault();
    setMessage(null);
    try {
      const saved = await api(
        original
          ? `/api/schools/${encodeURIComponent(original)}`
          : "/api/schools",
        {
          method: original ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      setOriginal(saved.name);
      setMessage({
        type: "ok",
        text: "Data tersimpan dan akumulasi dashboard diperbarui.",
      });
      loadSchools();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };
  const reset = () => {
    setForm({ ...initialForm, provinsi: form.provinsi });
    setOriginal("");
    setMessage(null);
  };
  const editSchool = async (school) => {
    try {
      const province = regions.provinces.find(
        (x) => x.name === (school.provinsi || "Jawa Timur"),
      );
      const regencyData = province
        ? await api(`/api/regions/regencies/${province.code}`)
        : { data: [] };
      const regency = regencyData.data.find(
        (x) => x.name === school.nama_wilayah,
      );
      const districtData = regency
        ? await api(`/api/regions/districts/${regency.code}`)
        : { data: [] };
      const district = districtData.data.find(
        (x) => x.name === school.kecamatan,
      );
      const villageData = district
        ? await api(`/api/regions/villages/${district.code}`)
        : { data: [] };
      setRegions((x) => ({
        ...x,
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
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };
  const deleteSchool = async (school) => {
    if (!window.confirm(`Hapus ${school.name}?`)) return;
    try {
      await api(`/api/schools/${encodeURIComponent(school.name)}`, {
        method: "DELETE",
      });
      if (original === school.name) reset();
      loadSchools();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };
  const uploadBulk = async () => {
    if (!bulkFile) {
      setBulkMessage({
        type: "error",
        text: "Pilih file template Excel terlebih dahulu.",
      });
      return;
    }
    setUploading(true);
    setBulkMessage(null);
    try {
      const body = new FormData();
      body.append("file", bulkFile);
      const result = await api("/api/upload-excel", { method: "POST", body });
      setBulkMessage({
        type: "ok",
        text: `Berhasil mengimpor ${result.importedRows} baris dari ${result.importedSchools} sekolah. Total data sekarang ${result.totalSchools} sekolah.`,
      });
      setBulkFile(null);
      const input = document.getElementById("bulkFile");
      if (input) input.value = "";
      await loadSchools();
    } catch (err) {
      setBulkMessage({ type: "error", text: err.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-hero">
        <div>
          <h1>Input Data Sekolah</h1>
          <p>Form React dengan wilayah bertingkat dan perhitungan otomatis.</p>
        </div>
        <a className="button light" href="/">
          Lihat Dashboard
        </a>
      </header>
      <section className="card bulk-card">
        <div>
          <h2>Input data massal</h2>
          <p className="muted">
            Unggah file <b>.xlsx</b> sesuai sheet <b>UPLOAD_DATA</b> pada
            template. Setiap baris mewakili satu sekolah untuk satu bulan. Baris
            dengan sekolah yang sama akan digabung otomatis.
          </p>
          <p className="bulk-columns">
            Kolom wajib: nama_sekolah, kecamatan, jumlah_siswa, tahun_data,
            bulan_data, jumlah_siswa_terbiasa.
          </p>
          <a
            className="template-link"
            href="/Template_Input_Massal_QRUPI.xlsx"
            download
          >
            Unduh template Excel
          </a>
        </div>
        <div className="bulk-controls">
          <input
            id="bulkFile"
            type="file"
            accept=".xlsx"
            onChange={(e) => setBulkFile(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            className="button primary"
            disabled={uploading}
            onClick={uploadBulk}
          >
            {uploading ? "Mengimpor..." : "Impor file Excel"}
          </button>
        </div>
        {bulkMessage && (
          <div className={`alert ${bulkMessage.type}`}>{bulkMessage.text}</div>
        )}
      </section>
      <div className="admin-layout">
        <form className="card" onSubmit={submit}>
          <h2>Data bulanan sekolah</h2>
          <h3>Wilayah dan program</h3>
          <div className="form-grid">
            <RegionSelect
              label="Provinsi"
              value={form.provinsi}
              required
              items={regions.provinces}
              placeholder="Pilih provinsi"
              onChange={selectRegion("provinsi", loadRegencies)}
            />
            <div className="span-2">
              <RegionSelect
                label="Kabupaten/Kota"
                value={form.nama_wilayah}
                required
                items={regions.regencies}
                disabled={!form.provinsi}
                placeholder="Pilih kabupaten/kota"
                onChange={selectRegion("nama_wilayah", loadDistricts)}
              />
            </div>
            <Field
              label="Nama program"
              name="nama_program"
              form={form}
              update={update}
            />
            <Field
              label="Tanggal mulai"
              name="tanggal_mulai_program"
              type="date"
              form={form}
              update={update}
            />
            <Field
              label="Tanggal selesai"
              name="tanggal_selesai_program"
              type="date"
              form={form}
              update={update}
            />
          </div>
          <h3>Identitas sekolah</h3>
          <div className="form-grid">
            <div className="span-2">
              <Field
                label="Nama sekolah"
                name="nama_sekolah"
                required
                form={form}
                update={update}
              />
            </div>
            <Field label="NPSN" name="npsn" form={form} update={update} />
            <SelectField
              label="Jenjang"
              name="jenjang"
              options={["SD", "SMP", "SMA", "SMK"]}
              form={form}
              update={update}
            />
            <SelectField
              label="Status sekolah"
              name="status_sekolah"
              options={["Negeri", "Swasta"]}
              form={form}
              update={update}
            />
            <RegionSelect
              label="Kecamatan"
              value={form.kecamatan}
              required
              items={regions.districts}
              disabled={!form.nama_wilayah}
              placeholder="Pilih kecamatan"
              onChange={selectRegion("kecamatan", loadVillages)}
            />
            <RegionSelect
              label="Desa/Kelurahan"
              value={form.desa_kelurahan}
              items={regions.villages}
              disabled={!form.kecamatan}
              placeholder="Pilih desa/kelurahan"
              onChange={(e) => update("desa_kelurahan", e.target.value)}
            />
            <Field
              label="Jumlah siswa"
              name="jumlah_siswa"
              type="number"
              required
              min="1"
              form={form}
              update={update}
            />
            <SelectField
              label="Status program"
              name="status_program"
              options={["Aktif", "Belum Aktif", "Selesai"]}
              form={form}
              update={update}
            />
          </div>
          <h3>Data periode</h3>
          <div className="form-grid">
            <Field
              label="Tahun data"
              name="tahun_data"
              type="number"
              required
              form={form}
              update={update}
            />
            <SelectField
              label="Bulan data"
              name="bulan_data"
              options={MONTH_NAMES}
              form={form}
              update={update}
            />
            <Field
              label="Siswa dinilai"
              name="jumlah_siswa_dinilai"
              type="number"
              form={form}
              update={update}
            />
            <Field
              label="Siswa terbiasa"
              name="jumlah_siswa_terbiasa"
              type="number"
              required
              form={form}
              update={update}
            />
            <Field
              label="Hari aktif"
              name="jumlah_hari_aktif"
              type="number"
              form={form}
              update={update}
            />
            <div className="span-3">
              <Field
                label="Catatan bulanan"
                name="catatan_bulanan"
                textarea
                form={form}
                update={update}
              />
            </div>
          </div>
          {message && (
            <div className={`alert ${message.type}`}>{message.text}</div>
          )}
          <div className="actions">
            <button className="button primary">Simpan data bulan</button>
            <button
              type="button"
              className="button muted-button"
              onClick={reset}
            >
              Kosongkan
            </button>
          </div>
        </form>
        <aside className="card result">
          <h2>Hasil otomatis</h2>
          <Result
            label="Persentase bulan ini"
            value={percent(monthPct)}
            text={
              form.jumlah_siswa
                ? `${num(form.jumlah_siswa_terbiasa)} ÷ ${num(form.jumlah_siswa)} × 100`
                : "Siswa terbiasa ÷ jumlah siswa × 100"
            }
          />
          <Result
            label="Rata-rata sekolah"
            value={percent(previewAvg())}
            text="Rata-rata dari bulan yang sudah diisi"
          />
        </aside>
      </div>
      <section className="card schools-table">
        <h2>Ringkasan sekolah</h2>
        <div className="table-scroll">
          <table>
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
              {schools.map((s, i) => (
                <tr key={s.name}>
                  <td>{i + 1}</td>
                  <td>{s.name}</td>
                  <td>{s.kecamatan || "–"}</td>
                  <td>{numberId(s.jumlah_siswa)}</td>
                  <td>{validValues(s).length}</td>
                  <td>{percent(s.average)}</td>
                  <td>
                    <button
                      className="table-button"
                      onClick={() => editSchool(s)}
                    >
                      Edit
                    </button>
                    <button
                      className="table-button danger"
                      onClick={() => deleteSchool(s)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Field({
  label,
  name,
  form,
  update,
  type = "text",
  textarea,
  required,
  min,
}) {
  return (
    <label className="field">
      <span>
        {label}
        {required && " *"}
      </span>
      {textarea ? (
        <textarea
          rows="3"
          value={form[name]}
          onChange={(e) => update(name, e.target.value)}
        />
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
function SelectField({ label, name, options, form, update }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={form[name]} onChange={(e) => update(name, e.target.value)}>
        <option value="">Pilih</option>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function Result({ label, value, text }) {
  return (
    <div className="result-box">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{text}</small>
    </div>
  );
}

export default function App() {
  return window.location.pathname.startsWith("/admin") ? (
    <Admin />
  ) : (
    <Dashboard />
  );
}
