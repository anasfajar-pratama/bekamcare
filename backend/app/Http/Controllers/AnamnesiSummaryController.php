<?php

namespace App\Http\Controllers;

use App\Models\Patient;
use App\Services\AnamnesiSummaryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnamnesiSummaryController extends Controller
{
    public function summarize(Request $request, AnamnesiSummaryService $service): JsonResponse
    {
        $validated = $request->validate([
            'patient_id' => ['nullable', 'integer', 'exists:patients,id'],
            'chief_complaint' => ['nullable', 'string', 'max:1000'],
            'duration' => ['nullable', 'string', 'max:100'],
            'severity' => ['nullable', 'in:ringan,sedang,berat'],
            'anamnesis_text' => ['nullable', 'string', 'max:5000'],
            'history_past' => ['nullable', 'string', 'max:2000'],
            'family_history' => ['nullable', 'string', 'max:2000'],
            'allergy_note' => ['nullable', 'string', 'max:1000'],
            'lifestyle' => ['nullable', 'string', 'max:2000'],
            'blood_pressure' => ['nullable', 'string', 'max:20'],
            'pulse' => ['nullable', 'numeric', 'min:0', 'max:300'],
            'temperature' => ['nullable', 'numeric', 'min:30', 'max:45'],
            'respiration' => ['nullable', 'numeric', 'min:0', 'max:80'],
            'physical_exam' => ['nullable', 'string', 'max:5000'],
        ]);

        $patient = isset($validated['patient_id']) ? Patient::find($validated['patient_id']) : null;
        $analysis = $service->analyze($validated, $patient);

        return response()->json(['analysis' => $analysis]);
    }
}
