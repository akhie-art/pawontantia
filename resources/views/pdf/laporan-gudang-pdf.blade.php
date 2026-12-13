<!DOCTYPE html>
<html>

<head>
    <title>Laporan Stok Gudang</title>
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
            /* PERBAIKAN: Padding bottom disesuaikan dengan tinggi footer + margin aman */
            padding-bottom: 80px;
            color: #333;
        }

        /* =================================================== */
        /* PAGE SETUP: MARGINS & HEADER/FOOTER AREAS */
        /* =================================================== */
        @page {
            margin-top: 120px;
            /* PERBAIKAN: Margin bottom ditingkatkan untuk ruang footer */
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
            padding: 5px;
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
            width: 230px;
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
            /* PERBAIKAN: Posisi dari bawah disesuaikan agar tidak terpotong */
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
            // Jika Toko spesifik dipilih (Objek Toko ditemukan)
            $headerName = $selectedTokoDetail->nama_toko;
            // Diisi dengan field alamat_toko:
            $headerAddress = $selectedTokoDetail->alamat_toko ?? $defaultAddress;
            // Diisi dengan field nomor_toko:
            $headerContact = $selectedTokoDetail->nomor_toko ?? $defaultContact;
        } else {
            // Jika 'Semua Toko' atau Objek tidak ditemukan (menggunakan default)
            $headerName = $defaultName;
            $headerAddress = $defaultAddress;
            $headerContact = $defaultContact;
        }

        $printTime = $carbonClass::now()->format('d-m-Y H:i:s');

        $printTimeFormatted = $carbonClass::now()->format('d-m-Y H:i:s');
        // Menggunakan format 12 jam (h:i:s A) untuk meniru AM/PM di screenshot.
        $printTimeDisplay = $carbonClass::now()->format('d-m-Y h:i:s A');

        $tanggalFormatted = $carbonClass::parse($printTime)->format('d-m-Y');
        $jamFormatted = $carbonClass::parse($printTime)->format('H:i:s');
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
                <h4>DAFTAR STOK BARANG</h4>
            </div>

            {{-- Info Tanggal/Jam/Halaman (Kanan) --}}
            <div class="info-header-right">
                <span><strong>Tanggal</strong> : {{ $tanggalFormatted }}</span>
                <span><strong>Jam</strong> : {{ $jamFormatted }}</span>
                <span class="pagenumHeader"></span>
            </div>

            <div class="clearfix"></div>
        </div>

    </div>

    {{-- TABEL DATA BARANG --}}
    <table class="content-table">
        <thead>
            <tr>
                <th width="4%">NO.</th>
                <th width="14%">TOKO</th>
                <th width="12%">KODE</th>
                <th width="26%">NAMA BARANG</th>
                <th width="10%">STOK</th>
                <th width="14%">HRG BELI</th>
                <th width="20%">TOTAL MODAL</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($barangList as $index => $item)
                <tr>
                    <td class="text-center font-medium">{{ $index + 1 }}</td>
                    <td>{{ $item->toko->nama_toko ?? 'N/A' }}</td>
                    <td class="text-center">{{ $item->kode_barang }}</td>
                    <td>{{ $item->nama_barang }}</td>
                    <td class="text-center font-medium">{{ number_format((int) $item->stok_barang, 0, ',', '.') }} pcs
                    </td>
                    <td class="text-right">Rp {{ number_format((float) $item->harga_beli, 0, ',', '.') }}</td>
                    <td class="text-right font-medium">
                        @php
                            $totalModal = floatval($item->harga_beli) * floatval($item->stok_barang);
                        @endphp
                        Rp {{ number_format($totalModal, 0, ',', '.') }}
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="7" class="empty-state">
                        Tidak ada data barang/stok yang ditemukan untuk periode ini.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    {{-- TOTAL SECTION HORIZONTAL --}}
    <div class="total-section-horizontal">
        <div class="total-item">
            <div class="total-item-clearfix">
                <span>TOTAL JENIS BARANG:</span>
                <strong>{{ number_format($totalJenisBarang, 0, ',', '.') }} jenis</strong>
            </div>
        </div>
        <div class="total-item">
            <div class="total-item-clearfix">
                <span>TOTAL UNIT STOK:</span>
                <strong>{{ number_format($totalJumlahStok, 0, ',', '.') }} pcs</strong>
            </div>
        </div>
        <div class="total-item">
            <div class="total-item-clearfix">
                <span>TOTAL MODAL:</span>
                <strong>Rp {{ number_format($totalModalStok, 0, ',', '.') }}</strong>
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
