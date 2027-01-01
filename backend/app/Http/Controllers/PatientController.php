<?php

namespace App\Http\Controllers;

use App\Models\Patient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PatientController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Patient::query()->withCount('consultations');

        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.$search.'%';
            $query->where(function ($sub) use ($like) {
                $sub->where('name', 'like', $like)
                    ->orWhere('medical_record_no', 'like', $like)
                    ->orWhere('phone', 'like', $like);
            });
        }

        $perPage = min(max((int) $request->query('per_page', 8), 1), 100);

        $patients = $query->orderByDesc('id')->paginate($perPage)->withQueryString();

        return response()->json($patients);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $validated['medical_record_no'] = $this->nextMedicalRecordNo();

        $patient = Patient::create($validated);

        return response()->json([
            'message' => 'Data pasien berhasil ditambahkan.',
            'patient' => $patient,
        ], 201);
    }

    public function show(Patient $patient): JsonResponse
    {
        $patient->load([
            'consultations' => fn ($query) => $query->with('therapist:id,name')->orderByDesc('visit_date'),
            'followUps' => fn ($query) => $query->orderBy('scheduled_date'),
        ]);

        return response()->json([
            'patient' => $patient,
            'stats' => [
                'total_visits' => $patient->consultations->count(),
                'last_visit_date' => $patient->consultations->first()?->visit_date,
                'pending_followups' => $patient->followUps->where('status', 'pending')->count(),
            ],
        ]);
    }

    public function update(Request $request, Patient $patient): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $patient->update($validated);

        return response()->json([
            'message' => 'Data pasien berhasil diperbarui.',
            'patient' => $patient->fresh(),
        ]);
    }

    public function destroy(Patient $patient): JsonResponse
    {
        if ($patient->consultations()->exists()) {
            return response()->json([
                'message' => 'Pasien tidak dapat dihapus karena sudah memiliki riwayat kunjungan.',
            ], 422);
        }

        $patient->delete();

        return response()->json(['message' => 'Data pasien berhasil dihapus.']);
    }

    private function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'gender' => ['required', 'in:L,P'],
            'birth_date' => ['nullable', 'date', 'before_or_equal:today'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'occupation' => ['nullable', 'string', 'max:100'],
            'blood_type' => ['nullable', 'in:A,B,AB,O'],
            'allergies' => ['nullable', 'string', 'max:2000'],
            'medical_history' => ['nullable', 'string', 'max:2000'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    private function nextMedicalRecordNo(): string
    {
        $prefix = 'RM-'.now()->format('Y').'-';

        $max = Patient::where('medical_record_no', 'like', $prefix.'%')
            ->pluck('medical_record_no')
            ->map(fn (string $number) => (int) substr($number, strlen($prefix)))
            ->max() ?? 0;

        $sequence = $max + 1;

        do {
            $candidate = $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
            $sequence++;
        } while (Patient::where('medical_record_no', $candidate)->exists());

        return $candidate;
    }
}
