<?php

use App\Http\Controllers\BirthdayController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\EmploymentDocumentController;
use App\Http\Controllers\LeaveApplicationController;
use App\Http\Controllers\LeaveBalanceController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::apiResource('employees', EmployeeController::class);
Route::apiResource('leave-applications', LeaveApplicationController::class);
Route::apiResource('leave-balances', LeaveBalanceController::class);
Route::apiResource('employment-documents', EmploymentDocumentController::class);
Route::apiResource('birthdays', BirthdayController::class);

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
