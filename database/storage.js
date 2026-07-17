const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data.json');
const postgres = process.env.DATABASE_URL ? require('./postgres') : null;

async function readData() {
  if (postgres) return postgres.listSchools();
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

async function writeData(data) {
  if (postgres) return postgres.replaceSchools(data);
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

async function initializeStorage() {
  if (postgres) {
    await postgres.testConnection();
    console.log('Database PostgreSQL connected');
  } else {
    console.warn('DATABASE_URL belum diatur; server sementara menggunakan data.json');
  }
}

module.exports = { readData, writeData, initializeStorage };

