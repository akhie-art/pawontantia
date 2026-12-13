<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Models\Barang;
use App\Models\Penjualan;
use App\Models\Toko;
use App\Models\UangKeluar;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir';
        $tokoId = ($isKasir && $user->toko_id) ? $user->toko_id : $request->input('toko_id', '');
        $period = $request->input('period', 'minggu ini');

        [$startDate, $endDate] = $this->resolveDateRange(
            $period,
            $request->input('start_date'),
            $request->input('end_date')
        );

        if ($isKasir) {
            return Inertia::render('Dashboard', [
                'userRole' => $user->role ?? 'kasir',
                'isKasir' => true,
                'stats' => [
                    'totalPenjualan' => 0,
                    'totalTransaksi' => 0,
                    'totalPorsiTerjual' => 0,
                    'totalUangKeluar' => 0,
                    'totalMenu' => 0,
                    'totalPorsiTersedia' => 0,
                ],
                'salesData' => ['labels' => [], 'values' => []],
                'recentOrders' => null,
                'bestSeller' => null,
                'stokMenipis' => [],
                'listToko' => [],
                'filters' => [
                    'period' => $period,
                    'toko_id' => $tokoId ? (string) $tokoId : '',
                    'start_date' => $startDate->format('Y-m-d'),
                    'end_date' => $endDate->format('Y-m-d'),
                ],
            ]);
        }

        $penjualanQuery = Penjualan::whereBetween('created_at', [$startDate, $endDate]);
        $uangKeluarQuery = UangKeluar::whereBetween('created_at', [$startDate, $endDate]);
        $barangQuery = Barang::with('toko');
        $recentBaseQuery = Penjualan::query();

        if ($tokoId !== '' && $tokoId !== null) {
            $penjualanQuery->where('toko_id', $tokoId);
            $uangKeluarQuery->where('toko_id', $tokoId);
            $barangQuery->where('toko_id', $tokoId);
            $recentBaseQuery->where('toko_id', $tokoId);
        }

        $penjualanStats = (clone $penjualanQuery)
            ->selectRaw('COALESCE(SUM(total_harga), 0) as total_penjualan, COUNT(DISTINCT kode_transaksi) as total_transaksi, COALESCE(SUM(jumlah_barang), 0) as total_porsi')
            ->first();

        $totalPenjualan = (int) ($penjualanStats->total_penjualan ?? 0);
        $totalTransaksi = (int) ($penjualanStats->total_transaksi ?? 0);
        $totalPorsiTerjual = (int) ($penjualanStats->total_porsi ?? 0);
        $totalUangKeluar = (int) $uangKeluarQuery->sum('jumlah_keluar');

        $barangStats = (clone $barangQuery)
            ->selectRaw('COUNT(*) as total_menu, COALESCE(SUM(stok_barang), 0) as total_porsi_tersedia')
            ->first();

        $totalMenu = (int) ($barangStats->total_menu ?? 0);
        $totalPorsiTersedia = (int) ($barangStats->total_porsi_tersedia ?? 0);

        $stokMenipis = (clone $barangQuery)
            ->where('stok_barang', '<=', 5)
            ->orderBy('stok_barang', 'asc')
            ->limit(6)
            ->get();

        $recentOrders = (clone $recentBaseQuery)
            ->selectRaw('kode_transaksi, MAX(id) as latest_id')
            ->groupBy('kode_transaksi')
            ->orderByDesc('latest_id')
            ->paginate(5)
            ->withQueryString();

        $kodeList = $recentOrders->getCollection()->pluck('kode_transaksi')->all();

        $groupedRows = $kodeList
            ? (clone $recentBaseQuery)
                ->with(['toko'])
                ->whereIn('kode_transaksi', $kodeList)
                ->orderByDesc('id')
                ->get()
                ->groupBy('kode_transaksi')
            : collect();

        $recentOrdersData = collect($kodeList)->map(function ($kode) use ($groupedRows) {
            $items = $groupedRows->get($kode, collect());
            $first = $items->first();
            return [
                'kode_transaksi' => $kode,
                'nama_pelanggan' => $first?->nama_pelanggan ?? '-',
                'nama_toko' => $first?->toko?->nama_toko ?? '-',
                'total_porsi' => $items->sum(fn ($i) => (int) $i->jumlah_barang),
                'total_harga' => $items->sum(fn ($i) => (int) $i->total_harga),
                'created_at' => $first?->created_at,
            ];
        })->values();

        $recentOrders->setCollection($recentOrdersData);

        $salesByDay = (clone $penjualanQuery)
            ->selectRaw('DATE(created_at) as tanggal, SUM(total_harga) as total')
            ->groupBy('tanggal')
            ->orderBy('tanggal', 'asc')
            ->get()
            ->keyBy('tanggal');

        $labels = [];
        $values = [];
        $cursor = $startDate->copy()->startOfDay();
        $endDay = $endDate->copy()->startOfDay();
        while ($cursor->lte($endDay)) {
            $key = $cursor->format('Y-m-d');
            $labels[] = $cursor->format('d M');
            $values[] = (int) ($salesByDay[$key]->total ?? 0);
            $cursor->addDay();
        }

        $bestSeller = (clone $barangQuery)->orderBy('stok_barang', 'desc')->first();

        return Inertia::render('Dashboard', [
            'userRole' => $user->role ?? 'kasir',
            'isKasir' => $isKasir,
            'stats' => [
                'totalPenjualan' => $totalPenjualan,
                'totalTransaksi' => $totalTransaksi,
                'totalPorsiTerjual' => $totalPorsiTerjual,
                'totalUangKeluar' => $totalUangKeluar,
                'totalMenu' => $totalMenu,
                'totalPorsiTersedia' => $totalPorsiTersedia,
            ],
            'salesData' => [
                'labels' => $labels,
                'values' => $values,
            ],
            'recentOrders' => $recentOrders,
            'bestSeller' => $bestSeller,
            'stokMenipis' => $stokMenipis,
            'listToko' => $isKasir
                ? Toko::where('id', $user->toko_id)->get(['id', 'nama_toko'])
                : Toko::orderBy('nama_toko')->get(['id', 'nama_toko']),
            'filters' => [
                'period' => $period,
                'toko_id' => $tokoId ? (string) $tokoId : '',
                'start_date' => $startDate->format('Y-m-d'),
                'end_date' => $endDate->format('Y-m-d'),
            ],
        ]);
    }

    private function resolveDateRange(string $period, ?string $customStart, ?string $customEnd): array
    {
        return match ($period) {
            'hari ini' => [Carbon::today()->startOfDay(), Carbon::today()->endOfDay()],
            'bulan ini' => [Carbon::now()->startOfMonth(), Carbon::now()->endOfDay()],
            'kustom' => [
                $customStart ? Carbon::parse($customStart)->startOfDay() : Carbon::now()->subDays(6)->startOfDay(),
                $customEnd ? Carbon::parse($customEnd)->endOfDay() : Carbon::now()->endOfDay(),
            ],
            default => [Carbon::now()->subDays(6)->startOfDay(), Carbon::now()->endOfDay()],
        };
    }
}
