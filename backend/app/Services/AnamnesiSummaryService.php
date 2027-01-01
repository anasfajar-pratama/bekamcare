<?php

namespace App\Services;

use App\Models\BekamPoint;
use App\Models\Patient;

class AnamnesiSummaryService
{
    public const CATEGORIES = [
        'musculoskeletal' => 'Nyeri Muskuloskeletal & Pegal Linu',
        'headache' => 'Sakit Kepala & Pusing',
        'sleep' => 'Gangguan Tidur',
        'stress' => 'Stres & Kecemasan',
        'digestive' => 'Gangguan Pencernaan',
        'respiratory' => 'Pernapasan & Alergi',
        'cardiovascular' => 'Tekanan Darah & Kardiovaskular',
        'metabolic' => 'Metabolik (Gula Darah, Kolesterol, Asam Urat)',
        'women_health' => 'Kesehatan Wanita',
        'skin' => 'Kulit & Dermatologi',
        'fatigue' => 'Kelelahan & Daya Tahan Tubuh',
        'general' => 'Keluhan Umum',
    ];

    public const VISIT_TYPES = ['Konsultasi Awal', 'Kontrol', 'Terapi'];

    public const THERAPY_TYPES = ['Bekam Kering', 'Bekam Basah', 'Bekam Kering + Basah', 'Konsultasi Saja'];

    protected const SYMPTOM_LEXICON = [
        [
            'key' => 'back_pain',
            'label' => 'Nyeri punggung / pinggang',
            'category' => 'musculoskeletal',
            'aliases' => ['nyeri punggung', 'sakit punggung', 'punggung nyeri', 'punggung pegal', 'nyeri pinggang', 'sakit pinggang', 'pinggang nyeri', 'low back pain', 'lumbal', 'lumbago', 'punggung bawah', 'nyeri punggung bawah'],
        ],
        [
            'key' => 'neck_pain',
            'label' => 'Nyeri / kaku leher',
            'category' => 'musculoskeletal',
            'aliases' => ['nyeri leher', 'sakit leher', 'leher kaku', 'kaku leher', 'leher tegang', 'leher pegal', 'salah bantal', 'tengkuk kaku', 'tengkuk pegal'],
        ],
        [
            'key' => 'shoulder_pain',
            'label' => 'Nyeri bahu',
            'category' => 'musculoskeletal',
            'aliases' => ['nyeri bahu', 'sakit bahu', 'bahu pegal', 'bahu kaku', 'bahu tegang', 'sendi bahu'],
        ],
        [
            'key' => 'knee_pain',
            'label' => 'Nyeri lutut',
            'category' => 'musculoskeletal',
            'aliases' => ['nyeri lutut', 'sakit lutut', 'lutut pegal', 'lutut nyeri', 'lutut sakit'],
        ],
        [
            'key' => 'joint_pain',
            'label' => 'Nyeri / kaku sendi',
            'category' => 'musculoskeletal',
            'aliases' => ['nyeri sendi', 'sakit sendi', 'sendi kaku', 'sendi bengkak', 'jari kaku', 'kaku jari'],
        ],
        [
            'key' => 'muscle_stiffness',
            'label' => 'Pegal linu / ketegangan otot',
            'category' => 'musculoskeletal',
            'aliases' => ['pegal', 'linu', 'kaku otot', 'otot tegang', 'ketegangan otot', 'otot kaku', 'badan pegal', 'otot pegal'],
        ],
        [
            'key' => 'tingling',
            'label' => 'Kesemutan / kebas',
            'category' => 'musculoskeletal',
            'aliases' => ['kesemutan', 'kebas', 'mati rasa', 'saraf terjepit'],
        ],
        [
            'key' => 'headache',
            'label' => 'Sakit kepala / migrain',
            'category' => 'headache',
            'aliases' => ['sakit kepala', 'nyeri kepala', 'migrain', 'migren', 'kepala nyeri', 'kepala berdenyut', 'cegat'],
        ],
        [
            'key' => 'dizziness',
            'label' => 'Pusing / vertigo',
            'category' => 'headache',
            'aliases' => ['pusing', 'vertigo', 'berputar', 'kliyengan', 'kepala ringan', 'mata berkunang'],
        ],
        [
            'key' => 'insomnia',
            'label' => 'Sulit tidur / insomnia',
            'category' => 'sleep',
            'aliases' => ['susah tidur', 'sulit tidur', 'insomnia', 'tidak bisa tidur', 'gangguan tidur', 'sering terbangun', 'tidur tidak nyenyak', 'tidur tidak berkualitas', 'kurang tidur', 'begadang'],
        ],
        [
            'key' => 'anxiety',
            'label' => 'Cemas / gelisah / stres',
            'category' => 'stress',
            'aliases' => ['cemas', 'gelisah', 'panik', 'stres', 'stress', 'overthinking', 'khawatir berlebihan', 'mood swing', 'mudah marah', 'tidak tenang'],
        ],
        [
            'key' => 'fatigue',
            'label' => 'Mudah lelah / kurang energi',
            'category' => 'fatigue',
            'aliases' => ['mudah lelah', 'cepat lelah', 'lelah', 'capek', 'letih', 'lemas', 'kurang energi', 'tidak bertenaga', 'burnout', 'lesu', 'stamina menurun'],
        ],
        [
            'key' => 'gastritis',
            'label' => 'Nyeri lambung / maag',
            'category' => 'digestive',
            'aliases' => ['maag', 'lambung', 'asam lambung', 'gerd', 'perih perut', 'nyeri ulu hati', 'ulu hati', 'nyeri perut', 'sakit perut'],
        ],
        [
            'key' => 'bloating',
            'label' => 'Kembung / mual',
            'category' => 'digestive',
            'aliases' => ['kembung', 'mual', 'begah', 'muntah', 'nafsu makan menurun', 'nafsu makan hilang', 'cepat kenyang'],
        ],
        [
            'key' => 'bowel',
            'label' => 'Gangguan BAB',
            'category' => 'digestive',
            'aliases' => ['sembelit', 'susah bab', 'konstipasi', 'diare', 'mencret', 'bab tidak lancar', 'sulit buang air besar'],
        ],
        [
            'key' => 'breathing',
            'label' => 'Sesak napas',
            'category' => 'respiratory',
            'aliases' => ['sesak napas', 'sesak', 'napas pendek', 'sulit bernapas', 'napas berat', 'ngos-ngosan', 'mengi'],
        ],
        [
            'key' => 'cough',
            'label' => 'Batuk / flu / pilek',
            'category' => 'respiratory',
            'aliases' => ['batuk', 'flu', 'pilek', 'bersin', 'hidung tersumbat', 'rinitis', 'sinusitis', 'sinus', 'tenggorokan'],
        ],
        [
            'key' => 'allergy_symptom',
            'label' => 'Gejala alergi',
            'category' => 'respiratory',
            'aliases' => ['alergi debu', 'alergi makanan', 'alergi dingin', 'alergi musiman', 'alergi cuaca'],
        ],
        [
            'key' => 'palpitations',
            'label' => 'Berdebar / keluhan jantung',
            'category' => 'cardiovascular',
            'aliases' => ['berdebar', 'jantung berdebar', 'deg-degan', 'nyeri dada', 'dada terasa berat', 'dada berdebar'],
        ],
        [
            'key' => 'hypertension',
            'label' => 'Tekanan darah tinggi',
            'category' => 'cardiovascular',
            'aliases' => ['darah tinggi', 'hipertensi', 'tensi tinggi', 'tekanan darah tinggi'],
        ],
        [
            'key' => 'cholesterol',
            'label' => 'Kolesterol tinggi',
            'category' => 'metabolic',
            'aliases' => ['kolesterol', 'lemak darah'],
        ],
        [
            'key' => 'diabetes',
            'label' => 'Kadar gula darah tinggi / diabetes',
            'category' => 'metabolic',
            'aliases' => ['diabetes', 'gula darah', 'kencing manis', 'diabetes melitus'],
        ],
        [
            'key' => 'gout',
            'label' => 'Asam urat',
            'category' => 'metabolic',
            'aliases' => ['asam urat', 'uric acid'],
        ],
        [
            'key' => 'obesity',
            'label' => 'Kelebihan berat badan',
            'category' => 'metabolic',
            'aliases' => ['obesitas', 'kelebihan berat badan', 'berat badan naik', 'susah menurunkan berat badan'],
        ],
        [
            'key' => 'menstrual',
            'label' => 'Nyeri haid / gangguan menstruasi',
            'category' => 'women_health',
            'aliases' => ['nyeri haid', 'nyeri menstruasi', 'datang bulan', 'haid tidak teratur', 'menstruasi tidak teratur', 'pms', 'kram saat haid', 'haid'],
        ],
        [
            'key' => 'skin',
            'label' => 'Masalah kulit (jerawat / gatal / ruam)',
            'category' => 'skin',
            'aliases' => ['jerawat', 'kulit berminyak', 'eksim', 'psoriasis', 'gatal kulit', 'gatal-gatal', 'ruam', 'biduran', 'kulit kering', 'koreng'],
        ],
        [
            'key' => 'fever',
            'label' => 'Demam / meriang',
            'category' => 'general',
            'aliases' => ['demam', 'meriang', 'badan panas', 'menggigil'],
        ],
    ];

    protected const EDUCATION = [
        'musculoskeletal' => 'Jaga postur tubuh, lakukan peregangan ringan, hindari duduk terlalu lama, dan kompres hangat pada area yang pegal.',
        'headache' => 'Cukupi istirahat dan hidrasi, kelola stres, batasi kafein berlebih, serta catat pemicu sakit kepala.',
        'sleep' => 'Jaga jadwal tidur teratur, hindari layar sebelum tidur, kurangi kafein sore hari, dan ciptakan suasana kamar yang nyaman.',
        'stress' => 'Lakukan teknik relaksasi dan pernapasan, aktivitas fisik rutin, serta kelola beban pikiran dengan istirahat cukup.',
        'digestive' => 'Makan teratur dengan porsi kecil, hindari makanan pedas/asam berlebih, kurangi kafein, dan perbanyak serat serta air putih.',
        'respiratory' => 'Jaga hidrasi, hindari paparan alergen/pemicu, istirahat cukup, dan konsultasi bila keluhan menetap.',
        'cardiovascular' => 'Batasi konsumsi garam dan lemak, pantau tekanan darah berkala, lakukan aktivitas aerobik ringan, dan konsultasi dokter bila perlu.',
        'metabolic' => 'Atur pola makan, kurangi gula dan lemak jenuh, rutin aktivitas fisik, serta lakukan pemeriksaan laboratorium berkala.',
        'women_health' => 'Catat siklus haid, kompres hangat saat nyeri, cukupi istirahat, dan konsultasi bila nyeri berat atau tidak teratur.',
        'skin' => 'Jaga kebersihan kulit, hindari iritasi/gesekan berlebih, cukupi hidrasi, dan gunakan produk yang lembut.',
        'fatigue' => 'Cukupi istirahat, konsumsi makanan bergizi seimbang, kelola beban kerja, dan atur aktivitas fisik secara bertahap.',
        'general' => 'Cukupi istirahat, perbanyak air putih, jaga pola makan seimbang, dan pantau perkembangan keluhan.',
    ];

    public function analyze(array $input, ?Patient $patient = null): array
    {
        $chiefComplaint = trim((string) ($input['chief_complaint'] ?? ''));
        $narrative = trim((string) ($input['anamnesis_text'] ?? ''));
        $rawText = mb_strtolower($chiefComplaint.' '.$narrative);
        $rawText = preg_replace('/\s+/', ' ', $rawText) ?? $rawText;
        $text = $this->stripNegations($rawText);

        $symptoms = $this->detectSymptoms($text);
        $vitals = $this->analyzeVitals($input);
        $alerts = $this->detectAlerts($text, $input, $patient);
        $duration = $this->resolveDuration($input, $rawText);
        $severity = $this->resolveSeverity($input, $rawText);

        $categoryScores = [];
        foreach ($symptoms as $symptom) {
            $key = $symptom['category'];
            $categoryScores[$key] = ($categoryScores[$key] ?? 0) + 1;
        }

        foreach ($vitals as $vital) {
            if ($vital['key'] === 'blood_pressure' && $vital['level'] === 'danger') {
                $categoryScores['cardiovascular'] = ($categoryScores['cardiovascular'] ?? 0) + 2;
            }
        }

        if (empty($categoryScores)) {
            $categoryScores['general'] = 1;
        }

        $order = array_flip(array_keys(self::CATEGORIES));
        $categories = [];
        foreach ($categoryScores as $key => $score) {
            $categories[] = [
                'key' => $key,
                'label' => self::CATEGORIES[$key] ?? ucfirst($key),
                'score' => $score,
            ];
        }
        usort($categories, function (array $a, array $b) use ($order): int {
            if ($a['score'] === $b['score']) {
                return ($order[$a['key']] ?? 999) <=> ($order[$b['key']] ?? 999);
            }

            return $b['score'] <=> $a['score'];
        });
        $primary = $categories[0];

        $recommendedPoints = $this->recommendPoints($categories);
        $education = $this->educationFor($categories);
        $followUp = $this->followUpSuggestion($severity, $alerts);
        $categoryLabels = array_column($categories, 'label');
        $symptomLabels = array_column($symptoms, 'label');

        $subjective = $this->buildSubjective(
            $input,
            $patient,
            $chiefComplaint,
            $narrative,
            $symptoms,
            $duration,
            $severity
        );

        $objective = $this->buildObjective($input, $vitals);

        $assessmentParts = [];
        $assessmentParts[] = 'Kecenderungan utama: '.$primary['label'].'.';
        if (count($categories) > 1) {
            $assessmentParts[] = 'Kategori penyerta: '.implode(', ', array_slice($categoryLabels, 1)).'.';
        }
        if ($symptomLabels) {
            $assessmentParts[] = 'Gejala terdeteksi: '.implode(', ', $symptomLabels).'.';
        }
        $dangerCount = count(array_filter($alerts, fn (array $alert) => $alert['type'] === 'danger'));
        if ($dangerCount > 0) {
            $assessmentParts[] = 'Terdapat '.$dangerCount.' tanda peringatan medis yang perlu dievaluasi sebelum tindakan.';
        }
        $assessmentParts[] = 'Catatan: Ringkasan ini disusun otomatis sebagai alat bantu dokumentasi, bukan diagnosis medis definitif.';

        $planParts = [];
        if ($recommendedPoints) {
            $pointTexts = array_map(
                fn (array $point) => $point['name'].' ('.$point['region'].')',
                $recommendedPoints
            );
            $planParts[] = 'Rekomendasi titik bekam: '.implode(', ', $pointTexts).'.';
        } else {
            $planParts[] = 'Tentukan titik bekam berdasarkan evaluasi langsung terapis.';
        }
        $planParts[] = 'Tindakan: Lakukan terapi bekam sesuai indikasi dengan protokol sterilisasi dan evaluasi toleransi pasien.';
        if ($education) {
            $planParts[] = 'Edukasi: '.implode(' ', $education);
        }
        $planParts[] = 'Tindak lanjut: '.$followUp['text'];

        return [
            'summary' => [
                'subjective' => implode("\n", $subjective),
                'objective' => implode("\n", $objective),
                'assessment' => implode("\n", $assessmentParts),
                'plan' => implode("\n", $planParts),
            ],
            'primary_category' => [
                'key' => $primary['key'],
                'label' => $primary['label'],
                'score' => $primary['score'],
            ],
            'categories' => $categories,
            'symptoms' => $symptoms,
            'alerts' => $alerts,
            'vital_signs' => array_map(fn (array $vital) => [
                'key' => $vital['key'],
                'label' => $vital['label'],
                'value' => $vital['value'],
                'status' => $vital['status'],
                'level' => $vital['level'],
            ], $vitals),
            'duration' => $duration,
            'severity' => $severity,
            'recommended_points' => $recommendedPoints,
            'education' => $education,
            'follow_up_suggestion' => $followUp,
            'disclaimer' => 'Ringkasan anamnesi ini bersifat asistif untuk dokumentasi dan bukan pengganti diagnosis atau evaluasi tenaga kesehatan.',
            'generated_at' => now()->toDateTimeString(),
        ];
    }

    protected function stripNegations(string $text): string
    {
        $cleaned = preg_replace(
            '/\b(?:tidak\s+ada|tanpa|tidak\s+mengalami|tidak\s+disertai|menyangkal)\b[^.,;]*/iu',
            ' ',
            $text
        );

        return trim(preg_replace('/\s+/', ' ', $cleaned ?? $text) ?? $text);
    }

    protected function detectSymptoms(string $text): array
    {
        if ($text === '') {
            return [];
        }

        $found = [];
        foreach (self::SYMPTOM_LEXICON as $symptom) {
            foreach ($symptom['aliases'] as $alias) {
                if (str_contains($text, mb_strtolower($alias))) {
                    $found[$symptom['key']] = [
                        'key' => $symptom['key'],
                        'label' => $symptom['label'],
                        'category' => $symptom['category'],
                    ];
                    break;
                }
            }
        }

        return array_values($found);
    }

    protected function analyzeVitals(array $input): array
    {
        $vitals = [];

        $bp = $this->parseBloodPressure($input['blood_pressure'] ?? null);
        if ($bp) {
            $sys = $bp['sys'];
            $dia = $bp['dia'];
            if ($sys >= 160 || $dia >= 100) {
                $status = 'Sangat tinggi';
                $level = 'danger';
            } elseif ($sys >= 140 || $dia >= 90) {
                $status = 'Hipertensi derajat 1';
                $level = 'danger';
            } elseif ($sys < 90 || $dia < 60) {
                $status = 'Rendah';
                $level = 'warning';
            } elseif ($sys < 130 && $dia < 85) {
                $status = 'Normal';
                $level = 'normal';
            } else {
                $status = 'Prahipertensi';
                $level = 'warning';
            }
            $vitals[] = [
                'key' => 'blood_pressure',
                'label' => 'Tekanan Darah',
                'value' => $sys.'/'.$dia.' mmHg',
                'status' => $status,
                'level' => $level,
            ];
        }

        $pulse = $this->toFloat($input['pulse'] ?? null);
        if ($pulse !== null) {
            if ($pulse > 100) {
                $status = 'Takikardia';
                $level = 'danger';
            } elseif ($pulse < 60) {
                $status = 'Bradikardia';
                $level = 'warning';
            } else {
                $status = 'Normal';
                $level = 'normal';
            }
            $vitals[] = [
                'key' => 'pulse',
                'label' => 'Nadi',
                'value' => ((int) $pulse).' x/menit',
                'status' => $status,
                'level' => $level,
            ];
        }

        $temperature = $this->toFloat($input['temperature'] ?? null);
        if ($temperature !== null) {
            if ($temperature >= 38.0) {
                $status = 'Demam';
                $level = 'danger';
            } elseif ($temperature >= 37.5) {
                $status = 'Demam ringan';
                $level = 'warning';
            } elseif ($temperature < 36.5) {
                $status = 'Hipotermia';
                $level = 'warning';
            } else {
                $status = 'Normal';
                $level = 'normal';
            }
            $vitals[] = [
                'key' => 'temperature',
                'label' => 'Suhu',
                'value' => $this->formatTemperature($temperature).' °C',
                'status' => $status,
                'level' => $level,
            ];
        }

        $respiration = $this->toFloat($input['respiration'] ?? null);
        if ($respiration !== null) {
            if ($respiration > 24) {
                $status = 'Takipnea';
                $level = 'danger';
            } elseif ($respiration > 20) {
                $status = 'Takipnea ringan';
                $level = 'warning';
            } elseif ($respiration < 12) {
                $status = 'Bradipnea';
                $level = 'warning';
            } else {
                $status = 'Normal';
                $level = 'normal';
            }
            $vitals[] = [
                'key' => 'respiration',
                'label' => 'Pernapasan',
                'value' => ((int) $respiration).' x/menit',
                'status' => $status,
                'level' => $level,
            ];
        }

        return $vitals;
    }

    protected function detectAlerts(string $text, array $input, ?Patient $patient): array
    {
        $alerts = [];
        $add = function (string $type, string $title, string $message) use (&$alerts): void {
            $alerts[] = ['type' => $type, 'title' => $title, 'message' => $message];
        };

        if ($this->containsAny($text, ['nyeri dada', 'dada terasa berat', 'dada sesak', 'nyeri menjalar ke lengan', 'nyeri dada kiri'])) {
            $add('danger', 'Keluhan nyeri dada', 'Nyeri dada perlu dievaluasi tenaga kesehatan untuk menyingkirkan gangguan kardiovaskular sebelum tindakan bekam.');
        }

        if ($this->containsAny($text, ['pingsan', 'kejang', 'lumpuh', 'bicara pelo', 'mulut merot', 'lemah mendadak', 'kesemutan mendadak', 'pandangan kabur mendadak', 'sakit kepala hebat mendadak'])) {
            $add('danger', 'Tanda neurologis akut', 'Terdapat gejala yang mengarah pada kondisi neurologis akut. Segera rujuk ke fasilitas kesehatan.');
        }

        if ($this->containsAny($text, ['muntah darah', 'bab berdarah', 'buang air besar berdarah', 'batuk darah', 'perdarahan', 'tinja hitam', 'kotoran hitam'])) {
            $add('danger', 'Tanda perdarahan', 'Terdapat indikasi perdarahan. Tunda tindakan bekam dan segera evaluasi medis.');
        }

        if ($this->containsAny($text, ['sesak berat', 'sulit bernapas', 'tidak bisa bernapas', 'napas sangat pendek'])) {
            $add('danger', 'Gangguan pernapasan berat', 'Keluhan sesak berat memerlukan evaluasi medis segera.');
        }

        $bp = $this->parseBloodPressure($input['blood_pressure'] ?? null);
        if ($bp) {
            if ($bp['sys'] >= 160 || $bp['dia'] >= 100) {
                $add('danger', 'Tekanan darah sangat tinggi', 'TD '.$bp['sys'].'/'.$bp['dia'].' mmHg. Tunda tindakan bekam dan pertimbangkan rujukan medis.');
            } elseif ($bp['sys'] >= 140 || $bp['dia'] >= 90) {
                $add('caution', 'Tekanan darah tinggi', 'TD '.$bp['sys'].'/'.$bp['dia'].' mmHg. Pantau dan evaluasi kondisi pasien sebelum tindakan.');
            }
        }

        $temperature = $this->toFloat($input['temperature'] ?? null);
        if ($temperature !== null) {
            if ($temperature >= 38.5) {
                $add('caution', 'Demam tinggi', 'Suhu '.$this->formatTemperature($temperature).' °C. Evaluasi penyebab infeksi sebelum tindakan bekam.');
            } elseif ($temperature >= 37.5) {
                $add('caution', 'Suhu tubuh meningkat', 'Suhu '.$this->formatTemperature($temperature).' °C. Pastikan hidrasi dan evaluasi kondisi pasien.');
            }
        }

        $pulse = $this->toFloat($input['pulse'] ?? null);
        if ($pulse !== null && ($pulse > 120 || $pulse < 50)) {
            $add('caution', 'Denyut nadi tidak normal', 'Nadi '.((int) $pulse).' x/menit. Evaluasi kondisi pasien sebelum tindakan.');
        }

        $respiration = $this->toFloat($input['respiration'] ?? null);
        if ($respiration !== null && ($respiration > 24 || $respiration < 10)) {
            $add('caution', 'Frekuensi napas tidak normal', 'Pernapasan '.((int) $respiration).' x/menit. Evaluasi kondisi pasien sebelum tindakan.');
        }

        if ($this->containsAny($text, ['hamil', 'kehamilan', 'trimester'])) {
            $add('caution', 'Status kehamilan', 'Pastikan keamanan titik dan tindakan bekam pada pasien hamil sesuai arahan tenaga kesehatan.');
        }

        if ($this->containsAny($text, ['pengencer darah', 'warfarin', 'antikoagulan', 'klopidogrel'])) {
            $add('caution', 'Penggunaan pengencer darah', 'Risiko perdarahan meningkat. Evaluasi lebih dulu sebelum tindakan bekam.');
        }

        if ($this->containsAny($text, ['diabetes', 'kencing manis', 'gula darah']) || $this->containsPatientHistory($patient, ['diabetes', 'kencing manis', 'gula darah'])) {
            $add('caution', 'Riwayat kadar gula darah tinggi / diabetes', 'Perhatikan perawatan luka dan sterilisasi ekstra setelah tindakan bekam.');
        }

        return $alerts;
    }

    protected function resolveDuration(array $input, string $text): ?string
    {
        $given = trim((string) ($input['duration'] ?? ''));
        if ($given !== '') {
            return $given;
        }

        if (preg_match('/\b(\d+)\s*(hari|minggu|bulan|tahun|jam)\b/i', $text, $match)) {
            return $match[1].' '.mb_strtolower($match[2]);
        }

        $fixedWords = [
            'seminggu' => '1 minggu',
            'sebulan' => '1 bulan',
            'setahun' => '1 tahun',
            'kemarin' => '1 hari',
        ];
        foreach ($fixedWords as $needle => $value) {
            if (str_contains($text, $needle)) {
                return $value;
            }
        }

        $numberWords = [
            'satu' => 1, 'dua' => 2, 'tiga' => 3, 'empat' => 4, 'lima' => 5,
            'enam' => 6, 'tujuh' => 7, 'delapan' => 8, 'sembilan' => 9, 'sepuluh' => 10,
        ];
        if (preg_match('/\b(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s+(hari|minggu|bulan|tahun)\b/i', $text, $match)) {
            return $numberWords[mb_strtolower($match[1])].' '.mb_strtolower($match[2]);
        }

        return null;
    }

    protected function resolveSeverity(array $input, string $text): ?string
    {
        $given = mb_strtolower(trim((string) ($input['severity'] ?? '')));
        if (in_array($given, ['ringan', 'sedang', 'berat'], true)) {
            return $given;
        }

        if ($this->containsAny($text, ['tak tertahankan', 'sangat berat', 'sangat parah'])) {
            return 'berat';
        }
        if (preg_match('/\bberat\b/', $text)) {
            return 'berat';
        }
        if (preg_match('/\bsedang\b/', $text)) {
            return 'sedang';
        }
        if (preg_match('/\b(ringan|sedikit|mild)\b/', $text)) {
            return 'ringan';
        }

        return null;
    }

    protected function recommendPoints(array $categories): array
    {
        $points = BekamPoint::query()->where('is_active', true)->orderBy('id')->get();
        if ($points->isEmpty()) {
            return [];
        }

        $weights = [];
        foreach ($categories as $index => $category) {
            $weights[$category['key']] = $category['score'] + max(0, 5 - $index);
        }

        $scored = [];
        foreach ($points as $point) {
            $pointCategories = is_array($point->categories) ? $point->categories : [];
            $score = 0;
            $bestWeight = 0;
            $reason = null;
            foreach ($pointCategories as $categoryKey) {
                if (isset($weights[$categoryKey])) {
                    $score += $weights[$categoryKey];
                    if ($weights[$categoryKey] > $bestWeight) {
                        $bestWeight = $weights[$categoryKey];
                        $reason = self::CATEGORIES[$categoryKey] ?? $categoryKey;
                    }
                }
            }
            if ($score > 0) {
                $scored[] = ['point' => $point, 'score' => $score, 'reason' => $reason];
            }
        }

        usort($scored, fn (array $a, array $b) => $b['score'] <=> $a['score']);

        $result = [];
        foreach (array_slice($scored, 0, 5) as $item) {
            $point = $item['point'];
            $result[] = [
                'id' => $point->id,
                'code' => $point->code,
                'name' => $point->name,
                'region' => $point->region,
                'reason' => $item['reason'],
            ];
        }

        return $result;
    }

    protected function educationFor(array $categories): array
    {
        $tips = [];
        foreach (array_slice($categories, 0, 2) as $category) {
            $tip = self::EDUCATION[$category['key']] ?? self::EDUCATION['general'];
            if (! in_array($tip, $tips, true)) {
                $tips[] = $tip;
            }
        }

        return $tips;
    }

    protected function followUpSuggestion(?string $severity, array $alerts): array
    {
        foreach ($alerts as $alert) {
            if ($alert['type'] === 'danger') {
                return [
                    'interval' => 'Segera',
                    'text' => 'Evaluasi atau rujukan medis lebih dulu sebelum tindakan bekam lanjutan.',
                ];
            }
        }

        $interval = match ($severity) {
            'berat' => '1–3 hari',
            'sedang' => '3–7 hari',
            'ringan' => '7 hari',
            default => '3–7 hari',
        };

        return [
            'interval' => $interval,
            'text' => 'Disarankan kontrol ulang dalam '.$interval.' untuk memantau perkembangan keluhan.',
        ];
    }

    protected function buildSubjective(
        array $input,
        ?Patient $patient,
        string $chiefComplaint,
        string $narrative,
        array $symptoms,
        ?string $duration,
        ?string $severity
    ): array {
        $parts = [];

        $genderLabel = null;
        $age = null;
        if ($patient) {
            $genderLabel = $patient->gender === 'P' ? 'perempuan' : 'laki-laki';
            $age = $patient->age;
        }

        $complaint = $chiefComplaint !== ''
            ? rtrim($chiefComplaint, " .\t\n\r\0\x0B")
            : ($symptoms[0]['label'] ?? 'keluhan umum');

        $intro = 'Pasien';
        if ($genderLabel) {
            $intro .= ' '.$genderLabel;
        }
        if ($age) {
            $intro .= ' usia '.$age.' tahun';
        }
        $intro .= ' mengeluhkan '.$complaint;
        if ($duration) {
            $intro .= ' sejak '.$duration;
        }
        if ($severity) {
            $intro .= ' dengan intensitas '.$severity;
        }
        $parts[] = $intro.'.';

        if ($symptoms) {
            $parts[] = 'Gejala yang teridentifikasi dari anamnesis: '.implode(', ', array_column($symptoms, 'label')).'.';
        }

        if ($narrative !== '') {
            $parts[] = 'Catatan anamnesis: '.$narrative;
        }

        $historyPast = trim((string) ($input['history_past'] ?? ''));
        if ($historyPast !== '') {
            $parts[] = 'Riwayat penyakit dahulu: '.$historyPast;
        }

        $familyHistory = trim((string) ($input['family_history'] ?? ''));
        if ($familyHistory !== '') {
            $parts[] = 'Riwayat keluarga: '.$familyHistory;
        }

        $allergyNote = trim((string) ($input['allergy_note'] ?? ''));
        if ($allergyNote === '' && $patient && trim((string) $patient->allergies) !== '') {
            $allergyNote = trim((string) $patient->allergies);
        }
        if ($allergyNote !== '') {
            $parts[] = 'Alergi: '.$allergyNote;
        }

        $lifestyle = trim((string) ($input['lifestyle'] ?? ''));
        if ($lifestyle !== '') {
            $parts[] = 'Pola hidup: '.$lifestyle;
        }

        return $parts;
    }

    protected function buildObjective(array $input, array $vitals): array
    {
        $parts = [];

        if ($vitals) {
            $vitalTexts = array_map(
                fn (array $vital) => $vital['label'].' '.$vital['value'].' ('.$vital['status'].')',
                $vitals
            );
            $parts[] = 'Tanda vital: '.implode('; ', $vitalTexts).'.';
        } else {
            $parts[] = 'Tanda vital tidak dicatat pada kunjungan ini.';
        }

        $physicalExam = trim((string) ($input['physical_exam'] ?? ''));
        $parts[] = 'Pemeriksaan fisik: '.($physicalExam !== '' ? $physicalExam : 'Tidak ada temuan khusus yang dicatat.');

        return $parts;
    }

    protected function parseBloodPressure(mixed $value): ?array
    {
        $raw = trim((string) ($value ?? ''));
        if ($raw === '' || ! preg_match('/(\d{2,3})\s*[\/\-]\s*(\d{2,3})/', $raw, $match)) {
            return null;
        }

        $sys = (int) $match[1];
        $dia = (int) $match[2];
        if ($sys < 50 || $sys > 260 || $dia < 30 || $dia > 180) {
            return null;
        }

        return ['sys' => $sys, 'dia' => $dia];
    }

    protected function toFloat(mixed $value): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }

        return is_numeric($value) ? (float) $value : null;
    }

    protected function formatTemperature(float $temperature): string
    {
        return number_format($temperature, 1, ',', '.');
    }

    protected function containsAny(string $text, array $needles): bool
    {
        foreach ($needles as $needle) {
            if ($needle !== '' && str_contains($text, mb_strtolower($needle))) {
                return true;
            }
        }

        return false;
    }

    protected function containsPatientHistory(?Patient $patient, array $needles): bool
    {
        if (! $patient) {
            return false;
        }

        $history = mb_strtolower(trim((string) $patient->medical_history.' '.$patient->notes));

        return $this->containsAny($history, $needles);
    }
}
