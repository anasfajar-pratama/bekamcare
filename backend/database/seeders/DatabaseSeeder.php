<?php

namespace Database\Seeders;

use App\Models\BekamPoint;
use App\Models\Consultation;
use App\Models\FollowUp;
use App\Models\Patient;
use App\Models\User;
use App\Services\AnamnesiSummaryService;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (User::query()->exists()) {
            return;
        }

        $admin = User::create([
            'name' => 'Admin Pusat Bekam',
            'email' => 'admin@pusatbekam.test',
            'password' => 'password',
            'role' => 'admin',
        ]);

        $therapist = User::create([
            'name' => 'Terapis Fajar',
            'email' => 'terapis@pusatbekam.test',
            'password' => 'password',
            'role' => 'terapis',
        ]);

        $pointMap = $this->seedBekamPoints();
        $patients = $this->seedPatients();
        $this->seedConsultations($patients, $pointMap, $admin, $therapist);
    }

    private function seedBekamPoints(): array
    {
        $points = [
            [
                'code' => 'AKH',
                'name' => "Al-Akhda'ain",
                'region' => 'Kepala belakang kanan & kiri (area oksipital)',
                'indication' => 'Sakit kepala, migrain, pusing, vertigo, insomnia, hipertensi ringan.',
                'description' => 'Dua titik di bagian belakang kepala kanan dan kiri. Hindari pada pasien dengan luka terbuka atau kelainan tulang tengkorak.',
                'categories' => ['headache', 'sleep', 'cardiovascular', 'stress'],
            ],
            [
                'code' => 'KHL',
                'name' => 'Al-Kahil',
                'region' => 'Punggung atas (antara tulang belikat)',
                'indication' => 'Nyeri leher, bahu, punggung atas, pegal linu, stres, kelelahan, hipertensi.',
                'description' => 'Titik utama bekam sunnah di punggung atas. Perhatikan kedalaman dan toleransi pasien.',
                'categories' => ['musculoskeletal', 'stress', 'cardiovascular', 'fatigue', 'sleep'],
            ],
            [
                'code' => 'KTF',
                'name' => 'Al-Katifain',
                'region' => 'Bahu kanan & kiri',
                'indication' => 'Nyeri bahu, kaku leher, ketegangan otot akibat postur.',
                'description' => 'Bekam pada area otot bahu; hindari langsung pada tulang.',
                'categories' => ['musculoskeletal'],
            ],
            [
                'code' => 'MTN',
                'name' => 'Al-Matnain',
                'region' => 'Punggung tengah hingga pinggang',
                'indication' => 'Nyeri punggung bawah, pegal linu, nyeri pinggang, saraf terjepit.',
                'description' => 'Deretan titik di kanan-kiri tulang punggung; tidak dilakukan tepat di atas tulang.',
                'categories' => ['musculoskeletal'],
            ],
            [
                'code' => 'WRK',
                'name' => 'Al-Warik',
                'region' => 'Pinggul / sisi bokong',
                'indication' => 'Nyeri pinggul, nyeri pinggang menjalar, kesemutan.',
                'description' => 'Arahkan ke area otot pinggul; hindari area bokong bagian dalam.',
                'categories' => ['musculoskeletal'],
            ],
            [
                'code' => 'RKB',
                'name' => 'Al-Rukbatain',
                'region' => 'Lutut kanan & kiri',
                'indication' => 'Nyeri lutut, nyeri sendi, asam urat.',
                'description' => 'Bekam di sekitar lutut; perhatikan kulit tipis dan pembuluh darah.',
                'categories' => ['musculoskeletal', 'metabolic'],
            ],
            [
                'code' => 'QLB',
                'name' => 'Al-Qolb',
                'region' => 'Dada kiri (area otot dada)',
                'indication' => 'Berdebar, kecemasan, ketegangan dada.',
                'description' => 'Titik dada kiri untuk keluhan ringan; jangan lakukan bila ada keluhan jantung akut tanpa evaluasi medis.',
                'categories' => ['cardiovascular', 'stress'],
            ],
            [
                'code' => 'KBD',
                'name' => 'Al-Kabid',
                'region' => 'Bawah tulang rusuk kanan (area hati)',
                'indication' => 'Gangguan pencernaan, mual, kolesterol tinggi, detoksifikasi.',
                'description' => 'Bekam pada area hati; hati-hati pada pasien dengan gangguan pembekuan darah.',
                'categories' => ['digestive', 'metabolic'],
            ],
            [
                'code' => 'KDN',
                'name' => 'Al-Kidnah',
                'region' => 'Pinggang samping kanan & kiri (area ginjal)',
                'indication' => 'Nyeri pinggang, kelelahan, kolesterol, detoksifikasi.',
                'description' => 'Titik di area pinggang samping; evaluasi fungsi ginjal bila ada riwayat penyakit ginjal.',
                'categories' => ['musculoskeletal', 'metabolic', 'fatigue'],
            ],
            [
                'code' => 'MID',
                'name' => "Al-Ma'idah",
                'region' => 'Perut kiri atas (area lambung)',
                'indication' => 'Maag, asam lambung, kembung, mual.',
                'description' => 'Bekam pada area lambung dengan hisap ringan; tidak dianjurkan saat perut penuh.',
                'categories' => ['digestive'],
            ],
            [
                'code' => 'WJH',
                'name' => 'Al-Wajh',
                'region' => 'Wajah (rahang, dahi, sekitar hidung sesuai indikasi)',
                'indication' => 'Jerawat, sinusitis, sakit kepala tegang, nyeri gigi.',
                'description' => 'Bekam wajah membutuhkan jarum halus dan hisap ringan. Hindari area mata.',
                'categories' => ['skin', 'respiratory', 'headache'],
            ],
            [
                'code' => 'NQR',
                'name' => 'An-Naqrah',
                'region' => 'Tengkuk / pangkal leher belakang',
                'indication' => 'Nyeri leher, kaku leher, pusing tegang.',
                'description' => 'Bekam di tengkuk; hindari posisi terlalu dalam dan pasien dengan osteoporosis berat.',
                'categories' => ['musculoskeletal', 'headache'],
            ],
            [
                'code' => 'AQB',
                'name' => 'Al-Aqibain',
                'region' => 'Betis kanan & kiri',
                'indication' => 'Nyeri kaki, kesemutan, mudah lelah, kram.',
                'description' => 'Bekam betis; hati-hati varises berat dan pembuluh darah superfisial.',
                'categories' => ['musculoskeletal', 'fatigue'],
            ],
            [
                'code' => 'QDM',
                'name' => 'Al-Qadam',
                'region' => 'Telapak kaki / punggung kaki',
                'indication' => 'Kesemutan, asam urat, nyeri kaki, kelelahan.',
                'description' => 'Bekam kaki; perhatikan kebersihan dan pasien diabetes (risiko luka).',
                'categories' => ['musculoskeletal', 'metabolic', 'fatigue'],
            ],
        ];

        foreach ($points as $point) {
            $point['is_active'] = true;
            BekamPoint::create($point);
        }

        return BekamPoint::all()->keyBy('code')->all();
    }

    private function seedPatients(): array
    {
        $data = [
            [
                'name' => 'Ahmad Fauzan', 'gender' => 'L', 'birth_date' => '1985-04-12',
                'phone' => '0812-1100-2201', 'address' => 'Jl. Melati No. 12, Bandung',
                'occupation' => 'Karyawan Swasta', 'blood_type' => 'O',
                'allergies' => 'Tidak ada', 'medical_history' => 'Hipertensi ringan (rutin kontrol)',
                'notes' => 'Sering bekerja di depan laptop lebih dari 8 jam', 'created_days_ago' => 160,
            ],
            [
                'name' => 'Siti Rahmawati', 'gender' => 'P', 'birth_date' => '1990-08-21',
                'phone' => '0813-2200-3312', 'address' => 'Jl. Kenanga No. 5, Cimahi',
                'occupation' => 'Guru', 'blood_type' => 'A',
                'allergies' => 'Alergi debu', 'medical_history' => 'Tidak ada',
                'notes' => 'Suka begadang menyiapkan bahan ajar', 'created_days_ago' => 135,
            ],
            [
                'name' => 'Budi Santoso', 'gender' => 'L', 'birth_date' => '1978-01-30',
                'phone' => '0857-3300-4423', 'address' => 'Perum Griya Asri Blok C2, Bandung',
                'occupation' => 'Sopir', 'blood_type' => 'B',
                'allergies' => 'Tidak ada', 'medical_history' => 'Kolesterol tinggi',
                'notes' => 'Sering duduk lama saat menyetir', 'created_days_ago' => 130,
            ],
            [
                'name' => 'Dewi Lestari', 'gender' => 'P', 'birth_date' => '1995-11-09',
                'phone' => '0819-4400-5534', 'address' => 'Jl. Anggrek No. 18, Bandung',
                'occupation' => 'Karyawan Swasta', 'blood_type' => 'O',
                'allergies' => 'Alergi seafood', 'medical_history' => 'Riwayat maag',
                'notes' => 'Pola makan tidak teratur', 'created_days_ago' => 120,
            ],
            [
                'name' => 'Rizky Pratama', 'gender' => 'L', 'birth_date' => '1992-06-17',
                'phone' => '0812-5500-6645', 'address' => 'Jl. Sukamaju No. 7, Cimahi',
                'occupation' => 'Mahasiswa', 'blood_type' => 'A',
                'allergies' => 'Tidak ada', 'medical_history' => 'Tidak ada',
                'notes' => 'Sering begadang dan minum kopi', 'created_days_ago' => 110,
            ],
            [
                'name' => 'Nurul Aisyah', 'gender' => 'P', 'birth_date' => '1988-03-25',
                'phone' => '0813-6600-7756', 'address' => 'Jl. Mawar No. 3, Bandung',
                'occupation' => 'Guru', 'blood_type' => 'AB',
                'allergies' => 'Tidak ada', 'medical_history' => 'Hipertensi ringan',
                'notes' => 'Kurang aktivitas fisik', 'created_days_ago' => 100,
            ],
            [
                'name' => 'Hendra Gunawan', 'gender' => 'L', 'birth_date' => '1975-09-14',
                'phone' => '0856-7700-8867', 'address' => 'Jl. Pasir Kaliki No. 44, Bandung',
                'occupation' => 'Wiraswasta', 'blood_type' => 'O',
                'allergies' => 'Tidak ada', 'medical_history' => 'Asam urat',
                'notes' => 'Sering konsumsi makanan tinggi purin', 'created_days_ago' => 90,
            ],
            [
                'name' => 'Maya Puspita', 'gender' => 'P', 'birth_date' => '1993-02-08',
                'phone' => '0878-8800-9978', 'address' => 'Jl. Cendana No. 9, Bandung',
                'occupation' => 'Desainer Grafis', 'blood_type' => 'B',
                'allergies' => 'Alergi dingin', 'medical_history' => 'Tidak ada',
                'notes' => 'Bekerja lama di depan komputer', 'created_days_ago' => 80,
            ],
            [
                'name' => 'Agus Setiawan', 'gender' => 'L', 'birth_date' => '1983-12-01',
                'phone' => '0812-9900-1089', 'address' => 'Jl. Dahlia No. 21, Bandung',
                'occupation' => 'Guru', 'blood_type' => 'A',
                'allergies' => 'Tidak ada', 'medical_history' => 'Tidak ada',
                'notes' => 'Olahraga tidak rutin', 'created_days_ago' => 65,
            ],
            [
                'name' => 'Fitri Handayani', 'gender' => 'P', 'birth_date' => '1997-07-19',
                'phone' => '0821-1000-2190', 'address' => 'Jl. Flamboyan No. 6, Cimahi',
                'occupation' => 'Perawat', 'blood_type' => 'O',
                'allergies' => 'Tidak ada', 'medical_history' => 'Anemia ringan',
                'notes' => 'Sering kerja shift malam', 'created_days_ago' => 55,
            ],
            [
                'name' => 'Dimas Saputra', 'gender' => 'L', 'birth_date' => '2000-05-03',
                'phone' => '0813-1000-3111', 'address' => 'Jl. Sukahaji No. 14, Bandung',
                'occupation' => 'Mahasiswa', 'blood_type' => 'B',
                'allergies' => 'Alergi kacang', 'medical_history' => 'Tidak ada',
                'notes' => 'Aktivitas fisik ringan', 'created_days_ago' => 45,
            ],
            [
                'name' => 'Intan Permatasari', 'gender' => 'P', 'birth_date' => '1991-10-27',
                'phone' => '0857-1000-4222', 'address' => 'Jl. Cibaduyut No. 32, Bandung',
                'occupation' => 'Wiraswasta', 'blood_type' => 'A',
                'allergies' => 'Tidak ada', 'medical_history' => 'Tidak ada',
                'notes' => 'Banyak berdiri saat bekerja', 'created_days_ago' => 35,
            ],
            [
                'name' => 'Wahyu Hidayat', 'gender' => 'L', 'birth_date' => '1987-08-11',
                'phone' => '0812-1000-5333', 'address' => 'Jl. Kopo No. 18, Bandung',
                'occupation' => 'Karyawan Swasta', 'blood_type' => 'O',
                'allergies' => 'Tidak ada', 'medical_history' => 'Diabetes tipe 2 (terkontrol)',
                'notes' => 'Pola makan perlu dijaga', 'created_days_ago' => 20,
            ],
            [
                'name' => 'Rina Marlina', 'gender' => 'P', 'birth_date' => '1996-04-22',
                'phone' => '0813-1000-6444', 'address' => 'Jl. Antapani No. 77, Bandung',
                'occupation' => 'Karyawan Swasta', 'blood_type' => 'B',
                'allergies' => 'Tidak ada', 'medical_history' => 'Tidak ada',
                'notes' => 'Stres kerja, kurang tidur', 'created_days_ago' => 8,
            ],
        ];

        $patients = [];
        $prefix = 'RM-'.now()->format('Y').'-';

        foreach ($data as $index => $row) {
            $createdAt = now()->subDays($row['created_days_ago']);
            $patient = Patient::create([
                'medical_record_no' => $prefix.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT),
                'name' => $row['name'],
                'gender' => $row['gender'],
                'birth_date' => $row['birth_date'],
                'phone' => $row['phone'],
                'address' => $row['address'],
                'occupation' => $row['occupation'],
                'blood_type' => $row['blood_type'],
                'allergies' => $row['allergies'],
                'medical_history' => $row['medical_history'],
                'notes' => $row['notes'],
            ]);

            $patient->timestamps = false;
            $patient->forceFill(['created_at' => $createdAt, 'updated_at' => $createdAt])->save();
            $patient->timestamps = true;

            $patients[] = $patient;
        }

        return $patients;
    }

    private function seedConsultations(array $patients, array $pointMap, User $admin, User $therapist): void
    {
        $summaryService = app(AnamnesiSummaryService::class);

        $blueprints = [
            [
                'patient' => 1, 'days_ago' => 152, 'time' => '09:30', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Nyeri punggung bawah dan pegal pada leher',
                'duration' => '2 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien mengeluh nyeri punggung bawah sejak 2 minggu, pegal pada leher dan bahu karena sering bekerja di depan laptop. Kesemutan ringan pada tangan kanan. Tidak ada nyeri dada. Terapi bekam basah diberikan pada titik punggung dan pinggul, keluhan nyeri berkurang setelah terapi.',
                'history_past' => 'Hipertensi ringan', 'family_history' => 'Ayah memiliki riwayat hipertensi',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Kurang olahraga, sering duduk lama',
                'blood_pressure' => '130/80', 'pulse' => 82, 'temperature' => 36.7, 'respiration' => 18,
                'physical_exam' => 'Tekanan pada otot leher dan punggung bawah terasa; tidak ada tanda neurologis fokal.',
                'therapy_type' => 'Bekam Basah', 'points' => ['KHL', 'MTN', 'WRK'],
                'therapy_notes' => 'Pasien toleran, keluhan nyeri berkurang setelah terapi.',
                'follow_up' => ['after_visit_days' => 5, 'status' => 'done', 'note' => 'Kontrol pasca bekam'],
            ],
            [
                'patient' => 3, 'days_ago' => 148, 'time' => '10:15', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Nyeri leher dan bahu terasa kaku',
                'duration' => '1 bulan', 'severity' => 'sedang',
                'anamnesis_text' => 'Nyeri leher dan kaku bahu sejak 1 bulan, terutama setelah menyetir lama. Pegal linu pada kedua bahu. Tidak ada kesemutan.',
                'history_past' => 'Kolesterol tinggi', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Sering menyetir dan jarang peregangan',
                'blood_pressure' => '135/85', 'pulse' => 78, 'temperature' => 36.6, 'respiration' => 18,
                'physical_exam' => 'Otot leher dan bahu tegang; gerak leher terbatas ke samping.',
                'therapy_type' => 'Bekam Kering', 'points' => ['NQR', 'KTF', 'KHL'],
                'therapy_notes' => 'Bekam kering pada tengkuk dan bahu, keluhan kaku berkurang.',
                'follow_up' => ['after_visit_days' => 7, 'status' => 'done', 'note' => 'Kontrol kekakuan leher'],
            ],
            [
                'patient' => 2, 'days_ago' => 130, 'time' => '09:00', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Sering pusing dan sakit kepala',
                'duration' => '1 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien mengeluh pusing dan sakit kepala berdenyut sejak 1 minggu disertai sulit tidur karena banyak tugas. Tidak ada muntah. Riwayat alergi debu.',
                'history_past' => 'Tidak ada', 'family_history' => 'Ibu memiliki migrain',
                'allergy_note' => 'Alergi debu', 'lifestyle' => 'Sering begadang, konsumsi kopi berlebih',
                'blood_pressure' => '120/80', 'pulse' => 84, 'temperature' => 36.8, 'respiration' => 18,
                'physical_exam' => 'Tidak ada kelainan neurologis; otot leher tegang.',
                'therapy_type' => 'Bekam Basah', 'points' => ['AKH', 'KHL', 'NQR'],
                'therapy_notes' => 'Terapi diterima dengan baik, pusing berkurang.',
                'follow_up' => ['after_visit_days' => 5, 'status' => 'done', 'note' => 'Kontrol sakit kepala'],
            ],
            [
                'patient' => 4, 'days_ago' => 125, 'time' => '13:00', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Nyeri ulu hati, perut kembung, dan mual',
                'duration' => '5 hari', 'severity' => 'sedang',
                'anamnesis_text' => 'Keluhan maag kambuh, nyeri ulu hati, perut kembung, dan mual sejak 5 hari. Pola makan tidak teratur dan sering mengonsumsi makanan pedas.',
                'history_past' => 'Riwayat maag', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Alergi seafood', 'lifestyle' => 'Pola makan tidak teratur, sering telat makan',
                'blood_pressure' => '115/75', 'pulse' => 76, 'temperature' => 36.6, 'respiration' => 18,
                'physical_exam' => 'Nyeri tekan epigastrium ringan; bising usus normal.',
                'therapy_type' => 'Bekam Kering', 'points' => ['MID', 'KBD'],
                'therapy_notes' => 'Bekam kering area lambung dengan hisap ringan; pasien nyaman.',
                'follow_up' => ['after_visit_days' => 5, 'status' => 'done', 'note' => 'Kontrol keluhan lambung'],
            ],
            [
                'patient' => 6, 'days_ago' => 118, 'time' => '10:00', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Sakit kepala berdenyut dan pusing',
                'duration' => '1 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien mengeluh sakit kepala berdenyut dan pusing sejak 1 minggu. Memiliki riwayat darah tinggi dan jarang memeriksakan tekanan darah.',
                'history_past' => 'Hipertensi ringan', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Kurang aktivitas fisik, sering makan asin',
                'blood_pressure' => '150/95', 'pulse' => 88, 'temperature' => 36.7, 'respiration' => 19,
                'physical_exam' => 'Tidak ada defisit neurologis; konjungtiva tidak anemis.',
                'therapy_type' => 'Bekam Kering', 'points' => ['AKH', 'KHL', 'NQR'],
                'therapy_notes' => 'Terapi dilakukan setelah evaluasi tekanan darah; edukasi pemantauan TD.',
                'follow_up' => ['after_visit_days' => 3, 'status' => 'done', 'note' => 'Kontrol tekanan darah'],
            ],
            [
                'patient' => 5, 'days_ago' => 104, 'time' => '15:30', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Sulit tidur dan mudah lelah',
                'duration' => '2 minggu', 'severity' => 'ringan',
                'anamnesis_text' => 'Pasien sulit tidur sejak 2 minggu, sering begadang dan minum kopi malam hari. Mudah lelah dan sulit fokus saat kuliah.',
                'history_past' => 'Tidak ada', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Begadang, konsumsi kopi 3 gelas per hari',
                'blood_pressure' => '118/75', 'pulse' => 74, 'temperature' => 36.5, 'respiration' => 16,
                'physical_exam' => 'Tampak lelah, tidak ada temuan khusus.',
                'therapy_type' => 'Bekam Kering', 'points' => ['AKH', 'KHL'],
                'therapy_notes' => 'Bekam kering di kepala belakang dan punggung atas.',
                'follow_up' => ['after_visit_days' => 7, 'status' => 'done', 'note' => 'Evaluasi pola tidur'],
            ],
            [
                'patient' => 7, 'days_ago' => 98, 'time' => '09:45', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Nyeri lutut kanan dan asam urat kambuh',
                'duration' => '1 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien mengeluh nyeri lutut kanan dan nyeri sendi sejak 1 minggu. Memiliki riwayat asam urat dan sering mengonsumsi makanan tinggi purin.',
                'history_past' => 'Asam urat', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Konsumsi jeroan dan daging berlebih',
                'blood_pressure' => '135/85', 'pulse' => 80, 'temperature' => 36.7, 'respiration' => 18,
                'physical_exam' => 'Lutut kanan tampak sedikit bengkak, nyeri tekan ringan.',
                'therapy_type' => 'Bekam Basah', 'points' => ['RKB', 'QDM', 'KHL'],
                'therapy_notes' => 'Bekam basah di sekitar lutut dan kaki; edukasi diet rendah purin.',
                'follow_up' => ['after_visit_days' => 5, 'status' => 'done', 'note' => 'Kontrol nyeri lutut'],
            ],
            [
                'patient' => 8, 'days_ago' => 92, 'time' => '14:00', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Nyeri leher dan bahu akibat bekerja lama di depan komputer',
                'duration' => '3 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Nyeri leher dan bahu sejak 3 minggu, pegal pada otot bahu, diperberat oleh posisi kerja lama di depan komputer.',
                'history_past' => 'Tidak ada', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Alergi dingin', 'lifestyle' => 'Bekerja 9 jam di depan komputer tanpa peregangan',
                'blood_pressure' => '120/78', 'pulse' => 76, 'temperature' => 36.6, 'respiration' => 17,
                'physical_exam' => 'Otot trapezius tegang, nyeri tekan pada bahu.',
                'therapy_type' => 'Bekam Basah', 'points' => ['KTF', 'NQR', 'KHL'],
                'therapy_notes' => 'Bekam basah pada bahu dan tengkuk, otot lebih rileks.',
                'follow_up' => ['after_visit_days' => 6, 'status' => 'done', 'note' => 'Kontrol nyeri bahu'],
            ],
            [
                'patient' => 2, 'days_ago' => 88, 'time' => '09:30', 'visit_type' => 'Kontrol',
                'chief_complaint' => 'Pusing membaik, masih sulit tidur',
                'duration' => '2 minggu', 'severity' => 'ringan',
                'anamnesis_text' => 'Kontrol pasca terapi. Pusing sudah berkurang, tetapi masih sulit tidur dan sering terbangun malam hari.',
                'history_past' => 'Tidak ada', 'family_history' => 'Ibu memiliki migrain',
                'allergy_note' => 'Alergi debu', 'lifestyle' => 'Kurang tidur, masih konsumsi kopi sore',
                'blood_pressure' => '118/78', 'pulse' => 74, 'temperature' => 36.6, 'respiration' => 18,
                'physical_exam' => 'Kondisi umum baik.',
                'therapy_type' => 'Bekam Kering', 'points' => ['AKH', 'KHL'],
                'therapy_notes' => 'Bekam kering lanjutan, edukasi sleep hygiene.',
                'follow_up' => ['after_visit_days' => 7, 'status' => 'done', 'note' => 'Evaluasi kualitas tidur'],
            ],
            [
                'patient' => 9, 'days_ago' => 74, 'time' => '10:30', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Batuk pilek dan hidung tersumbat',
                'duration' => '5 hari', 'severity' => 'ringan',
                'anamnesis_text' => 'Batuk pilek sejak 5 hari, hidung tersumbat, bersin saat kena debu. Tidak ada sesak napas maupun demam tinggi.',
                'history_past' => 'Tidak ada', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Olahraga tidak rutin, kurang tidur',
                'blood_pressure' => '125/80', 'pulse' => 80, 'temperature' => 36.9, 'respiration' => 18,
                'physical_exam' => 'Faring tidak hiperemis, tidak ada wheezing.',
                'therapy_type' => 'Bekam Kering', 'points' => ['WJH', 'AKH', 'KHL'],
                'therapy_notes' => 'Bekam kering area wajah dan punggung atas, keluhan hidung tersumbat berkurang.',
                'follow_up' => ['after_visit_days' => 5, 'status' => 'done', 'note' => 'Kontrol keluhan flu'],
            ],
            [
                'patient' => 1, 'days_ago' => 69, 'time' => '09:15', 'visit_type' => 'Kontrol',
                'chief_complaint' => 'Kontrol nyeri punggung, pegal mulai berkurang',
                'duration' => '1 minggu', 'severity' => 'ringan',
                'anamnesis_text' => 'Kontrol pasca terapi bekam. Nyeri punggung bawah mulai berkurang, pegal leher masih ringan. Kesemutan jarang muncul.',
                'history_past' => 'Hipertensi ringan', 'family_history' => 'Ayah memiliki riwayat hipertensi',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Mulai rutin peregangan ringan',
                'blood_pressure' => '128/80', 'pulse' => 78, 'temperature' => 36.6, 'respiration' => 18,
                'physical_exam' => 'Nyeri tekan otot punggung berkurang dibanding kunjungan sebelumnya.',
                'therapy_type' => 'Bekam Basah', 'points' => ['KHL', 'MTN'],
                'therapy_notes' => 'Terapi lanjutan, keluhan membaik.',
                'follow_up' => ['after_visit_days' => 7, 'status' => 'done', 'note' => 'Evaluasi nyeri punggung'],
            ],
            [
                'patient' => 5, 'days_ago' => 64, 'time' => '16:00', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Cemas, gelisah, dan susah tidur karena tekanan kerja',
                'duration' => '3 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien merasa cemas dan gelisah sejak 3 minggu, overthinking menjelang ujian, sulit tidur, dan mudah lelah. Tidak ada nyeri dada.',
                'history_past' => 'Tidak ada', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Stres akademik, begadang, konsumsi kopi',
                'blood_pressure' => '122/80', 'pulse' => 86, 'temperature' => 36.7, 'respiration' => 18,
                'physical_exam' => 'Kondisi umum baik, tidak ada kelainan fokus.',
                'therapy_type' => 'Bekam Kering', 'points' => ['AKH', 'KHL', 'QLB'],
                'therapy_notes' => 'Bekam kering, edukasi teknik relaksasi dan manajemen stres.',
                'follow_up' => ['after_visit_days' => 6, 'status' => 'done', 'note' => 'Kontrol kecemasan'],
            ],
            [
                'patient' => 3, 'days_ago' => 58, 'time' => '10:00', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Pusing berulang dan tegang di leher',
                'duration' => '2 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien mengeluh pusing berulang dan tegang di leher sejak 2 minggu. Punya riwayat tekanan darah tinggi dan kolesterol tinggi.',
                'history_past' => 'Kolesterol tinggi', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Sering menyetir, makanan berminyak',
                'blood_pressure' => '145/92', 'pulse' => 84, 'temperature' => 36.7, 'respiration' => 18,
                'physical_exam' => 'Otot leher tegang, tidak ada defisit neurologis.',
                'therapy_type' => 'Bekam Kering', 'points' => ['AKH', 'NQR', 'KHL'],
                'therapy_notes' => 'Terapi setelah tekanan darah dievaluasi, pasien tenang.',
                'follow_up' => ['after_visit_days' => 5, 'status' => 'done', 'note' => 'Kontrol tekanan darah'],
            ],
            [
                'patient' => 10, 'days_ago' => 46, 'time' => '13:30', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Nyeri haid dan badan mudah lelah',
                'duration' => '3 hari', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien mengeluh nyeri haid sejak 3 hari pertama menstruasi, kram perut, dan badan mudah lelah karena kerja shift malam.',
                'history_past' => 'Anemia ringan', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Kerja shift malam, kurang istirahat',
                'blood_pressure' => '110/70', 'pulse' => 82, 'temperature' => 36.5, 'respiration' => 18,
                'physical_exam' => 'Nyeri tekan perut bawah ringan; konjungtiva agak pucat.',
                'therapy_type' => 'Bekam Kering', 'points' => ['KDN', 'KHL', 'MTN'],
                'therapy_notes' => 'Bekam kering, keluhan kram berkurang. Edukasi istirahat dan asupan zat besi.',
                'follow_up' => ['after_visit_days' => 7, 'status' => 'done', 'note' => 'Evaluasi nyeri haid'],
            ],
            [
                'patient' => 11, 'days_ago' => 40, 'time' => '11:00', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Jerawat membandel dan kulit berminyak',
                'duration' => '2 bulan', 'severity' => 'ringan',
                'anamnesis_text' => 'Pasien mengeluh jerawat membandel di wajah dan kulit berminyak sejak 2 bulan. Sering begadang dan kurang menjaga kebersihan wajah.',
                'history_past' => 'Tidak ada', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Alergi kacang', 'lifestyle' => 'Begadang, konsumsi makanan manis',
                'blood_pressure' => '118/74', 'pulse' => 72, 'temperature' => 36.6, 'respiration' => 16,
                'physical_exam' => 'Jerawat papulopustular pada area pipi dan dahi.',
                'therapy_type' => 'Bekam Kering', 'points' => ['WJH', 'KHL'],
                'therapy_notes' => 'Bekam wajah dengan jarum halus, edukasi perawatan kulit.',
                'follow_up' => ['after_visit_days' => 7, 'status' => 'done', 'note' => 'Kontrol kulit wajah'],
            ],
            [
                'patient' => 12, 'days_ago' => 33, 'time' => '09:30', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Nyeri pinggang dan pegal pada kaki',
                'duration' => '2 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien mengeluh nyeri pinggang dan pegal pada kaki sejak 2 minggu karena banyak berdiri saat bekerja. Nyeri menjalar ke pinggul, kadang kesemutan.',
                'history_past' => 'Tidak ada', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Berdiri lama lebih dari 8 jam per hari',
                'blood_pressure' => '125/80', 'pulse' => 78, 'temperature' => 36.7, 'respiration' => 18,
                'physical_exam' => 'Nyeri tekan otot pinggang dan betis; tidak ada defisit motorik.',
                'therapy_type' => 'Bekam Basah', 'points' => ['MTN', 'WRK', 'AQB'],
                'therapy_notes' => 'Bekam basah pada punggung bawah, pinggul, dan betis.',
                'follow_up' => ['after_visit_days' => 6, 'status' => 'done', 'note' => 'Kontrol nyeri pinggang'],
            ],
            [
                'patient' => 4, 'days_ago' => 26, 'time' => '13:00', 'visit_type' => 'Kontrol',
                'chief_complaint' => 'Maag kambuh, nyeri ulu hati dan kembung',
                'duration' => '3 hari', 'severity' => 'sedang',
                'anamnesis_text' => 'Maag kambuh sejak 3 hari, nyeri ulu hati, perut kembung, dan mual setelah makan pedas. Pola makan kembali tidak teratur.',
                'history_past' => 'Riwayat maag', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Alergi seafood', 'lifestyle' => 'Makan tidak teratur, konsumsi kopi',
                'blood_pressure' => '112/74', 'pulse' => 74, 'temperature' => 36.6, 'respiration' => 18,
                'physical_exam' => 'Nyeri tekan epigastrium ringan.',
                'therapy_type' => 'Bekam Kering', 'points' => ['MID', 'KBD'],
                'therapy_notes' => 'Bekam kering, edukasi pola makan.',
                'follow_up' => ['days_from_today' => 2, 'status' => 'pending', 'note' => 'Kontrol lanjutan keluhan lambung'],
            ],
            [
                'patient' => 8, 'days_ago' => 19, 'time' => '14:30', 'visit_type' => 'Terapi',
                'chief_complaint' => 'Nyeri bahu kanan menjalar ke leher',
                'duration' => '1 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien mengeluh nyeri bahu kanan menjalar ke leher sejak 1 minggu, kaku leher, dan pegal otot setelah lembur di depan komputer.',
                'history_past' => 'Tidak ada', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Alergi dingin', 'lifestyle' => 'Lembur, postur kerja kurang ergonomis',
                'blood_pressure' => '120/80', 'pulse' => 76, 'temperature' => 36.6, 'respiration' => 18,
                'physical_exam' => 'Nyeri tekan otot bahu kanan dan leher; rentang gerak terbatas.',
                'therapy_type' => 'Bekam Basah', 'points' => ['KTF', 'NQR', 'KHL'],
                'therapy_notes' => 'Bekam basah, nyeri bahu berkurang. Edukasi perbaikan postur.',
                'follow_up' => ['days_from_today' => -2, 'status' => 'pending', 'note' => 'Kontrol nyeri bahu; konfirmasi kehadiran pasien'],
            ],
            [
                'patient' => 6, 'days_ago' => 14, 'time' => '10:00', 'visit_type' => 'Kontrol',
                'chief_complaint' => 'Kontrol tekanan darah dan pusing ringan',
                'duration' => '2 minggu', 'severity' => 'ringan',
                'anamnesis_text' => 'Kontrol tekanan darah. Pusing ringan kadang muncul, sakit kepala sudah jarang. Gaya hidup mulai diperbaiki dan mengurangi makanan asin.',
                'history_past' => 'Hipertensi ringan', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Mulai rutin jalan pagi',
                'blood_pressure' => '138/88', 'pulse' => 80, 'temperature' => 36.6, 'respiration' => 18,
                'physical_exam' => 'Kondisi umum baik.',
                'therapy_type' => 'Bekam Kering', 'points' => ['AKH', 'KHL', 'QLB'],
                'therapy_notes' => 'Terapi rutin, tekanan darah tetap dipantau.',
                'follow_up' => ['days_from_today' => 4, 'status' => 'pending', 'note' => 'Kontrol tekanan darah dan keluhan pusing'],
            ],
            [
                'patient' => 13, 'days_ago' => 9, 'time' => '09:00', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Lemas, mudah lelah, dan kesemutan pada kaki',
                'duration' => '2 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien diabetes melitus tipe 2 mengeluh mudah lelah dan kesemutan pada kedua kaki sejak 2 minggu. Gula darah terakhir 180 mg/dL. Kadang merasa haus berlebih.',
                'history_past' => 'Diabetes tipe 2 terkontrol', 'family_history' => 'Ibu memiliki diabetes',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Pola makan belum terjaga, jarang olahraga',
                'blood_pressure' => '135/85', 'pulse' => 82, 'temperature' => 36.7, 'respiration' => 18,
                'physical_exam' => 'Kulit kaki utuh, tidak ada luka. Sensasi kulit kaki sedikit menurun.',
                'therapy_type' => 'Bekam Kering', 'points' => ['KDN', 'AQB', 'QDM', 'KHL'],
                'therapy_notes' => 'Bekam kering dengan perawatan kulit ekstra; edukasi kontrol gula darah.',
                'follow_up' => ['days_from_today' => 1, 'status' => 'pending', 'note' => 'Kontrol keluhan lemas dan kesemutan'],
            ],
            [
                'patient' => 14, 'days_ago' => 4, 'time' => '15:00', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Susah tidur, cemas, dan cepat lelah',
                'duration' => '1 minggu', 'severity' => 'sedang',
                'anamnesis_text' => 'Pasien mengeluh susah tidur, cemas, dan cepat lelah sejak 1 minggu karena tekanan pekerjaan. Sering terbangun tengah malam dan sulit fokus.',
                'history_past' => 'Tidak ada', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Beban kerja tinggi, kurang tidur, sering minum kopi',
                'blood_pressure' => '120/80', 'pulse' => 84, 'temperature' => 36.7, 'respiration' => 18,
                'physical_exam' => 'Tampak cemas, tidak ada temuan fisik khusus.',
                'therapy_type' => 'Bekam Kering', 'points' => ['AKH', 'KHL', 'QLB'],
                'therapy_notes' => 'Bekam kering, edukasi manajemen stres dan sleep hygiene.',
                'follow_up' => ['days_from_today' => 3, 'status' => 'pending', 'note' => 'Kontrol kualitas tidur dan kecemasan'],
            ],
            [
                'patient' => 7, 'days_ago' => 2, 'time' => '10:30', 'visit_type' => 'Konsultasi Awal',
                'chief_complaint' => 'Nyeri lutut kiri sejak 3 hari',
                'duration' => '3 hari', 'severity' => 'sedang',
                'anamnesis_text' => 'Nyeri lutut kiri dan nyeri sendi sejak 3 hari, riwayat asam urat. Lutut terasa kaku saat berjalan.',
                'history_past' => 'Asam urat', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Konsumsi makanan tinggi purin',
                'blood_pressure' => '132/84', 'pulse' => 78, 'temperature' => 36.6, 'respiration' => 18,
                'physical_exam' => 'Nyeri tekan lutut kiri, tidak ada kemerahan luas.',
                'therapy_type' => 'Bekam Basah', 'points' => ['RKB', 'QDM'],
                'therapy_notes' => 'Bekam basah area lutut dan kaki.',
                'follow_up' => ['days_from_today' => 5, 'status' => 'pending', 'note' => 'Kontrol nyeri lutut kiri'],
            ],
            [
                'patient' => 2, 'days_ago' => 0, 'time' => '09:15', 'visit_type' => 'Kontrol',
                'chief_complaint' => 'Pusing dan pegal leher',
                'duration' => '3 hari', 'severity' => 'ringan',
                'anamnesis_text' => 'Pasien mengeluh pusing ringan dan pegal leher sejak 3 hari karena kurang tidur dan terlalu lama menunduk saat memeriksa tugas siswa.',
                'history_past' => 'Tidak ada', 'family_history' => 'Ibu memiliki migrain',
                'allergy_note' => 'Alergi debu', 'lifestyle' => 'Kurang tidur, postur menunduk lama',
                'blood_pressure' => '122/80', 'pulse' => 76, 'temperature' => 36.6, 'respiration' => 18,
                'physical_exam' => 'Otot leher tegang, tidak ada defisit neurologis.',
                'therapy_type' => 'Bekam Kering', 'points' => ['AKH', 'NQR', 'KHL'],
                'therapy_notes' => 'Terapi berjalan lancar, keluhan pusing berkurang.',
                'follow_up' => ['days_from_today' => 3, 'status' => 'pending', 'note' => 'Kontrol pusing dan pegal leher'],
            ],
            [
                'patient' => 12, 'days_ago' => 0, 'time' => '10:45', 'visit_type' => 'Kontrol',
                'chief_complaint' => 'Pegal punggung bawah setelah bekerja berdiri lama',
                'duration' => '4 hari', 'severity' => 'ringan',
                'anamnesis_text' => 'Pegal punggung bawah sejak 4 hari, pegal pada kaki, diperberat setelah berdiri lama saat berjualan. Tidak ada kesemutan berat.',
                'history_past' => 'Tidak ada', 'family_history' => 'Tidak ada',
                'allergy_note' => 'Tidak ada', 'lifestyle' => 'Berdiri lama saat bekerja',
                'blood_pressure' => '120/80', 'pulse' => 74, 'temperature' => 36.5, 'respiration' => 18,
                'physical_exam' => 'Nyeri tekan otot punggung bawah ringan.',
                'therapy_type' => 'Bekam Kering', 'points' => ['MTN', 'WRK', 'KHL'],
                'therapy_notes' => 'Bekam kering, keluhan pegal berkurang.',
                'follow_up' => ['days_from_today' => 4, 'status' => 'pending', 'note' => 'Kontrol pegal punggung'],
            ],
        ];

        foreach ($blueprints as $index => $blueprint) {
            $patient = $patients[$blueprint['patient'] - 1];
            $visitDate = now()->subDays($blueprint['days_ago'])->setTimeFromTimeString($blueprint['time'] ?? '09:00');
            $userId = $index % 2 === 0 ? $admin->id : $therapist->id;

            $input = [
                'chief_complaint' => $blueprint['chief_complaint'],
                'duration' => $blueprint['duration'] ?? null,
                'severity' => $blueprint['severity'] ?? null,
                'anamnesis_text' => $blueprint['anamnesis_text'] ?? null,
                'history_past' => $blueprint['history_past'] ?? ($patient->medical_history ?: 'Tidak ada'),
                'family_history' => $blueprint['family_history'] ?? 'Tidak ada',
                'allergy_note' => $blueprint['allergy_note'] ?? ($patient->allergies ?: 'Tidak ada'),
                'lifestyle' => $blueprint['lifestyle'] ?? ($patient->notes ?: null),
                'blood_pressure' => $blueprint['blood_pressure'] ?? null,
                'pulse' => $blueprint['pulse'] ?? null,
                'temperature' => $blueprint['temperature'] ?? null,
                'respiration' => $blueprint['respiration'] ?? null,
                'physical_exam' => $blueprint['physical_exam'] ?? null,
            ];

            $analysis = $summaryService->analyze($input, $patient);

            $pointSnapshot = [];
            foreach ($blueprint['points'] ?? [] as $code) {
                if (isset($pointMap[$code])) {
                    $point = $pointMap[$code];
                    $pointSnapshot[] = [
                        'id' => $point->id,
                        'code' => $point->code,
                        'name' => $point->name,
                        'region' => $point->region,
                    ];
                }
            }

            $consultation = Consultation::create([
                'patient_id' => $patient->id,
                'user_id' => $userId,
                'visit_date' => $visitDate,
                'visit_type' => $blueprint['visit_type'] ?? 'Konsultasi Awal',
                ...$input,
                'ai_subjective' => $analysis['summary']['subjective'],
                'ai_objective' => $analysis['summary']['objective'],
                'ai_assessment' => $analysis['summary']['assessment'],
                'ai_plan' => $analysis['summary']['plan'],
                'ai_analysis' => $analysis,
                'primary_category_key' => $analysis['primary_category']['key'],
                'primary_category_label' => $analysis['primary_category']['label'],
                'therapy_type' => $blueprint['therapy_type'] ?? null,
                'bekam_points' => $pointSnapshot,
                'therapy_notes' => $blueprint['therapy_notes'] ?? null,
            ]);

            if (! empty($blueprint['follow_up'])) {
                $followUp = $blueprint['follow_up'];
                if (isset($followUp['days_from_today'])) {
                    $scheduledDate = now()->addDays((int) $followUp['days_from_today'])->toDateString();
                } else {
                    $scheduledDate = $visitDate->copy()->addDays((int) ($followUp['after_visit_days'] ?? 5))->toDateString();
                }

                FollowUp::create([
                    'patient_id' => $patient->id,
                    'consultation_id' => $consultation->id,
                    'scheduled_date' => $scheduledDate,
                    'note' => $followUp['note'] ?? 'Kontrol pasca kunjungan',
                    'status' => $followUp['status'] ?? 'pending',
                ]);
            }
        }
    }
}
