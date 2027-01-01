<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('consultations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->dateTime('visit_date');
            $table->string('visit_type')->default('Konsultasi Awal');
            $table->text('chief_complaint');
            $table->string('duration')->nullable();
            $table->string('severity')->nullable();
            $table->text('anamnesis_text')->nullable();
            $table->text('history_past')->nullable();
            $table->text('family_history')->nullable();
            $table->text('allergy_note')->nullable();
            $table->text('lifestyle')->nullable();
            $table->string('blood_pressure', 20)->nullable();
            $table->unsignedSmallInteger('pulse')->nullable();
            $table->decimal('temperature', 4, 1)->nullable();
            $table->unsignedSmallInteger('respiration')->nullable();
            $table->text('physical_exam')->nullable();
            $table->text('ai_subjective')->nullable();
            $table->text('ai_objective')->nullable();
            $table->text('ai_assessment')->nullable();
            $table->text('ai_plan')->nullable();
            $table->json('ai_analysis')->nullable();
            $table->string('primary_category_key')->nullable();
            $table->string('primary_category_label')->nullable();
            $table->string('therapy_type')->nullable();
            $table->json('bekam_points')->nullable();
            $table->text('therapy_notes')->nullable();
            $table->timestamps();

            $table->index('visit_date');
            $table->index('primary_category_key');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('consultations');
    }
};
