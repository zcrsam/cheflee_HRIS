<?php

namespace App\Http\Controllers;

use App\Models\Supply;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplyController extends Controller
{
    private const RULES = [
        'name' => 'required|string|max:255',
        'qty' => 'nullable|string|max:100',
    ];

    public function index(): JsonResponse
    {
        return response()->json(Supply::orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(Supply::create($request->validate(self::RULES)), 201);
    }

    public function show(Supply $supply): JsonResponse
    {
        return response()->json($supply);
    }

    public function update(Request $request, Supply $supply): JsonResponse
    {
        $supply->update($request->validate(collect(self::RULES)->map(fn ($r) => 'sometimes|'.$r)->all()));

        return response()->json($supply);
    }

    public function destroy(Supply $supply): JsonResponse
    {
        $supply->delete();

        return response()->json(['deleted' => true]);
    }
}
