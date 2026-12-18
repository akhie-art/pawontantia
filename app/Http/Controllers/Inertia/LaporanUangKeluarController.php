<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Inertia\Concerns\ReportHelpers;
use App\Models\UangKeluar;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Inertia\Inertia;

class LaporanUangKeluarController extends Controller
{
    use ReportHelpers;

    private function buildQuery(array $ctx)
    {
        $query = UangKeluar::with('toko')
            ->whereBetween('created_at', [$ctx['startAt'], $ctx['endAt']]);

        if ($ctx['tokoId'] !== '') {
            $query->where('toko_id', $ctx['tokoId']);
        }

        if ($ctx['search'] !== '') {
            $query->where('keterangan', 'like', "%{$ctx['search']}%");
        }

        return $query->orderBy('id', 'desc');
    }

    public function index(Request $request)
    {
        $ctx = $this->resolveReportFilters($request);
        $all = $this->buildQuery($ctx)->get();

        return Inertia::render('Laporan/LaporanUangKeluar', [
            'rows' => $this->buildQuery($ctx)->paginate($ctx['perPage'])->withQueryString(),
            'summary' => [
                'totalTransaksi' => $all->count(),
                'totalPengeluaran' => $all->sum(fn ($x) => (int) $x->jumlah_keluar),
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
        $uangKeluarList = $this->buildQuery($ctx)->get();

        $pdf = Pdf::loadView('pdf.laporan-uang-keluar-pdf', [
            'uangKeluarList' => $uangKeluarList,
            'dateFrom' => $ctx['dateFrom'],
            'dateTo' => $ctx['dateTo'],
            'tokoId' => $ctx['tokoId'],
            'selectedTokoDetail' => $ctx['selectedTokoDetail'],
            'totalTransaksi' => $uangKeluarList->count(),
            'totalPengeluaran' => $uangKeluarList->sum(fn ($x) => (int) $x->jumlah_keluar),
            'printTime' => now()->format('d/m/Y H:i'),
        ]);

        return $pdf->download('laporan-uang-keluar-' . now()->format('d-m-Y_H.i') . '.pdf');
    }
}
