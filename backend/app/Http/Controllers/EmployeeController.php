<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class EmployeeController extends Controller
{
    private const RULES = [
        'title' => 'required|string|max:255',
        'ref' => 'nullable|string|max:255',
        'owner' => 'nullable|string|max:255',
        'branch' => 'nullable|string|max:255',
        'due' => 'nullable|string|max:255',
        'status' => 'nullable|string|max:255',
        'notes' => 'nullable|string',
        'dept' => 'nullable|string|max:255',
        'birth' => 'nullable|string|max:255',
        'contact' => 'nullable|string|max:255',
        'emergency' => 'nullable|string|max:255',
        'sched' => 'nullable|array',
    ];

    public function index(): JsonResponse
    {
        return response()->json(Employee::orderBy('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(self::RULES);
        $employee = Employee::create($data);

        return response()->json($employee, 201);
    }

    public function show(Employee $employee): JsonResponse
    {
        return response()->json($employee);
    }

    public function update(Request $request, Employee $employee): JsonResponse
    {
        $rules = collect(self::RULES)->map(fn ($r, $k) => $k === 'title' ? 'sometimes|'.$r : 'sometimes|'.$r)->all();
        $data = $request->validate($rules);
        $employee->update($data);

        return response()->json($employee);
    }

    public function destroy(Employee $employee): JsonResponse
    {
        $employee->delete();

        return response()->json(['deleted' => true]);
    }
}
