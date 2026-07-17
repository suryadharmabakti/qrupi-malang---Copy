const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const ExcelJS = require('exceljs');
const { readData, writeData, initializeStorage } = require('./database/storage');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

const MONTH_INDEX = {
  november: 0, desember: 1, januari: 2, februari: 3,
  maret: 4, april: 5, mei: 6, juni: 7
};
const VALID_MONTHS = new Set([
  'januari','februari','maret','april','mei','juni',
  'juli','agustus','september','oktober','november','desember'
]);

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const monthlyValues = (school) => [school.nov, school.des, ...(school.m || [])]
  .filter(value => value !== null && value !== undefined && value !== '')
  .map(value => Number(value))
  .filter(Number.isFinite);

const withAverage = (school) => {
  const detailValues = Object.values(school.monthlyDetails || {}).map(detail => {
    if (Number.isFinite(Number(detail.persentase))) return Number(detail.persentase);
    const total = Number(school.jumlah_siswa);
    return total > 0 ? Number(detail.jumlah_siswa_terbiasa) / total * 100 : null;
  }).filter(Number.isFinite);
  const values = detailValues.length ? detailValues : monthlyValues(school);
  return {
    ...school,
    average: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
  };
};

const saveMonthlyRecord = (data, body, originalName) => {
  const name = String(body.nama_sekolah || body.name || '').trim();
  const monthName = String(body.bulan_data || '').toLowerCase();
  const monthIndex = MONTH_INDEX[monthName];
  if (!name || !VALID_MONTHS.has(monthName)) {
    const error = new Error('Nama sekolah dan bulan data wajib diisi.');
    error.status = 400;
    throw error;
  }

  const totalStudents = toNumber(body.jumlah_siswa);
  const accustomedStudents = toNumber(body.jumlah_siswa_terbiasa);
  if (totalStudents <= 0 || accustomedStudents < 0 || accustomedStudents > totalStudents) {
    const error = new Error('Jumlah siswa harus lebih dari 0 dan siswa terbiasa tidak boleh melebihi jumlah siswa.');
    error.status = 400;
    throw error;
  }

  let index = data.findIndex(s => s.name === (originalName || name));
  const existing = index >= 0 ? data[index] : {};
  const values = [existing.nov, existing.des, ...((existing.m || []).slice(0, 6))];
  while (values.length < 8) values.push(null);
  const percentage = accustomedStudents / totalStudents * 100;
  if (monthIndex !== undefined) values[monthIndex] = Math.round(percentage * 100) / 100;

  const monthlyDetails = { ...(existing.monthlyDetails || {}) };
  monthlyDetails[monthName] = {
    tahun_data: toNumber(body.tahun_data),
    jumlah_siswa_dinilai: toNumber(body.jumlah_siswa_dinilai),
    jumlah_siswa_terbiasa: accustomedStudents,
    jumlah_hari_aktif: toNumber(body.jumlah_hari_aktif),
    catatan_bulanan: String(body.catatan_bulanan || ''),
    persentase: Math.round(percentage * 100) / 100
  };

  const school = withAverage({
    ...existing,
    name,
    provinsi: body.provinsi || 'Jawa Timur',
    jenis_wilayah: /^kabupaten/i.test(String(body.nama_wilayah || '')) ? 'Kabupaten' : 'Kota',
    nama_wilayah: body.nama_wilayah || 'Malang',
    nama_program: body.nama_program || 'Implementasi QRUPI',
    tanggal_mulai_program: body.tanggal_mulai_program || '',
    tanggal_selesai_program: body.tanggal_selesai_program || '',
    npsn: String(body.npsn || ''),
    jenjang: body.jenjang || '',
    status_sekolah: body.status_sekolah || '',
    kecamatan: body.kecamatan || '',
    desa_kelurahan: body.desa_kelurahan || '',
    jumlah_siswa: totalStudents,
    status_program: body.status_program || '',
    nov: values[0],
    des: values[1],
    m: values.slice(2),
    monthlyDetails
  });

  if (index >= 0) data[index] = school;
  else data.push(school);
  return school;
};

app.get('/api/schools', async (req, res) => {
  try {
    res.json((await readData()).map(withAverage));
  } catch (error) {
    res.status(500).json({ error: `Database gagal dibaca: ${error.message}` });
  }
});

const sendRegions = async (req, res) => {
  const endpoints = {
    provinces: 'provinces.json',
    regencies: req.params.code ? `regencies/${req.params.code}.json` : null,
    districts: req.params.code ? `districts/${req.params.code}.json` : null,
    villages: req.params.code ? `villages/${req.params.code}.json` : null
  };
  const endpoint = endpoints[req.params.level];
  if (!endpoint) return res.status(400).json({ error: 'Permintaan wilayah tidak valid.' });
  try {
    const response = await fetch(`https://wilayah.id/api/${endpoint}`);
    if (!response.ok) throw new Error(`Layanan wilayah merespons ${response.status}`);
    res.json(await response.json());
  } catch (error) {
    res.status(502).json({ error: 'Data wilayah belum dapat dimuat. Periksa koneksi server.' });
  }
};
app.get('/api/regions/provinces', (req, res) => sendRegions({ params: { level: 'provinces' } }, res));
app.get('/api/regions/:level/:code', sendRegions);
app.post('/api/schools', async (req, res) => {
  try {
    const data = await readData();
    const school = req.body.bulan_data
      ? saveMonthlyRecord(data, req.body)
      : withAverage(req.body);
    if (!req.body.bulan_data) data.push(school);
    await writeData(data);
    res.json(school);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});
app.put('/api/schools/:name', async (req, res) => {
  try {
    const data = await readData();
    if (req.body.bulan_data) {
      const school = saveMonthlyRecord(data, req.body, req.params.name);
      await writeData(data);
      return res.json(school);
    }
    const idx = data.findIndex(s => s.name === req.params.name);
    if (idx === -1) return res.status(404).json({ error: 'School not found' });
    data[idx] = withAverage({ ...data[idx], ...req.body });
    await writeData(data);
    res.json(data[idx]);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});
app.delete('/api/schools/:name', async (req, res) => {
  try {
    let data = await readData();
    data = data.filter(s => s.name !== req.params.name);
    await writeData(data);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const bulkUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});
const REQUIRED_IMPORT_COLUMNS = [
  'nama_sekolah','kecamatan','jumlah_siswa','tahun_data','bulan_data','jumlah_siswa_terbiasa'
];

app.post('/api/upload-excel', bulkUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Pilih file Excel terlebih dahulu.' });
  if (!/\.xlsx$/i.test(req.file.originalname)) return res.status(400).json({ error: 'File harus berformat .xlsx.' });

  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const worksheet = workbook.getWorksheet('UPLOAD_DATA') || workbook.worksheets[0];
    if (!worksheet) return res.status(400).json({ error: 'Sheet UPLOAD_DATA tidak ditemukan.' });

    const headers = [];
    worksheet.getRow(1).eachCell({ includeEmpty: true }, (cell, column) => {
      headers[column] = String(cell.text || '').trim().toLowerCase();
    });
    const missing = REQUIRED_IMPORT_COLUMNS.filter(column => !headers.includes(column));
    if (missing.length) return res.status(400).json({ error: `Kolom wajib tidak ditemukan: ${missing.join(', ')}` });

    const candidateData = JSON.parse(JSON.stringify(await readData()));
    const errors = [];
    let importedRows = 0;
    const importedSchools = new Set();

    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const body = {};
      headers.forEach((header, column) => {
        if (header) body[header] = row.getCell(column).text.trim();
      });
      if (!body.nama_sekolah && !body.bulan_data) continue;
      try {
        const school = saveMonthlyRecord(candidateData, body);
        importedRows++;
        importedSchools.add(school.name);
      } catch (error) {
        errors.push(`Baris ${rowNumber}: ${error.message}`);
      }
    }

    if (!importedRows && !errors.length) return res.status(400).json({ error: 'File tidak berisi data untuk diimpor.' });
    if (errors.length) return res.status(400).json({
      error: `Impor dibatalkan karena ${errors.length} baris tidak valid.`,
      details: errors.slice(0, 25)
    });

    await writeData(candidateData);
    res.json({
      success: true,
      importedRows,
      importedSchools: importedSchools.size,
      totalSchools: candidateData.length
    });
  } catch (error) {
    res.status(400).json({ error: `File Excel tidak dapat dibaca: ${error.message}` });
  }
});

const upload = multer({ dest: 'uploads/' });
app.post('/api/upload-csv', upload.single('csv'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const csv = fs.readFileSync(req.file.path, 'utf8');
    const lines = csv.trim().split('\n');
    const headers = lines[0].split(',');
    const data = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      const school = {};

      headers.forEach((header, idx) => {
        const val = values[idx].trim();
        if (header === 'm') {
          school.m = val.split(';').map(Number);
        } else if (['nov','des','jan','feb','mar','apr','mei','jun'].includes(header.toLowerCase())) {
          school[header.toLowerCase()] = Number(val);
        } else {
          school[header] = val;
        }
      });
      data.push(school);
    }

    await writeData(data);
    fs.unlinkSync(req.file.path);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function startServer() {
  await initializeStorage();
  if (process.env.NODE_ENV === 'production') {
    const dist = path.join(__dirname, 'dist');
    app.use(express.static(dist));
    app.use((req, res, next) => {
      if (req.method === 'GET' && req.accepts('html')) return res.sendFile(path.join(dist, 'index.html'));
      next();
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  }
  app.listen(PORT, () => console.log(`React app running at http://localhost:${PORT}`));
}

startServer().catch(error => {
  console.error(error);
  process.exit(1);
});
