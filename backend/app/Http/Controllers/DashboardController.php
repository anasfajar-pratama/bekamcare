<?php

namespace App\Http\Controllers;

use App\Models\Consultation;
use App\Models\FollowUp;
use App\Models\Patient;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $now = now();

        $stats = [
            'total_patients' => Patient::count(),
            'total_consultations' => Consultation::count(),
            'consultations_this_month' => Consultation::whereBetween('visit_date', [
                $now->copy()->startOfMonth(),
                $now->copy()->endOfMonth(),
            ])->count(),
            'pending_followups' => FollowUp::where('status', 'pending')->count(),
            'overdue_followups' => FollowUp::where('status', 'pending')
                ->whereDate('scheduled_date', '<', today())
                ->count(),
        ];

        $recentConsultations = Consultation::with([
            'patient:id,name,medical_record_no,gender,birth_date',
            'therapist:id,name',
        ])
            ->orderByDesc('visit_date')
            ->orderByDesc('id')
            ->limit(6)
            ->get();

        $upcomingFollowUps = FollowUp::with([
            'patient:id,name,medical_record_no,phone',
            'consultation:id,chief_complaint',
        ])
            ->where('status', 'pending')
            ->orderBy('scheduled_date')
            ->limit(6)
            ->get();

        $monthStart = $now->copy()->startOfMonth()->subMonths(5);
        $visitDates = Consultation::where('visit_date', '>=', $monthStart)
            ->get(['visit_date']);

        $counts = [];
        foreach ($visitDates as $visit) {
            $key = $visit->visit_date->format('Y-m');
            $counts[$key] = ($counts[$key] ?? 0) + 1;
        }

        $monthNames = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun',
            7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
        ];

        $monthlyVisits = [];
        for ($i = 5; $i >= 0; $i--) {
            $date = $now->copy()->startOfMonth()->subMonths($i);
            $key = $date->format('Y-m');
            $monthlyVisits[] = [
                'key' => $key,
                'label' => $monthNames[(int) $date->format('n')].' '.$date->format('Y'),
                'short_label' => $monthNames[(int) $date->format('n')],
                'count' => $counts[$key] ?? 0,
            ];
        }

        $categoryDistribution = Consultation::query()
            ->whereNotNull('primary_category_key')
            ->selectRaw('primary_category_key as category_key, primary_category_label as category_label, COUNT(*) as total')
            ->groupBy('primary_category_key', 'primary_category_label')
            ->orderByDesc('total')
            ->limit(6)
            ->get()
            ->map(fn ($row) => [
                'key' => $row->category_key,
                'label' => $row->category_label,
                'total' => (int) $row->total,
            ])
            ->values();

        return response()->json([
            'stats' => $stats,
            'recent_consultations' => $recentConsultations,
            'upcoming_follow_ups' => $upcomingFollowUps,
            'monthly_visits' => $monthlyVisits,
            'category_distribution' => $categoryDistribution,
        ]);
    }
}
