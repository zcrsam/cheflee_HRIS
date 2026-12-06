<?php

use App\Http\Controllers\BirthdayController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\SupplyController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::apiResource('employees', EmployeeController::class);
Route::apiResource('birthdays', BirthdayController::class);
Route::apiResource('supplies', SupplyController::class);

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
