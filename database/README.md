# PostgreSQL QRUPI

1. Buat database bernama `qrupi_malang` melalui DBeaver.
2. Buka SQL Editor pada database tersebut, lalu jalankan `database/schema.sql`.
3. Salin `.env.example` menjadi `.env` dan sesuaikan user, password, host, dan port.
4. Atur environment `DATABASE_URL`, lalu jalankan `npm run db:import` satu kali untuk memindahkan `data.json`.
5. Jalankan aplikasi dengan `npm run dev`.

Jika `DATABASE_URL` belum tersedia, aplikasi tetap memakai `data.json` agar website tidak langsung berhenti bekerja.
