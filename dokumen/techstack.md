# Tech Stack & Panduan Hosting — BekamCare

## 1. Ringkasan Tech Stack
| Lapisan | Teknologi | Versi / Keterangan |
|--------|-----------|--------------------|
| Backend | Laravel | 12.78.0 (PHP ^8.2, lokal PHP 8.2.12 XAMPP) |
| Autentikasi API | Laravel Sanctum | Bearer token (tanpa cookie/CSRF, cocok shared hosting) |
| Database | MySQL / MariaDB | Lokal MariaDB 10.4.32 (XAMPP), database `pusat_bekam` |
| Frontend | React | 19.3.1 (JavaScript/JSX) |
| Routing frontend | React Router DOM | 7.18.8 (BrowserRouter) |
| Build tool | Vite | 8.4.6 + `@vitejs/plugin-react` 6.4.0 |
| Ikon | lucide-react | 1.98.0 |
| Styling | CSS murni (custom design system) | Nuansa hijau, variabel CSS, responsif, print stylesheet, font Plus Jakarta Sans (Google Fonts + fallback sistem) |
| Engine Ringkasan Anamnesi | Pemrosesan teks rule-based lokal (`AnamnesiSummaryService`) | Berjalan penuh di PHP, tanpa API key eksternal |
| Target hosting | Hostinger shared hosting | PHP 8.2/8.3 + MySQL + Apache (`.htaccess`), Node tidak dibutuhkan di server |

## 2. Alasan Pemilihan
- **Laravel + MySQL + React** sesuai arahan: backend PHP stabil di shared hosting, MySQL tersedia di semua paket Hostinger, React menghasilkan SPA ringan.
- **Hasil build React disatukan ke `backend/public`**: satu domain, satu origin untuk API (`/api/*`) dan SPA (`/`), sehingga tidak perlu CORS dan tidak perlu server Node di hosting.
- **Token Sanctum**: sederhana, aman untuk SPA, tidak bergantung pada session cookie/CSRF yang tricky di shared hosting.
- **Engine Ringkasan Anamnesi lokal**: pemrosesan teks rule-based yang deterministik, berjalan tanpa koneksi/API berbayar, sehingga demo di Hostinger selalu berfungsi. Arsitektur service mudah diganti/ditambah LLM eksternal ke depannya.
- **CSS murni**: tanpa framework berat, hasil build kecil (~51 KB CSS, ~380 KB JS; gzip ~10 KB + ~111 KB), mudah dikustomisasi.

## 3. Struktur Folder Proyek
```
F:\pusatBekam
├── backend/                          # Aplikasi Laravel 12
│   ├── app/
│   │   ├── Http/Controllers/
│   │   │   ├── AuthController.php
│   │   │   ├── PatientController.php
│   │   │   ├── ConsultationController.php
│   │   │   ├── AnamnesiSummaryController.php
│   │   │   ├── FollowUpController.php
│   │   │   ├── BekamPointController.php
│   │   │   ├── DashboardController.php
│   │   │   ├── ReportController.php
│   │   │   └── SpaController.php        # SPA fallback (menyajikan index.html)
│   │   ├── Models/ (User, Patient, BekamPoint, Consultation, FollowUp)
│   │   └── Services/AnamnesiSummaryService.php
│   ├── database/
│   │   ├── migrations/                  # users, cache, jobs, tokens, patients, bekam_points,
│   │   │                                # consultations, follow_ups
│   │   ├── seeders/DatabaseSeeder.php   # data pasien + 14 titik + 24 kunjungan
│   │   └── pusat_bekam.sql              # dump MySQL siap import (sudah berisi data seed)
│   ├── public/                          # document root hosting
│   │   ├── index.php / .htaccess        # front controller Laravel
│   │   ├── index.html / assets/ / favicon.svg  # hasil build React (Vite)
│   ├── routes/api.php                   # endpoint /api/*
│   ├── routes/web.php                   # catch-all SPA
│   ├── .env                             # konfigurasi lokal (jangan diunggah mentah ke repo publik)
│   └── .env.example                     # template produksi Hostinger
├── frontend/                           # Source React + Vite
│   ├── src/components/ (Layout, ui, PatientModal, AiSummary)
│   ├── src/context/ (AuthContext, ToastContext)
│   ├── src/lib/ (api.js, constants.js)
│   ├── src/pages/ (Login, Dashboard, Patients, PatientDetail, Consultations,
│   │               ConsultationForm, ConsultationDetail, FollowUps, Reports, BekamPoints)
│   ├── src/styles.css
│   ├── vite.config.js                  # build outDir -> ../backend/public
│   └── .env                            # VITE_CANDIDATE_NAME, VITE_CLINIC_NAME
├── dokumen/                            # perintah + 4 dokumentasi
└── README.md
```

## 4. Skema Database (MySQL)
| Tabel | Kolom Penting | Relasi |
|-------|---------------|--------|
| `users` | name, email (unique), password, role (admin/terapis) | — |
| `patients` | medical_record_no (unique, `RM-YYYY-XXXX`), name, gender (L/P), birth_date, phone, address, occupation, blood_type, allergies, medical_history, notes | hasMany consultations, follow_ups |
| `bekam_points` | code (unique), name, region, indication, description, categories (JSON), is_active | dipakai ringkasan anamnesi untuk rekomendasi |
| `consultations` | patient_id, user_id (terapis), visit_date, visit_type, chief_complaint, duration, severity, anamnesis_text, history_past, family_history, allergy_note, lifestyle, blood_pressure, pulse, temperature, respiration, physical_exam, ai_subjective, ai_objective, ai_assessment, ai_plan, ai_analysis (JSON), primary_category_key, primary_category_label, therapy_type, bekam_points (JSON snapshot), therapy_notes | belongsTo patient & therapist; hasOne followUp |
| `follow_ups` | patient_id, consultation_id (nullable), scheduled_date, note, status (pending/done/cancelled) | belongsTo patient & consultation |
| `personal_access_tokens` | token Sanctum | — |
| Tabel bawaan Laravel | `sessions`, `cache`, `jobs`, `password_reset_tokens`, `migrations` | — |

Catatan penting:
- `consultations.patient_id` memakai `restrictOnDelete` → pasien dengan riwayat kunjungan tidak bisa dihapus (API mengembalikan 422 + pesan).
- `follow_ups.consultation_id` dan `patient_id` `cascadeOnDelete`.
- `bekam_points` di kunjungan disimpan sebagai JSON snapshot (`{id, code, name, region}`) agar cetak rekam medis lama tidak terpengaruh perubahan master.
- Semua waktu memakai timezone `Asia/Jakarta`; format tampilan di frontend dikunci ke WIB.

## 5. Daftar Endpoint API
Semua endpoint ber-prefix `/api`, kecuali login semuanya membutuhkan header `Authorization: Bearer <token>` dan `Accept: application/json`.

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| POST | `/login` | Login → `{ token, user }` |
| GET | `/me` | Data user login |
| POST | `/logout` | Hapus token aktif |
| GET | `/dashboard` | Statistik & ringkasan dashboard |
| GET/POST | `/patients` | List (search, page, per_page) / tambah pasien |
| GET/PUT/PATCH/DELETE | `/patients/{patient}` | Detail (+riwayat) / ubah / hapus |
| POST | `/anamnesi/summarize` | Analisis anamnesi → ringkasan terstruktur (SOAP + alerts + rekomendasi) |
| GET/POST | `/consultations` | List (search, patient_id, category, visit_type, date_from, date_to, page) / simpan |
| GET/PUT/PATCH/DELETE | `/consultations/{consultation}` | Detail / ubah / hapus |
| GET/POST | `/follow-ups` | List (status, search) / tambah manual |
| PATCH/PUT/DELETE | `/follow-ups/{followUp}` | Ubah status/tanggal/catatan / hapus |
| GET/POST | `/bekam-points` | List (active_only, search) / tambah titik |
| PUT/PATCH/DELETE | `/bekam-points/{bekamPoint}` | Ubah / hapus titik |
| GET | `/reports` | Rekap laporan per rentang tanggal |
| GET | `/reports/export` | Unduh CSV laporan kunjungan |
| All (non-api) | `/{any?}` | SPA fallback → `public/index.html` |

## 6. Engine Ringkasan Anamnesi (`backend/app/Services/AnamnesiSummaryService.php`)
1. **Deteksi gejala:** lexicon 26+ gejala Indonesia (nyeri punggung, pusing, sulit tidur, cemas, maag, sesak, berdebar, kolesterol, diabetes, nyeri haid, jerawat, dll.) dengan alias kata.
2. **Penanganan negasi:** frasa seperti "tidak ada nyeri dada", "tidak ada mual", "tanpa keluhan" diabaikan agar tidak memicu gejala/red flag palsu.
3. **Kategori keluhan (12):** muskuloskeletal, sakit kepala, gangguan tidur, stres, pencernaan, pernapasan, kardiovaskular, metabolik, kesehatan wanita, kulit, kelelahan, keluhan umum. Skor dari jumlah gejala + bonus bila TD hipertensi (≥140/90).
4. **Parsing durasi & intensitas:** mengekstrak "sejak 3 hari", "2 minggu", "seminggu", "kemarin", kata bilangan, dan derajat ringan/sedang/berat.
5. **Interpretasi tanda vital:** TD (rendah/normal/prahipertensi/hipertensi derajat 1–2/sangat tinggi), nadi, suhu, pernapasan.
6. **Tanda peringatan (alerts):**
   - `danger`: nyeri dada, gejala neurologis akut, tanda perdarahan, sesak berat, TD ≥160/100.
   - `caution`: TD 140–159/90–99, demam, nadi tidak normal, RR tidak normal, status kehamilan, pengencer darah, riwayat diabetes.
7. **Susunan SOAP:** Subjektif, Objektif, Asesmen, Rencana (Bahasa Indonesia, siap cetak).
8. **Rekomendasi titik bekam:** mencocokkan kategori keluhan dengan `categories` pada master titik bekam (maks. 5 titik, sertakan alasan kategori). Frontend otomatis memilih rekomendasi jika belum ada titik terpilih.
9. **Edukasi & saran kontrol:** edukasi per kategori (maks. 2) dan interval kontrol berdasarkan intensitas (berat 1–3 hari, sedang 3–7 hari, ringan 7 hari; atau "Segera" jika ada red flag danger).
10. **Disclaimer:** ringkasan bersifat asistif, bukan diagnosis definitif.

## 7. Konfigurasi Lokal & Perintah Penting
### Prasyarat lokal
- PHP 8.2+ (XAMPP: `C:\xampp\php\php.exe`), Composer 2.x
- MySQL/MariaDB aktif (XAMPP)
- Node.js 22 + npm 10 (hanya untuk build frontend)

### Menjalankan di lokal
```powershell
# 1. Database
& C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS pusat_bekam CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. Backend
cd F:\pusatBekam\backend
composer install
php artisan migrate:fresh --seed --force

# 3. Frontend (build ke backend/public)
cd F:\pusatBekam\frontend
npm install --include=dev
npm run build

# 4. Jalankan
cd F:\pusatBekam\backend
php artisan serve --host=127.0.0.1 --port=8000
```
Buka `http://127.0.0.1:8000`. Untuk mode pengembangan frontend: `npm run dev` (port 5173, proxy `/api` ke `127.0.0.1:8000`).
> Catatan lingkungan ini: `NODE_ENV=production` membuat npm melewati devDependencies secara default; gunakan `npm install --include=dev` bila perlu memasang ulang.

### Konfigurasi `.env` lokal (`backend/.env`)
- `APP_NAME=BekamCare`, `APP_URL=http://localhost:8000`, `APP_LOCALE=id`
- `DB_CONNECTION=mysql`, `DB_DATABASE=pusat_bekam`, `DB_USERNAME=root`, `DB_PASSWORD=`
- `SESSION_DRIVER=database`, `CACHE_STORE=database`

### Credit kandidat
Diatur di `frontend/.env`:
```
VITE_CANDIDATE_NAME=Anas Fajar Pratama
VITE_CLINIC_NAME=PT Pusat Bekam Internasional
```
Tampil di halaman login, sidebar, dan footer aplikasi. Setelah mengubah, jalankan `npm run build`.

## 8. Panduan Deploy ke Hostinger Shared Hosting
> Hasil build React sudah tersedia di `backend/public` (`index.html`, `assets/`, `favicon.svg`). Node.js tidak perlu diinstal di Hostinger.
>
> **Domain aplikasi:** https://bekamcare.kebunkode.com

### Langkah 1 — Siapkan database MySQL
1. Masuk **hPanel → Databases → MySQL Databases**.
2. Buat database baru (mis. `pusat_bekam`) dan user database + password.
3. Catat: **DB Host** (biasanya `localhost`), **DB Name** (biasanya berprefix `uXXXXXXXX_pusat_bekam`), **DB User**, **DB Password**.

### Langkah 2 — Unggah aplikasi
**Opsi A (disarankan, jika tidak bisa mengubah document root):**
1. Buat folder `/home/uXXXXXXXX/pusatbekam_app` (sejajar dengan `public_html`, di luar web root).
2. Unggah **seluruh isi folder `backend/`** ke `pusatbekam_app/` (termasuk `app`, `bootstrap`, `config`, `database`, `routes`, `storage`, `vendor`, `composer.json`, `artisan`). Jangan unggah `node_modules` (tidak ada di backend).
3. Unggah **isi folder `backend/public/`** ke `public_html/` — pastikan file tersembunyi `.htaccess` ikut terunggah, bersama `index.php`, `index.html`, folder `assets/`, `favicon.svg`, `robots.txt`.
4. Edit `public_html/index.php` agar menunjuk ke folder core:
   ```php
   if (file_exists($maintenance = __DIR__.'/../pusatbekam_app/storage/framework/maintenance.php')) {
       require $maintenance;
   }
   require __DIR__.'/../pusatbekam_app/vendor/autoload.php';
   $app = require_once __DIR__.'/../pusatbekam_app/bootstrap/app.php';
   ```
   (Tiga baris path `../` diganti menjadi `../pusatbekam_app/...`.)

**Opsi B (jika hPanel mengizinkan ubah Document Root):**
- Arahkan document root domain/subdomain ke `/home/uXXXXXXXX/pusatbekam_app/public`, cukup unggah `backend/` ke `pusatbekam_app` tanpa menyalin `public` ke `public_html`.

### Langkah 3 — Konfigurasi `.env` produksi
1. Salin `backend/.env.example` menjadi `pusatbekam_app/.env`.
2. Isi:
   ```env
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://bekamcare.kebunkode.com
   APP_KEY=base64:...   # hasil generate
   DB_CONNECTION=mysql
   DB_HOST=localhost
   DB_DATABASE=uXXXXXXXX_pusat_bekam
   DB_USERNAME=uXXXXXXXX_user
   DB_PASSWORD=password_database_anda
   ```
3. `APP_KEY`: lewat SSH jalankan `php artisan key:generate`, atau buat di lokal `cd backend && php artisan key:generate --show` lalu salin hasil `base64:...` ke `.env` server.

### Langkah 4 — Isi database (pilih salah satu)
- **Cara praktis (phpMyAdmin):** buka **hPanel → phpMyAdmin**, pilih database, menu **Import**, unggah `backend/database/pusat_bekam.sql` (sudah berisi struktur + data seed lengkap: 2 user, 14 pasien, 14 titik bekam, 24 kunjungan, 24 kontrol). Jangan jalankan `migrate:fresh` setelah import.
- **Cara artisan (jika SSH tersedia):**
  ```bash
  cd ~/pusatbekam_app
  php artisan migrate --force
  php artisan db:seed --force
  ```

### Langkah 5 — Install & optimasi (disarankan via SSH)
```bash
cd ~/pusatbekam_app
composer install --no-dev --optimize-autoloader   # bila vendor belum diunggah
php artisan config:cache
php artisan route:cache
php artisan view:cache
```
- Jika tidak ada SSH: unggah folder `vendor` dari lokal (dari `backend/vendor`) dan lewati perintah cache; aplikasi tetap berjalan.
- Pastikan folder `storage/` dan `bootstrap/cache/` dapat ditulis (permission 755/775 melalui File Manager).
- Pilih **PHP 8.2 atau 8.3** di hPanel (**Advanced → PHP Configuration**). Ekstensi umum Hostinger (`pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `curl`, `zip`, `intl`) sudah tersedia.

### Langkah 6 — HTTPS & verifikasi
1. Aktifkan **SSL gratis** di hPanel dan paksa HTTPS; pastikan `APP_URL` memakai `https://`.
2. Buka domain → halaman login tampil.
3. Klik **Masuk sebagai Admin** (atau **Masuk sebagai Terapis**) → dashboard.
4. Uji refresh halaman dalam seperti `/pasien/1` dan `/konsultasi/24` (SPA fallback berjalan via `SpaController` + `.htaccess`).
5. Uji **Buat Ringkasan Anamnesi**, simpan rekam medis, **Cetak**, dan **Export CSV**.

### Catatan Hostinger
- `.htaccess` Laravel sudah meneruskan header `Authorization` (dibutuhkan bearer token Sanctum).
- Tidak ada upload file/`storage:link`; semua aset frontend statis berada di `public_html/assets`.
- Tidak ada worker/queue yang dibutuhkan; cache & session memakai database MySQL.
- Demo credential default: `admin@pusatbekam.test` / `password` dan `terapis@pusatbekam.test` / `password` (ganti bila aplikasi dipakai nyata; untuk demo gunakan data pasien contoh).
- Untuk mengganti credit kandidat setelah hosting: ubah `VITE_CANDIDATE_NAME` di `frontend/.env` lokal → `npm run build` → unggah ulang `backend/public/index.html` dan folder `assets/` ke `public_html`.

## 9. Catatan Keamanan
- Password user di-hash (bcrypt), token API Sanctum dapat dicabut saat logout.
- Semua input divalidasi di server (Laravel validation); error 422 dikembalikan dalam format JSON.
- Seluruh data yang ditampilkan adalah data pasien untuk keperluan demo dan diberi label di UI/footer.
- `APP_DEBUG=false` di produksi agar stack trace tidak terekspos.
- SPA & API satu origin sehingga tidak diperlukan konfigurasi CORS.
