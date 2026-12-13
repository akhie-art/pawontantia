<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Models\Toko;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TokoController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->input('search', '');
        $perPage = (int) $request->input('perPage', 10);
        $sortBy = in_array($request->input('sortBy'), ['id', 'nama_toko', 'alamat_toko', 'nomor_toko', 'created_at'], true)
            ? $request->input('sortBy')
            : 'id';
        $sortDir = $request->input('sortDir') === 'asc' ? 'asc' : 'desc';

        $query = Toko::query();

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('nama_toko', 'like', "%{$search}%")
                    ->orWhere('alamat_toko', 'like', "%{$search}%")
                    ->orWhere('nomor_toko', 'like', "%{$search}%");
            });
        }

        $tokos = $query->orderBy($sortBy, $sortDir)
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Toko', [
            'tokos' => $tokos,
            'filters' => [
                'search' => $search,
                'perPage' => $perPage,
                'sortBy' => $sortBy,
                'sortDir' => $sortDir,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'nama_toko' => 'required|string|max:255|unique:tokos,nama_toko',
            'alamat_toko' => 'required|string|max:500',
            'nomor_toko' => 'required|numeric|digits_between:8,15',
        ], [
            'nama_toko.required' => 'Nama Toko wajib diisi.',
            'nama_toko.unique' => 'Nama Toko ini sudah terdaftar.',
            'alamat_toko.required' => 'Alamat Toko wajib diisi.',
            'nomor_toko.required' => 'Nomor Telepon Toko wajib diisi.',
            'nomor_toko.numeric' => 'Nomor Telepon Toko harus berupa angka.',
            'nomor_toko.digits_between' => 'Nomor Telepon Toko minimal 8 dan maksimal 15 digit.',
        ]);

        Toko::create($validated);

        return redirect()->back()->with('success', 'Data toko berhasil ditambahkan.');
    }

    public function update(Request $request, Toko $toko)
    {
        $validated = $request->validate([
            'nama_toko' => 'required|string|max:255|unique:tokos,nama_toko,' . $toko->id,
            'alamat_toko' => 'required|string|max:500',
            'nomor_toko' => 'required|numeric|digits_between:8,15',
        ], [
            'nama_toko.required' => 'Nama Toko wajib diisi.',
            'nama_toko.unique' => 'Nama Toko ini sudah terdaftar.',
            'alamat_toko.required' => 'Alamat Toko wajib diisi.',
            'nomor_toko.required' => 'Nomor Telepon Toko wajib diisi.',
            'nomor_toko.numeric' => 'Nomor Telepon Toko harus berupa angka.',
            'nomor_toko.digits_between' => 'Nomor Telepon Toko minimal 8 dan maksimal 15 digit.',
        ]);

        $toko->update($validated);

        return redirect()->back()->with('success', 'Data toko berhasil diperbarui.');
    }

    public function destroy(Toko $toko)
    {
        $toko->delete();

        return redirect()->back()->with('success', 'Data toko berhasil dihapus.');
    }

    public function bulkDestroy(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:tokos,id',
        ]);

        Toko::whereIn('id', $validated['ids'])->delete();

        return redirect()->back()->with('success', count($validated['ids']) . ' data toko berhasil dihapus.');
    }
}
