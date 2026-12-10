<?php

namespace App\Http\Controllers;

use App\Models\EmploymentDocument;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EmploymentDocumentController extends Controller
{
    private const RULES = [
        'employee_id' => 'nullable|integer|exists:employees,id',
        'section' => 'nullable|string|in:gov,doc',
        'title' => 'required|string|max:255',
        'ref' => 'nullable|string|max:255',
        'idno' => 'nullable|string|max:255',
        'owner' => 'nullable|string|max:255',
        'branch' => 'nullable|string|max:255',
        'due' => 'nullable|string|max:255',
        'status' => 'nullable|string|max:255',
        'notes' => 'nullable|string',
    ];

    public function index(): JsonResponse
    {
        return response()->json(EmploymentDocument::with('employee:id,title,dept,branch')->orderBy('section')->orderByDesc('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(EmploymentDocument::create($request->validate(self::RULES)), 201);
    }

    public function show(EmploymentDocument $employmentDocument): JsonResponse
    {
        return response()->json($employmentDocument->load('employee:id,title,dept,branch'));
    }

    public function update(Request $request, EmploymentDocument $employmentDocument): JsonResponse
    {
        $employmentDocument->update($request->validate(
            collect(self::RULES)->map(fn ($r) => 'sometimes|'.$r)->all()
        ));

        return response()->json($employmentDocument);
    }

    public function destroy(EmploymentDocument $employmentDocument): JsonResponse
    {
        $employmentDocument->delete();

        return response()->json(['deleted' => true]);
    }
}
