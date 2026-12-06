<?php

namespace App\Http\Controllers;

use App\Models\Birthday;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BirthdayController extends Controller
{
    private const RULES = [
        'name' => 'required|string|max:255',
        'month' => 'required|integer|min:1|max:12',
        'day' => 'nullable|integer|min:1|max:31',
    ];

    public function index(): JsonResponse
    {
        return response()->json(Birthday::orderBy('month')->orderBy('day')->get());
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(Birthday::create($request->validate(self::RULES)), 201);
    }

    public function show(Birthday $birthday): JsonResponse
    {
        return response()->json($birthday);
    }

    public function update(Request $request, Birthday $birthday): JsonResponse
    {
        $birthday->update($request->validate(collect(self::RULES)->map(fn ($r) => 'sometimes|'.$r)->all()));

        return response()->json($birthday);
    }

    public function destroy(Birthday $birthday): JsonResponse
    {
        $birthday->delete();

        return response()->json(['deleted' => true]);
    }
}
