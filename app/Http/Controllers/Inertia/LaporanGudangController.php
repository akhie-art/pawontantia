<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Inertia\Concerns\ReportHelpers;
use App\Models\Barang;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Inertia\Inertia;

class LaporanGudangController extends Controller
{
    use ReportHelpers;

    private function buildQuery(array $ctx)
    {
        $query = Barang::with('toko');

        if ($ctx['tokoId'] !== '') {
            $query->where('toko_id', $ctx['tokoId']);
        }

        if ($ctx['search'] !== '') {
            $s = $ctx['search'];
            $query->where(function ($q) use ($s) {
                $q->where('nama_barang', 'like', "%{$s}%")
                    ->orWhere('kode_barang', 'like', "%{$s}%");
            });
        }

        return $query->orderBy('nama_barang', 'asc');
    }

    public function index(Request $request)
    {
        $ctx = $this->resolveReportFilters($request);
        $all = $this->buildQuery($ctx)->get();

        $totalJenisBarang = $all->count();
        $totalJumlahStok = $all->sum(fn ($x) => (int) $x->stok_barang);
        $totalModalStok = $all->sum(fn ($x) => (int) $x->harga_beli * (int) $x->stok_barang);

        return Inertia::render('Laporan/LaporanGudang', [
            'rows' => $this->buildQuery($ctx)->paginate($ctx['perPage'])->withQueryString(),
            'summary' => [
                'totalJenisBarang' => $totalJenisBarang,
                'totalJumlahStok' => $totalJumlahStok,
                'totalModalStok' => $totalModalStok,
            ],
            'listToko' => $ctx['listToko'],
            'isKasir' => $ctx['isKasir'],
            'filters' => [
                'search' => $ctx['search'],
                'toko_id' => $ctx['tokoId'],
                'perPage' => $ctx['perPage'],
            ],
        ]);
    }

    public function exportPdf(Request $request)
    {
        $ctx = $this->resolveReportFilters($request);
        $barangList = $this->buildQuery($ctx)->get();

        $pdf = Pdf::loadView('pdf.laporan-gudang-pdf', [
            'barangList' => $barangList,
            'tokoId' => $ctx['tokoId'],
            'selectedTokoDetail' => $ctx['selectedTokoDetail'],
            'totalJenisBarang' => $barangList->count(),
            'totalJumlahStok' => $barangList->sum(fn ($x) => (int) $x->stok_barang),
            'totalModalStok' => $barangList->sum(fn ($x) => (int) $x->harga_beli * (int) $x->stok_barang),
            'printTime' => now()->format('d/m/Y H:i'),
        ]);

        return $pdf->download('laporan-gudang-' . now()->format('d-m-Y_H.i') . '.pdf');
    }
}
