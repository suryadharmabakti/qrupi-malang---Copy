CREATE TABLE IF NOT EXISTS schools (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  provinsi VARCHAR(120) NOT NULL DEFAULT 'Jawa Timur',
  jenis_wilayah VARCHAR(50),
  nama_wilayah VARCHAR(150),
  nama_program VARCHAR(255),
  tanggal_mulai_program TEXT,
  tanggal_selesai_program TEXT,
  npsn VARCHAR(20),
  jenjang VARCHAR(20),
  status_sekolah VARCHAR(30),
  kecamatan VARCHAR(150),
  desa_kelurahan VARCHAR(150),
  jumlah_siswa INTEGER NOT NULL DEFAULT 0 CHECK (jumlah_siswa >= 0),
  status_program VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS monthly_records (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  tahun_data INTEGER NOT NULL,
  bulan_data SMALLINT NOT NULL CHECK (bulan_data BETWEEN 1 AND 12),
  jumlah_siswa_dinilai INTEGER NOT NULL DEFAULT 0 CHECK (jumlah_siswa_dinilai >= 0),
  jumlah_siswa_terbiasa INTEGER NOT NULL DEFAULT 0 CHECK (jumlah_siswa_terbiasa >= 0),
  jumlah_hari_aktif INTEGER NOT NULL DEFAULT 0 CHECK (jumlah_hari_aktif >= 0),
  catatan_bulanan TEXT NOT NULL DEFAULT '',
  persentase NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (persentase BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, tahun_data, bulan_data)
);

CREATE INDEX IF NOT EXISTS idx_schools_wilayah ON schools (provinsi, nama_wilayah, kecamatan);
CREATE INDEX IF NOT EXISTS idx_monthly_records_period ON monthly_records (tahun_data, bulan_data);

