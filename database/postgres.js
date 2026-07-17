const { Pool } = require('pg');

const MONTHS = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
const LEGACY_MONTHS = ['november', 'desember', 'januari', 'februari', 'maret', 'april', 'mei', 'juni'];

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

function rowsToSchools(rows) {
  const schools = new Map();
  for (const row of rows) {
    if (!schools.has(row.id)) {
      schools.set(row.id, {
        name: row.name,
        provinsi: row.provinsi,
        jenis_wilayah: row.jenis_wilayah,
        nama_wilayah: row.nama_wilayah,
        nama_program: row.nama_program,
        tanggal_mulai_program: row.tanggal_mulai_program || '',
        tanggal_selesai_program: row.tanggal_selesai_program || '',
        npsn: row.npsn || '',
        jenjang: row.jenjang || '',
        status_sekolah: row.status_sekolah || '',
        kecamatan: row.kecamatan || '',
        desa_kelurahan: row.desa_kelurahan || '',
        jumlah_siswa: Number(row.jumlah_siswa),
        status_program: row.status_program || '',
        nov: null,
        des: null,
        m: Array(6).fill(null),
        monthlyDetails: {},
      });
    }
    if (row.bulan_data) {
      const school = schools.get(row.id);
      const monthName = MONTHS[Number(row.bulan_data) - 1];
      const percentage = Number(row.persentase);
      school.monthlyDetails[monthName] = {
        tahun_data: Number(row.tahun_data),
        jumlah_siswa_dinilai: Number(row.jumlah_siswa_dinilai),
        jumlah_siswa_terbiasa: Number(row.jumlah_siswa_terbiasa),
        jumlah_hari_aktif: Number(row.jumlah_hari_aktif),
        catatan_bulanan: row.catatan_bulanan || '',
        persentase: percentage,
      };
      const legacyIndex = LEGACY_MONTHS.indexOf(monthName);
      if (legacyIndex === 0) school.nov = percentage;
      else if (legacyIndex === 1) school.des = percentage;
      else if (legacyIndex > 1) school.m[legacyIndex - 2] = percentage;
    }
  }
  return [...schools.values()];
}

async function listSchools(client = pool) {
  const result = await client.query(`
    SELECT s.*, mr.tahun_data, mr.bulan_data, mr.jumlah_siswa_dinilai,
      mr.jumlah_siswa_terbiasa, mr.jumlah_hari_aktif, mr.catatan_bulanan, mr.persentase
    FROM schools s
    LEFT JOIN monthly_records mr ON mr.school_id = s.id
    ORDER BY s.name, mr.tahun_data, mr.bulan_data
  `);
  return rowsToSchools(result.rows);
}

async function replaceSchools(schools) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE monthly_records, schools RESTART IDENTITY CASCADE');
    for (const school of schools) {
      const inserted = await client.query(`
        INSERT INTO schools (name, provinsi, jenis_wilayah, nama_wilayah, nama_program,
          tanggal_mulai_program, tanggal_selesai_program, npsn, jenjang, status_sekolah,
          kecamatan, desa_kelurahan, jumlah_siswa, status_program)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id
      `, [school.name, school.provinsi || 'Jawa Timur', school.jenis_wilayah || '', school.nama_wilayah || '',
        school.nama_program || '', school.tanggal_mulai_program || '', school.tanggal_selesai_program || '',
        String(school.npsn || ''), school.jenjang || '', school.status_sekolah || '', school.kecamatan || '',
        school.desa_kelurahan || '', Number(school.jumlah_siswa) || 0, school.status_program || '']);
      const schoolId = inserted.rows[0].id;
      for (const [monthName, detail] of Object.entries(school.monthlyDetails || {})) {
        const month = MONTHS.indexOf(monthName.toLowerCase()) + 1;
        if (!month) continue;
        await client.query(`
          INSERT INTO monthly_records (school_id, tahun_data, bulan_data, jumlah_siswa_dinilai,
            jumlah_siswa_terbiasa, jumlah_hari_aktif, catatan_bulanan, persentase)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        `, [schoolId, Number(detail.tahun_data) || new Date().getFullYear(), month,
          Number(detail.jumlah_siswa_dinilai) || 0, Number(detail.jumlah_siswa_terbiasa) || 0,
          Number(detail.jumlah_hari_aktif) || 0, detail.catatan_bulanan || '', Number(detail.persentase) || 0]);
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function testConnection() {
  await pool.query('SELECT 1');
}

module.exports = { listSchools, replaceSchools, testConnection, pool };

