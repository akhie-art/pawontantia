<?php

namespace App\Http\Controllers\Inertia\Concerns;

use App\Models\Toko;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

trait ReportHelpers
{
    protected function resolveReportFilters(Request $request): array
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;
        $tokoId = $isKasir ? $user->toko_id : $request->input('toko_id', '');
        $search = $request->input('search', '');
        $perPage = (int) $request->input('perPage', 15);
        $dateFrom = $request->input('date_from', Carbon::now()->startOfMonth()->format('Y-m-d'));
        $dateTo = $request->input('date_to', Carbon::now()->format('Y-m-d'));

        $listToko = $isKasir
            ? Toko::where('id', $user->toko_id)->get(['id', 'nama_toko', 'alamat_toko', 'nomor_toko'])
            : Toko::orderBy('nama_toko')->get(['id', 'nama_toko', 'alamat_toko', 'nomor_toko']);

        $selectedTokoDetail = $tokoId ? Toko::find($tokoId) : null;

        return [
            'isKasir' => $isKasir,
            'tokoId' => $tokoId ? (string) $tokoId : '',
            'search' => $search,
            'perPage' => $perPage,
            'dateFrom' => $dateFrom,
            'dateTo' => $dateTo,
            'startAt' => Carbon::parse($dateFrom)->startOfDay(),
            'endAt' => Carbon::parse($dateTo)->endOfDay(),
            'listToko' => $listToko,
            'selectedTokoDetail' => $selectedTokoDetail,
        ];
    }
}
