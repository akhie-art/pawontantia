<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Inertia\Concerns\ReportHelpers;
use App\Models\Penjualan;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class LaporanPenjualanController extends Controller
{
    use ReportHelpers;

    private function buildQuery(array $ctx)
    {
        $query = Penjualan::with(['barang', 'toko'])
            ->whereBetween('created_at', [$ctx['startAt'], $ctx['endAt']]);

        if ($ctx['tokoId'] !== '') {
            $query->where('toko_id', $ctx['tokoId']);
        }

        if ($ctx['search'] !== '') {
            $s = $ctx['search'];
            $query->where(function ($q) use ($s) {
                $q->where('kode_transaksi', 'like', "%{$s}%")
                    ->orWhere('nama_pelanggan', 'like', "%{$s}%")
                    ->orWhereHas('barang', fn ($bq) => $bq->where('nama_barang', 'like', "%{$s}%"));
            });
        }

        return $query->orderBy('id', 'desc');
    }

    public function index(Request $request)
    {
        $ctx = $this->resolveReportFilters($request);

        $summaryQuery = Penjualan::query()
            ->leftJoin('barangs', 'penjualans.barang_id', '=', 'barangs.id')
            ->whereBetween('penjualans.created_at', [$ctx['startAt'], $ctx['endAt']]);

        if ($ctx['tokoId'] !== '') {
            $summaryQuery->where('penjualans.toko_id', $ctx['tokoId']);
        }

        if ($ctx['search'] !== '') {
            $s = $ctx['search'];
            $summaryQuery->where(function ($q) use ($s) {
                $q->where('penjualans.kode_transaksi', 'like', "%{$s}%")
                    ->orWhere('penjualans.nama_pelanggan', 'like', "%{$s}%")
                    ->orWhere('barangs.nama_barang', 'like', "%{$s}%");
            });
        }

        $agg = $summaryQuery->selectRaw(
            'COUNT(*) as total_transaksi, COALESCE(SUM(penjualans.total_harga), 0) as total_pendapatan, COALESCE(SUM(penjualans.jumlah_barang), 0) as total_barang_terjual, COALESCE(SUM(COALESCE(barangs.harga_beli, 0) * penjualans.jumlah_barang), 0) as total_modal'
        )->first();

        $totalPendapatan = (int) ($agg->total_pendapatan ?? 0);
        $totalBarangTerjual = (int) ($agg->total_barang_terjual ?? 0);
        $totalModal = (int) ($agg->total_modal ?? 0);
        $totalKeuntungan = $totalPendapatan - $totalModal;

        $rows = $this->buildQuery($ctx)->paginate($ctx['perPage'])->withQueryString();

        return Inertia::render('Laporan/LaporanPenjualan', [
            'rows' => $rows,
            'summary' => [
                'totalTransaksi' => (int) ($agg->total_transaksi ?? 0),
                'totalBarangTerjual' => $totalBarangTerjual,
                'totalPendapatan' => $totalPendapatan,
                'totalModal' => $totalModal,
                'totalKeuntungan' => $totalKeuntungan,
            ],
            'listToko' => $ctx['listToko'],
            'isKasir' => $ctx['isKasir'],
            'filters' => [
                'search' => $ctx['search'],
                'toko_id' => $ctx['tokoId'],
                'date_from' => $ctx['dateFrom'],
                'date_to' => $ctx['dateTo'],
                'perPage' => $ctx['perPage'],
            ],
        ]);
    }

    public function exportPdf(Request $request)
    {
        $ctx = $this->resolveReportFilters($request);
        $rawList = $this->buildQuery($ctx)->get();

        $totalPendapatan = $rawList->sum(fn ($x) => (int) $x->total_harga);
        $totalBarangTerjual = $rawList->sum(fn ($x) => (int) $x->jumlah_barang);
        $totalModalTerjual = $rawList->sum(fn ($x) => (int) ($x->barang?->harga_beli ?? 0) * (int) $x->jumlah_barang);

        $penjualanList = $rawList
            ->groupBy(fn ($x) => ($x->barang_id ?? '0') . '-' . ($x->toko_id ?? '0'))
            ->map(function ($group) {
                $first = $group->first();
                $qty = $group->sum(fn ($x) => (int) $x->jumlah_barang);
                $hargaBeli = (int) ($first->barang?->harga_beli ?? 0);

                return (object) [
                    'nama_barang' => $first->barang?->nama_barang ?? 'Menu Dihapus',
                    'nama_toko' => $first->toko?->nama_toko ?? '-',
                    'harga_jual' => (int) ($first->harga_barang ?? $first->barang?->harga_jual ?? 0),
                    'total_qty_terjual' => $qty,
                    'tanggal_waktu' => $first->created_at?->format('d-m-Y H.i') ?? '-',
                    'total_modal_terjual' => $hargaBeli * $qty,
                    'total_harga_jual' => $group->sum(fn ($x) => (int) $x->total_harga),
                ];
            })
            ->values();

        $sortedByTime = $rawList->sortBy('created_at')->values();
        $firstTx = $sortedByTime->first();
        $lastTx = $sortedByTime->last();

        if ($firstTx?->created_at && $lastTx?->created_at) {
            $firstAt = $firstTx->created_at;
            $lastAt = $lastTx->created_at;
            if ($firstAt->isSameDay($lastAt)) {
                $rentangWaktuTransaksi = $firstAt->format('d-m-Y') . ' • ' . $firstAt->format('H.i') . ' s/d ' . $lastAt->format('H.i') . ' WIB';
            } else {
                $rentangWaktuTransaksi = $firstAt->format('d-m-Y') . ' s/d ' . $lastAt->format('d-m-Y') . ' • ' . $firstAt->format('H.i') . ' s/d ' . $lastAt->format('H.i') . ' WIB';
            }
        } else {
            $fromLabel = $ctx['dateFrom'] ? Carbon::parse($ctx['dateFrom'])->format('d-m-Y') : '-';
            $toLabel = $ctx['dateTo'] ? Carbon::parse($ctx['dateTo'])->format('d-m-Y') : '-';
            $rentangWaktuTransaksi = "{$fromLabel} s/d {$toLabel}";
        }

        $pdf = Pdf::loadView('pdf.laporan-penjualan-pdf', [
            'penjualanList' => $penjualanList,
            'dateFrom' => $ctx['dateFrom'],
            'dateTo' => $ctx['dateTo'],
            'rentangWaktuTransaksi' => $rentangWaktuTransaksi,
            'tokoId' => $ctx['tokoId'],
            'selectedTokoDetail' => $ctx['selectedTokoDetail'],
            'totalPendapatan' => $totalPendapatan,
            'totalBarangTerjual' => $totalBarangTerjual,
            'totalModalTerjual' => $totalModalTerjual,
            'totalKeuntungan' => $totalPendapatan - $totalModalTerjual,
            'printTime' => now()->format('d/m/Y H:i'),
        ]);

        return $pdf->download('laporan-penjualan-' . now()->format('d-m-Y_H.i') . '.pdf');
    }
}
