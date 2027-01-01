# BekamCare — Rekam Medis Digital

Sistem konsultasi dan rekam medis digital untuk **PT Pusat Bekam Internasional**. Mengolah hasil anamnesi menjadi ringkasan terstruktur (SOAP) secara otomatis, lengkap dengan manajemen pasien, terapi bekam, jadwal kontrol, laporan, dan master titik bekam.

- **Stack:** Laravel 12 + MySQL/MariaDB + React 19 (Vite)
- **Tampilan:** nuansa hijau, responsif desktop & ponsel
- **Ringkasan Anamnesi:** engine analisis anamnesi lokal (tanpa API key eksternal)
- **Data:** seluruh pasien & rekam medis adalah data fiktif
- **Credit by:** Anas Fajar Pratama (ubah via `frontend/.env` → `VITE_CANDIDATE_NAME`)
- **Link aplikasi:** https://bekamcare.kebunkode.com

## Struktur
- `backend/` — Laravel 12 REST API, migrasi, seeder, `AnamnesiSummaryService`, SQL dump (`database/pusat_bekam.sql`), dan hasil build React di `public/`
- `frontend/` — source React + Vite
- `dokumen/` — `listrencanapembuatan.md`, `liststatuspembuatan.md`, `techstack.md`, `fitur.md`, `implementasi.md`, `perintah.md`, dan **`panduan-penggunaan-bekamcare.html`** (panduan teknis + cara penggunaan, siap kirim/cetak PDF)

## Menjalankan di Lokal
```powershell
# Database MySQL (XAMPP)
& C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS pusat_bekam CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Backend
cd backend
composer install
php artisan migrate:fresh --seed --force

# Frontend build ke backend/public
cd ..\frontend
npm install --include=dev
npm run build

# Jalankan server
cd ..\backend
php artisan serve --host=127.0.0.1 --port=8000
```
Buka `http://127.0.0.1:8000`.

## Akun Demo
| Peran | Email | Sandi |
|-------|-------|-------|
| Admin | `admin@pusatbekam.test` | `password` |
| Terapis | `terapis@pusatbekam.test` | `password` |

Di halaman login tersedia tombol **Masuk sebagai Admin** dan **Masuk sebagai Terapis**.

## Fitur Utama
- Dashboard operasional (statistik, tren 6 bulan, distribusi kategori, kontrol terdekat, kunjungan terbaru)
- Manajemen pasien (CRUD, No. RM otomatis, riwayat kunjungan, proteksi hapus)
- Konsultasi & rekam medis (buat/edit/hapus/cetak PDF)
- **Ringkasan Anamnesi**: ringkasan SOAP, gejala terdeteksi, kategori keluhan, interpretasi tanda vital, red flag medis, rekomendasi titik bekam, edukasi, saran kontrol
- Jadwal kontrol (terjadwal/terlambat/selesai/dibatalkan, jadwal ulang, tambah manual)
- Laporan + export CSV
- Master titik bekam (14 titik standar + CRUD)

Detail lengkap ada di [dokumen/fitur.md](./dokumen/fitur.md). Panduan hosting Hostinger ada di [dokumen/techstack.md](./dokumen/techstack.md).
