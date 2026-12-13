<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Inertia\Concerns\ReportHelpers;
use App\Models\Penjualan;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Inertia\Inertia;

class LaporanFakturPenjualanController extends Controller
{
    use ReportHelpers;

    private function buildFakturs(array $ctx)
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
                    ->orWhere('nama_pelanggan', 'like', "%{$s}%");
            });
        }

        return $query->orderBy('id', 'desc')->get()
            ->groupBy('kode_transaksi')
            ->map(function ($items, $kode) {
                $first = $items->first();
                $totalPendapatan = $items->sum(fn ($x) => (int) $x->total_harga);
                $totalModal = $items->sum(fn ($x) => (int) ($x->barang?->harga_beli ?? 0) * (int) $x->jumlah_barang);
                return [
                    'kode_transaksi' => $kode,
                    'nama_pelanggan' => $first->nama_pelanggan,
                    'nama_toko' => $first->toko?->nama_toko ?? '-',
                    'created_at' => $first->created_at,
                    'jumlah_item' => $items->sum(fn ($x) => (int) $x->jumlah_barang),
                    'total_harga' => $totalPendapatan,
                    'total_modal' => $totalModal,
                    'keuntungan' => $totalPendapatan - $totalModal,
                    'items' => $items->values(),
                ];
            })
            ->values();
    }

    public function index(Request $request)
    {
        $ctx = $this->resolveReportFilters($request);
        $fakturs = $this->buildFakturs($ctx);

        return Inertia::render('Laporan/LaporanFakturPenjualan', [
            'fakturs' => $fakturs,
            'summary' => [
                'totalFaktur' => $fakturs->count(),
                'totalJumlahItem' => $fakturs->sum('jumlah_item'),
                'totalPendapatan' => $fakturs->sum('total_harga'),
                'totalKeuntungan' => $fakturs->sum('keuntungan'),
            ],
            'listToko' => $ctx['listToko'],
            'isKasir' => $ctx['isKasir'],
            'filters' => [
                'search' => $ctx['search'],
                'toko_id' => $ctx['tokoId'],
                'date_from' => $ctx['dateFrom'],
                'date_to' => $ctx['dateTo'],
            ],
        ]);
    }

    public function exportPdf(Request $request)
    {
        $ctx = $this->resolveReportFilters($request);
        $fakturInvoices = $this->buildFakturs($ctx);

        $pdf = Pdf::loadView('pdf.laporan-faktur-penjualan-pdf', [
            'fakturInvoices' => $fakturInvoices,
            'dateFrom' => $ctx['dateFrom'],
            'dateTo' => $ctx['dateTo'],
            'tokoId' => $ctx['tokoId'],
            'selectedTokoDetail' => $ctx['selectedTokoDetail'],
            'totalFaktur' => $fakturInvoices->count(),
            'totalJumlahItem' => $fakturInvoices->sum('jumlah_item'),
            'totalPendapatan' => $fakturInvoices->sum('total_harga'),
            'totalKeuntungan' => $fakturInvoices->sum('keuntungan'),
            'printTime' => now()->format('d/m/Y H:i'),
        ]);

        return $pdf->stream('laporan-faktur-penjualan.pdf');
    }
}
