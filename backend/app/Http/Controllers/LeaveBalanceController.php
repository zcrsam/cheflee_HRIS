<?php

namespace App\Http\Controllers;

use App\Models\LeaveBalance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LeaveBalanceController extends Controller
{
    private const RULES = [
        'employee_id' => 'required|integer|exists:employees,id',
        'leave_type' => 'required|string|max:255',
        'credits' => 'required|numeric|min:0|max:9999',
    ];

    public function index(): JsonResponse
    {
        return response()->json(LeaveBalance::with('employee:id,title,dept,branch')->orderBy('employee_id')->orderBy('leave_type')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(self::RULES);

        return response()->json(
            LeaveBalance::updateOrCreate(
                ['employee_id' => $data['employee_id'], 'leave_type' => $data['leave_type']],
                ['credits' => $data['credits']]
            ),
            201
        );
    }

    public function show(LeaveBalance $leaveBalance): JsonResponse
    {
        return response()->json($leaveBalance->load('employee:id,title,dept,branch'));
    }

    public function update(Request $request, LeaveBalance $leaveBalance): JsonResponse
    {
        $leaveBalance->update($request->validate(
            collect(self::RULES)->map(fn ($r) => 'sometimes|'.$r)->all()
        ));

        return response()->json($leaveBalance);
    }

    public function destroy(LeaveBalance $leaveBalance): JsonResponse
    {
        $leaveBalance->delete();

        return response()->json(['deleted' => true]);
    }
}
