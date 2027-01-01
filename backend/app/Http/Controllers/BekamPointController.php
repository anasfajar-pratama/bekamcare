<?php

namespace App\Http\Controllers;

use App\Models\BekamPoint;
use App\Services\AnamnesiSummaryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BekamPointController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = BekamPoint::query();

        if ($request->boolean('active_only')) {
            $query->where('is_active', true);
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.$search.'%';
            $query->where(function ($sub) use ($like) {
                $sub->where('code', 'like', $like)
                    ->orWhere('name', 'like', $like)
                    ->orWhere('region', 'like', $like)
                    ->orWhere('indication', 'like', $like);
            });
        }

        return response()->json([
            'data' => $query->orderBy('id')->get(),
            'categories' => AnamnesiSummaryService::CATEGORIES,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $validated['code'] = strtoupper(trim($validated['code']));

        $point = BekamPoint::create($validated);

        return response()->json([
            'message' => 'Titik bekam berhasil ditambahkan.',
            'bekam_point' => $point,
        ], 201);
    }

    public function update(Request $request, BekamPoint $bekamPoint): JsonResponse
    {
        $validated = $request->validate($this->rules($bekamPoint->id));
        $validated['code'] = strtoupper(trim($validated['code']));

        $bekamPoint->update($validated);

        return response()->json([
            'message' => 'Titik bekam berhasil diperbarui.',
            'bekam_point' => $bekamPoint->fresh(),
        ]);
    }

    public function destroy(BekamPoint $bekamPoint): JsonResponse
    {
        $bekamPoint->delete();

        return response()->json(['message' => 'Titik bekam berhasil dihapus.']);
    }

    private function rules(?int $ignoreId = null): array
    {
        $categoryKeys = array_keys(AnamnesiSummaryService::CATEGORIES);

        return [
            'code' => [
                'required',
                'string',
                'max:20',
                Rule::unique('bekam_points', 'code')->ignore($ignoreId),
            ],
            'name' => ['required', 'string', 'max:120'],
            'region' => ['required', 'string', 'max:150'],
            'indication' => ['nullable', 'string', 'max:1000'],
            'description' => ['nullable', 'string', 'max:1000'],
            'categories' => ['nullable', 'array'],
            'categories.*' => ['string', Rule::in($categoryKeys)],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
