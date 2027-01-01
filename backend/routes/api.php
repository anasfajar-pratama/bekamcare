<?php

use App\Http\Controllers\AnamnesiSummaryController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BekamPointController;
use App\Http\Controllers\ConsultationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FollowUpController;
use App\Http\Controllers\PatientController;
use App\Http\Controllers\ReportController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/dashboard', [DashboardController::class, 'index']);

    Route::get('/patients', [PatientController::class, 'index']);
    Route::post('/patients', [PatientController::class, 'store']);
    Route::get('/patients/{patient}', [PatientController::class, 'show']);
    Route::put('/patients/{patient}', [PatientController::class, 'update']);
    Route::patch('/patients/{patient}', [PatientController::class, 'update']);
    Route::delete('/patients/{patient}', [PatientController::class, 'destroy']);

    Route::post('/anamnesi/summarize', [AnamnesiSummaryController::class, 'summarize']);

    Route::get('/consultations', [ConsultationController::class, 'index']);
    Route::post('/consultations', [ConsultationController::class, 'store']);
    Route::get('/consultations/{consultation}', [ConsultationController::class, 'show']);
    Route::put('/consultations/{consultation}', [ConsultationController::class, 'update']);
    Route::patch('/consultations/{consultation}', [ConsultationController::class, 'update']);
    Route::delete('/consultations/{consultation}', [ConsultationController::class, 'destroy']);

    Route::get('/follow-ups', [FollowUpController::class, 'index']);
    Route::post('/follow-ups', [FollowUpController::class, 'store']);
    Route::put('/follow-ups/{followUp}', [FollowUpController::class, 'update']);
    Route::patch('/follow-ups/{followUp}', [FollowUpController::class, 'update']);
    Route::delete('/follow-ups/{followUp}', [FollowUpController::class, 'destroy']);

    Route::get('/bekam-points', [BekamPointController::class, 'index']);
    Route::post('/bekam-points', [BekamPointController::class, 'store']);
    Route::put('/bekam-points/{bekamPoint}', [BekamPointController::class, 'update']);
    Route::patch('/bekam-points/{bekamPoint}', [BekamPointController::class, 'update']);
    Route::delete('/bekam-points/{bekamPoint}', [BekamPointController::class, 'destroy']);

    Route::get('/reports', [ReportController::class, 'index']);
    Route::get('/reports/export', [ReportController::class, 'export']);
});
