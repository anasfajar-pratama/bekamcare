<?php

namespace App\Http\Controllers;

use App\Models\Consultation;
use App\Models\FollowUp;
use App\Models\Patient;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        [$from, $to] = $this->resolveRange($request);

        $baseQuery = Consultation::query()->whereBetween('visit_date', [$from, $to]);

        $summary = [
            'total_consultations' => (clone $baseQuery)->count(),
            'new_patients' => Patient::whereBetween('created_at', [$from, $to])->count(),
            'followups_total' => FollowUp::whereBetween('scheduled_date', [
                $from->toDateString(),
                $to->toDateString(),
            ])->count(),
            'followups_done' => FollowUp::where('status', 'done')
                ->whereBetween('scheduled_date', [$from->toDateString(), $to->toDateString()])
                ->count(),
        ];

        $byCategory = (clone $baseQuery)
            ->whereNotNull('primary_category_key')
            ->selectRaw('primary_category_key as category_key, primary_category_label as category_label, COUNT(*) as total')
            ->groupBy('primary_category_key', 'primary_category_label')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'key' => $row->category_key,
                'label' => $row->category_label,
                'total' => (int) $row->total,
            ])
            ->values();

        $byVisitType = (clone $baseQuery)
            ->selectRaw('visit_type, COUNT(*) as total')
            ->groupBy('visit_type')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'visit_type' => $row->visit_type,
                'total' => (int) $row->total,
            ])
            ->values();

        $byTherapist = (clone $baseQuery)
            ->join('users', 'users.id', '=', 'consultations.user_id')
            ->selectRaw('users.name as therapist_name, COUNT(*) as total')
            ->groupBy('users.id', 'users.name')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'therapist_name' => $row->therapist_name,
                'total' => (int) $row->total,
            ])
            ->values();

        $byMonth = $this->monthlyBreakdown((clone $baseQuery)->get(['visit_date']), $from, $to);

        return response()->json([
            'range' => [
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
            ],
            'summary' => $summary,
            'by_category' => $byCategory,
            'by_visit_type' => $byVisitType,
            'by_therapist' => $byTherapist,
            'by_month' => $byMonth,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        [$from, $to] = $this->resolveRange($request);

        $consultations = Consultation::with(['patient', 'therapist:id,name'])
            ->whereBetween('visit_date', [$from, $to])
            ->orderBy('visit_date')
            ->get();

        $filename = 'laporan-kunjungan-'.$from->toDateString().'-sampai-'.$to->toDateString().'.csv';

        return response()->streamDownload(function () use ($consultations) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'Tanggal',
                'No. Rekam Medis',
                'Nama Pasien',
                'Jenis Kelamin',
                'Usia',
                'Jenis Kunjungan',
                'Keluhan Utama',
                'Kategori Keluhan',
                'Terapis',
                'Terapi',
                'Titik Bekam',
                'Saran Kontrol',
            ], ';');

            foreach ($consultations as $consultation) {
                $points = collect($consultation->bekam_points ?? [])->pluck('name')->implode(', ');

                fputcsv($handle, [
                    $consultation->visit_date->format('d/m/Y H:i'),
                    $consultation->patient?->medical_record_no,
                    $consultation->patient?->name,
                    $consultation->patient?->gender === 'P' ? 'Perempuan' : 'Laki-laki',
                    $consultation->patient?->age,
                    $consultation->visit_type,
                    $consultation->chief_complaint,
                    $consultation->primary_category_label,
                    $consultation->therapist?->name,
                    $consultation->therapy_type,
                    $points,
                    $consultation->ai_analysis['follow_up_suggestion']['interval'] ?? '',
                ], ';');
            }

            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function resolveRange(Request $request): array
    {
        $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);

        $from = $request->filled('from')
            ? Carbon::parse((string) $request->query('from'))->startOfDay()
            : now()->startOfMonth();

        $to = $request->filled('to')
            ? Carbon::parse((string) $request->query('to'))->endOfDay()
            : now()->endOfDay();

        if ($to->lt($from)) {
            [$from, $to] = [$to->copy()->startOfDay(), $from->copy()->endOfDay()];
        }

        return [$from, $to];
    }

    private function monthlyBreakdown($consultations, Carbon $from, Carbon $to): array
    {
        $counts = [];
        foreach ($consultations as $consultation) {
            $key = $consultation->visit_date->format('Y-m');
            $counts[$key] = ($counts[$key] ?? 0) + 1;
        }

        $monthNames = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun',
            7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
        ];

        $cursor = $from->copy()->startOfMonth();
        $last = $to->copy()->startOfMonth();
        $result = [];

        while ($cursor->lte($last)) {
            $key = $cursor->format('Y-m');
            $result[] = [
                'key' => $key,
                'label' => $monthNames[(int) $cursor->format('n')].' '.$cursor->format('Y'),
                'short_label' => $monthNames[(int) $cursor->format('n')],
                'count' => $counts[$key] ?? 0,
            ];
            $cursor->addMonth();
        }

        return $result;
    }
}
