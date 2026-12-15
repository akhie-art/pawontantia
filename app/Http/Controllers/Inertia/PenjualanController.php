<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Models\Barang;
use App\Models\Penjualan;
use App\Models\Toko;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PenjualanController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $search = $request->input('search', '');
        $perPage = (int) $request->input('perPage', 10);
        $tokoId = $isKasir ? $user->toko_id : $request->input('toko_id', '');
        $tanggalAwal = $request->input('tanggal_awal', '');
        $tanggalAkhir = $request->input('tanggal_akhir', '');

        $query = Penjualan::with(['barang', 'toko']);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('kode_transaksi', 'like', "%{$search}%")
                    ->orWhere('nama_pelanggan', 'like', "%{$search}%")
                    ->orWhereHas('barang', fn ($bq) => $bq->where('nama_barang', 'like', "%{$search}%"));
            });
        }

        if ($tokoId !== '' && $tokoId !== null) {
            $query->where('toko_id', $tokoId);
        }

        if ($tanggalAwal && $tanggalAkhir) {
            $query->whereBetween('created_at', [
                Carbon::parse($tanggalAwal)->startOfDay(),
                Carbon::parse($tanggalAkhir)->endOfDay(),
            ]);
        } elseif ($tanggalAwal) {
            $query->where('created_at', '>=', Carbon::parse($tanggalAwal)->startOfDay());
        }

        $penjualans = $query->orderBy('id', 'desc')
            ->paginate($perPage)
            ->withQueryString();

        $kodeList = $penjualans->getCollection()
            ->pluck('kode_transaksi')
            ->filter()
            ->unique()
            ->values();

        $notaGroups = $kodeList->isNotEmpty()
            ? Penjualan::with(['barang', 'toko'])
                ->whereIn('kode_transaksi', $kodeList)
                ->orderBy('id', 'asc')
                ->get()
                ->groupBy('kode_transaksi')
            : collect();

        $barangQuery = Barang::with('toko')->where('stok_barang', '>', 0);
        if ($isKasir) {
            $barangQuery->where('toko_id', $user->toko_id);
        }

        return Inertia::render('Penjualan', [
            'penjualans' => $penjualans,
            'notaGroups' => $notaGroups,
            'listToko' => $isKasir
                ? Toko::where('id', $user->toko_id)->get(['id', 'nama_toko', 'alamat_toko', 'nomor_toko'])
                : Toko::orderBy('nama_toko')->get(['id', 'nama_toko', 'alamat_toko', 'nomor_toko']),
            'listBarang' => $barangQuery->orderBy('nama_barang')->get(['id', 'toko_id', 'kode_barang', 'nama_barang', 'harga_jual', 'stok_barang']),
            'isKasir' => $isKasir,
            'filters' => [
                'search' => $search,
                'perPage' => $perPage,
                'toko_id' => $tokoId ? (string) $tokoId : '',
                'tanggal_awal' => $tanggalAwal,
                'tanggal_akhir' => $tanggalAkhir,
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
            'uang_customer' => 'required|numeric|min:0',
            'diskon' => 'nullable|numeric|min:0',
            'metode_pembayaran' => 'nullable|string|in:Tunai,QRIS',
            'items' => 'required|array|min:1',
            'items.*.barang_id' => 'required|exists:barangs,id',
            'items.*.jumlah_barang' => 'required|integer|min:1',
        ], [
            'toko_id.required' => 'Toko wajib dipilih.',
            'nama_pelanggan.required' => 'Nama pelanggan wajib diisi.',
            'uang_customer.required' => 'Uang bayar wajib diisi.',
            'items.required' => 'Minimal 1 barang harus dipilih.',
        ]);

        $tokoId = $isKasir ? $user->toko_id : $validated['toko_id'];
        $diskon = (int) ($validated['diskon'] ?? 0);
        $uangCustomer = (int) $validated['uang_customer'];

        try {
            DB::transaction(function () use ($validated, $tokoId, $diskon, $uangCustomer) {
                $subtotalAll = 0;
                $resolvedItems = [];

                foreach ($validated['items'] as $row) {
                    $barang = Barang::lockForUpdate()->findOrFail($row['barang_id']);
                    $qty = (int) $row['jumlah_barang'];

                    if ((int) $barang->stok_barang < $qty) {
                        throw new \RuntimeException("Stok {$barang->nama_barang} tidak mencukupi (tersedia: {$barang->stok_barang}).");
                    }

                    $harga = (int) $barang->harga_jual;
                    $lineTotal = $harga * $qty;
                    $subtotalAll += $lineTotal;

                    $resolvedItems[] = [
                        'barang' => $barang,
                        'qty' => $qty,
                        'harga' => $harga,
                        'lineTotal' => $lineTotal,
                    ];
                }

                $grandTotal = max(0, $subtotalAll - $diskon);
                if ($uangCustomer < $grandTotal) {
                    throw new \RuntimeException('Uang pembayaran kurang dari total belanja.');
                }

                $kembalian = $uangCustomer - $grandTotal;
                $kodeTransaksi = 'TRX-' . now()->format('Ymd') . '-' . strtoupper(Str::random(5));

                foreach ($resolvedItems as $idx => $item) {
                    Penjualan::create([
                        'toko_id' => $tokoId,
                        'barang_id' => $item['barang']->id,
                        'kode_transaksi' => $kodeTransaksi,
                        'nama_pelanggan' => $validated['nama_pelanggan'],
                        'harga_barang' => (string) $item['harga'],
                        'jumlah_barang' => (string) $item['qty'],
                        'uang_customer' => (string) $uangCustomer,
                        'kembalian_diberikan' => (string) $kembalian,
                        'diskon' => $idx === 0 ? (string) $diskon : '0',
                        'metode_pembayaran' => $validated['metode_pembayaran'] ?? 'Tunai',
                        'total_harga' => (string) ($idx === 0 ? max(0, $item['lineTotal'] - $diskon) : $item['lineTotal']),
                    ]);

                    $item['barang']->stok_barang = (int) $item['barang']->stok_barang - $item['qty'];
                    $item['barang']->save();
                }
            });
        } catch (\RuntimeException $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }

        return redirect()->back()->with('success', 'Transaksi penjualan berhasil disimpan.');
    }

    public function destroy(Penjualan $penjualan)
    {
        DB::transaction(function () use ($penjualan) {
            $items = Penjualan::where('kode_transaksi', $penjualan->kode_transaksi)->get();
            foreach ($items as $item) {
                $barang = Barang::lockForUpdate()->find($item->barang_id);
                if ($barang) {
                    $barang->stok_barang = (int) $barang->stok_barang + (int) $item->jumlah_barang;
                    $barang->save();
                }
                $item->delete();
            }
        });

        return redirect()->back()->with('success', 'Transaksi penjualan berhasil dihapus dan stok dikembalikan.');
    }

    public function bulkDestroy(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:penjualans,id',
        ]);

        DB::transaction(function () use ($validated) {
            $items = Penjualan::whereIn('id', $validated['ids'])->get();
            foreach ($items as $item) {
                $barang = Barang::lockForUpdate()->find($item->barang_id);
                if ($barang) {
                    $barang->stok_barang = (int) $barang->stok_barang + (int) $item->jumlah_barang;
                    $barang->save();
                }
                $item->delete();
            }
        });

        return redirect()->back()->with('success', 'Data penjualan terpilih berhasil dihapus.');
    }
}
