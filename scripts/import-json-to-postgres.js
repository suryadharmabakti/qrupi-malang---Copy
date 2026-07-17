const fs = require('fs');
const path = require('path');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL wajib diisi sebelum menjalankan import.');
  process.exit(1);
}

const { replaceSchools, pool } = require('../database/postgres');
const source = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data.json'), 'utf8'));

replaceSchools(source)
  .then(() => console.log(`Berhasil mengimpor ${source.length} sekolah ke PostgreSQL.`))
  .catch((error) => {
    console.error('Import gagal:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

