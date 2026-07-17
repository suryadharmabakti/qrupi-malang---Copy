export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const MONTH_NAMES = [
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
export const STATUS = ["Terbiasa Kuat", "Mulai Terbentuk", "Butuh Pendampingan", "Belum Terbentuk"];
export const COLORS = ["#0f766e", "#2563eb", "#f59e0b", "#dc2626"];

export const num = (value) => Number(value) || 0;
export const numberId = (value) => new Intl.NumberFormat("id-ID").format(value || 0);
export const percent = (value) => `${(Math.round((value || 0) * 10) / 10).toLocaleString("id-ID")} %`;

export const statusFor = (value) =>
  value >= 40
    ? STATUS[0]
    : value >= 15
    ? STATUS[1]
    : value > 0
    ? STATUS[2]
    : STATUS[3];

export const hasValue = (value) =>
  value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));

export const MONTH_ORDER = Object.fromEntries(
  MONTH_NAMES.map((name, index) => [name.toLowerCase(), index]),
);

export function schoolMonths(school) {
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

export function aggregateMonth(schools, index) {
  const values = schools
    .map((school) => schoolMonths(school)[index])
    .filter(hasValue)
    .map(Number);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

export function periodSummary(schools) {
  const periods = [];
  schools.forEach((school) =>
    Object.entries(school.monthlyDetails || {}).forEach(([month, detail]) => {
      const monthIndex = MONTH_ORDER[month.toLowerCase()];
      const year = Number(detail.tahun_data);
      if (monthIndex !== undefined && year) {
        periods.push({ month: monthIndex, year, value: year * 12 + monthIndex });
      }
    }),
  );
  if (!periods.length) return { long: "Belum ada periode", short: "–" };
  periods.sort((a, b) => a.value - b.value);
  const first = periods[0];
  const last = periods[periods.length - 1];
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

export function latestInputMonth(schools) {
  const periods = [];
  schools.forEach((school) =>
    Object.entries(school.monthlyDetails || {}).forEach(([month, detail]) => {
      const index = MONTH_ORDER[month.toLowerCase()];
      const year = Number(detail.tahun_data);
      if (index !== undefined && year) periods.push({ index, value: year * 12 + index });
    }),
  );
  return periods.length ? periods.sort((a, b) => b.value - a.value)[0].index : new Date().getMonth();
}

export function buildJourneyCounts(schools, monthIndexes) {
  const values = schools
    .map((school) =>
      monthIndexes
        .map((index) => schoolMonths(school)[index])
        .filter(hasValue)
        .map(Number),
    )
    .filter((values) => values.length);
  const averages = values.map((values) => values.reduce((a, b) => a + b, 0) / values.length);
  return STATUS.reduce((memo, status) => ({
    ...memo,
    [status]: averages.filter((average) => statusFor(average) === status).length,
  }), {});
}

export function validValues(school) {
  return schoolMonths(school).filter((value) => value !== null && value !== undefined && value !== "").map(Number).filter(Number.isFinite);
}
