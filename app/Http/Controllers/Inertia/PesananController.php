<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Models\Barang;
use App\Models\Pesanan;
use App\Models\Toko;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PesananController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $search = $request->input('search', '');
        $status = $request->input('status', '');
        $perPage = (int) $request->input('perPage', 10);
        $tokoId = $isKasir ? $user->toko_id : $request->input('toko_id', '');

        $query = Pesanan::with('toko');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('kode_pesanan', 'like', "%{$search}%")
                    ->orWhere('nama_pelanggan', 'like', "%{$search}%")
                    ->orWhere('no_telepon', 'like', "%{$search}%");
            });
        }

        if ($status !== '') {
            $query->where('status', $status);
        }

        if ($tokoId !== '' && $tokoId !== null) {
            $query->where('toko_id', $tokoId);
        }

        $pesanans = $query->orderBy('tanggal_acara', 'asc')
            ->orderBy('id', 'desc')
            ->paginate($perPage)
            ->withQueryString();

        $countsQuery = Pesanan::query();
        if ($isKasir) {
            $countsQuery->where('toko_id', $user->toko_id);
        }
        $statusCounts = $countsQuery
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return Inertia::render('Pesanan', [
            'pesanans' => $pesanans,
            'statusCounts' => $statusCounts,
            'listToko' => $isKasir
                ? Toko::where('id', $user->toko_id)->get(['id', 'nama_toko'])
                : Toko::orderBy('nama_toko')->get(['id', 'nama_toko']),
            'isKasir' => $isKasir,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'toko_id' => $tokoId ? (string) $tokoId : '',
                'perPage' => $perPage,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $validated = $request->validate([
            'toko_id' => $isKasir ? 'nullable' : 'required|exists:tokos,id',
            'nama_pelanggan' => 'required|string|max:255',
            'no_telepon' => 'nullable|string|max:30',
            'tanggal_acara' => 'required|date',
            'alamat_pengiriman' => 'nullable|string|max:500',
            'catatan' => 'nullable|string|max:1000',
            'total_harga' => 'required|numeric|min:0',
            'status' => 'required|in:menunggu,diproses,siap_saji,selesai,dibatalkan',
        ], [
            'toko_id.required' => 'Cabang / Dapur wajib dipilih.',
            'nama_pelanggan.required' => 'Nama pelanggan wajib diisi.',
            'tanggal_acara.required' => 'Tanggal acara wajib diisi.',
            'total_harga.required' => 'Total harga wajib diisi.',
        ]);

        if ($isKasir) {
            $validated['toko_id'] = $user->toko_id;
        }

        $validated['kode_pesanan'] = 'ORD-' . now()->format('Ymd') . '-' . strtoupper(Str::random(4));

        Pesanan::create($validated);

        return redirect()->back()->with('success', 'Pesanan warung berhasil ditambahkan.');
    }

    public function update(Request $request, Pesanan $pesanan)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $validated = $request->validate([
            'toko_id' => $isKasir ? 'nullable' : 'required|exists:tokos,id',
            'nama_pelanggan' => 'required|string|max:255',
            'no_telepon' => 'nullable|string|max:30',
            'tanggal_acara' => 'required|date',
            'alamat_pengiriman' => 'nullable|string|max:500',
            'catatan' => 'nullable|string|max:1000',
            'total_harga' => 'required|numeric|min:0',
            'status' => 'required|in:menunggu,diproses,siap_saji,selesai,dibatalkan',
        ]);

        if ($isKasir) {
            $validated['toko_id'] = $user->toko_id;
        }

        $pesanan->update($validated);

        return redirect()->back()->with('success', 'Data pesanan berhasil diperbarui.');
    }

    public function updateStatus(Request $request, Pesanan $pesanan)
    {
        $validated = $request->validate([
            'status' => 'required|in:menunggu,diproses,siap_saji,selesai,dibatalkan',
        ]);

        $pesanan->update(['status' => $validated['status']]);

        return redirect()->back()->with('success', 'Status pesanan berhasil diperbarui.');
    }

    public function destroy(Pesanan $pesanan)
    {
        $pesanan->delete();

        return redirect()->back()->with('success', 'Pesanan berhasil dihapus.');
    }

    public function bulkDestroy(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:pesanans,id',
        ]);

        Pesanan::whereIn('id', $validated['ids'])->delete();

        return redirect()->back()->with('success', count($validated['ids']) . ' pesanan berhasil dihapus.');
    }

    public function storePublic(Request $request)
    {
        $validated = $request->validate([
            'toko_id' => 'nullable|exists:tokos,id',
            'nama_pelanggan' => 'required|string|max:255',
            'no_telepon' => 'required|string|max:30',
            'tanggal_acara' => 'required|date',
            'alamat_pengiriman' => 'nullable|string|max:500',
            'catatan' => 'nullable|string|max:1000',
            'items' => 'required|array|min:1',
            'items.*.id' => 'required|integer|exists:barangs,id',
            'items.*.qty' => 'required|integer|min:1',
        ], [
            'nama_pelanggan.required' => 'Nama lengkap wajib diisi.',
            'no_telepon.required' => 'Nomor WhatsApp / telepon wajib diisi.',
            'tanggal_acara.required' => 'Tanggal acara wajib diisi.',
            'items.required' => 'Pilih minimal 1 menu untuk dipesan.',
        ]);

        $barangs = Barang::whereIn('id', collect($validated['items'])->pluck('id'))->get()->keyBy('id');

        $totalHarga = 0;
        $menuItems = [];
        $fallbackTokoId = null;

        foreach ($validated['items'] as $row) {
            $barang = $barangs->get($row['id']);
            if (!$barang) {
                continue;
            }
            if (!$fallbackTokoId) {
                $fallbackTokoId = $barang->toko_id;
            }
            $qty = (int) $row['qty'];
            $harga = (int) $barang->harga_jual;
            $subtotal = $harga * $qty;
            $totalHarga += $subtotal;
            $menuItems[] = [
                'id' => $barang->id,
                'nama' => $barang->nama_barang,
                'qty' => $qty,
                'harga' => $harga,
                'subtotal' => $subtotal,
            ];
        }

        $tokoId = $validated['toko_id'] ?? $fallbackTokoId ?? Toko::value('id');
        if (!$tokoId) {
            return response()->json([
                'message' => 'Cabang dapur belum tersedia untuk menerima pesanan.',
            ], 422);
        }

        $catatan = isset($validated['catatan']) && trim($validated['catatan']) !== ''
            ? trim($validated['catatan'])
            : null;

        $pesanan = Pesanan::create([
            'kode_pesanan' => 'ORD-' . now()->format('Ymd') . '-' . strtoupper(Str::random(4)),
            'toko_id' => $tokoId,
            'nama_pelanggan' => $validated['nama_pelanggan'],
            'no_telepon' => $validated['no_telepon'],
            'tanggal_acara' => $validated['tanggal_acara'],
            'alamat_pengiriman' => $validated['alamat_pengiriman'] ?? null,
            'menu_items' => $menuItems,
            'catatan' => $catatan,
            'total_harga' => $totalHarga,
            'status' => 'menunggu',
        ]);

        return response()->json([
            'message' => 'Pesanan Anda berhasil dikirim dan masuk ke portal Pawon Tantia.',
            'pesanan' => [
                'kode_pesanan' => $pesanan->kode_pesanan,
                'nama_pelanggan' => $pesanan->nama_pelanggan,
                'total_harga' => $pesanan->total_harga,
                'tanggal_acara' => $pesanan->tanggal_acara,
            ],
        ], 201);
    }
}
