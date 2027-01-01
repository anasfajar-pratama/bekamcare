# Implementasi Teknis — BekamCare (Rekam Medis Digital)

Dokumen ini menjelaskan bagaimana aplikasi **BekamCare** diimplementasikan secara teknis: struktur kode, alur data, detail backend dan frontend, engine ringkasan anamnesi, pengujian, serta keputusan desain. Untuk daftar fitur lihat `fitur.md`, untuk stack & panduan hosting lihat `techstack.md`, untuk progres lihat `liststatuspembuatan.md`.

- **Stack:** Laravel 12.78 (PHP 8.2) + MySQL/MariaDB + React 19 + Vite 8
- **Lokasi proyek:** `backend/` (API + SPA build), `frontend/` (source React), `dokumen/`
- **Autentikasi:** Laravel Sanctum bearer token
- **Ringkasan Anamnesi:** `backend/app/Services/AnamnesiSummaryService.php` (engine lokal, tanpa API eksternal)

---

## 1. Arsitektur Ringkas

```
┌──────────────────────────── Browser (desktop / ponsel) ────────────────────────────┐
│  React SPA (hasil build Vite di backend/public: index.html + assets/)             │
│  - React Router (BrowserRouter)        - AuthContext (token di localStorage)       │
│  - ToastContext                        - lib/api.js (fetch wrapper + Bearer token)  │
│  - Halaman: Login, Dashboard, Pasien, Konsultasi, Rekam Medis, Kontrol, Laporan…   │
└───────────────────────────────────────┬────────────────────────────────────────────┘
                                        │  fetch("/api/...")  (satu origin, tanpa CORS)
┌───────────────────────────────────────▼────────────────────────────────────────────┐
│  Laravel 12 (backend/public/index.php + .htaccess, core di luar public saat hosting)│
│  routes/api.php  → Controller → Eloquent Model → MySQL                             │
│  routes/web.php  → SpaController (catch-all non-api → public/index.html)           │
│  AnamnesiSummaryService dipanggil oleh AnamnesiSummaryController (preview) & ConsultationController  │
└───────────────────────────────────────┬────────────────────────────────────────────┘
                                        │
                                   MySQL `pusat_bekam`
             users · patients · bekam_points · consultations · follow_ups · tokens
```

**Prinsip utama:**
1. **Satu origin:** React di-build ke `backend/public`, sehingga API (`/api/*`) dan SPA (`/`, `/pasien/1`, dst.) berjalan di domain yang sama. Tidak perlu konfigurasi CORS dan tidak perlu Node.js di server hosting.
2. **Server sebagai sumber kebenaran ringkasan:** preview ringkasan anamnesi di form memanggil `POST /api/anamnesi/summarize`, tetapi saat rekam medis disimpan/diubah, backend selalu menghitung ulang analisis dengan service yang sama. Jadi data tersimpan selalu konsisten meski pengguna tidak menekan tombol **Buat Ringkasan Anamnesi**.
3. **SPA fallback ter-cache:** route catch-all memakai controller (`SpaController`), bukan closure, sehingga `php artisan route:cache` berhasil untuk produksi.

---

## 2. Struktur File & Tanggung Jawab

### Backend (`backend/`)
| File | Tanggung jawab |
|------|----------------|
| `routes/api.php` | Registrasi seluruh endpoint `/api/*`; grup `auth:sanctum` untuk endpoint terproteksi |
| `routes/web.php` | Catch-all `/{any?}` → `SpaController` dengan constraint regex mengecualikan `api/`, `up`, `storage/` |
| `app/Http/Controllers/AuthController.php` | Login (email+password → token Sanctum), `me`, logout (hapus token aktif) |
| `app/Http/Controllers/PatientController.php` | CRUD pasien, pencarian+pagination, generator No. RM, proteksi hapus |
| `app/Http/Controllers/ConsultationController.php` | CRUD konsultasi, orkestrasi ringkasan anamnesi, snapshot titik bekam, sinkronisasi follow-up |
| `app/Http/Controllers/AnamnesiSummaryController.php` | Endpoint preview `POST /api/anamnesi/summarize` |
| `app/Http/Controllers/FollowUpController.php` | List/filter jadwal kontrol, tambah manual, update status/tanggal, hapus |
| `app/Http/Controllers/BekamPointController.php` | CRUD master titik bekam + validasi kategori keluhan |
| `app/Http/Controllers/DashboardController.php` | Agregasi statistik, tren 6 bulan, distribusi kategori, daftar ringkas |
| `app/Http/Controllers/ReportController.php` | Laporan per rentang tanggal + export CSV streaming |
| `app/Http/Controllers/SpaController.php` | Menyajikan `public/index.html` untuk semua route non-API |
| `app/Services/AnamnesiSummaryService.php` | Service ringkasan anamnesi → SOAP + red flag + rekomendasi titik |
| `app/Models/User.php` | Model user (`HasApiTokens`, field `role`) |
| `app/Models/Patient.php` | Model pasien; cast `birth_date`, appended `age`, relasi konsultasi/follow-up |
| `app/Models/BekamPoint.php` | Model titik bekam; cast `categories` array, `is_active` boolean |
| `app/Models/Consultation.php` | Model rekam medis; cast JSON analisis/titik, relasi pasien/terapis/follow-up |
| `app/Models/FollowUp.php` | Model jadwal kontrol; cast tanggal, appended `is_overdue` |
| `database/migrations/2027_01_01_100001…100004` | Skema `patients`, `bekam_points`, `consultations`, `follow_ups` |
| `database/seeders/DatabaseSeeder.php` | Seeder akun, titik bekam, pasien fiktif, konsultasi (via service ringkasan anamnesi), follow-up |
| `database/pusat_bekam.sql` | Dump MySQL siap import (struktur + data seed) |
| `config/app.php` | Timezone `Asia/Jakarta`, locale `id` |
| `.env` / `.env.example` | Konfigurasi lokal / template produksi Hostinger |

### Frontend (`frontend/`)
| File | Tanggung jawab |
|------|----------------|
| `vite.config.js` | Build ke `../backend/public` (`emptyOutDir: false`), plugin pembersih `assets/`, dev proxy `/api` → `127.0.0.1:8000` |
| `index.html` | Root SPA, favicon, meta, font Plus Jakarta Sans, mount `#root` |
| `src/main.jsx` | `BrowserRouter` → `AuthProvider` → `ToastProvider` → `App`, impor `styles.css` |
| `src/App.jsx` | Definisi route, `ProtectedRoute` (cek sesi, redirect `/login` + simpan `from`) |
| `src/context/AuthContext.jsx` | State user, bootstrap `/me`, `login`, `logout`, listener event `bekamcare:unauthorized` |
| `src/context/ToastContext.jsx` | Notifikasi stacking dengan auto-dismiss 4,2 detik, tipe success/error/info |
| `src/lib/api.js` | Wrapper `fetch("/api"+path)`, `ApiError`, `extractErrorMessage`, `downloadFile`, token localStorage |
| `src/lib/constants.js` | Konstanta kategori/terapi/status, formatting tanggal WIB, helper interval kontrol, `buildAnalysisFromConsultation` |
| `src/components/Layout.jsx` | Sidebar desktop + drawer mobile, nav aktif, kartu user, logout, credit & footer |
| `src/components/ui.jsx` | `BrandMark`, `Spinner`, `PageLoader`, `Modal`, `ConfirmDialog`, `Pagination`, `EmptyState` |
| `src/components/AnamnesiSummary.jsx` | Render alert, chip tanda vital, blok SOAP, tag gejala/kategori, rekomendasi titik, disclaimer |
| `src/components/PatientModal.jsx` | Form tambah/edit pasien (POST/PUT `/patients`) |
| `src/pages/*.jsx` | 10 halaman: Login, Dashboard, Patients, PatientDetail, Consultations, ConsultationForm, ConsultationDetail, FollowUps, Reports, BekamPoints |
| `src/styles.css` | Design system CSS murni: variabel warna hijau, komponen, responsif, print stylesheet |
| `.env` / `.env.example` | `VITE_CANDIDATE_NAME`, `VITE_CLINIC_NAME` |

---

## 3. Implementasi Database

### 3.1 Tabel & kolom kunci
- **`users`** — `name`, `email` unique, `password` (cast `hashed`), `role` default `terapis` (admin/terapis).
- **`patients`** — `medical_record_no` unique (`RM-YYYY-XXXX`), `name`, `gender` enum `L/P`, `birth_date`, `phone`, `address`, `occupation`, `blood_type`, `allergies`, `medical_history`, `notes`, timestamps.
- **`bekam_points`** — `code` unique, `name`, `region`, `indication`, `description`, `categories` JSON, `is_active` boolean.
- **`consultations`** — `patient_id` FK `restrictOnDelete`, `user_id` FK terapis, `visit_date` datetime, `visit_type`, field anamnesi (chief_complaint, duration, severity, anamnesis_text, history_past, family_history, allergy_note, lifestyle, blood_pressure, pulse, temperature, respiration, physical_exam), kolom hasil ringkasan anamnesi (`ai_subjective`, `ai_objective`, `ai_assessment`, `ai_plan`, `ai_analysis` JSON, `primary_category_key`, `primary_category_label`), terapi (`therapy_type`, `bekam_points` JSON, `therapy_notes`).
- **`follow_ups`** — `patient_id` FK cascade, `consultation_id` nullable FK cascade, `scheduled_date`, `note`, `status` enum `pending/done/cancelled`.
- **Tabel bawaan Laravel** — `personal_access_tokens` (Sanctum), `sessions`, `cache`, `jobs`, `migrations`.

### 3.2 Detail model Eloquent
- `Patient::$appends = ['age']`: accessor `getAgeAttribute()` menghitung usia dari `birth_date` (Carbon `->age`), dikirim otomatis di JSON.
- `Patient` cast `birth_date => 'date:Y-m-d'` agar JSON mengembalikan tanggal polos `YYYY-MM-DD` (tanpa shift timezone).
- `FollowUp::$appends = ['is_overdue']`: `true` jika `status === 'pending'` dan `scheduled_date < today()` (timezone aplikasi WIB).
- `Consultation` menyimpan `ai_analysis` dan `bekam_points` sebagai array JSON melalui cast `array`.
- `Consultation` snapshot titik bekam: saat simpan, controller menyimpan `[{id, code, name, region}]` sehingga perubahan/penghapusan master tidak mengubah rekam medis lama.
- `FollowUp::patient()`, `FollowUp::consultation()`; `Consultation::patient()`, `therapist()` (ke `users` via `user_id`), `followUp()` (hasOne).

### 3.3 Generator nomor rekam medis
`PatientController::nextMedicalRecordNo()`:
1. Prefix `RM-{tahun}-`.
2. Ambil semua nomor berprefix, ambil angka terbesar, tambah 1.
3. Format 4 digit (`str_pad`), lalu loop cek unik sebelum dipakai.

---

## 4. Implementasi Backend

### 4.1 Alur autentikasi
1. `POST /api/login` memvalidasi email/password, cek `Hash::check`; salah → `ValidationException` pesan "Email atau kata sandi tidak sesuai."
2. Benar → `$user->createToken('bekamcare-spa')->plainTextToken`, response `{ token, user:{id,name,email,role} }`.
3. Request terproteksi memakai middleware `auth:sanctum` (Bearer token).
4. `POST /api/logout` menghapus token aktif (`currentAccessToken()->delete()`).
5. `GET /api/me` mengembalikan user untuk bootstrap sesi di frontend.

### 4.2 Endpoint pasien
- `index`: query `withCount('consultations')`, filter `search` (name / medical_record_no / phone), `per_page` dibatasi 1–100 (default 8), urut terbaru, `paginate()->withQueryString()`.
- `store`: validasi rules, generate `medical_record_no`, simpan.
- `show`: eager load `consultations` (dengan terapis, urut visit_date desc) dan `followUps`; response menyertakan `stats { total_visits, last_visit_date, pending_followups }`.
- `update`: validasi rules yang sama lalu update.
- `destroy`: jika `consultations()->exists()` → HTTP 422 "Pasien tidak dapat dihapus karena sudah memiliki riwayat kunjungan."; selain itu hapus (follow-up pasien ikut cascade).
- Validasi: nama wajib; gender `L/P`; `birth_date` `before_or_equal:today`; `blood_type` in `A,B,AB,O`; teks maksimum 2000/500.

### 4.3 Endpoint konsultasi (inti alur)
`ConsultationController` memiliki daftar konstan `FIELDS` (field input yang diizinkan) dan method bantu:

1. **`rules()`** — validasi: `patient_id` exists, `visit_date` date, `visit_type` in `VISIT_TYPES`, `chief_complaint` required, `severity` in ringan/sedang/berat, angka vital (`pulse` 0–300, `temperature` 30–45, `respiration` 0–80), `therapy_type` in `THERAPY_TYPES`, `bekam_points[]` exists di tabel, `follow_up_date` date.
2. **`store()`** memanggil `AnamnesiSummaryService::analyze($validated, $patient)` lalu menyimpan:
   - `ai_subjective/objective/assessment/plan` dari `analysis.summary`,
   - `ai_analysis` JSON lengkap,
   - `primary_category_key/label`,
   - `bekam_points` snapshot lewat `pointSnapshot()` (query `BekamPoint::whereIn` → map id/code/name/region),
   - `user_id = auth()->id()`, `visit_date = Carbon::parse(visit_date) ?: now()`,
   - `syncFollowUp($consultation, $validated)`.
3. **`syncFollowUp()`**:
   - Jika `follow_up_date` diisi: buat `FollowUp` pending (note default "Kontrol pasca kunjungan") atau perbarui follow-up pending yang sudah ada.
   - Jika dikosongkan: hapus follow-up pending yang terkait (follow-up selesai/dibatalkan dibiarkan).
4. **`update()`** — sama seperti store, tetapi `patient_id` dan seluruh kolom ringkasan anamnesi dihitung ulang; `visit_date` jatuh ke nilai lama bila kosong.
5. **`index()`** — eager load pasien & terapis; filter `search` (keluhan, kategori, nama/No. RM pasien), `patient_id`, `category`, `visit_type`, `date_from`, `date_to`; urut `visit_date desc, id desc`; pagination default 8.
6. **`destroy()`** — hapus konsultasi (follow-up terkait cascade).

### 4.4 Endpoint jadwal kontrol
- `index`: eager load pasien & konsultasi; filter `status`, `search` (catatan / nama / No. RM); urutan khusus `orderByRaw("FIELD(status,'pending','done','cancelled')")` lalu `scheduled_date asc`; `is_overdue` otomatis dari accessor model.
- `store`: validasi patient_id, scheduled_date, note, consultation_id opsional; status `pending`.
- `update`: `sometimes` untuk `status` (`pending|done|cancelled`), `scheduled_date`, `note`.
- `destroy`: hapus.

### 4.5 Endpoint master titik bekam
- `index`: filter `active_only` dan `search` (code/name/region/indication); response menyertakan `categories` (peta key→label dari service ringkasan anamnesi) agar frontend sinkron.
- `store`/`update`: validasi kode unik (ignore id saat update), nama, region wajib; `categories.*` harus key valid di `AnamnesiSummaryService::CATEGORIES`; `is_active` boolean; kode diubah uppercase + trim.
- `destroy`: hapus (snapshot di konsultasi tetap aman).

### 4.6 Dashboard
`DashboardController::index()` mengembalikan:
- `stats`: total pasien, total konsultasi, konsultasi bulan berjalan (`whereBetween visit_date`), follow-up pending, follow-up overdue (`whereDate('scheduled_date','<',today())`).
- `recent_consultations`: 6 terbaru dengan pasien & terapis.
- `upcoming_follow_ups`: 6 pending terdekat (`scheduled_date asc`).
- `monthly_visits`: loop 6 bulan terakhir (termasuk bulan ini) dengan label bulan Indonesia (`Agu`, `Sep`, dst.), menghitung dari `visit_date->format('Y-m')`, `count` 0 terisi otomatis.
- `category_distribution`: `GROUP BY primary_category_key, primary_category_label` → 6 teratas.

### 4.7 Laporan & export CSV
- `resolveRange()`: validasi `from`/`to` date, default awal bulan–hari ini; jika rentang terbalik otomatis ditukar.
- `index()`: menghitung summary (total kunjungan, pasien baru berdasarkan `created_at`, `followups_total` & `followups_done` berdasarkan `scheduled_date` pada rentang), `by_category`, `by_visit_type`, `by_therapist` (join `users`), dan `by_month` (loop bulan dari `from` s.d. `to`, isi 0).
- `export()`: query kunjungan + pasien + terapis pada rentang, `response()->streamDownload()` dengan:
  - BOM UTF-8 (`\xEF\xBB\xBF`) & delimiter `;` agar ramah Excel Indonesia,
  - Kolom: Tanggal, No. Rekam Medis, Nama Pasien, Jenis Kelamin, Usia, Jenis Kunjungan, Keluhan Utama, Kategori Keluhan, Terapis, Terapi, Titik Bekam, Saran Kontrol.
  - Nama file `laporan-kunjungan-{from}-sampai-{to}.csv`.

### 4.8 SPA fallback & routing
- `routes/web.php`: `Route::get('/{any?}', SpaController::class)->where('any', '^(?!api(?:/|$)|up$|storage/).*$');`
- `SpaController::__invoke()`: jika `public/index.html` ada → `response()->file(...)`; jika belum di-build → HTTP 503 teks arahan build.
- Karena memakai controller, `php artisan route:cache` lolos (sudah diuji).

---

## 5. Implementasi Engine Ringkasan Anamnesi (`AnamnesiSummaryService`)

### 5.1 Input & output
**Input** (array tervalidasi): field anamnesi + tanda vital + opsional objek `Patient` (untuk usia/jenis kelamin/riwayat).
**Output** (`analyze()` mengembalikan array):
```php
[
  'summary' => ['subjective','objective','assessment','plan'],
  'primary_category' => ['key','label','score'],
  'categories' => [ ['key','label','score'], ... ],   // terurut skor
  'symptoms' => [ ['key','label','category'], ... ],
  'alerts' => [ ['type'=>'danger'|'caution','title','message'], ... ],
  'vital_signs' => [ ['key','label','value','status','level'=>'normal|warning|danger'], ... ],
  'duration' => '?string',
  'severity' => '?string',
  'recommended_points' => [ ['id','code','name','region','reason'], ... ], // maks 5
  'education' => ['string', ...],
  'follow_up_suggestion' => ['interval','text'],
  'disclaimer' => string,
  'generated_at' => string,
]
```

### 5.2 Pipeline `analyze()`
1. **Normalisasi teks:** gabung `chief_complaint + anamnesis_text`, lowercase, rapikan spasi.
2. **Penanganan negasi (`stripNegations`):** regex `/\b(?:tidak\s+ada|tanpa|tidak\s+mengalami|tidak\s+disertai|menyangkal)\b[^.,;]*/iu` dibuang sebelum deteksi gejala & alert. Frasa "tidak bisa tidur" tetap terdeteksi karena tidak berpola "tidak ada".
3. **Deteksi gejala (`detectSymptoms`):** 26 entri `SYMPTOM_LEXICON`, tiap entri punya `key`, `label`, `category`, dan daftar `aliases`; cocok bila salah satu alias muncul (`str_contains`). Satu gejala hanya dihitung sekali.
4. **Analisis tanda vital (`analyzeVitals` + `parseBloodPressure`):**
   - TD regex `(\d{2,3})\s*[\/\-]\s*(\d{2,3})`; klasifikasi: <90/60 Rendah (warning), <130/85 Normal, <140/90 Prahipertensi (warning), <160/100 Hipertensi derajat 1 (danger), sisanya Sangat tinggi (danger).
   - Nadi: >100 Takikardia danger, <60 Bradikardia warning, else Normal.
   - Suhu: ≥38 Demam danger, ≥37.5 Demam ringan warning, <36.5 Hipotermia warning, else Normal.
   - Respiration: >24 Takipnea danger, >20 ringan warning, <12 Bradipnea warning.
5. **Deteksi alert (`detectAlerts`):**
   - `danger`: nyeri dada; gejala neurologis akut (pingsan, kejang, lumpuh, bicara pelo, mulut merot, lemah/kesemutan/pandangan kabur mendadak); tanda perdarahan (muntah darah, bab berdarah, batuk darah, tinjau hitam, dll.); sesak berat/sulit bernapas; TD ≥160/100.
   - `caution`: TD 140–159 / 90–99; demam ≥38.5 & ≥37.5; nadi >120/<50; RR >24/<10; kata kunci kehamilan; pengencer darah (warfarin/antikoagulan/klopidogrel); diabetes/gula darah (teks atau riwayat pasien).
6. **Durasi & intensitas:** `resolveDuration` — pakai field `duration` bila ada, else regex angka+satuan (`3 hari`, `2 minggu`), kata tetap (`seminggu`, `sebulan`, `setahun`, `kemarin`), atau bilangan kata (`tiga hari`). `resolveSeverity` — field dulu, else frasa "tak tertahankan/sangat berat" → berat, "berat", "sedang", "ringan/sedikit".
7. **Skor kategori:** 1 poin per gejala pada kategorinya; BP level `danger` menambah 2 poin kategori `cardiovascular`; jika kosong → `general`; urut skor desc lalu urutan `CATEGORIES`; `primary_category` = teratas.
8. **Rekomendasi titik (`recommendPoints`):** ambil `BekamPoint` aktif, bobot kategori = skor + (5 − indeks prioritas); titik diberi skor dari irisan `point.categories` dengan kategori terdeteksi; alasan diambil kategori dengan bobot terbesar; urut skor desc, ambil maksimal 5.
9. **Edukasi & saran kontrol:** `educationFor` mengambil tips dari 2 kategori teratas (tanpa duplikat); `followUpSuggestion` — jika ada alert `danger` → interval `Segera`; else `berat → 1–3 hari`, `sedang → 3–7 hari`, `ringan → 7 hari`, default `3–7 hari`.
10. **Penyusunan narasi:**
    - **Subjective:** kalimat pembuka pasien (gender/usia dari objek Patient) + keluhan + durasi + intensitas; daftar gejala teridentifikasi; catatan anamnesi; riwayat penyakit/keluarga; alergi (fallback ke data pasien); pola hidup.
    - **Objective:** tanda vital dengan status; pemeriksaan fisik (fallback teks default).
    - **Assessment:** kecenderungan utama, kategori penyerta, gejala terdeteksi, jumlah peringatan danger, disclaimer.
    - **Plan:** rekomendasi titik (nama + region), tindakan & sterilisasi, edukasi, tindak lanjut (saran kontrol).

### 5.3 Pemakaian di backend & frontend
- **Preview di form:** `POST /api/anamnesi/summarize` → `AnamnesiSummaryController::summarize()` memvalidasi input ringan (semua nullable, patient_id opsional exists), ambil `Patient` bila ada, panggil service, balikan `{ analysis }`.
- **Penyimpanan:** `ConsultationController::store/update` memanggil service lagi dan menyalin hasil ke kolom-kolom konsultasi (lihat 4.3). Ini menjamin rekam medis tetap memiliki ringkasan walau dibuat lewat API langsung.

---

## 6. Implementasi Seeder (`DatabaseSeeder`)
- Guard idempoten: berhenti jika `User::exists()`.
- **2 user:** `admin@pusatbekam.test` (role admin, nama "Admin Pusat Bekam") dan `terapis@pusatbekam.test` (role terapis, nama "Terapis Fajar"); password `password` (cast `hashed` di model).
- **14 titik bekam standar** (`AKH`, `KHL`, `KTF`, `MTN`, `WRK`, `RKB`, `QLB`, `KBD`, `KDN`, `MID`, `WJH`, `NQR`, `AQB`, `QDM`) lengkap dengan region, indikasi, deskripsi keamanan, dan array kategori keluhan.
- **14 pasien fiktif**: nama, gender, tanggal lahir, telepon, alamat, pekerjaan, golongan darah, alergi, riwayat, catatan; `created_at` di-backdate via `timestamps=false` + `forceFill` agar laporan "pasien baru" bervariasi. No. RM `RM-{tahun}-0001…0014`.
- **24 kunjungan** (`$blueprints`) tersebar 0–152 hari ke belakang (Agustus 2026–Januari 2027) dengan variasi kategori, tanda vital, terapi, titik bekam, dan catatan. Setiap blueprint:
  1. disusun menjadi array input;
  2. `AnamnesiSummaryService::analyze($input, $patient)` dipanggil saat seeding → kolom ringkasan anamnesi & JSON tersimpan realistis dan konsisten dengan engine;
  3. snapshot titik diambil dari map `code => BekamPoint`;
  4. `visit_date` = `now()->subDays(days_ago)->setTimeFromTimeString(time)`; `user_id` bergantian admin/terapis.
- **24 follow-up**: beberapa dengan `after_visit_days` (relatif kunjungan, status done), beberapa dengan `days_from_today` (pending di masa depan/today) dan 1 pending terlambat (−2 hari) untuk mendemonstrasikan badge Terlambat.
- Alternatif tanpa seeder: import `database/pusat_bekam.sql` (struktur + data identik).

---

## 7. Implementasi Frontend

### 7.1 Build & konfigurasi
`frontend/vite.config.js`:
- `@vitejs/plugin-react`; plugin `cleanBackendAssetsPlugin` menghapus `../backend/public/assets` saat `buildStart` agar aset lama tidak menumpuk.
- `build.outDir = ../backend/public`, `emptyOutDir: false` (agar `index.php`, `.htaccess`, `favicon` tidak terhapus), `assetsDir: 'assets'`. Vite menimpa `backend/public/index.html` dan menaruh bundle ber-hash di `backend/public/assets/`.
- Dev server: port 5173 + proxy `/api` ke `http://127.0.0.1:8000`.

> Catatan lingkungan build: pada mesin ini `NODE_ENV=production` + npm `omit=dev` membuat devDependencies tidak terpasang otomatis; instalasi memakai `npm install --include=dev`. Build cukup `npm run build` (script `vite build`).

### 7.2 Auth & API client
- `src/lib/api.js`:
  - `getToken()/setToken()` memakai key `localStorage: bekamcare_token`.
  - `api(path, {method, body, token})`: default token dari localStorage → header `Authorization: Bearer …`; body JSON; parse JSON; `ApiError` membawa `status` + `errors`; jika status 401 dan bukan request `/login` → dispatch `window` custom event `bekamcare:unauthorized`.
  - `extractErrorMessage(error)`: mengambil pesan validasi Laravel pertama (`errors[field][0]`) lalu fallback `message`.
  - `downloadFile(path, fallbackName)`: fetch blob dengan token, membaca `Content-Disposition`, membuat anchor download sementara, revoke object URL.
- `AuthContext`:
  - Saat mount: jika token ada → `api('/me')`; gagal → hapus token. State `booting` dipakai `ProtectedRoute` untuk menahan render (`PageLoader`) agar tidak flicker redirect.
  - `login` menyimpan token+user; `logout` memanggil `/logout` lalu bersihkan token & user.
  - Listener `bekamcare:unauthorized` mengosongkan sesi → `ProtectedRoute` me-redirect ke `/login` sambil menyimpan `location` asal.
- `ProtectedRoute` (`App.jsx`) membungkus `Layout` bersarang (React Router `<Outlet/>`): semua halaman di dalamnya otomatis terlindungi.
- `ToastContext`: `push(message, type)`, auto-dismiss 4200 ms, render icon sesuai tipe; dipakai di seluruh aksi (simpan, hapus, error validasi, dsb.).

### 7.3 Handling tanggal & waktu (WIB)
`src/lib/constants.js`:
- `wibParts()` memanfaatkan `Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Jakarta', … }).formatToParts()`; kasus jam `'24'` dinormalkan ke `'00'`.
- `todayISO()`, `nowLocalInput()` → nilai input date/datetime-local di zona WIB.
- `toLocalInputValue(iso)` → mengubah timestamp API (`…Z`) menjadi `YYYY-MM-DDTHH:mm` WIB untuk prefill edit.
- `addDaysTodayISO(days)`, `addMonthsStartISO(monthsBack)` untuk preset laporan & saran kontrol.
- `formatDate` (string `YYYY-MM-DD` diformat manual dengan nama bulan Indonesia agar tidak bergeser zona; timestamp ISO diformat dengan `timeZone:'Asia/Jakarta'`), `formatDateTime`, `formatLongDate`.
- `parseFollowUpIntervalDays('3–7 hari')` mengambil angka terakhir (7) untuk tombol "Terapkan tanggal".
- `buildAnalysisFromConsultation(c)` menggabungkan `ai_analysis` JSON dengan kolom teks (`ai_subjective…plan`) dan fallback `primary_category`, sehingga halaman detail tetap bisa menampilkan ringkasan terstruktur.

### 7.4 Layout & komponen
- `Layout.jsx`: sidebar hijau gradasi berisi brand, 6 menu (`NavLink` aktif), kartu user + tombol keluar, credit kandidat; pada ≤1024px sidebar menjadi drawer (tombol menu mobile, overlay, close), `useEffect` menutup drawer tiap pathname berubah; footer global berisi credit + label data fiktif.
- `ui.jsx`:
  - `Modal` — tutup via Escape, klik backdrop, kunci scroll body (`body.modal-open`), slot `footer` dan ukuran `lg`.
  - `ConfirmDialog` — turunan Modal dengan ikon & aksi danger/primary + state loading.
  - `Pagination` — menerima meta paginator Laravel (`current_page`, `last_page`, `from`, `to`, `total`), tombol prev/next & nomor halaman dengan elipsis.
  - `EmptyState`, `PageLoader`, `Spinner`, `BrandMark`.
- `AnamnesiSummary.jsx` — komponen presentasi murni: header pill "Ringkasan Anamnesi" + judul + badge kategori utama; daftar alert danger/caution; `VitalChips` berwarna sesuai level; grid blok SOAP (S hijau, O biru, A amber, P ungu); tag gejala; tag kategori (jika >1); tag rekomendasi titik (kode + nama); disclaimer.
- `PatientModal.jsx` — form controlled; saat edit mengisi field dari objek `patient`; submit POST/PUT; error server tampil di kotak `.form-error`; memanggil `onSaved(patient, created)`.

### 7.5 Halaman-halaman
| Halaman | Implementasi utama |
|---------|--------------------|
| **Login** | Halaman login terpusat (hanya kartu form di tengah layar dengan latar hijau, tanpa panel samping); toggle visibilitas sandi; submit `login(email, password)`; dua tombol demo **Masuk sebagai Admin** & **Masuk sebagai Terapis**; jika `user` sudah ada → `<Navigate to={from||'/'}>` |
| **Dashboard** | `useCallback load()` → `/dashboard`; kartu statistik; grafik batang tinggi `count/maxVisit*100%`; bar horizontal kategori; list kontrol terdekat (badge Terlambat) & kunjungan terbaru; link lihat semua |
| **Patients** | debounce 320ms untuk `search`; state `page`; fetch `/patients`; `useSearchParams` membaca `?new=1` → buka modal lalu hapus query; setelah create sukses navigate ke detail pasien; tabel `.rtable` (desktop tabel, mobile kartu berlabel `data-label`); pagination |
| **PatientDetail** | fetch `/patients/:id` → `patient` + `stats`; profil & meta; kartu statistik; timeline riwayat kunjungan; jadwal kontrol pasien; kartu kontak & catatan medis; edit via `PatientModal`; delete via `ConfirmDialog` (error 422 ditampilkan sebagai toast) |
| **Consultations** | filter `search`, `category`, `visit_type` (masing-masing reset page=1); badge jenis kunjungan (`VISIT_BADGE`); tabel + pagination; tombol Lihat/Edit |
| **ConsultationForm** | dipakai untuk create & edit (`useParams().id`); initial load `Promise.all([/patients?per_page=100, /bekam-points?active_only=1, /consultations/:id?])`; prefill edit termasuk follow-up pending & `buildAnalysisFromConsultation`; `fillExample()`; `handleAnalyze()` → `/anamnesi/summarize`, set analysis, auto-select titik rekomendasi jika belum ada yang dipilih, scroll ke panel di layar <1221px; `togglePoint`, `selectRecommendedPoints`, `applyFollowUpSuggestion`; `buildAnalysisPayload()` dipakai ulang saat membuat ringkasan anamnesi & submit; submit POST/PUT → navigate detail; payload angka dikonversi/null-kan |
| **ConsultationDetail** | fetch `/consultations/:id`; header gradient (identitas, kategori, tombol Cetak/Edit/Hapus); kartu `AnamnesiSummary`; baris info anamnesi; kartu terapi (snapshot titik + catatan + follow-up box); sidebar Data Pasien, Tanda Vital (fallback data mentah bila `ai_analysis` kosong), Informasi Kunjungan; tombol Cetak `window.print()`; header cetak `.print-only`; hapus dengan konfirmasi |
| **FollowUps** | load `/follow-ups` + `/patients?per_page=100`; tab status + hitungan klien; filter pencarian klien mencakup nama/No. RM/catatan/keluhan; `FollowUpModal` (tambah manual POST atau jadwalkan ulang PATCH tanggal+catatan); aksi Selesai (`PATCH status done`), Batalkan, Hapus (ConfirmDialog); link ke rekam medis |
| **Reports** | state `from` default `addMonthsStartISO(5)`, `to` = hari ini; effect load `/reports?from&to`; preset Bulan Ini / 30 Hari / 6 Bulan; kartu summary; grafik batang bulanan; bar kategori (persen); jenis kunjungan; kinerja terapis; Export CSV via `downloadFile` + toast |
| **BekamPoints** | fetch `/bekam-points`; filter klien; grid kartu titik dengan status aktif; `PointModal` (kode uppercase, region, indikasi, deskripsi, checkbox kategori dari `CATEGORY_OPTIONS`, toggle `is_active`); hapus via ConfirmDialog dengan catatan snapshot aman |

### 7.6 Styling & responsif (`src/styles.css`)
- **Design tokens:** variabel CSS warna hijau (forest/emerald/mint), abu-hijau netral, amber/red/blue untuk status, radius, shadow, font Plus Jakarta Sans.
- **Komponen:** tombol varian (`btn-primary/outline/ghost/danger/ai/sm/lg/block`), badge, input/select/textarea dengan focus ring, `.card`, `.toolbar`, `.data-table`, `.rtable`, `.tabs`, `.pagination`, `.modal-*`, `.toast-*`, `.empty-state`, `.alert-card`, `.soap-*`, `.vital-*`, `.point-option`, `.points-grid`, `.login-*`, `.record-head`, `.timeline-*`, `.bar-chart`, `.hbar-*`.
- **Responsif:**
  - ≤1220px: layout 2 kolom form konsultasi, detail rekam medis, laporan, dan detail pasien menumpuk 1 kolom; panel ringkasan anamnesi tidak sticky & tanpa batas tinggi.
  - ≤1120px: dashboard 2 kolom → 1 kolom.
  - ≤1024px: sidebar off-canvas (translateX + overlay), topbar mobile sticky, margin konten 0.
  - ≤620px (login): padding kartu & brand dikecilkan; tombol demo akun (grid auto-fit) otomatis tersusun 1 kolom bila layar sempit.
  - ≤860px: tabel `.rtable` berubah menjadi kartu bertumpuk (`thead` disembunyikan, `td::before` menampilkan `data-label`), grid form 1 kolom, toolbar menyusun ulang, modal menjadi bottom-sheet, halaman detail info-row 1 kolom.
  - ≤520px: padding & font kartu mengecil, tombol aksi melebar, toast full-width, phone grid 1 kolom pada dokumen.
- **Print (detail rekam medis):** `@media print` pada `styles.css` menyembunyikan sidebar/topbar/tombol/footer; `.print-only` header muncul (nama klinik + No. RM + nomor kunjungan); kartu border tipis tanpa bayangan; SOAP tetap 2 kolom; `break-inside: avoid` untuk blok informasi. Tombol **Cetak** memanggil `window.print()` → pengguna dapat memilih "Save as PDF".
- **Aksesibilitas:** focus-visible outline hijau, `aria-label` pada tombol ikon, modal `role="dialog"` aria-modal, form label `htmlFor`, `aria-pressed` pada pemilih titik/kategori, `aria-live="polite"` pada toast.

---

## 8. Alur Data End-to-End (Contoh: Membuat Konsultasi)

1. Terapis membuka `/konsultasi/baru?patient_id=1`. `ConsultationForm` memuat daftar pasien (100), titik bekam aktif, dan mengisi `patient_id` dari query.
2. Terapis mengisi anamnesi (atau menekan **Isi Contoh**) lalu **Buat Ringkasan Anamnesi** → `POST /api/anamnesi/summarize` (Bearer token) → `AnamnesiSummaryController` → `AnamnesiSummaryService::analyze()` → response `analysis`.
3. Panel kanan menampilkan `AiSummary`; rekomendasi titik bekam dengan id valid otomatis dipilih bila belum ada titik terpilih.
4. Terapis memilih jenis terapi, menyesuaikan titik, mengisi catatan & jadwal kontrol (bisa "Terapkan tanggal" dari saran jadwal kontrol), lalu **Simpan Rekam Medis** → `POST /api/consultations`.
5. `ConsultationController::store()` memvalidasi, mengambil pasien, memanggil service ringkasan anamnesi sekali lagi, menyimpan rekam medis + snapshot titik + membuat `FollowUp` pending bila `follow_up_date` diisi.
6. Response 201 → frontend toast sukses → `navigate('/konsultasi/{id}')` → `ConsultationDetail` memuat `GET /api/consultations/{id}` dan menampilkan seluruh rekam medis.
7. Perubahan lewat **Edit** memakai `PUT /api/consultations/{id}`: data, ringkasan anamnesi, snapshot titik, dan sinkronisasi follow-up pending ikut diperbarui.
8. Dashboard, jadwal kontrol, dan laporan langsung mencerminkan data baru karena semuanya membaca tabel yang sama.

---

## 9. Implementasi Pengujian yang Dilakukan

| Area | Metode | Hasil |
|------|--------|-------|
| Lint PHP | `php -l` seluruh file `app/`, `database/`, `routes/` | Semua valid |
| Test Laravel | `php artisan test` | 2 passed (Unit + Feature) |
| Route cache | `php artisan route:cache` → `route:clear` | Berhasil (tanpa closure route) |
| API Auth | `POST /api/login`, akses tanpa token | Login token + data user; tanpa token → 401 |
| API Ringkasan Anamnesi | `POST /api/anamnesi/summarize` (nyeri dada + TD 150/95) | Kategori `cardiovascular`, alert danger & caution sesuai |
| API Konsultasi | create, update, delete via UI & HTTP | ringkasan anamnesi tersimpan, snapshot titik, auto follow-up, update follow-up pending berhasil |
| API Pasien | create (No. RM otomatis, umur), update, delete; delete pasien berriwayat | 422 dengan pesan untuk pasien dengan kunjungan |
| API Titik Bekam | create, update (kategori & nonaktif), delete | Berhasil |
| API Follow-up | tambah manual, update status, hapus | Berhasil |
| API Laporan | `/reports` rentang 6 bulan, `/reports/export` | JSON lengkap; CSV 200 `text/csv; charset=UTF-8` |
| UI Browser desktop | Login demo, dashboard, pasien, tambah pasien (modal), form ringkasan anamnesi + simpan, edit rekam medis + ubah tanggal kontrol, kontrol, laporan+export CSV, titik bekam | Semua alur lolos; dicek screenshot 1440×900 |
| UI Browser mobile | Dashboard, detail rekam medis, login, drawer menu | Responsif; dicek screenshot 390×844 |
| Cetak | Generate PDF halaman detail rekam medis | PDF terbentuk dengan print stylesheet |
| SQL dump | Import `pusat_bekam.sql` ke database baru | Struktur + data cocok (2 user, 14 pasien, 14 titik, 24 kunjungan, 24 follow-up) |

---

## 10. Keputusan Desain & Batasan

1. **Ringkasan anamnesi menggunakan pemrosesan rule-based lokal, bukan LLM eksternal.** Dipilih agar deterministik, cepat, berjalan di shared hosting tanpa API key/biaya, serta selalu tersedia saat didemokan. Keterbatasan: bergantung pada lexicon/alias — kalimat bebas yang sangat tidak lazim bisa tidak tertangkap atau menghasilkan positif palsu. Engine terisolasi di satu service class sehingga mudah ditambah provider LLM eksternal di masa depan.
2. **Dua kali pemrosesan ringkasan anamnesi (preview & saat simpan).** Disengaja agar data tersimpan konsisten meski klien memanggil API langsung atau tidak menekan tombol Buat Ringkasan Anamnesi.
3. **Titik bekam disimpan sebagai snapshot JSON.** Melindungi rekam medis historis saat master titik diedit/dihapus; konsekuensinya nama titik lama tidak mengikuti pembaruan master (memang diinginkan untuk rekam medis).
4. **Role admin/terapis tersimpan & tampil, belum ada otorisasi granular.** Semua pengguna login dapat menjalankan operasi CRUD; role saat ini bersifat informatif untuk demo.
5. **Token disimpan di localStorage.** Sederhana untuk SPA tanpa cookie/CSRF; risiko XSS diminimalkan karena React melakukan escaping output dan tidak ada konten HTML pengguna yang dirender sebagai HTML. Produksi nyata dapat memakai cookie Sanctum + middleware `EnsureFrontendRequestsAreStateful`.
6. **Jadwal kontrol & konsultasi.** Menghapus konsultasi ikut menghapus follow-up terkait (FK cascade). Mengedit konsultasi hanya memperbarui/menghapus follow-up berstatus `pending`; follow-up yang sudah selesai/dibatalkan dibiarkan sebagai riwayat.
7. **List follow-up & titik bekam tidak dipaginasi.** Diasumsikan jumlah data operasional skala kecil-menengah; follow-up dikembalikan sekaligus dengan urutan pending → done → cancelled. Pagination dapat ditambahkan bila volume membesar.
8. **CSV memakai pemisah `;` + BOM UTF-8** agar langsung rapi di Excel regional Indonesia.
9. **Tanggal disimpan lokal WIB.** `APP_TIMEZONE=Asia/Jakarta`; input `datetime-local` dikirim apa adanya lalu di-parse Carbon pada zona aplikasi; frontend memformat semua timestamp dengan `timeZone: 'Asia/Jakarta'` agar konsisten lintas perangkat.
10. **Tampilan vektor & CSS murni.** Tanpa framework UI berat, hasil build ringan (±51 KB CSS gzip 10,7 KB; ±380 KB JS gzip 110,8 KB). Ikon Lucide di-tree-shake Vite.
11. **Tidak ada upload file / storage / queue.** Semua data di MySQL; tidak perlu `storage:link` atau worker di Hostinger.

---

## 11. Menjalankan & Build Ulang

```powershell
# 1. Database lokal (XAMPP)
& C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS pusat_bekam CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. Backend
cd F:\pusatBekam\backend
composer install
php artisan migrate:fresh --seed --force      # atau import database/pusat_bekam.sql

# 3. Frontend (di mesin ini gunakan --include=dev karena NODE_ENV production)
cd F:\pusatBekam\frontend
npm install --include=dev
npm run build                                  # hasil -> backend/public/{index.html, assets/}

# 4. Server lokal (Laravel menyajikan SPA + API sekaligus)
cd F:\pusatBekam\backend
php artisan serve --host=127.0.0.1 --port=8000
```

- Alamat lokal: `http://127.0.0.1:8000` — akun demo `admin@pusatbekam.test` / `password`.
- Link hosting: https://bekamcare.kebunkode.com
- Mode pengembangan frontend: `npm run dev` (port 5173, proxy `/api` ke 8000).
- Deploy Hostinger: lihat langkah lengkap di `dokumen/techstack.md` (upload core di luar `public_html`, isi `public/` ke `public_html`, sesuaikan path `index.php`, `.env`, import SQL/migrate, cache config/route/view).
- Mengganti credit kandidat: ubah `VITE_CANDIDATE_NAME` di `frontend/.env` → `npm run build` → unggah ulang `public/index.html` + `assets/`.

---

## 12. Peta Fitur → File Utama

| Fitur | Backend | Frontend |
|-------|---------|----------|
| Login/logout/sesi | `AuthController`, `User`, Sanctum | `Login.jsx`, `AuthContext`, `api.js`, `App.jsx` |
| Dashboard | `DashboardController` | `Dashboard.jsx` |
| Pasien CRUD & detail | `PatientController`, `Patient` | `Patients.jsx`, `PatientDetail.jsx`, `PatientModal.jsx` |
| Form konsultasi + ringkasan anamnesi | `ConsultationController@store/update`, `AnamnesiSummaryController`, `AnamnesiSummaryService` | `ConsultationForm.jsx`, `AnamnesiSummary.jsx` |
| Detail & cetak rekam medis | `ConsultationController@show`, `BekamPoint` snapshot | `ConsultationDetail.jsx`, `AnamnesiSummary.jsx`, print CSS |
| Jadwal kontrol | `FollowUpController`, `FollowUp` | `FollowUps.jsx` |
| Laporan & CSV | `ReportController` | `Reports.jsx`, `api.js#downloadFile` |
| Master titik bekam | `BekamPointController`, `BekamPoint` | `BekamPoints.jsx` |
| Build & SPA fallback | `SpaController`, `routes/web.php`, `vite.config.js` | `index.html`, `main.jsx`, `styles.css` |
| Data seed fiktif | `DatabaseSeeder`, `pusat_bekam.sql` | `constants.js` (label/format) |
