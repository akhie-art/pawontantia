<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Models\Toko;
use App\Models\UangKeluar;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class UangKeluarController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $search = $request->input('search', '');
        $perPage = (int) $request->input('perPage', 10);
        $tokoId = $isKasir ? $user->toko_id : $request->input('toko_id', '');

        $query = UangKeluar::with('toko');

        if ($search !== '') {
            $query->where('keterangan', 'like', "%{$search}%");
        }

        if ($tokoId !== '' && $tokoId !== null) {
            $query->where('toko_id', $tokoId);
        }

        $uangKeluars = $query->orderBy('id', 'desc')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('UangKeluar', [
            'uangKeluars' => $uangKeluars,
            'listToko' => $isKasir
                ? Toko::where('id', $user->toko_id)->get(['id', 'nama_toko'])
                : Toko::orderBy('nama_toko')->get(['id', 'nama_toko']),
            'isKasir' => $isKasir,
            'filters' => [
                'search' => $search,
                'perPage' => $perPage,
                'toko_id' => $tokoId ? (string) $tokoId : '',
            ],
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $validated = $request->validate([
            'toko_id' => $isKasir ? 'nullable' : 'required|exists:tokos,id',
            'jumlah_keluar' => 'required|integer|min:1',
            'keterangan' => 'required|string|max:255',
        ], [
            'toko_id.required' => 'Toko wajib dipilih.',
            'jumlah_keluar.required' => 'Jumlah uang keluar wajib diisi.',
            'keterangan.required' => 'Keterangan wajib diisi.',
        ]);

        if ($isKasir) {
            $validated['toko_id'] = $user->toko_id;
        }

        UangKeluar::create($validated);

        return redirect()->back()->with('success', 'Data uang keluar berhasil disimpan.');
    }

    public function update(Request $request, UangKeluar $uangKeluar)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $validated = $request->validate([
            'toko_id' => $isKasir ? 'nullable' : 'required|exists:tokos,id',
            'jumlah_keluar' => 'required|integer|min:1',
            'keterangan' => 'required|string|max:255',
        ]);

        if ($isKasir) {
            $validated['toko_id'] = $user->toko_id;
        }

        $uangKeluar->update($validated);

        return redirect()->back()->with('success', 'Data uang keluar berhasil diperbarui.');
    }

    public function destroy(UangKeluar $uangKeluar)
    {
        $uangKeluar->delete();

        return redirect()->back()->with('success', 'Data uang keluar berhasil dihapus.');
    }

    public function bulkDestroy(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:uang_keluars,id',
        ]);

        UangKeluar::whereIn('id', $validated['ids'])->delete();

        return redirect()->back()->with('success', count($validated['ids']) . ' data uang keluar berhasil dihapus.');
    }
}
