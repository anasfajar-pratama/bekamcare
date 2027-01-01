<?php

namespace App\Http\Controllers;

use App\Models\BekamPoint;
use App\Models\Consultation;
use App\Models\FollowUp;
use App\Models\Patient;
use App\Services\AnamnesiSummaryService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class ConsultationController extends Controller
{
    private const FIELDS = [
        'patient_id',
        'visit_date',
        'visit_type',
        'chief_complaint',
        'duration',
        'severity',
        'anamnesis_text',
        'history_past',
        'family_history',
        'allergy_note',
        'lifestyle',
        'blood_pressure',
        'pulse',
        'temperature',
        'respiration',
        'physical_exam',
        'therapy_type',
        'therapy_notes',
    ];

    public function index(Request $request): JsonResponse
    {
        $query = Consultation::query()->with([
            'patient:id,name,medical_record_no,gender,birth_date',
            'therapist:id,name',
        ]);

        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.$search.'%';
            $query->where(function ($sub) use ($like) {
                $sub->where('chief_complaint', 'like', $like)
                    ->orWhere('primary_category_label', 'like', $like)
                    ->orWhereHas('patient', function ($patientQuery) use ($like) {
                        $patientQuery->where('name', 'like', $like)
                            ->orWhere('medical_record_no', 'like', $like);
                    });
            });
        }

        if ($patientId = $request->query('patient_id')) {
            $query->where('patient_id', $patientId);
        }

        if ($category = $request->query('category')) {
            $query->where('primary_category_key', $category);
        }

        if ($visitType = $request->query('visit_type')) {
            $query->where('visit_type', $visitType);
        }

        if ($dateFrom = $request->query('date_from')) {
            $query->whereDate('visit_date', '>=', $dateFrom);
        }

        if ($dateTo = $request->query('date_to')) {
            $query->whereDate('visit_date', '<=', $dateTo);
        }

        $perPage = min(max((int) $request->query('per_page', 8), 1), 100);

        $consultations = $query
            ->orderByDesc('visit_date')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();

        return response()->json($consultations);
    }

    public function store(Request $request, AnamnesiSummaryService $summaryService): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $patient = Patient::findOrFail($validated['patient_id']);

        $visitDate = ! empty($validated['visit_date'])
            ? Carbon::parse($validated['visit_date'])
            : now();

        $analysis = $summaryService->analyze($validated, $patient);

        $consultation = Consultation::create([
            ...Arr::only($validated, self::FIELDS),
            'patient_id' => $patient->id,
            'user_id' => $request->user()->id,
            'visit_date' => $visitDate,
            ...$this->summaryColumns($analysis),
            'bekam_points' => $this->pointSnapshot($validated['bekam_points'] ?? []),
        ]);

        $this->syncFollowUp($consultation, $validated);

        return response()->json([
            'message' => 'Rekam medis berhasil disimpan.',
            'consultation' => $consultation->load([
                'patient:id,name,medical_record_no,gender,birth_date,phone,allergies,medical_history',
                'therapist:id,name',
                'followUp',
            ]),
        ], 201);
    }

    public function show(Consultation $consultation): JsonResponse
    {
        $consultation->load([
            'patient',
            'therapist:id,name',
            'followUp',
        ]);

        return response()->json(['consultation' => $consultation]);
    }

    public function update(Request $request, Consultation $consultation, AnamnesiSummaryService $summaryService): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $patient = Patient::findOrFail($validated['patient_id']);

        $analysis = $summaryService->analyze($validated, $patient);

        $visitDate = ! empty($validated['visit_date'])
            ? Carbon::parse($validated['visit_date'])
            : $consultation->visit_date;

        $consultation->update([
            ...Arr::only($validated, self::FIELDS),
            'patient_id' => $patient->id,
            'visit_date' => $visitDate,
            ...$this->summaryColumns($analysis),
            'bekam_points' => $this->pointSnapshot($validated['bekam_points'] ?? []),
        ]);

        $this->syncFollowUp($consultation, $validated);

        return response()->json([
            'message' => 'Rekam medis berhasil diperbarui.',
            'consultation' => $consultation->fresh()->load([
                'patient:id,name,medical_record_no,gender,birth_date,phone,allergies,medical_history',
                'therapist:id,name',
                'followUp',
            ]),
        ]);
    }

    public function destroy(Consultation $consultation): JsonResponse
    {
        $consultation->delete();

        return response()->json(['message' => 'Rekam medis berhasil dihapus.']);
    }

    private function rules(): array
    {
        return [
            'patient_id' => ['required', 'integer', 'exists:patients,id'],
            'visit_date' => ['nullable', 'date'],
            'visit_type' => ['required', 'in:'.implode(',', AnamnesiSummaryService::VISIT_TYPES)],
            'chief_complaint' => ['required', 'string', 'max:1000'],
            'duration' => ['nullable', 'string', 'max:100'],
            'severity' => ['nullable', 'in:ringan,sedang,berat'],
            'anamnesis_text' => ['nullable', 'string', 'max:5000'],
            'history_past' => ['nullable', 'string', 'max:2000'],
            'family_history' => ['nullable', 'string', 'max:2000'],
            'allergy_note' => ['nullable', 'string', 'max:1000'],
            'lifestyle' => ['nullable', 'string', 'max:2000'],
            'blood_pressure' => ['nullable', 'string', 'max:20'],
            'pulse' => ['nullable', 'integer', 'min:0', 'max:300'],
            'temperature' => ['nullable', 'numeric', 'min:30', 'max:45'],
            'respiration' => ['nullable', 'integer', 'min:0', 'max:80'],
            'physical_exam' => ['nullable', 'string', 'max:5000'],
            'therapy_type' => ['nullable', 'in:'.implode(',', AnamnesiSummaryService::THERAPY_TYPES)],
            'bekam_points' => ['nullable', 'array'],
            'bekam_points.*' => ['integer', 'exists:bekam_points,id'],
            'therapy_notes' => ['nullable', 'string', 'max:5000'],
            'follow_up_date' => ['nullable', 'date'],
            'follow_up_note' => ['nullable', 'string', 'max:500'],
        ];
    }

    private function summaryColumns(array $analysis): array
    {
        return [
            'ai_subjective' => $analysis['summary']['subjective'],
            'ai_objective' => $analysis['summary']['objective'],
            'ai_assessment' => $analysis['summary']['assessment'],
            'ai_plan' => $analysis['summary']['plan'],
            'ai_analysis' => $analysis,
            'primary_category_key' => $analysis['primary_category']['key'],
            'primary_category_label' => $analysis['primary_category']['label'],
        ];
    }

    private function pointSnapshot(array $pointIds): array
    {
        if (empty($pointIds)) {
            return [];
        }

        return BekamPoint::whereIn('id', $pointIds)
            ->orderBy('id')
            ->get()
            ->map(fn (BekamPoint $point) => [
                'id' => $point->id,
                'code' => $point->code,
                'name' => $point->name,
                'region' => $point->region,
            ])
            ->values()
            ->all();
    }

    private function syncFollowUp(Consultation $consultation, array $data): void
    {
        $date = $data['follow_up_date'] ?? null;
        $note = $data['follow_up_note'] ?? null;
        $existing = $consultation->followUp()->first();

        if (! $date) {
            if ($existing && $existing->status === 'pending') {
                $existing->delete();
            }

            return;
        }

        $noteText = $note !== null && trim((string) $note) !== ''
            ? trim((string) $note)
            : 'Kontrol pasca kunjungan';

        if ($existing) {
            if ($existing->status === 'pending') {
                $existing->update([
                    'scheduled_date' => $date,
                    'note' => $noteText,
                ]);
            }

            return;
        }

        $consultation->followUp()->create([
            'patient_id' => $consultation->patient_id,
            'scheduled_date' => $date,
            'note' => $noteText,
            'status' => 'pending',
        ]);
    }
}
