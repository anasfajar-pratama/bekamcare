<?php

namespace App\Http\Controllers;

use App\Models\FollowUp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FollowUpController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = FollowUp::query()->with([
            'patient:id,name,medical_record_no,phone',
            'consultation:id,chief_complaint,visit_date,primary_category_label',
        ]);

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.$search.'%';
            $query->where(function ($sub) use ($like) {
                $sub->where('note', 'like', $like)
                    ->orWhereHas('patient', function ($patientQuery) use ($like) {
                        $patientQuery->where('name', 'like', $like)
                            ->orWhere('medical_record_no', 'like', $like);
                    });
            });
        }

        $followUps = $query
            ->orderByRaw("FIELD(status, 'pending', 'done', 'cancelled')")
            ->orderBy('scheduled_date')
            ->orderByDesc('id')
            ->get();

        return response()->json(['data' => $followUps]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'patient_id' => ['required', 'integer', 'exists:patients,id'],
            'consultation_id' => ['nullable', 'integer', 'exists:consultations,id'],
            'scheduled_date' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $followUp = FollowUp::create([
            ...$validated,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Jadwal kontrol berhasil ditambahkan.',
            'follow_up' => $followUp->load([
                'patient:id,name,medical_record_no,phone',
                'consultation:id,chief_complaint,visit_date,primary_category_label',
            ]),
        ], 201);
    }

    public function update(Request $request, FollowUp $followUp): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:pending,done,cancelled'],
            'scheduled_date' => ['sometimes', 'date'],
            'note' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $followUp->update($validated);

        return response()->json([
            'message' => 'Jadwal kontrol berhasil diperbarui.',
            'follow_up' => $followUp->fresh()->load([
                'patient:id,name,medical_record_no,phone',
                'consultation:id,chief_complaint,visit_date,primary_category_label',
            ]),
        ]);
    }

    public function destroy(FollowUp $followUp): JsonResponse
    {
        $followUp->delete();

        return response()->json(['message' => 'Jadwal kontrol berhasil dihapus.']);
    }
}
