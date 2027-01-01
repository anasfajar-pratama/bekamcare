# List Rencana Pembuatan — BekamCare (AI Digital Medical Record)

## 1. Informasi Proyek
- **Nama aplikasi:** BekamCare — AI Digital Medical Record
- **Instansi:** PT Pusat Bekam Internasional
- **Jenis pekerjaan:** Job Test Fullstack Developer — sistem konsultasi dan rekam medis pusat bekam
- **Fokus utama:** Mengolah hasil anamnesis menjadi ringkasan terstruktur (SOAP) berbasis AI
- **Stack yang dipilih:** Laravel 12 (PHP 8.2) + MySQL/MariaDB + React 19 (Vite)
- **Target hosting:** Hostinger shared hosting
- **Tampilan:** Nuansa hijau, responsif untuk ponsel dan desktop
- **Credit:** `Credit by Anas Fajar Pratama` (dapat diubah melalui `VITE_CANDIDATE_NAME`)
- **Link hosting:** https://bekamcare.kebunkode.com
- **Data:** Seluruh pasien, kunjungan, dan contoh rekam medis menggunakan data fiktif

## 2. Tujuan & Ruang Lingkup
1. Menyediakan pencatatan pasien dan rekam medis konsultasi bekam yang rapi dan mudah dicari.
2. Mengubah catatan anamnesis bebas (teks) + tanda vital menjadi ringkasan terstruktur S-O-A-P secara otomatis.
3. Mendeteksi gejala, kategori keluhan, tanda peringatan medis (red flag), dan merekomendasikan titik bekam.
4. Mengelola tindak lanjut / jadwal kontrol pasien.
5. Menyediakan laporan operasional dan export CSV.
6. Mengelola master data titik bekam beserta kategori relevansinya untuk rekomendasi AI.
7. Aplikasi ringan dan siap dijalankan di Hostinger shared hosting (tanpa ketergantungan API eksternal).

## 3. Struktur Folder
```
F:\pusatBekam
├── backend/                 # Laravel 12 + REST API + SPA fallback + seed data
│   ├── app/Http/Controllers # Auth, Patient, Consultation, Ai, FollowUp, BekamPoint, Dashboard, Report, Spa
│   ├── app/Models           # User, Patient, BekamPoint, Consultation, FollowUp
│   ├── app/Services         # AnamnesisAiService (engine AI anamnesis)
│   ├── database/migrations  # Skema tabel MySQL
│   ├── database/seeders     # Data fiktif + 14 titik bekam + 24 riwayat kunjungan
│   ├── database/pusat_bekam.sql # Dump SQL siap import untuk hosting
│   └── public/              # Front controller Laravel + hasil build React (index.html, assets/, favicon.svg)
├── frontend/                # React 19 + Vite
│   └── src/
│       ├── components/      # Layout, UI primitives, PatientModal, AiSummary
│       ├── context/         # AuthContext, ToastContext
│       ├── lib/             # api.js, constants.js (format tanggal WIB, kategori, dll.)
│       └── pages/           # Login, Dashboard, Patients, PatientDetail, Consultations,
│                            # ConsultationForm, ConsultationDetail, FollowUps, Reports, BekamPoints
├── dokumen/                 # perintah.md, listrencana, liststatus, techstack, fitur
└── README.md
```

## 4. Rencana Tahapan Pembuatan
- [x] **Tahap 1 — Analisis kebutuhan:** membaca `perintah.md`, menetapkan kebutuhan operasional pusat bekam, alur konsultasi, dan kriteria penilaian (credit + data fiktif).
- [x] **Tahap 2 — Desain arsitektur:** Laravel REST API + React SPA yang di-build ke `backend/public` agar satu origin saat hosting; autentikasi token Sanctum; SPA fallback controller.
- [x] **Tahap 3 — Setup backend:** Laravel 12, konfigurasi MySQL `pusat_bekam`, timezone `Asia/Jakarta`, Sanctum.
- [x] **Tahap 4 — Perancangan database:** tabel `users`, `patients`, `bekam_points`, `consultations`, `follow_ups`, `personal_access_tokens` beserta relasi & index.
- [x] **Tahap 5 — Engine AI Anamnesis:** `AnamnesisAiService` (lexicon gejala Indonesia, skor kategori, parsing durasi/intensitas, penanganan negasi, interpretasi tanda vital, red flag, rekomendasi titik bekam, edukasi, saran kontrol).
- [x] **Tahap 6 — API endpoints:** login/logout/me, dashboard, pasien CRUD, konsultasi CRUD, AI summarize, jadwal kontrol, titik bekam CRUD, laporan + export CSV.
- [x] **Tahap 7 — Seeder data fiktif:** 2 akun demo, 14 pasien fiktif, 14 titik bekam standar, 24 kunjungan (6 bulan terakhir), 24 jadwal kontrol dengan hasil analisis AI.
- [x] **Tahap 8 — Frontend React:** setup Vite, routing, auth context, toast, API client, helper format tanggal WIB.
- [x] **Tahap 9 — Halaman aplikasi:** Login, Dashboard, Pasien + detail, Kunjungan & Rekam Medis, Form Konsultasi dengan panel AI, Detail rekam medis cetak, Jadwal Kontrol, Laporan, Titik Bekam.
- [x] **Tahap 10 — Desain UI/UX:** tema hijau, layout sidebar + drawer mobile, tabel menjadi kartu di ponsel, grafik CSS, modal, badge, empty state, print stylesheet.
- [x] **Tahap 11 — Build & integrasi:** `npm run build` ke `backend/public`, SPA fallback Laravel, uji alur di browser desktop & mobile.
- [x] **Tahap 12 — Pengujian:** smoke test API (login, CRUD, validasi 401/422, export CSV), uji UI (AI summarize, simpan, edit, tambah pasien), generate PDF cetak rekam medis.
- [x] **Tahap 13 — Kesiapan Hostinger:** `.env.example` produksi, SQL dump, uji `route:cache`, dokumentasi deploy.
- [x] **Tahap 14 — Dokumentasi:** list rencana, list status, techstack, fitur, README.
- [x] **Tahap 15 — Dokumen delivery HTML:** panduan penggunaan bergambar self-contained untuk user (`dokumen/panduan-penggunaan-bekamcare.html`).

## 5. Milestone & Deliverable
| No | Deliverable | Keterangan |
|----|-------------|------------|
| 1 | Aplikasi web berjalan | Laravel + React+MySQL, lokal di `http://127.0.0.1:8000` |
| 2 | Engine AI anamnesis | Ringkasan SOAP + red flag + rekomendasi titik bekam |
| 3 | Data demo fiktif | 14 pasien, 24 kunjungan, 24 kontrol, 14 titik bekam |
| 4 | Dokumentasi proyek | 4 file di folder `dokumen/` + `README.md` |
| 5 | Paket siap hosting | Hasil build di `backend/public`, `.env.example`, `pusat_bekam.sql` |
| 6 | Dokumen delivery untuk user | `dokumen/panduan-penggunaan-bekamcare.html` — HTML self-contained berisi penjelasan singkat + cara penggunaan bergambar, siap dikirim/dicetak PDF |

## 6. Rencana Tindak Lanjut (Opsional)
- Upload ke Hostinger mengikuti panduan pada `dokumen/techstack.md`.
- Ganti nama kandidat credit jika diperlukan melalui `frontend/.env` (`VITE_CANDIDATE_NAME`) lalu rebuild.
- Pengembangan lanjutan yang mungkin: export PDF langsung dari server, manajemen multi-cabang, jadwal terapis, atau integrasi LLM eksternal opsional.
