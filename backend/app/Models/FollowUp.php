<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FollowUp extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'consultation_id',
        'scheduled_date',
        'note',
        'status',
    ];

    protected $appends = ['is_overdue'];

    protected function casts(): array
    {
        return [
            'scheduled_date' => 'date:Y-m-d',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class);
    }

    public function getIsOverdueAttribute(): bool
    {
        if ($this->status !== 'pending' || ! $this->scheduled_date) {
            return false;
        }

        return $this->scheduled_date->isBefore(today());
    }
}
