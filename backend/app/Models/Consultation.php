<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Consultation extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'user_id',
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
        'ai_subjective',
        'ai_objective',
        'ai_assessment',
        'ai_plan',
        'ai_analysis',
        'primary_category_key',
        'primary_category_label',
        'therapy_type',
        'bekam_points',
        'therapy_notes',
    ];

    protected function casts(): array
    {
        return [
            'visit_date' => 'datetime',
            'temperature' => 'float',
            'ai_analysis' => 'array',
            'bekam_points' => 'array',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function therapist(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function followUp(): HasOne
    {
        return $this->hasOne(FollowUp::class);
    }
}
