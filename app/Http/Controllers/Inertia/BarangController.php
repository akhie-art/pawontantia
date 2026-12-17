<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Models\Barang;
use App\Models\Kategori;
use App\Models\Toko;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class BarangController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $search = $request->input('search', '');
        $perPage = (int) $request->input('perPage', 10);
        $sortBy = in_array($request->input('sortBy'), ['id', 'kode_barang', 'nama_barang', 'harga_jual', 'stok_barang', 'created_at'], true)
            ? $request->input('sortBy')
            : 'id';
        $sortDir = $request->input('sortDir') === 'asc' ? 'asc' : 'desc';
        $tokoId = $isKasir ? $user->toko_id : $request->input('toko_id', '');

        $query = Barang::with(['toko', 'kategori']);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('kode_barang', 'like', "%{$search}%")
                    ->orWhere('nama_barang', 'like', "%{$search}%");
            });
        }

        if ($tokoId !== '' && $tokoId !== null) {
            $query->where('toko_id', $tokoId);
        }

        $menus = $query->orderBy($sortBy, $sortDir)
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Menu', [
            'menus' => $menus,
            'listKategori' => Kategori::orderBy('nama_kategori')->get(['id', 'nama_kategori']),
            'listToko' => $isKasir
                ? Toko::where('id', $user->toko_id)->get(['id', 'nama_toko'])
                : Toko::orderBy('nama_toko')->get(['id', 'nama_toko']),
            'isKasir' => $isKasir,
            'filters' => [
                'search' => $search,
                'perPage' => $perPage,
                'sortBy' => $sortBy,
                'sortDir' => $sortDir,
                'toko_id' => $tokoId ? (string) $tokoId : '',
            ],
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $validated = $request->validate([
            'kode_barang' => 'nullable|string|max:50|unique:barangs,kode_barang',
            'nama_barang' => 'required|string|max:255',
            'kategori_id' => 'nullable|exists:kategoris,id',
            'gambar' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'harga_beli' => 'nullable|numeric|min:0',
            'harga_jual' => 'required|numeric|min:0',
            'stok_barang' => 'required|integer|min:0',
            'toko_id' => $isKasir ? 'nullable' : 'required|exists:tokos,id',
        ], [
            'kode_barang.unique' => 'Kode Menu sudah terdaftar.',
            'nama_barang.required' => 'Nama Menu wajib diisi.',
            'gambar.image' => 'File harus berupa gambar.',
            'gambar.mimes' => 'Format gambar harus JPG, PNG, atau WebP.',
            'gambar.max' => 'Ukuran gambar maksimal 2 MB.',
            'harga_jual.required' => 'Harga Jual wajib diisi.',
            'stok_barang.required' => 'Kuota Porsi wajib diisi.',
            'toko_id.required' => 'Cabang / Dapur wajib dipilih.',
        ]);

        if (empty($validated['kode_barang'])) {
            do {
                $generated = (string) random_int(100000, 999999);
            } while (Barang::where('kode_barang', $generated)->exists());
            $validated['kode_barang'] = $generated;
        }

        if ($isKasir) {
            $validated['toko_id'] = $user->toko_id;
        }

        if ($request->hasFile('gambar')) {
            $validated['gambar'] = $request->file('gambar')->store('menu', 'public');
        } else {
            unset($validated['gambar']);
        }

        $validated['harga_beli'] = (string) ($validated['harga_beli'] ?? 0);

        Barang::create($validated);

        return redirect()->back()->with('success', 'Menu warung berhasil disimpan.');
    }

    public function update(Request $request, Barang $barang)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $validated = $request->validate([
            'kode_barang' => 'nullable|string|max:50|unique:barangs,kode_barang,' . $barang->id,
            'nama_barang' => 'required|string|max:255',
            'kategori_id' => 'nullable|exists:kategoris,id',
            'gambar' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'harga_beli' => 'nullable|numeric|min:0',
            'harga_jual' => 'required|numeric|min:0',
            'stok_barang' => 'required|integer|min:0',
            'toko_id' => $isKasir ? 'nullable' : 'required|exists:tokos,id',
        ], [
            'kode_barang.unique' => 'Kode Menu sudah terdaftar.',
            'nama_barang.required' => 'Nama Menu wajib diisi.',
            'gambar.image' => 'File harus berupa gambar.',
            'gambar.mimes' => 'Format gambar harus JPG, PNG, atau WebP.',
            'gambar.max' => 'Ukuran gambar maksimal 2 MB.',
            'harga_jual.required' => 'Harga Jual wajib diisi.',
            'stok_barang.required' => 'Kuota Porsi wajib diisi.',
            'toko_id.required' => 'Cabang / Dapur wajib dipilih.',
        ]);

        if (empty($validated['kode_barang'])) {
            unset($validated['kode_barang']);
        }

        if ($isKasir) {
            $validated['toko_id'] = $user->toko_id;
        }

        if ($request->hasFile('gambar')) {
            if ($barang->gambar && Storage::disk('public')->exists($barang->gambar)) {
                Storage::disk('public')->delete($barang->gambar);
            }
            $validated['gambar'] = $request->file('gambar')->store('menu', 'public');
        } else {
            unset($validated['gambar']);
        }

        if (!array_key_exists('harga_beli', $validated) || $validated['harga_beli'] === null) {
            unset($validated['harga_beli']);
        }

        $barang->update($validated);

        return redirect()->back()->with('success', 'Menu warung berhasil diperbarui.');
    }

    public function destroy(Barang $barang)
    {
        if ($barang->gambar && Storage::disk('public')->exists($barang->gambar)) {
            Storage::disk('public')->delete($barang->gambar);
        }
        $barang->delete();

        return redirect()->back()->with('success', 'Menu warung berhasil dihapus.');
    }

    public function bulkDestroy(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:barangs,id',
        ]);

        $items = Barang::whereIn('id', $validated['ids'])->get();
        foreach ($items as $item) {
            if ($item->gambar && Storage::disk('public')->exists($item->gambar)) {
                Storage::disk('public')->delete($item->gambar);
            }
            $item->delete();
        }

        return redirect()->back()->with('success', count($validated['ids']) . ' menu warung berhasil dihapus.');
    }
}
