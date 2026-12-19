<?php

namespace App\Http\Controllers\Inertia;

use App\Http\Controllers\Controller;
use App\Models\Barang;
use App\Models\Kategori;
use App\Models\Penjualan;
use App\Models\Toko;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Mike42\Escpos\PrintConnectors\CupsPrintConnector;
use Mike42\Escpos\PrintConnectors\NetworkPrintConnector;
use Mike42\Escpos\PrintConnectors\WindowsPrintConnector;
use Mike42\Escpos\Printer;

class KasirController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;
        $tokoId = $isKasir ? $user->toko_id : $request->input('toko_id', '');

        $listToko = $isKasir
            ? Toko::where('id', $user->toko_id)->get(['id', 'nama_toko', 'alamat_toko', 'nomor_toko'])
            : Toko::orderBy('nama_toko')->get(['id', 'nama_toko', 'alamat_toko', 'nomor_toko']);

        $activeTokoId = $tokoId !== '' && $tokoId !== null
            ? (int) $tokoId
            : ($listToko->first()?->id ?? null);

        $barangQuery = Barang::with('toko')->where('stok_barang', '>', 0);
        if ($activeTokoId) {
            $barangQuery->where('toko_id', $activeTokoId);
        }

        $recentQuery = Penjualan::with(['barang', 'toko'])->orderBy('id', 'desc');
        if ($activeTokoId) {
            $recentQuery->where('toko_id', $activeTokoId);
        }

        $osPrinters = [];
        if (PHP_OS_FAMILY !== 'Windows') {
            $output = [];
            @exec('lpstat -p 2>/dev/null', $output);
            foreach ($output as $line) {
                if (preg_match('/^printer\s+(\S+)/i', $line, $m)) {
                    $osPrinters[] = $m[1];
                }
            }
        }

        return Inertia::render('Kasir', [
            'listToko' => $listToko,
            'activeTokoId' => $activeTokoId ? (string) $activeTokoId : '',
            'osPrinters' => $osPrinters,
            'listKategori' => Kategori::orderBy('nama_kategori')->get(['id', 'nama_kategori', 'ikon']),
            'listBarang' => $barangQuery->orderBy('nama_barang')->get([
                'id',
                'toko_id',
                'kategori_id',
                'kode_barang',
                'nama_barang',
                'gambar',
                'harga_jual',
                'stok_barang',
            ]),
            'recentTransactions' => $recentQuery->limit(5)->get(),
            'isKasir' => $isKasir,
            'lastReceipt' => $request->session()->get('receipt'),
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
            'ongkir' => 'nullable|numeric|min:0',
            'metode_pembayaran' => 'nullable|string|in:Tunai,QRIS',
            'items' => 'required|array|min:1',
            'items.*.barang_id' => 'required|exists:barangs,id',
            'items.*.jumlah_barang' => 'required|integer|min:1',
        ], [
            'toko_id.required' => 'Toko wajib dipilih.',
            'nama_pelanggan.required' => 'Nama pelanggan wajib diisi.',
            'uang_customer.required' => 'Uang pembayaran wajib diisi.',
            'items.required' => 'Keranjang belanja masih kosong.',
        ]);

        $tokoId = (int) ($isKasir ? $user->toko_id : $validated['toko_id']);
        $diskon = (int) ($validated['diskon'] ?? 0);
        $ongkir = (int) ($validated['ongkir'] ?? 0);
        $uangCustomer = (int) $validated['uang_customer'];
        $toko = Toko::find($tokoId);

        try {
            $receipt = DB::transaction(function () use ($validated, $tokoId, $toko, $diskon, $ongkir, $uangCustomer) {
                $subtotalAll = 0;
                $resolvedItems = [];

                foreach ($validated['items'] as $row) {
                    $barang = Barang::lockForUpdate()->findOrFail($row['barang_id']);
                    $qty = (int) $row['jumlah_barang'];

                    if ((int) $barang->stok_barang < $qty) {
                        throw new \RuntimeException(
                            "Stok {$barang->nama_barang} tidak mencukupi (tersedia: {$barang->stok_barang})."
                        );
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

                $grandTotal = max(0, $subtotalAll - $diskon + $ongkir);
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
                        'ongkir' => $idx === 0 ? (string) $ongkir : '0',
                        'metode_pembayaran' => $validated['metode_pembayaran'] ?? 'Tunai',
                        'total_harga' => (string) ($idx === 0 ? max(0, $item['lineTotal'] - $diskon + $ongkir) : $item['lineTotal']),
                    ]);

                    $item['barang']->stok_barang = (int) $item['barang']->stok_barang - $item['qty'];
                    $item['barang']->save();
                }

                return [
                    'kode_transaksi' => $kodeTransaksi,
                    'toko_nama' => $toko?->nama_toko ?? 'Pawon Tantia',
                    'toko_alamat' => $toko?->alamat_toko ?? '',
                    'toko_nomor' => $toko?->nomor_toko ?? '',
                    'kasir_nama' => Auth::user()?->name ?? 'Kasir',
                    'metode_pembayaran' => $validated['metode_pembayaran'] ?? 'Tunai',
                    'nama_pelanggan' => $validated['nama_pelanggan'],
                    'total_porsi' => collect($resolvedItems)->sum('qty'),
                    'subtotal' => $subtotalAll,
                    'diskon' => $diskon,
                    'ongkir' => $ongkir,
                    'grand_total' => $grandTotal,
                    'uang_customer' => $uangCustomer,
                    'kembalian' => $kembalian,
                    'created_at' => now()->format('d/m/Y H:i'),
                    'items' => array_map(fn ($it) => [
                        'nama_barang' => $it['barang']->nama_barang,
                        'qty' => $it['qty'],
                        'harga' => $it['harga'],
                        'subtotal' => $it['lineTotal'],
                    ], $resolvedItems),
                ];
            });
        } catch (\RuntimeException $e) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], 422);
            }
            return redirect()->back()->with('error', $e->getMessage());
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => "Transaksi {$receipt['kode_transaksi']} berhasil disimpan.",
                'receipt' => $receipt,
            ]);
        }

        return redirect()
            ->route('kasir.index', ['toko_id' => $tokoId])
            ->with('success', "Transaksi {$receipt['kode_transaksi']} berhasil disimpan.")
            ->with('receipt', $receipt);
    }

    public function syncOffline(Request $request)
    {
        $user = Auth::user();
        $isKasir = strtolower($user->role ?? '') === 'kasir' && $user->toko_id;

        $validated = $request->validate([
            'transactions' => 'required|array|min:1|max:25',
            'transactions.*.client_tx_id' => 'required|string|max:80',
            'transactions.*.kode_transaksi' => 'nullable|string|max:80',
            'transactions.*.toko_id' => $isKasir ? 'nullable' : 'required|exists:tokos,id',
            'transactions.*.nama_pelanggan' => 'required|string|max:255',
            'transactions.*.uang_customer' => 'required|numeric|min:0',
            'transactions.*.diskon' => 'nullable|numeric|min:0',
            'transactions.*.ongkir' => 'nullable|numeric|min:0',
            'transactions.*.metode_pembayaran' => 'nullable|string|in:Tunai,QRIS',
            'transactions.*.client_created_at' => 'nullable|date',
            'transactions.*.items' => 'required|array|min:1',
            'transactions.*.items.*.barang_id' => 'required|exists:barangs,id',
            'transactions.*.items.*.jumlah_barang' => 'required|integer|min:1',
        ]);

        $results = [];

        foreach ($validated['transactions'] as $tx) {
            $clientTxId = $tx['client_tx_id'];

            $existingKode = Penjualan::where('client_tx_id', $clientTxId)->value('kode_transaksi');
            if ($existingKode) {
                $results[] = [
                    'client_tx_id' => $clientTxId,
                    'status' => 'synced',
                    'kode_transaksi' => $existingKode,
                    'duplicate' => true,
                ];
                continue;
            }

            try {
                $kodeTransaksi = DB::transaction(function () use ($tx, $isKasir, $user, $clientTxId) {
                    $tokoId = (int) ($isKasir ? $user->toko_id : $tx['toko_id']);
                    $diskon = (int) ($tx['diskon'] ?? 0);
                    $ongkir = (int) ($tx['ongkir'] ?? 0);
                    $uangCustomer = (int) $tx['uang_customer'];
                    $subtotalAll = 0;
                    $resolvedItems = [];

                    foreach ($tx['items'] as $row) {
                        $barang = Barang::lockForUpdate()->findOrFail($row['barang_id']);
                        $qty = (int) $row['jumlah_barang'];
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

                    $grandTotal = max(0, $subtotalAll - $diskon + $ongkir);
                    $kembalian = max(0, $uangCustomer - $grandTotal);
                    $kode = !empty($tx['kode_transaksi'])
                        ? $tx['kode_transaksi']
                        : 'TRX-' . now()->format('Ymd') . '-' . strtoupper(Str::random(5));
                    $createdAt = !empty($tx['client_created_at'])
                        ? \Carbon\Carbon::parse($tx['client_created_at'])->setTimezone(config('app.timezone'))
                        : now();

                    foreach ($resolvedItems as $idx => $item) {
                        $penjualan = new Penjualan([
                            'toko_id' => $tokoId,
                            'barang_id' => $item['barang']->id,
                            'kode_transaksi' => $kode,
                            'client_tx_id' => $clientTxId,
                            'nama_pelanggan' => $tx['nama_pelanggan'],
                            'harga_barang' => (string) $item['harga'],
                            'jumlah_barang' => (string) $item['qty'],
                            'uang_customer' => (string) $uangCustomer,
                            'kembalian_diberikan' => (string) $kembalian,
                            'diskon' => $idx === 0 ? (string) $diskon : '0',
                            'ongkir' => $idx === 0 ? (string) $ongkir : '0',
                            'metode_pembayaran' => $tx['metode_pembayaran'] ?? 'Tunai',
                            'total_harga' => (string) ($idx === 0 ? max(0, $item['lineTotal'] - $diskon + $ongkir) : $item['lineTotal']),
                        ]);
                        $penjualan->created_at = $createdAt;
                        $penjualan->updated_at = $createdAt;
                        $penjualan->save();

                        $item['barang']->stok_barang = max(0, (int) $item['barang']->stok_barang - $item['qty']);
                        $item['barang']->save();
                    }

                    return $kode;
                });

                $results[] = [
                    'client_tx_id' => $clientTxId,
                    'status' => 'synced',
                    'kode_transaksi' => $kodeTransaksi,
                ];
            } catch (\Throwable $e) {
                $results[] = [
                    'client_tx_id' => $clientTxId,
                    'status' => 'failed',
                    'message' => $e->getMessage(),
                ];
            }
        }

        return response()->json([
            'results' => $results,
        ]);
    }

    public function printThermal(Request $request)
    {
        $validated = $request->validate([
            'target' => 'required|string|max:255',
            'receipt' => 'required|array',
        ]);

        $target = trim($validated['target']);
        $receipt = $validated['receipt'];

        try {
            if (preg_match('/^\d{1,3}(\.\d{1,3}){3}(:\d+)?$/', $target)) {
                [$host, $port] = array_pad(explode(':', $target, 2), 2, 9100);
                $connector = new NetworkPrintConnector($host, (int) $port, 3);
            } elseif (PHP_OS_FAMILY === 'Windows') {
                $connector = new WindowsPrintConnector($target);
            } else {
                $connector = new CupsPrintConnector($target);
            }

            $printer = new Printer($connector);
            try {
                $printer->setJustification(Printer::JUSTIFY_CENTER);
                $printer->setEmphasis(true);
                $printer->text(($receipt['toko_nama'] ?? 'Pawon Tantia') . "\n");
                $printer->setEmphasis(false);
                if (!empty($receipt['toko_alamat'])) {
                    $printer->text($receipt['toko_alamat'] . "\n");
                }
                $printer->text(($receipt['kode_transaksi'] ?? '') . "\n");
                $printer->text(($receipt['created_at'] ?? now()->format('d/m/Y H:i')) . "\n");
                $printer->text("--------------------------------\n");

                $printer->setJustification(Printer::JUSTIFY_LEFT);
                $printer->text('Pelanggan: ' . ($receipt['nama_pelanggan'] ?? 'Umum') . "\n");
                $printer->text("--------------------------------\n");

                foreach ($receipt['items'] ?? [] as $it) {
                    $printer->text(($it['nama_barang'] ?? '-') . "\n");
                    $printer->text(sprintf(
                        "  %sx Rp %s = Rp %s\n",
                        $it['qty'] ?? 1,
                        number_format((int) ($it['harga'] ?? 0), 0, ',', '.'),
                        number_format((int) ($it['subtotal'] ?? 0), 0, ',', '.')
                    ));
                }

                $printer->text("--------------------------------\n");
                $printer->setEmphasis(true);
                $printer->text('TOTAL: Rp ' . number_format((int) ($receipt['grand_total'] ?? 0), 0, ',', '.') . "\n");
                $printer->setEmphasis(false);
                $printer->text('Bayar: Rp ' . number_format((int) ($receipt['uang_customer'] ?? 0), 0, ',', '.') . "\n");
                $printer->text('Kembali: Rp ' . number_format((int) ($receipt['kembalian'] ?? 0), 0, ',', '.') . "\n\n");

                $printer->setJustification(Printer::JUSTIFY_CENTER);
                $printer->text("Terima kasih!\n\n");
                $printer->cut();
            } finally {
                $printer->close();
            }

            return response()->json(['ok' => true, 'message' => 'Struk berhasil dikirim ke printer thermal.']);
        } catch (\Throwable $e) {
            return response()->json([
                'ok' => false,
                'message' => 'Gagal terhubung ke printer: ' . $e->getMessage(),
            ], 422);
        }
    }
}
