<!DOCTYPE html>
<html>

<head>
    <title>Laporan Faktur Penjualan</title>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <style>
        /* =================================================== */
        /* BASE STYLES & LAYOUT */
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
            border-bottom: 1px solid #ccc;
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
        /* REPORT CONTENT STYLES (MODIFIED for Faktur Image) */
        /* =================================================== */
        .faktur-group {
            margin-top: 15px;
            margin-bottom: 15px;
        }

        .faktur-header {
            /* Dibuat minimalis seperti gambar: tanpa border & background */
            padding: 3px 0;
            margin-bottom: 5px;
            background-color: transparent;
            font-size: 9px;
            display: block;
            line-height: 1.4;
        }

        .faktur-header strong {
            font-weight: bold;
            color: #1a1a1a;
            margin-right: 3px;
        }

        .faktur-header span {
            display: inline-block;
            margin-right: 15px;
            line-height: 1.5;
        }

        /* Layout untuk header faktur */
        .faktur-header-row {
            display: block;
            width: 100%;
        }

        .faktur-header-left {
            float: left;
            width: 50%;
            text-align: left;
        }

        .faktur-header-right {
            float: right;
            width: 50%;
            text-align: right;
            font-weight: bold;
            /* Untuk TUNAI */
        }


        /* =================================================== */
        /* TABLE STYLES (CONTENT) */
        /* =================================================== */
        .content-table {
            margin-top: 0;
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
            /* Memastikan tabel tidak terpotong di tengah halaman */
            page-break-inside: avoid;
        }

        .content-table tr {
            page-break-inside: avoid;
            page-break-after: auto;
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
            font-size: 8.5px;
            text-transform: uppercase;
        }

        td {
            font-size: 8.5px;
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

        /* Footer Table (Total) */
        .content-table tfoot td {
            font-weight: bold;
            background-color: #fafafa;
            border-top: 2px solid #333;
            font-size: 9px;
        }

        /* =================================================== */
        /* TOTAL SECTION (HORIZONTAL - For Report Summary) */
        /* =================================================== */
        .report-summary-section {
            width: 100%;
            margin-top: 15px;
            padding-top: 10px;
            border-top: 2px solid #333;
            font-size: 10px;
            text-align: right;
        }

        .total-item {
            display: inline-block;
            width: 250px;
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
        /* FOOTER DOMPDF & PAGINATION */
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
        use Carbon\Carbon;
        $carbonClass = '\Carbon\Carbon';

        // Data Default Perusahaan (Diambil dari Gambar Awal)
        $defaultName = 'PAWON TANTIA';
        $defaultAddress = 'Jl. Nusa Indah RT 03 / RW 02, Kunden Timur, Wirosari, Jawa Tengah, Indonesia';
        $defaultContact = '087833206312';

        // Tentukan Data Header Berdasarkan Toko yang Dipilih/Otomatis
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
                <h4>FAKTUR PENJUALAN</h4>
                <p style="font-size: 10px; color: #555;">
                    Tanggal : {{ $dateFrom ? $carbonClass::parse($dateFrom)->isoFormat('D MMMM YYYY') : 'Awal Waktu' }}
                    s/d
                    {{ $dateTo ? $carbonClass::parse($dateTo)->isoFormat('D MMMM YYYY') : 'Sekarang' }}
                </p>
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

    {{-- KONTEN UTAMA: ITERASI PER FAKTUR --}}
    @forelse ($fakturInvoices as $faktur)
        <div class="faktur-group">
            {{-- Header Faktur yang Dimodifikasi (Menghilangkan MEMO) --}}
            <div class="faktur-header">

                {{-- Baris 1: Tanggal/Jam (Kiri) dan Pembayaran (Kanan) --}}
                <div class="faktur-header-row clearfix">
                    <div class="faktur-header-left">
                        <span><strong>Tanggal</strong> :
                            {{ $carbonClass::parse($faktur->created_at_faktur)->format('d-m-Y') }}</span>
                        <span><strong>Jam</strong> :
                            {{ $carbonClass::parse($faktur->created_at_faktur)->format('H:i:s') }}</span>
                    </div>
                    <div class="faktur-header-right">
                        TUNAI {{-- Metode Pembayaran --}}
                    </div>
                    <div class="clearfix"></div>
                </div>

                {{-- Baris 2: No. Faktur (Kiri) dan Pelanggan (Kanan) --}}
                <div class="faktur-header-row clearfix">
                    <div class="faktur-header-left">
                        <span><strong>No. Faktur:</strong> {{ $faktur->kode_transaksi ?? '-' }}</span>
                    </div>
                    <div class="faktur-header-right" style="font-weight: normal; text-align: left; margin-left: 50%;">
                        {{-- Pelanggan diletakkan di posisi yang mirip dengan gambar --}}
                        <span><strong>Pelanggan:</strong> {{ $faktur->nama_pelanggan ?? '-' }}</span>
                    </div>
                    <div class="clearfix"></div>
                </div>
            </div>

            {{-- Tabel Detail Item per Faktur --}}
            <table class="content-table">
                <thead>
                    <tr>
                        <th width="4%">NO.</th>
                        <th width="10%">KODE</th>
                        <th width="20%">NAMA BARANG</th>
                        <th width="8%">QTY</th>
                        <th width="15%">HARGA SATUAN</th>
                        <th width="10%">DISC.</th>
                        <th width="15%">HARGA NETTO</th>
                        <th width="18%">JUMLAH</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($faktur->items as $item)
                        <tr>
                            <td class="text-center">{{ $item->no }}</td>
                            <td>{{ $item->kode }}</td>
                            <td>{{ $item->nama_barang }}</td>
                            <td class="text-center">{{ number_format($item->qty, 0, ',', '.') }}</td>
                            <td class="text-right">{{ number_format($item->harga_satuan, 2, ',', '.') }}</td>

                            {{-- LOGIC DISKON GANDA (Display) - Menggunakan 2 desimal seperti gambar --}}
                            <td class="text-right">
                                @if ((float) $item->disc_value == 0)
                                    0.00
                                @elseif ($item->is_persen)
                                    {{ number_format($item->disc_value, 2, ',', '.') }}%
                                @else
                                    {{ number_format($item->disc_value, 2, ',', '.') }}
                                @endif
                            </td>

                            {{-- HARGA NETTO UNIT (2 desimal) --}}
                            <td class="text-right">{{ number_format($item->harga_netto_display, 2, ',', '.') }}</td>
                            <td class="text-right font-medium">{{ number_format($item->jumlah, 2, ',', '.') }}</td>
                        </tr>
                    @endforeach
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="7" class="text-right">Total BRUTO:</td>
                        <td class="text-right">{{ number_format($faktur->total_bruto, 2, ',', '.') }}</td>
                    </tr>
                    <tr style="background-color: #ffe6e6;">
                        <td colspan="7" class="text-right" style="color: #c0392b;">Total Potongan:</td>
                        <td class="text-right" style="color: #c0392b;">
                            ({{ number_format($faktur->total_potongan, 2, ',', '.') }})
                        </td>
                    </tr>
                    <tr style="background-color: #e6ffe6;">
                        <td colspan="7" class="text-right" style="color: #27ae60;">Total NETTO:</td>
                        <td class="text-right" style="color: #27ae60;">
                            {{ number_format($faktur->total_netto, 2, ',', '.') }}</td>
                    </tr>
                </tfoot>
            </table>
        </div>

        {{-- KODE PEMECAH HALAMAN DIHAPUS --}}

    @empty
        <table class="content-table" style="margin-top: 15px;">
            <tr>
                <td colspan="8" class="empty-state">
                    Tidak ada data faktur penjualan detail yang ditemukan untuk periode ini.
                </td>
            </tr>
        </table>
    @endforelse

    {{-- RINGKASAN SELURUH LAPORAN (Muncul di akhir dokumen) --}}
    <div class="report-summary-section">
        <h5 style="text-align: left; font-size: 12px; font-weight: bold; color: #1a1a1a; margin-bottom: 10px;">
            RINGKASAN KESELURUHAN LAPORAN
        </h5>
        <div class="total-item" style="background-color: #e3f2fd; border-color: #bbdefb;">
            <div class="total-item-clearfix">
                <span>TOTAL FAKTUR:</span>
                <strong>{{ number_format($totalFaktur, 0, ',', '.') }} Faktur</strong>
            </div>
        </div>
        <div class="total-item" style="background-color: #e8eaf6; border-color: #c5cae9;">
            <div class="total-item-clearfix">
                <span>TOTAL POTONGAN KESELURUHAN:</span>
                <strong>Rp {{ number_format($fakturInvoices->sum('total_potongan'), 0, ',', '.') }}</strong>
            </div>
        </div>
        <div class="total-item" style="background-color: #e8f5e9; border-color: #c8e6c9;">
            <div class="total-item-clearfix">
                <span>TOTAL PENDAPATAN NETTO:</span>
                <strong>Rp {{ number_format($totalPendapatan, 0, ',', '.') }}</strong>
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
