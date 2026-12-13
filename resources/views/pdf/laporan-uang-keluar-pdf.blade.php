<!DOCTYPE html>
<html>

<head>
    <title>Laporan Uang Keluar</title>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <style>
        /* =================================================== */
        /* BASE STYLES */
        /* =================================================== */
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'DejaVu Sans', Arial, sans-serif;
            font-size: 10px;
            margin: 0;
            padding: 0 15px;
            padding-top: 125px;
            padding-bottom: 80px;
            color: #333;
        }

        /* =================================================== */
        /* PAGE SETUP: MARGINS & HEADER/FOOTER AREAS */
        /* =================================================== */
        @page {
            margin-top: 120px;
            margin-bottom: 60px;
            margin-left: 15px;
            margin-right: 15px;
        }

        /* =================================================== */
        /* HEADER SECTION (FIXED ON EVERY PAGE) */
        /* =================================================== */
        .fixed-header-container {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            height: 115px;
            padding: 0 15px;
            padding-top: 5px;
            z-index: 1000;
            background-color: white;
            border-bottom: none;
            margin-bottom: 0;
        }

        /* Info Toko/Perusahaan (Tengah Atas) */
        .header-info-toko {
            width: 100%;
            text-align: center;
            margin: 0 auto;
            margin-bottom: 5px;
        }

        .header-info-toko h3 {
            margin: 0 0 1px 0;
            font-size: 16px;
            font-weight: bold;
            color: #1a1a1a;
        }

        .header-info-toko p {
            margin: 0;
            font-size: 10px;
            color: #555;
            line-height: 1.2;
        }

        /* KONTEN HORIZONTAL: Judul dan Info Cetak */
        .header-horizontal-section {
            width: 100%;
            display: block;
            margin-top: 10px;
            padding-bottom: 5px;
            margin-bottom: 10px;
            border-bottom: none;
        }

        /* Judul Laporan (Kiri) */
        .report-title-center {
            float: left;
            width: 60%;
            text-align: left;
            padding: 0;
        }

        .report-title-center h4 {
            margin: 0;
            padding: 0;
            font-size: 14px;
            font-weight: bold;
            color: #1a1a1a;
            text-transform: uppercase;
            line-height: 1.2;
        }

        /* Info Tanggal/Jam/Halaman (Kanan) */
        .info-header-right {
            float: right;
            width: 40%;
            text-align: right;
            font-size: 10px;
            line-height: 1.3;
            color: #555;
            padding: 0;
        }

        .info-header-right span {
            display: block;
            margin-bottom: 1px;
        }

        .clearfix::after {
            content: "";
            clear: both;
            display: table;
        }

        /* =================================================== */
        /* TABLE STYLES (CONTENT) */
        /* =================================================== */
        .content-table {
            margin-top: 0;
            width: 100%;
            border-collapse: collapse;
        }

        th,
        td {
            border: 1px solid #333;
            padding: 4px;
            text-align: left;
            vertical-align: middle;
        }

        th {
            background-color: #e8e8e8;
            text-align: center;
            font-weight: bold;
            font-size: 9px;
            text-transform: uppercase;
        }

        td {
            font-size: 9px;
        }

        .text-right {
            text-align: right;
        }

        .text-center {
            text-align: center;
        }

        .font-medium {
            font-weight: 600;
        }

        /* Zebra striping untuk readability */
        tbody tr:nth-child(even) {
            background-color: #f9f9f9;
        }

        tbody tr:nth-child(odd) {
            background-color: #ffffff;
        }

        /* =================================================== */
        /* TOTAL SECTION (HORIZONTAL) */
        /* =================================================== */
        .total-section-horizontal {
            width: 100%;
            margin-top: 12px;
            padding-top: 8px;
            border-top: 2px solid #333;
            font-size: 10px;
            text-align: right;
        }

        .total-item {
            display: inline-block;
            width: 300px;
            /* Lebar disesuaikan karena hanya 2 kolom total */
            margin-left: 15px;
            margin-bottom: 5px;
            text-align: left;
            padding: 5px 8px;
            background-color: #f5f5f5;
            border-radius: 3px;
            border: 1px solid #ddd;
        }

        .total-item span:first-child {
            float: left;
            font-weight: bold;
            color: #333;
        }

        .total-item strong {
            float: right;
            font-weight: bold;
            color: #1a1a1a;
        }

        .total-item-clearfix::after {
            content: "";
            clear: both;
            display: table;
        }

        /* =================================================== */
        /* FOOTER DOMPDF & PAGINATION - PERBAIKAN */
        /* =================================================== */
        .footer-dompdf {
            position: fixed;
            bottom: 15px;
            left: 15px;
            right: 15px;
            height: auto;
            min-height: 30px;
            font-size: 9px;
            width: calc(100% - 30px);
            display: block;
            border-top: 1px solid #ccc;
            padding-top: 6px;
            padding-bottom: 4px;
            color: #666;
            background-color: white;
            z-index: 999;
        }

        .info-bottom {
            margin: 0;
            width: 100%;
            display: block;
            line-height: 1.4;
        }

        .info-bottom-left {
            float: left;
            width: 50%;
            text-align: left;
        }

        .info-bottom-right {
            float: right;
            width: 50%;
            text-align: right;
        }

        /* PERBAIKAN: Counter page styling yang lebih konsisten */
        .pagenumFooter:before {
            content: "Hal : " counter(page);
        }

        .pagenumHeader:before {
            content: "Halaman : " counter(page);
        }

        /* =================================================== */
        /* EMPTY STATE */
        /* =================================================== */
        .empty-state {
            text-align: center;
            padding: 30px 0;
            color: #999;
            font-size: 11px;
        }
    </style>
</head>

<body>
    @php
        $carbonClass = '\Carbon\Carbon';

        // Data Default Perusahaan
        $defaultName = 'PAWON TANTIA';
        $defaultAddress = 'Jl. Nusa Indah RT 03 / RW 02, Kunden Timur, Wirosari, Jawa Tengah, Indonesia';
        $defaultContact = '087833206312';

        // Tentukan Data Header Berdasarkan Toko yang Dipilih (selectedTokoDetail)
        if (!empty($tokoId) && is_object($selectedTokoDetail)) {
            $headerName = $selectedTokoDetail->nama_toko;
            $headerAddress = $selectedTokoDetail->alamat_toko ?? $defaultAddress;
            $headerContact = $selectedTokoDetail->nomor_toko ?? $defaultContact;
        } else {
            $headerName = $defaultName;
            $headerAddress = $defaultAddress;
            $headerContact = $defaultContact;
        }

        $printTime = $carbonClass::now();
        $printTimeDisplay = $printTime->format('d-m-Y h:i:s A');
        $tanggalFormatted = $printTime->format('d-m-Y');
        $jamFormatted = $printTime->format('H:i:s');
    @endphp

    {{-- FIXED HEADER (Diulang di setiap halaman) --}}
    <div class="fixed-header-container">

        {{-- Info Toko/Gudang (Pusat Atas) --}}
        <div class="header-info-toko">
            <h3>{{ $headerName }}</h3>
            <p>{{ $headerAddress }}</p>
            <p>{{ $headerContact }}</p>
        </div>

        {{-- KONTEN HORIZONTAL: Judul dan Info Cetak --}}
        <div class="header-horizontal-section">

            {{-- Judul Laporan (Kiri) --}}
            <div class="report-title-center">
                <h4>LAPORAN UANG KELUAR</h4>
            </div>

            {{-- Info Tanggal/Jam/Halaman (Kanan) --}}
            <div class="info-header-right">
                <span><strong>Tanggal Cetak</strong> : {{ $tanggalFormatted }}</span>
                <span><strong>Jam Cetak</strong> : {{ $jamFormatted }}</span>
                <span class="pagenumHeader"></span>
            </div>

            <div class="clearfix"></div>
        </div>

    </div>

    {{-- TABEL DATA UANG KELUAR --}}
    <table class="content-table">
        <thead>
            <tr>
                <th width="5%">NO.</th>
                <th width="20%">TGL. KELUAR</th>
                <th width="20%">TOKO</th>
                {{-- ⭐ Kolom Kategori Dihapus ⭐ --}}
                <th width="25%">JUMLAH (RP)</th>
                <th width="30%">KETERANGAN</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($uangKeluarList as $index => $item)
                @php
                    // ⭐ Perbaikan field: $item->jumlah diganti menjadi $item->jumlah_keluar ⭐
                    $jumlah = (float) ($item->jumlah_keluar ?? 0);
                @endphp
                <tr>
                    <td class="text-center font-medium">{{ $index + 1 }}</td>
                    <td class="text-center">{{ $carbonClass::parse($item->created_at)->format('d/m/y H:i') }}</td>
                    <td>{{ $item->toko->nama_toko ?? 'Toko N/A' }}</td>
                    {{-- ⭐ Kolom Kategori Dihapus ⭐ --}}
                    <td class="text-right font-medium">
                        Rp {{ number_format($jumlah, 0, ',', '.') }}
                    </td>
                    <td>{{ $item->keterangan ?? '-' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="5" class="empty-state">
                        Tidak ada data uang keluar yang ditemukan untuk periode ini.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    {{-- TOTAL SECTION HORIZONTAL --}}
    <div class="total-section-horizontal" style="text-align:center;">
        <div class="total-item">
            <div class="total-item-clearfix">
                <span>TOTAL TRANSAKSI:</span>
                <strong>{{ number_format($totalTransaksi, 0, ',', '.') }} transaksi</strong>
            </div>
        </div>
        <div class="total-item">
            <div class="total-item-clearfix">
                <span>TOTAL UANG KELUAR:</span>
                <strong>Rp {{ number_format($totalPengeluaran, 0, ',', '.') }}</strong>
            </div>
        </div>
    </div>

    {{-- FOOTER DOMPDF (FIXED FOOTER) --}}
    <div class="footer-dompdf">
        <div class="info-bottom">
            <div class="info-bottom-left">
                Dicetak : {{ $printTimeDisplay }}
            </div>
            <div class="info-bottom-right pagenumFooter"></div>
            <div class="clearfix"></div>
        </div>
    </div>

</body>

</html>
