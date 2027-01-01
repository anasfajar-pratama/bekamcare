# Daftar Fitur — BekamCare (Rekam Medis Digital)

Aplikasi konsultasi dan rekam medis digital untuk pusat bekam. Sederhana, responsif ponsel, bernuansa hijau, dan mencakup kebutuhan operasional harian: pendaftaran pasien, konsultasi, ringkasan anamnesi, terapi bekam, jadwal kontrol, laporan, hingga master data titik bekam.

## 1. Autentikasi & Sesi
- Halaman login terpusat: hanya kartu form login di tengah layar dengan latar hijau dan branding BekamCare (tanpa panel samping).
- Login email + kata sandi; token disimpan di localStorage dan dikirim otomatis sebagai `Authorization: Bearer`.
- Dua tombol masuk cepat: **Masuk sebagai Admin** dan **Masuk sebagai Terapis** — masing-masing langsung login memakai akun demo (kredensial juga ditampilkan).
- Akun demo:
  - Admin: `admin@pusatbekam.test` / `password`
  - Terapis: `terapis@pusatbekam.test` / `password`
- Proteksi semua halaman aplikasi (redirect ke login bila belum masuk/sesi berakhir).
- Logout mencabut token aktif di server; nama & role pengguna tampil di sidebar.
- Tampilkan tombol lihat/sembunyikan kata sandi di form login.

## 2. Dashboard Operasional
- Empat kartu statistik: Total Pasien, Total Kunjungan, Kunjungan Bulan Ini, Jadwal Kontrol Aktif (dengan info jadwal terlambat).
- Grafik batang **Tren Kunjungan 6 Bulan Terakhir**.
- **Distribusi Kategori Keluhan** (top 6 dari kategori utama hasil ringkasan anamnesi, bar horizontal).
- **Jadwal Kontrol Terdekat** (menampilkan pasien, catatan, tanggal, badge terlambat/terjadwal, link ke halaman kontrol).
- **Kunjungan Terbaru** (pasien, keluhan, tanggal, kategori, link ke detail rekam medis).
- Aksi cepat: **Tambah Pasien** dan **Konsultasi Baru**.
- Sapaan personal + tanggal lengkap dalam Bahasa Indonesia (WIB).

## 3. Manajemen Pasien
- Daftar pasien dengan pencarian (nama, No. RM, telepon) + debounce, total terdaftar, pagination.
- Tabel di desktop berubah otomatis menjadi kartu bertumpuk di ponsel.
- Tambah & edit pasien melalui modal: nama, jenis kelamin, tanggal lahir, golongan darah, pekerjaan, telepon, alamat, alergi, riwayat penyakit, catatan tambahan.
- Nomor rekam medis otomatis dengan format `RM-YYYY-XXXX`.
- Usia dihitung otomatis dari tanggal lahir.
- Halaman detail pasien:
  - Profil lengkap (avatar inisial, badge No. RM, usia, tanggal lahir, pekerjaan, golongan darah).
  - Statistik pasien (total kunjungan, kunjungan terakhir, kontrol aktif, tanggal terdaftar).
  - Riwayat kunjungan (timeline dengan jenis kunjungan, kategori, keluhan, terapis, link detail).
  - Jadwal kontrol pasien (status & overdue).
  - Kontak, alamat, catatan medis (alergi, riwayat, catatan).
  - Aksi cepat: Edit Data, Mulai Konsultasi, Hapus Pasien.
- Proteksi hapus: pasien yang sudah memiliki riwayat kunjungan tidak dapat dihapus (peringatan jelas dari server).

## 4. Konsultasi & Rekam Medis
### Daftar Kunjungan
- Pencarian (nama pasien, No. RM, keluhan, kategori).
- Filter kategori keluhan dan jenis kunjungan (Konsultasi Awal / Kontrol / Terapi).
- Pagination, badge jenis kunjungan & kategori, tombol Lihat dan Edit.
- State kosong dengan ajakan membuat konsultasi pertama.

### Form Konsultasi (Buat & Edit)
- **Data Kunjungan:** pilih pasien (searchable via daftar 100 pasien terbaru, tampil ringkasan pasien: usia, alergi, riwayat), tanggal & waktu kunjungan (default WIB saat ini), jenis kunjungan.
- **Anamnesi & Pemeriksaan:**
  - Keluhan utama, lama keluhan, intensitas (ringan/sedang/berat), catatan anamnesi bebas.
  - Riwayat penyakit dahulu, riwayat keluarga, alergi, pola hidup.
  - Tanda vital: tekanan darah (mmHg), nadi (x/menit), suhu (°C), pernapasan (x/menit).
  - Pemeriksaan fisik.
  - Tombol **"Isi Contoh"** mengisi anamnesi demo sekali klik (memudahkan penilaian/penggunaan).
  - Tombol **"Buat Ringkasan Anamnesi"** memanggil endpoint `/api/anamnesi/summarize` dan menampilkan ringkasan SOAP secara langsung di panel samping (sticky di desktop, scroll ke panel di ponsel).
- **Terapi & Tindak Lanjut:**
  - Jenis terapi: Bekam Kering, Bekam Basah, Bekam Kering + Basah, Konsultasi Saja.
  - Pemilih titik bekam berbentuk kartu checklist; titik bekam rekomendasi bertanda "Saran" dan otomatis terpilih bila belum ada pilihan (bisa diubah manual, tombol pilih semua rekomendasi / kosongkan).
  - Catatan terapi.
  - Jadwal kontrol opsional + catatan kontrol; tombol **"Terapkan tanggal"** dari saran interval kontrol pada ringkasan anamnesi.
- Simpan rekam medis (POST) / perbarui (PUT); backend selalu menghitung ulang ringkasan anamnesi agar konsisten.
- Edit mode memuat ulang semua data termasuk ringkasan anamnesi, titik bekam snapshot, dan jadwal kontrol pending.

### Detail Rekam Medis
- Header hijau berisi jenis kunjungan, tanggal, nama pasien, No. RM, jenis kelamin & usia, terapis, kategori utama.
- Aksi: **Cetak** (print-ready/PDF), **Edit**, **Hapus** (dengan konfirmasi).
- **Ringkasan Anamnesi**:
  - Alert tanda peringatan `danger`/`caution` (nyeri dada, neurologis akut, perdarahan, sesak berat, TD tinggi, demam, kehamilan, pengencer darah, diabetes).
  - Chip interpretasi tanda vital berwarna (normal/warning/danger).
  - Empat blok SOAP: Subjektif, Objektif, Asesmen, Rencana.
  - Chip gejala terdeteksi, kategori keluhan, rekomendasi titik bekam, disclaimer.
- **Anamnesi & Pemeriksaan:** seluruh isian asli konsultasi ditampilkan rapi.
- **Terapi & Tindak Lanjut:** jenis terapi, daftar titik bekam diterapkan (nama + daerah), catatan terapi, jadwal kontrol beserta status/terlambat.
- Sidebar: data pasien (link profil), tanda vital, informasi kunjungan.
- **Print stylesheet**: menyembunyikan sidebar/tombol/footer, menampilkan header resmi `PT Pusat Bekam Internasional — Rekam Medis Digital`, No. RM, nomor kunjungan, dan seluruh isi rekam medis. Cetak via browser → Simpan sebagai PDF.

## 5. Ringkasan Anamnesi (Fitur Unggulan)
- Mengolah teks anamnesi + data terstruktur + tanda vital menjadi **ringkasan terstruktur SOAP** dalam Bahasa Indonesia.
- Ekstraksi **gejala** dari 26+ pola gejala (nyeri punggung/pinggang, nyeri/kaku leher, bahu, lutut, sendi, pegal linu, kesemutan, sakit kepala/migrain, pusing/vertigo, insomnia, cemas/stres, mudah lelah, maag/lambung, kembung/mual, gangguan BAB, sesak, batuk/flu, alergi, berdebar/nyeri dada, hipertensi, kolesterol, diabetes, asam urat, berat badan, nyeri haid, jerawat/kulit, demam).
- **Deteksi 12 kategori keluhan** dengan skor prioritas primary + secondary: Muskuloskeletal & Pegal Linu, Sakit Kepala & Pusing, Gangguan Tidur, Stres & Kecemasan, Gangguan Pencernaan, Pernapasan & Alergi, Tekanan Darah & Kardiovaskular, Metabolik, Kesehatan Wanita, Kulit & Dermatologi, Kelelahan, Keluhan Umum.
- **Penanganan negasi** (“tidak ada nyeri dada”, “tidak ada mual”, “tanpa keluhan”, dll.) agar tidak memicu gejala/alert palsu.
- **Ekstraksi durasi & intensitas** otomatis dari teks bebas (“sejak 3 hari”, “2 minggu”, “seminggu”, “kemarin”, “berat/sedang/ringan”).
- **Interpretasi tanda vital:** tekanan darah (rendah/normal/prahipertensi/hipertensi derajat 1–2/sangat tinggi), nadi (normal/takikardia/bradikardia), suhu (normal/demam ringan/demam/hipotermia), pernapasan.
- **Red flag medis:** nyeri dada, gejala neurologis akut, tanda perdarahan, sesak berat, TD ≥160/100 mmHg, plus peringatan kehati-hatian (TD 140–159, demam, nadi/RR abnormal, kehamilan, pengencer darah, diabetes).
- **Rekomendasi titik bekam** berdasarkan kategori keluhan dan master data titik (maks. 5, dengan alasan kategori), contoh: muskuloskeletal → Al-Kahil, Al-Matnain, Al-Warik, Al-Katifain; sakit kepala → Al-Akhda'ain, An-Naqrah.
- **Edukasi** sesuai kategori (maks. 2 tips) dan **saran interval kontrol** (berat 1–3 hari, sedang 3–7 hari, ringan 7 hari; “Segera” bila ada red flag).
- **Disclaimer medis**: ringkasan bersifat alat bantu dokumentasi, bukan diagnosis definitif.
- Sepenuhnya berjalan lokal di PHP — deterministik, cepat, tanpa API key, siap shared hosting. Tetap tersimpan di JSON `ai_analysis` + kolom ringkasan agar bisa ditampilkan di detail & laporan.

## 6. Jadwal Kontrol
- Tab status dengan counter: Semua, Terjadwal, Terlambat, Selesai, Dibatalkan.
- Pencarian pasien/No. RM/catatan.
- Deteksi **terlambat** otomatis (status pending dengan tanggal < hari ini, WIB).
- Tambah jadwal manual (pilih pasien, tanggal, catatan).
- Aksi per jadwal:
  - **Selesai** — menandai kontrol telah dilakukan.
  - **Jadwalkan ulang** — ubah tanggal & catatan (untuk jadwal pending).
  - **Batalkan** — status menjadi dibatalkan (dengan konfirmasi).
  - **Hapus** — hapus permanen (dengan konfirmasi).
- Sumber jadwal: link ke rekam medis terkait atau label "Jadwal manual".
- Jadwal kontrol otomatis dibuat saat konsultasi diisi tanggal kontrol (dan ikut terhapus bila rekam medis dihapus).

## 7. Laporan Operasional
- Filter rentang tanggal (Dari–Sampai) + preset: **Bulan Ini**, **30 Hari Terakhir**, **6 Bulan Terakhir** (default 6 bulan).
- Ringkasan: Total Kunjungan, Pasien Baru, Kontrol Selesai (done/total), Kategori Terbanyak.
- Grafik **Kunjungan per Bulan**.
- **Distribusi Kategori Keluhan** dengan jumlah & persentase.
- **Jenis Kunjungan** (Konsultasi Awal, Kontrol, Terapi).
- **Kinerja Terapis** (jumlah kunjungan per terapis dengan progress bar).
- **Export CSV** laporan kunjungan (delimiter `;` + BOM UTF-8 agar ramah Excel Indonesia; kolom: tanggal, No. RM, nama, jenis kelamin, usia, jenis kunjungan, keluhan utama, kategori, terapis, terapi, titik bekam, saran kontrol).

## 8. Master Data Titik Bekam
- 14 titik bekam standar pusat bekam sudah tersedia (Al-Akhda'ain, Al-Kahil, Al-Katifain, Al-Matnain, Al-Warik, Al-Rukbatain, Al-Qolb, Al-Kabid, Al-Kidnah, Al-Ma'idah, Al-Wajh, An-Naqrah, Al-Aqibain, Al-Qadam).
- Setiap titik memiliki: kode, nama, daerah/lokasi, indikasi, deskripsi & catatan keamanan, kategori keluhan yang relevan (untuk ringkasan anamnesi), status aktif/nonaktif.
- Pencarian berdasarkan kode/nama/daerah/indikasi/kategori.
- Tambah, edit, hapus lewat modal; pilihan kategori keluhan berbentuk chip checkbox.
- Hapus titik tidak merusak rekam medis lama karena data titik di kunjungan disimpan sebagai snapshot.

## 9. Tampilan, UX, & Responsivitas
- **Nuansa hijau:** palet emerald/forest green untuk sidebar, header login, tombol utama, badge, grafik, dan aksen.
- **Responsif ponsel:** sidebar berubah menjadi drawer dengan overlay, tabel menjadi kartu, grid statistik 2 kolom, form 1 kolom, tombol aksi melebar, modal bottom-sheet.
- Font Plus Jakarta Sans, ikon Lucide, animasi halus, focus state untuk aksesibilitas.
- Toast notification sukses/error/info, modal dengan tombol Escape/klik luar, dialog konfirmasi hapus, spinner/loading state, empty state informatif.
- **Credit by Anas Fajar Pratama** tampil di halaman login, sidebar, dan footer seluruh halaman (dapat diubah via `VITE_CANDIDATE_NAME`).
- Label **"Data pasien fiktif"** tampil di login dan footer.
- Format tanggal & waktu Bahasa Indonesia, dikunci WIB (Asia/Jakarta).
- Tampilan cetak khusus rekam medis (PDF via browser).

## 10. Data Demo Fiktif (Seeder)
- 2 akun (Admin Pusat Bekam, Terapis Fajar).
- 14 pasien fiktif dengan data lengkap (nama, tanggal lahir, kontak, alamat, pekerjaan, golongan darah, alergi, riwayat, catatan).
- 14 titik bekam beserta kategori keluhan.
- 24 kunjungan tersebar 6 bulan terakhir (Agustus 2026 – Januari 2027) dengan berbagai kategori: muskuloskeletal, kardiovaskular, sakit kepala, pencernaan, gangguan tidur, pernapasan, kesehatan wanita, kulit, metabolik, kelelahan.
- 24 jadwal kontrol: 8 pending (termasuk 1 terlambat dan beberapa mendatang), 16 selesai.
- Seluruh ringkasan SOAP pada data seed dihasilkan oleh engine ringkasan anamnesi yang sama (bukan hardcode), sehingga konsisten dengan fitur.

## 11. Kesiapan Operasional & Hosting
- SPA dan API satu domain; hasil build React sudah berada di `backend/public`.
- `.env.example` produksi + SQL dump `backend/database/pusat_bekam.sql` untuk import via phpMyAdmin.
- `SpaController` + `.htaccess` mendukung deep link SPA dan `php artisan route:cache`.
- Tanpa ketergantungan Node.js, queue worker, API eksternal, atau storage link di server hosting.
- Panduan deploy langkah demi langkah tersedia di `dokumen/techstack.md`.
