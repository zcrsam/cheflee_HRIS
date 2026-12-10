<?php

namespace App\Http\Controllers;

use App\Models\LeaveApplication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LeaveApplicationController extends Controller
{
    private const RULES = [
        'employee_id' => 'nullable|integer|exists:employees,id',
        'title' => 'required|string|max:255',
        'ref' => 'nullable|string|max:255',
        'owner' => 'nullable|string|max:255',
        'branch' => 'nullable|string|max:255',
        'due' => 'nullable|string|max:255',
        'days' => 'nullable|integer|min:1|max:365',
        'status' => 'nullable|string|max:255',
        'notes' => 'nullable|string',
    ];

    public function index(): JsonResponse
    {
        return response()->json(LeaveApplication::with('employee:id,title,dept,branch')->orderByDesc('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(LeaveApplication::create($request->validate(self::RULES)), 201);
    }

    public function show(LeaveApplication $leaveApplication): JsonResponse
    {
        return response()->json($leaveApplication->load('employee:id,title,dept,branch'));
    }

    public function update(Request $request, LeaveApplication $leaveApplication): JsonResponse
    {
        $leaveApplication->update($request->validate(
            collect(self::RULES)->map(fn ($r) => 'sometimes|'.$r)->all()
        ));

        return response()->json($leaveApplication);
    }

    public function destroy(LeaveApplication $leaveApplication): JsonResponse
    {
        $leaveApplication->delete();

        return response()->json(['deleted' => true]);
    }
}
