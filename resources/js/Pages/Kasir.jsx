import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Bluetooth,
  CheckCircle2,
  CloudOff,
  Minus,
  Plus,
  Printer,
  QrCode,
  ReceiptText,
  RefreshCw,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  User,
  UtensilsCrossed,
  Wifi,
  X,
} from 'lucide-react';
import Modal from '@/Components/Modal';
import CurrencyInput from '@/Components/CurrencyInput';
import CustomSelect from '@/Components/ui/select';
import PortalAppearanceWidget from '@/Components/PortalAppearanceWidget';
import { formatNumber, formatRupiah } from '@/Utils/format';
import {
  enqueueOfflineTransaction,
  generateClientTxId,
  getCatalogSnapshot,
  getPendingTransactions,
  markPendingErrors,
  removePendingTransactions,
  saveCatalogSnapshot,
} from '@/Utils/offlinePos';
import {
  clearSavedBluetoothPrinter,
  connectBluetoothPrinter,
  getSavedBluetoothPrinter,
  reconnectSavedBluetoothPrinter,
  writeEscPosToBluetooth,
} from '@/Utils/thermalPrinter';

const PAYMENT_METHODS = [
  { id: 'Tunai', label: 'Tunai', Icon: Banknote },
  { id: 'QRIS', label: 'QRIS', Icon: QrCode },
];

export default function Kasir({
  listToko = [],
  activeTokoId = '',
  listKategori = [],
  listBarang = [],
  isKasir,
  lastReceipt = null,
}) {
  const { auth, flash } = usePage().props;
  const user = auth?.user;

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [cart, setCart] = useState([]);
  const [payMethod, setPayMethod] = useState('Tunai');
  const [receipt, setReceipt] = useState(lastReceipt);
  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [savedPrinter, setSavedPrinter] = useState(() => getSavedBluetoothPrinter());
  const [blePrinter, setBlePrinter] = useState(null);
  const [autoPrint, setAutoPrint] = useState(
    () => localStorage.getItem('pawon_printer_autoprint') === '1'
  );
  const [printerStatus, setPrinterStatus] = useState(null);
  const [printingThermal, setPrintingThermal] = useState(false);

  const [localBarangs, setLocalBarangs] = useState(listBarang);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [syncingOffline, setSyncingOffline] = useState(false);
  const [offlineNotice, setOfflineNotice] = useState(null);
  const [submittingCheckout, setSubmittingCheckout] = useState(false);
  const syncingRef = useRef(false);

  const isPrinterConnected = Boolean(blePrinter);

  useEffect(() => {
    if (Array.isArray(listBarang) && listBarang.length > 0) {
      setLocalBarangs(listBarang);
      saveCatalogSnapshot({
        tokoId: activeTokoId,
        barangs: listBarang,
        kategoris: listKategori,
        listToko,
      });
    } else if (activeTokoId) {
      getCatalogSnapshot(activeTokoId).then((snap) => {
        if (snap?.barangs?.length) {
          setLocalBarangs(snap.barangs);
        }
      });
    }
  }, [listBarang, activeTokoId]);

  const refreshPendingCount = useCallback(async () => {
    const items = await getPendingTransactions();
    setPendingCount(items.length);
    return items;
  }, []);

  const syncPendingQueue = useCallback(async (force = false) => {
    if (syncingRef.current) return;
    if (!force && typeof navigator !== 'undefined' && !navigator.onLine) return;

    const pending = await getPendingTransactions();
    setPendingCount(pending.length);
    if (pending.length === 0) return;

    syncingRef.current = true;
    setSyncingOffline(true);

    let syncedTotal = 0;
    let failedTotal = 0;

    try {
      const BATCH_SIZE = 15;
      for (let i = 0; i < pending.length; i += BATCH_SIZE) {
        const batch = pending.slice(i, i + BATCH_SIZE);
        const res = await axios.post('/kasir/sync-offline', {
          transactions: batch.map((b) => b.payload),
        });
        setIsOnline(true);
        const results = res.data?.results ?? [];
        const syncedIds = results
          .filter((r) => r.status === 'synced')
          .map((r) => r.client_tx_id);
        const failed = results.filter((r) => r.status === 'failed');

        if (syncedIds.length > 0) {
          await removePendingTransactions(syncedIds);
          syncedTotal += syncedIds.length;
        }
        if (failed.length > 0) {
          await markPendingErrors(failed);
          failedTotal += failed.length;
        }
      }

      const remaining = await refreshPendingCount();
      if (syncedTotal > 0) {
        setOfflineNotice({
          ok: failedTotal === 0,
          text:
            failedTotal === 0
              ? `${syncedTotal} transaksi offline berhasil disinkronkan ke server.`
              : `${syncedTotal} transaksi tersinkron, ${failedTotal} gagal (${remaining.length} tersisa).`,
        });
        router.reload({ only: ['listBarang'], preserveState: true });
      }
    } catch {
      // Keep items in IndexedDB; will retry when online again
    } finally {
      syncingRef.current = false;
      setSyncingOffline(false);
    }
  }, [refreshPendingCount]);

  useEffect(() => {
    refreshPendingCount().then((items) => {
      if (items.length > 0 && navigator.onLine) {
        syncPendingQueue();
      }
    });

    const handleOnline = () => {
      setIsOnline(true);
      syncPendingQueue(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    const handleFocus = () => {
      if (navigator.onLine) {
        syncPendingQueue();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshPendingCount, syncPendingQueue]);

  useEffect(() => {
    if (pendingCount === 0) return;
    const timer = setInterval(() => {
      if (typeof navigator === 'undefined' || navigator.onLine) {
        syncPendingQueue();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [pendingCount, syncPendingQueue]);

  useEffect(() => {
    if (savedPrinter?.id && !blePrinter) {
      reconnectSavedBluetoothPrinter(savedPrinter)
        .then((conn) => {
          if (conn) setBlePrinter(conn);
        })
        .catch(() => {});
    }
  }, []);

  const form = useForm({
    toko_id: activeTokoId,
    nama_pelanggan: 'Umum',
    diskon: '0',
    ongkir: '0',
    uang_customer: '',
    items: [],
  });

  useEffect(() => {
    if (lastReceipt) {
      setReceipt(lastReceipt);
      if (autoPrint && isPrinterConnected) {
        handlePrintThermal(lastReceipt);
      }
    }
  }, [lastReceipt]);

  const handleConnectBle = async () => {
    setPrinterStatus(null);
    try {
      const ble = await connectBluetoothPrinter();
      setBlePrinter(ble);
      setSavedPrinter(ble.saved);
      setPrinterStatus({
        ok: true,
        text: `Printer "${ble.saved.name}" berhasil disandingkan & disimpan.`,
      });
    } catch (err) {
      setPrinterStatus({
        ok: false,
        text: err.message || 'Gagal menghubungkan printer Bluetooth.',
      });
    }
  };

  const handleReconnectSaved = async () => {
    setPrinterStatus(null);
    try {
      if (savedPrinter?.id) {
        const conn = await reconnectSavedBluetoothPrinter(savedPrinter);
        if (conn) {
          setBlePrinter(conn);
          setPrinterStatus({
            ok: true,
            text: `Terhubung kembali ke "${savedPrinter.name}".`,
          });
          return conn;
        }
      }
      const ble = await connectBluetoothPrinter(savedPrinter?.name);
      setBlePrinter(ble);
      setSavedPrinter(ble.saved);
      setPrinterStatus({ ok: true, text: `Terhubung ke "${ble.saved.name}".` });
      return ble;
    } catch (err) {
      setPrinterStatus({
        ok: false,
        text: err.message || 'Gagal menyambung ulang printer.',
      });
      return null;
    }
  };

  const handleDisconnectPrinter = () => {
    try {
      if (blePrinter?.device?.gatt?.connected) {
        blePrinter.device.gatt.disconnect();
      }
    } catch (_) {
      // ignore
    }
    setBlePrinter(null);
    setSavedPrinter(null);
    clearSavedBluetoothPrinter();
    setPrinterStatus({
      ok: true,
      text: 'Data printer dihapus dari perangkat ini.',
    });
  };

  const handlePrintThermal = async (targetReceipt) => {
    const data = targetReceipt || receipt;
    if (!data) return;
    setPrintingThermal(true);
    setPrinterStatus(null);
    try {
      let activeConn = blePrinter;
      if (!activeConn && savedPrinter?.id) {
        activeConn = await reconnectSavedBluetoothPrinter(savedPrinter);
        if (!activeConn) {
          activeConn = await connectBluetoothPrinter(savedPrinter?.name);
          setSavedPrinter(activeConn.saved);
        }
        if (activeConn) setBlePrinter(activeConn);
      }
      if (!activeConn?.characteristic) {
        setPrinterModalOpen(true);
        setPrinterStatus({
          ok: false,
          text: 'Silakan hubungkan printer Bluetooth terlebih dahulu.',
        });
        return;
      }
      await writeEscPosToBluetooth(activeConn, data);
      setPrinterStatus({
        ok: true,
        text: 'Struk berhasil dicetak ke printer Bluetooth.',
      });
    } catch (err) {
      setPrinterStatus({
        ok: false,
        text: err.message || 'Gagal mencetak struk thermal.',
      });
    } finally {
      setPrintingThermal(false);
    }
  };

  const handleTestPrint = () => {
    handlePrintThermal({
      toko_nama: activeToko?.nama_toko || 'Pawon Tantia',
      toko_alamat: activeToko?.alamat_toko || '',
      kode_transaksi: 'TEST-PRINT-001',
      created_at: new Date().toLocaleString('id-ID'),
      nama_pelanggan: 'Tes Koneksi Printer',
      items: [
        { nama_barang: 'Paket Tes Warung', qty: 1, harga: 25000, subtotal: 25000 },
      ],
      diskon: 0,
      grand_total: 25000,
      uang_customer: 25000,
      kembalian: 0,
    });
  };

  useEffect(() => {
    form.setData('toko_id', activeTokoId);
  }, [activeTokoId]);

  const filteredBarang = useMemo(() => {
    const q = search.trim().toLowerCase();
    return localBarangs.filter((b) => {
      const matchesSearch =
        !q ||
        String(b.nama_barang).toLowerCase().includes(q) ||
        String(b.kode_barang).toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (activeFilter !== 'all') {
        return String(b.kategori_id) === String(activeFilter);
      }
      return true;
    });
  }, [localBarangs, search, activeFilter]);

  const totalQty = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.harga_jual * item.qty, 0),
    [cart]
  );

  const diskonNum = Math.max(0, Number(form.data.diskon || 0));
  const ongkirNum = Math.max(0, Number(form.data.ongkir || 0));
  const grandTotal = Math.max(0, subtotal - diskonNum + ongkirNum);

  useEffect(() => {
    if (payMethod !== 'Tunai' && grandTotal > 0) {
      form.setData('uang_customer', String(grandTotal));
    }
  }, [payMethod, grandTotal]);

  const uangBayar =
    payMethod === 'Tunai'
      ? Number(form.data.uang_customer || 0)
      : grandTotal;
  const kembalian = Math.max(0, uangBayar - grandTotal);

  const handleTokoChange = (newTokoId) => {
    setCart([]);
    router.get('/kasir', { toko_id: newTokoId }, { preserveState: false });
  };

  const addToCart = (barang) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === barang.id);
      const maxStok = Number(barang.stok_barang);
      if (existing) {
        if (existing.qty >= maxStok) return prev;
        return prev.map((c) =>
          c.id === barang.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      if (maxStok < 1) return prev;
      return [
        ...prev,
        {
          id: barang.id,
          kode_barang: barang.kode_barang,
          nama_barang: barang.nama_barang,
          harga_jual: Number(barang.harga_jual),
          stok_barang: maxStok,
          qty: 1,
        },
      ];
    });
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.id !== id) return c;
          const nextQty = Math.min(c.stok_barang, c.qty + delta);
          return { ...c, qty: nextQty };
        })
        .filter((c) => c.qty > 0)
    );
  };

  const setCartQtyDirect = (id, nextQty) => {
    setCart((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const clamped = Math.min(c.stok_barang, Math.max(1, Number(nextQty) || 1));
        return { ...c, qty: clamped };
      })
    );
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;
    const exactMatch = localBarangs.find(
      (b) => String(b.kode_barang).toLowerCase() === q
    );
    if (exactMatch) {
      addToCart(exactMatch);
      setSearch('');
    } else if (filteredBarang.length === 1) {
      addToCart(filteredBarang[0]);
      setSearch('');
    }
  };

  const activeToko = listToko.find(
    (t) => String(t.id) === String(activeTokoId)
  );

  const saveOfflineOrder = useCallback(
    async (snapshot) => {
      const {
        cartItems,
        namaPelanggan,
        diskonVal,
        ongkirVal,
        uangCustomerVal,
        payMethodVal,
        tokoIdVal,
        subtotalVal,
        grandTotalVal,
      } = snapshot;

      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const dateCode = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
      const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
      const kodeTransaksi = `TRX-${dateCode}-${rand}`;
      const clientTxId = generateClientTxId();
      const uangNum = Number(uangCustomerVal || 0);
      const kembalianVal = Math.max(0, uangNum - grandTotalVal);

      const receiptData = {
        kode_transaksi: kodeTransaksi,
        toko_nama: activeToko?.nama_toko ?? 'Warung Pawon Tantia',
        toko_alamat: activeToko?.alamat_toko ?? '',
        toko_nomor: activeToko?.nomor_toko ?? '',
        kasir_nama: user?.name ?? 'Kasir',
        metode_pembayaran: payMethodVal,
        nama_pelanggan: namaPelanggan,
        total_porsi: cartItems.reduce((s, c) => s + c.qty, 0),
        subtotal: subtotalVal,
        diskon: diskonVal,
        ongkir: ongkirVal,
        grand_total: grandTotalVal,
        uang_customer: uangNum,
        kembalian: kembalianVal,
        created_at: `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`,
        offline: true,
        items: cartItems.map((c) => ({
          nama_barang: c.nama_barang,
          qty: c.qty,
          harga: c.harga_jual,
          subtotal: c.harga_jual * c.qty,
        })),
      };

      const payload = {
        client_tx_id: clientTxId,
        kode_transaksi: kodeTransaksi,
        toko_id: tokoIdVal,
        nama_pelanggan: namaPelanggan,
        uang_customer: String(uangNum),
        diskon: String(diskonVal),
        ongkir: String(ongkirVal),
        metode_pembayaran: payMethodVal,
        client_created_at: now.toISOString(),
        items: cartItems.map((c) => ({
          barang_id: c.id,
          jumlah_barang: c.qty,
        })),
      };

      await enqueueOfflineTransaction({
        client_tx_id: clientTxId,
        payload,
        receipt: receiptData,
        created_at: now.toISOString(),
      });

      setLocalBarangs((prev) => {
        const updated = prev.map((b) => {
          const sold = cartItems.find((c) => c.id === b.id);
          if (!sold) return b;
          return {
            ...b,
            stok_barang: Math.max(0, Number(b.stok_barang) - sold.qty),
          };
        });
        saveCatalogSnapshot({
          tokoId: tokoIdVal,
          barangs: updated,
          kategoris: listKategori,
          listToko,
        });
        return updated;
      });

      await refreshPendingCount();
      setCart([]);
      form.setData({
        toko_id: tokoIdVal,
        nama_pelanggan: 'Umum',
        diskon: '0',
        ongkir: '0',
        uang_customer: '',
        items: [],
      });
      setReceipt(receiptData);
      if (autoPrint && isPrinterConnected) {
        handlePrintThermal(receiptData);
      }
      setOfflineNotice({
        ok: true,
        text: `Transaksi ${kodeTransaksi} disimpan offline. Akan otomatis masuk ke server saat internet aktif.`,
      });
    },
    [activeToko, user, listKategori, listToko, refreshPendingCount, autoPrint, isPrinterConnected]
  );

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0 || submittingCheckout) return;

    const checkoutSnapshot = {
      cartItems: [...cart],
      namaPelanggan: form.data.nama_pelanggan || 'Umum',
      diskonVal: diskonNum,
      ongkirVal: ongkirNum,
      uangCustomerVal:
        payMethod === 'Tunai' ? form.data.uang_customer : String(grandTotal),
      payMethodVal: payMethod,
      tokoIdVal: activeTokoId,
      subtotalVal: subtotal,
      grandTotalVal: grandTotal,
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      await saveOfflineOrder(checkoutSnapshot);
      return;
    }

    setSubmittingCheckout(true);
    setOfflineNotice(null);

    try {
      const response = await axios.post(
        '/kasir',
        {
          toko_id: activeTokoId,
          nama_pelanggan: checkoutSnapshot.namaPelanggan,
          diskon: String(diskonNum),
          ongkir: String(ongkirNum),
          uang_customer: String(checkoutSnapshot.uangCustomerVal || 0),
          metode_pembayaran: payMethod,
          items: cart.map((c) => ({
            barang_id: c.id,
            jumlah_barang: c.qty,
          })),
        },
        { headers: { Accept: 'application/json' } }
      );

      const serverReceipt = response.data?.receipt;
      setIsOnline(true);
      setCart([]);
      form.setData({
        toko_id: activeTokoId,
        nama_pelanggan: 'Umum',
        diskon: '0',
        ongkir: '0',
        uang_customer: '',
        items: [],
      });
      if (serverReceipt) {
        setReceipt(serverReceipt);
        if (autoPrint && isPrinterConnected) {
          handlePrintThermal(serverReceipt);
        }
      }
      router.reload({ only: ['listBarang', 'flash'], preserveState: true });
    } catch (err) {
      if (!err.response) {
        setIsOnline(false);
        await saveOfflineOrder(checkoutSnapshot);
      } else {
        const msg =
          err.response?.data?.message ||
          Object.values(err.response?.data?.errors ?? {})?.[0]?.[0] ||
          'Gagal menyimpan transaksi.';
        setOfflineNotice({ ok: false, text: msg });
      }
    } finally {
      setSubmittingCheckout(false);
    }
  };

  const categories = [
    { id: 'all', name: 'Semua', count: localBarangs.length },
    ...listKategori.map((k) => ({
      id: String(k.id),
      name: k.nama_kategori,
      count: localBarangs.filter((b) => String(b.kategori_id) === String(k.id)).length,
    })),
  ];

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F7F4EE] text-[#1E1B18] lg:overflow-hidden">
      <Head title="Kasir POS — Pawon Tantia" />

      {/* Minimalist Top POS Bar */}
      <header className="h-16 bg-white border-b border-[#E5DFD3] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard"
            className="w-9 h-9 rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] hover:bg-[#F2EDE4] text-[#5C554C] hover:text-[#1E1B18] flex items-center justify-center transition-colors shrink-0"
            title="Kembali ke Portal"
            aria-label="Kembali ke Portal"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="h-5 w-px bg-[#E5DFD3] hidden sm:block" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="text-base sm:text-lg font-bold text-[#1E1B18] leading-none truncate"
                style={{ fontFamily: "'Playfair', Georgia, serif" }}
              >
                Pawon Tantia
              </span>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-[#E8F1ED] text-[#173D32] text-xs font-bold uppercase tracking-wider">
                POS
              </span>
            </div>
            <p className="text-xs text-[#5C554C] mt-0.5 truncate">
              {activeToko?.nama_toko ?? 'Dapur Utama'}
            </p>
          </div>
        </div>

        {/* Center Search Input */}
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="hidden md:flex items-center flex-1 max-w-md h-10 bg-[#FAF7F2] border border-[#E5DFD3] rounded-xl px-3.5 focus-within:bg-white focus-within:border-[#173D32] focus-within:ring-2 focus-within:ring-[#173D32]/10 transition-all"
        >
          <Search className="w-4 h-4 text-[#5C554C] mr-2.5 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Cari menu atau scan kode"
            placeholder="Cari menu atau scan kode..."
            className="w-full bg-transparent border-0 p-0 text-sm text-[#1E1B18] placeholder:text-[#5C554C] focus:outline-none focus:ring-0"
            autoFocus
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="p-0.5 text-[#5C554C] hover:text-[#1E1B18] cursor-pointer"
              aria-label="Bersihkan pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!isKasir && listToko.length > 1 && (
            <CustomSelect
              className="hidden sm:block w-44"
              triggerClassName="h-9 bg-[#FAF7F2] text-xs font-semibold"
              value={activeTokoId}
              onChange={(val) => handleTokoChange(val)}
              options={listToko.map((t) => ({
                value: String(t.id),
                label: t.nama_toko,
              }))}
            />
          )}

          {/* Network & Offline Queue Status */}
          <span
            className={`inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold ${
              isOnline
                ? 'bg-[#E8F1ED] border-[#173D32]/20 text-[#173D32]'
                : 'bg-[#FAEDE7] border-[#B85C38]/30 text-[#B85C38]'
            }`}
            title={isOnline ? 'Terhubung ke internet' : 'Mode offline aktif'}
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <CloudOff className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden md:inline">
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </span>

          {pendingCount > 0 && (
            <button
              type="button"
              onClick={() => syncPendingQueue(true)}
              disabled={syncingOffline}
              title="Sinkronkan transaksi offline ke server"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#FDF6E7] border border-[#C8943A]/50 text-[#9A6B16] hover:bg-[#F9ECCB] disabled:opacity-60 text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${syncingOffline ? 'animate-spin' : ''}`}
              />
              <span>
                {syncingOffline ? 'Sync...' : `Antrean: ${pendingCount}`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setPrinterModalOpen(true)}
            className={`inline-flex items-center gap-2 h-9 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
              isPrinterConnected
                ? 'bg-[#E8F1ED] border-[#173D32]/30 text-[#173D32]'
                : savedPrinter
                ? 'bg-[#FDF6E7] border-[#C8943A]/40 text-[#9A6B16]'
                : 'bg-white border-[#E5DFD3] text-[#5C554C] hover:border-[#173D32] hover:text-[#173D32]'
            }`}
          >
            <Bluetooth className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline max-w-[130px] truncate">
              {isPrinterConnected
                ? savedPrinter?.name || 'Terhubung'
                : savedPrinter
                ? savedPrinter.name
                : 'Printer'}
            </span>
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isPrinterConnected
                  ? 'bg-[#15803D]'
                  : savedPrinter
                  ? 'bg-[#C8943A]'
                  : 'bg-[#D4CBB8]'
              }`}
              aria-hidden="true"
            />
          </button>

          <PortalAppearanceWidget buttonClassName="h-9" />

          <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-[#E5DFD3]">
            <div className="w-8 h-8 rounded-lg bg-[#173D32] text-[#F7F4EE] flex items-center justify-center text-xs font-bold">
              {(user?.name ?? 'KS').substring(0, 2).toUpperCase()}
            </div>
            <span className="text-xs font-semibold text-[#1E1B18] max-w-[100px] truncate">
              {user?.name ?? 'Kasir'}
            </span>
          </div>
        </div>
      </header>

      {/* Main 2-Zone Full-Height POS Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row print:hidden">
        {/* Left Zone: Clean Menu Selection Area */}
        <main className="flex-1 min-w-0 lg:overflow-y-auto p-4 sm:p-6 flex flex-col gap-5">
          {/* Mobile Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="flex md:hidden items-center h-11 shrink-0 bg-white border border-[#E5DFD3] rounded-xl px-3.5 focus-within:border-[#173D32]"
          >
            <Search className="w-4 h-4 text-[#5C554C] mr-2.5 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu atau scan kode..."
              className="w-full bg-transparent border-0 p-0 text-sm text-[#1E1B18] placeholder:text-[#5C554C] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="p-0.5 text-[#5C554C]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {/* Flash & Offline Notifications */}
          {(flash?.success || flash?.error || offlineNotice) && (
            <div className="space-y-2 shrink-0">
              {offlineNotice && (
                <div
                  className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                    offlineNotice.ok
                      ? 'bg-[#FDF6E7] border-[#C8943A]/40 text-[#9A6B16]'
                      : 'bg-[#FEE2E2] border-[#B91C1C]/20 text-[#B91C1C]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{offlineNotice.text}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOfflineNotice(null)}
                    className="p-0.5 hover:opacity-70 cursor-pointer"
                    aria-label="Tutup pemberitahuan"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {flash?.success && (
                <div className="px-4 py-3 rounded-xl bg-[#E8F1ED] border border-[#173D32]/20 text-[#173D32] text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{flash.success}</span>
                </div>
              )}
              {flash?.error && (
                <div className="px-4 py-3 rounded-xl bg-[#FEE2E2] border border-[#B91C1C]/20 text-[#B91C1C] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{flash.error}</span>
                </div>
              )}
            </div>
          )}

          {/* Minimalist Horizontal Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto py-0.5 shrink-0 no-scrollbar">
            {categories.map((cat) => {
              const isSelected = activeFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveFilter(cat.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#173D32] text-white shadow-xs'
                      : 'bg-white text-[#5C554C] border border-[#E5DFD3] hover:border-[#173D32]/40 hover:text-[#1E1B18]'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-xs tabular-nums ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F2EDE4] text-[#5C554C]'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Clean Product Grid */}
          {filteredBarang.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-[#E5DFD3] text-center px-6">
              <UtensilsCrossed className="w-10 h-10 text-[#5C554C]/50 mb-3" />
              <p className="text-sm font-semibold text-[#1E1B18]">
                Menu tidak ditemukan
              </p>
              <p className="text-xs text-[#5C554C] mt-1">
                Coba kata kunci lain atau pilih kategori lainnya.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredBarang.map((barang) => {
                const inCart = cart.find((c) => c.id === barang.id);
                const qty = inCart?.qty ?? 0;
                const maxStok = Number(barang.stok_barang);
                const isLow = maxStok <= 5;

                return (
                  <article
                    key={barang.id}
                    role="button"
                    tabIndex={maxStok > 0 ? 0 : -1}
                    aria-disabled={maxStok === 0}
                    onClick={() => maxStok > qty && addToCart(barang)}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && maxStok > qty) {
                        e.preventDefault();
                        addToCart(barang);
                      }
                    }}
                    className={`group relative rounded-2xl border overflow-hidden flex flex-col justify-between transition-all duration-150 select-none ${
                      maxStok === 0
                        ? 'opacity-50 cursor-not-allowed bg-white border-[#E5DFD3]'
                        : qty > 0
                        ? 'bg-white border-[#173D32] ring-1 ring-[#173D32] shadow-sm cursor-pointer active:scale-[0.98]'
                        : 'bg-white border-[#E5DFD3] hover:border-[#173D32]/50 hover:shadow-sm cursor-pointer active:scale-[0.98]'
                    }`}
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-[4/3] bg-[#F2EDE4] overflow-hidden flex items-center justify-center">
                      {barang.gambar ? (
                        <img
                          src={`/storage/${barang.gambar}`}
                          alt={barang.nama_barang}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <UtensilsCrossed className="w-7 h-7 text-[#5C554C]/40" />
                      )}

                      {qty > 0 && (
                        <span
                          className="absolute top-2.5 right-2.5 min-w-[26px] h-[26px] px-1.5 rounded-full bg-[#173D32] text-white text-xs font-bold flex items-center justify-center shadow-md tabular-nums"
                          style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                        >
                          {qty}
                        </span>
                      )}

                      <span
                        className={`absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-xs font-semibold backdrop-blur-sm tabular-nums ${
                          isLow
                            ? 'bg-[#FAEDE7]/95 text-[#B85C38]'
                            : 'bg-white/90 text-[#5C554C]'
                        }`}
                      >
                        {formatNumber(maxStok)} porsi
                      </span>
                    </div>

                    {/* Content */}
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                      <h3 className="text-sm sm:text-sm font-semibold text-[#1E1B18] leading-snug line-clamp-2">
                        {barang.nama_barang}
                      </h3>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-sm font-bold text-[#173D32] tabular-nums whitespace-nowrap">
                          {formatRupiah(barang.harga_jual)}
                        </span>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              addToCart(barang);
                            }}
                            disabled={maxStok < 1}
                            aria-label={`Tambah ${barang.nama_barang}`}
                            className="w-8 h-8 rounded-lg bg-[#F2EDE4] text-[#173D32] hover:bg-[#173D32] hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        ) : (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 bg-[#FAF7F2] border border-[#E5DFD3] rounded-lg p-0.5"
                          >
                            <button
                              type="button"
                              onClick={() => updateCartQty(barang.id, -1)}
                              aria-label={`Kurangi ${barang.nama_barang}`}
                              className="w-7 h-7 rounded-md bg-white hover:bg-[#F2EDE4] text-[#1E1B18] flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={maxStok}
                              value={qty}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => {
                                const raw = e.target.value;
                                if (raw === '') return;
                                setCartQtyDirect(barang.id, parseInt(raw, 10));
                              }}
                              aria-label={`Jumlah ${barang.nama_barang}`}
                              className="w-9 bg-transparent text-xs font-bold text-[#1E1B18] tabular-nums text-center focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                            />
                            <button
                              type="button"
                              onClick={() => addToCart(barang)}
                              disabled={qty >= maxStok}
                              aria-label={`Tambah ${barang.nama_barang}`}
                              className="w-7 h-7 rounded-md bg-[#173D32] text-white hover:bg-[#1F5143] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>

        {/* Right Zone: Minimalist Order & Payment Panel */}
        <aside className="w-full lg:w-[400px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#E5DFD3] flex flex-col lg:h-full">
          {/* Panel Header */}
          <div className="px-5 py-4 border-b border-[#E5DFD3] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold text-[#1E1B18]">
                Ringkasan Pesanan
              </h2>
              <span
                className="px-2 py-0.5 rounded-full bg-[#F2EDE4] text-[#173D32] text-xs font-bold tabular-nums"
                style={{ fontFamily: "'Spline Sans Mono', monospace" }}
              >
                {totalQty}
              </span>
            </div>

            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C554C] hover:text-[#B91C1C] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Kosongkan
              </button>
            )}
          </div>

          {/* Compact Customer, Discount & Ongkir Row */}
          <div className="px-5 py-3 border-b border-[#E5DFD3] bg-[#FAF7F2] grid grid-cols-2 gap-2.5 shrink-0">
            <div className="relative col-span-2">
              <User className="w-3.5 h-3.5 text-[#5C554C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={form.data.nama_pelanggan}
                onChange={(e) => form.setData('nama_pelanggan', e.target.value)}
                placeholder="Nama pelanggan"
                aria-label="Nama Pelanggan"
                className="w-full h-9 pl-8 pr-2.5 rounded-xl border border-[#E5DFD3] bg-white text-xs font-medium text-[#1E1B18] focus:border-[#173D32] focus:outline-none"
                required
              />
            </div>
            <div className="relative">
              <Tag className="w-3.5 h-3.5 text-[#5C554C] absolute left-3 top-1/2 -translate-y-1/2 z-10" />
              <CurrencyInput
                showPrefix={false}
                value={form.data.diskon}
                onValueChange={(val) => form.setData('diskon', val || '0')}
                placeholder="Diskon (Rp)"
                aria-label="Diskon Rupiah"
                className="h-9 pl-8 pr-2.5 text-xs"
              />
            </div>
            <div className="relative">
              <Truck className="w-3.5 h-3.5 text-[#5C554C] absolute left-3 top-1/2 -translate-y-1/2 z-10" />
              <CurrencyInput
                showPrefix={false}
                value={form.data.ongkir}
                onValueChange={(val) => form.setData('ongkir', val || '0')}
                placeholder="Ongkir (Rp)"
                aria-label="Ongkos Kirim Rupiah"
                className="h-9 pl-8 pr-2.5 text-xs"
              />
            </div>
          </div>

          {/* Cart Items (Scrollable Middle) */}
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-3">
            {cart.length === 0 ? (
              <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center px-4">
                <div className="w-12 h-12 rounded-2xl bg-[#F7F4EE] border border-[#E5DFD3] flex items-center justify-center text-[#5C554C] mb-3">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-[#1E1B18]">
                  Keranjang masih kosong
                </p>
                <p className="text-xs text-[#5C554C] mt-1 max-w-[220px]">
                  Klik kartu menu di sebelah kiri untuk menambahkan ke pesanan.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#E5DFD3]/70">
                {cart.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#1E1B18] truncate">
                        {item.nama_barang}
                      </p>
                      <p className="text-xs text-[#5C554C] tabular-nums mt-0.5">
                        {formatRupiah(item.harga_jual)} × {item.qty}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center gap-1 bg-[#FAF7F2] border border-[#E5DFD3] rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -1)}
                          aria-label={`Kurangi ${item.nama_barang}`}
                          className="w-5 h-5 rounded bg-white hover:bg-[#F2EDE4] text-[#5C554C] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={item.stok_barang}
                          value={item.qty}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === '') return;
                            setCartQtyDirect(item.id, parseInt(raw, 10));
                          }}
                          aria-label={`Jumlah ${item.nama_barang}`}
                          className="w-9 bg-transparent text-xs font-bold text-[#1E1B18] tabular-nums text-center focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                        />
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, 1)}
                          disabled={item.qty >= item.stok_barang}
                          aria-label={`Tambah ${item.nama_barang}`}
                          className="w-5 h-5 rounded bg-white hover:bg-[#F2EDE4] text-[#173D32] flex items-center justify-center cursor-pointer disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs font-bold text-[#1E1B18] tabular-nums w-[76px] text-right">
                        {formatRupiah(item.harga_jual * item.qty)}
                      </span>

                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id, -item.qty)}
                        title="Hapus item"
                        className="p-1 rounded-md text-[#5C554C] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/50 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Checkout Dock (Pinned Bottom) */}
          <form
            onSubmit={handleCheckout}
            className="px-5 py-4 border-t border-[#E5DFD3] bg-[#FAF7F2] flex flex-col gap-3.5 shrink-0"
          >
            {/* Totals */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#5C554C]">
                <span>Subtotal</span>
                <span className="font-medium text-[#1E1B18] tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>

              {diskonNum > 0 && (
                <div className="flex items-center justify-between text-xs text-[#B85C38]">
                  <span>Diskon</span>
                  <span className="font-semibold tabular-nums">
                    -{formatRupiah(diskonNum)}
                  </span>
                </div>
              )}

              {ongkirNum > 0 && (
                <div className="flex items-center justify-between text-xs text-[#173D32]">
                  <span>Ongkir</span>
                  <span className="font-semibold tabular-nums">
                    +{formatRupiah(ongkirNum)}
                  </span>
                </div>
              )}

              <div className="flex items-baseline justify-between pt-2 border-t border-[#E5DFD3]">
                <span className="text-sm font-bold text-[#1E1B18]">
                  Total Bayar
                </span>
                <span className="text-2xl font-bold text-[#173D32] tabular-nums tracking-tight">
                  {formatRupiah(grandTotal)}
                </span>
              </div>
            </div>

            {/* Segmented Payment Toggle (Tunai / QRIS) */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F2EDE4] border border-[#E5DFD3]">
              {PAYMENT_METHODS.map(({ id, label, Icon }) => {
                const active = payMethod === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPayMethod(id)}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-[#173D32] shadow-xs'
                        : 'text-[#5C554C] hover:text-[#1E1B18]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tunai Input + Quick Denominations */}
            {payMethod === 'Tunai' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#5C554C]">Uang Diterima</span>
                  <span className="font-bold text-[#173D32] tabular-nums">
                    Kembali: {formatRupiah(kembalian)}
                  </span>
                </div>
                <CurrencyInput
                  value={form.data.uang_customer}
                  onValueChange={(val) => form.setData('uang_customer', val)}
                  placeholder="0"
                  className="font-bold"
                  required
                />
                {grandTotal > 0 && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { label: 'Pas', val: grandTotal },
                      { label: '20rb', val: 20000 },
                      { label: '50rb', val: 50000 },
                      { label: '100rb', val: 100000 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => form.setData('uang_customer', String(preset.val))}
                        className="py-1.5 rounded-lg bg-white border border-[#E5DFD3] hover:border-[#173D32] hover:text-[#173D32] text-xs font-semibold text-[#5C554C] transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Primary Checkout Button */}
            <button
              type="submit"
              disabled={
                cart.length === 0 ||
                submittingCheckout ||
                (payMethod === 'Tunai' && uangBayar < grandTotal)
              }
              className="w-full h-12 inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-[#173D32] hover:bg-[#1F5143] text-white text-sm font-semibold tabular-nums shadow-sm transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99]"
            >
              <ReceiptText className="w-4 h-4" />
              <span>
                {submittingCheckout
                  ? 'Memproses...'
                  : `Bayar Sekarang • ${formatRupiah(grandTotal)}`}
              </span>
            </button>
          </form>
        </aside>
      </div>

      {/* Modal Struk Pembayaran */}
      <Modal
        open={Boolean(receipt)}
        onClose={() => setReceipt(null)}
        title="Struk Transaksi Warung"
        maxWidth="max-w-md"
        variant="center"
      >
        {receipt && (
          <div className="space-y-4 text-xs">
            <div className="text-center border-b border-dashed border-[#E5DFD3] pb-3">
              <p className="font-bold text-base text-[#1E1B18]">
                {receipt.toko_nama}
              </p>
              {receipt.toko_alamat && (
                <p className="text-[#5C554C]">{receipt.toko_alamat}</p>
              )}
              {receipt.toko_nomor && (
                <p className="text-[#5C554C]">Telp/WA: {receipt.toko_nomor}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-y-1 gap-x-4 text-[#5C554C] border-b border-dashed border-[#E5DFD3] pb-3">
              <div>
                <span>No. Nota: </span>
                <span
                  className="font-semibold text-[#173D32]"
                  style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                >
                  {receipt.kode_transaksi}
                </span>
              </div>
              <div className="text-right">{receipt.created_at}</div>
              <div>
                <span>Pelanggan: </span>
                <span className="font-semibold text-[#1E1B18]">
                  {receipt.nama_pelanggan}
                </span>
              </div>
              <div className="text-right">
                <span>Kasir: </span>
                <span className="font-semibold text-[#1E1B18]">
                  {receipt.kasir_nama || 'Kasir'}
                </span>
              </div>
              <div className="col-span-2">
                <span>Metode Bayar: </span>
                <span className="px-2 py-0.5 rounded-full bg-[#E8F1ED] text-[#173D32] font-semibold">
                  {receipt.metode_pembayaran || 'Tunai'}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto border-b border-dashed border-[#E5DFD3] pb-3">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-xs uppercase text-[#5C554C] border-b border-[#E5DFD3]">
                    <th className="py-1.5 font-semibold">Menu</th>
                    <th className="py-1.5 font-semibold text-center">Qty</th>
                    <th className="py-1.5 font-semibold text-right">Harga</th>
                    <th className="py-1.5 font-semibold text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD3]/50">
                  {receipt.items?.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2 pr-2 font-medium text-[#1E1B18]">
                        {it.nama_barang}
                      </td>
                      <td className="py-2 px-1 text-center tabular-nums">
                        {it.qty}
                      </td>
                      <td className="py-2 px-1 text-right tabular-nums text-[#5C554C]">
                        {formatRupiah(it.harga)}
                      </td>
                      <td className="py-2 pl-1 text-right font-semibold tabular-nums text-[#1E1B18]">
                        {formatRupiah(it.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[#5C554C]">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatRupiah(receipt.subtotal ?? receipt.grand_total)}
                </span>
              </div>
              {receipt.diskon > 0 && (
                <div className="flex justify-between text-[#B85C38]">
                  <span>Diskon</span>
                  <span className="tabular-nums">
                    -{formatRupiah(receipt.diskon)}
                  </span>
                </div>
              )}
              {Number(receipt.ongkir) > 0 && (
                <div className="flex justify-between text-[#173D32]">
                  <span>Ongkir</span>
                  <span className="tabular-nums">
                    +{formatRupiah(receipt.ongkir)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm text-[#1E1B18] pt-1.5 border-t border-[#E5DFD3]">
                <span>TOTAL BAYAR</span>
                <span className="tabular-nums text-[#173D32]">
                  {formatRupiah(receipt.grand_total)}
                </span>
              </div>
              <div className="flex justify-between text-[#5C554C]">
                <span>Dibayar</span>
                <span className="tabular-nums">
                  {formatRupiah(receipt.uang_customer)}
                </span>
              </div>
              <div className="flex justify-between text-[#173D32] font-semibold">
                <span>Kembali</span>
                <span className="tabular-nums">
                  {formatRupiah(receipt.kembalian)}
                </span>
              </div>
            </div>

            <div className="text-center text-xs text-[#5C554C] pt-2 border-t border-dashed border-[#E5DFD3]">
              <p>Terima kasih telah memesan di Pawon Tantia</p>
            </div>

            {printerStatus && (
              <div
                className={`p-2.5 rounded-xl text-xs font-medium print:hidden ${
                  printerStatus.ok
                    ? 'bg-[#E8F1ED] text-[#173D32]'
                    : 'bg-[#FEE2E2] text-[#B91C1C]'
                }`}
              >
                {printerStatus.text}
              </div>
            )}

            <button
              type="button"
              onClick={() => handlePrintThermal(receipt)}
              disabled={printingThermal}
              className="w-full h-10 inline-flex items-center justify-center gap-2 px-3 text-xs font-semibold text-white bg-[#173D32] hover:bg-[#1F5143] rounded-xl cursor-pointer disabled:opacity-50 print:hidden transition-colors"
            >
              <Printer className="w-4 h-4" />
              {printingThermal ? 'Mencetak...' : 'Cetak Thermal'}
            </button>
          </div>
        )}
      </Modal>

      {/* Modal Hubungkan Printer Thermal (Bluetooth BLE + localStorage) */}
      <Modal
        open={printerModalOpen}
        onClose={() => setPrinterModalOpen(false)}
        title="Printer Thermal Bluetooth"
        maxWidth="max-w-md"
        variant="center"
      >
        <div className="space-y-4 text-sm">
          {savedPrinter && (
            <div className="p-3.5 rounded-2xl bg-[#E8F1ED] border border-[#173D32]/25 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#173D32]">
                  Printer Tersimpan di Browser
                </p>
                <p className="text-sm font-bold text-[#1E1B18] truncate">
                  {savedPrinter.name}
                </p>
                <p className="text-xs text-[#5C554C]">
                  Status: {isPrinterConnected ? 'Terhubung' : 'Siap disambungkan'}
                </p>
              </div>
              {!isPrinterConnected && (
                <button
                  type="button"
                  onClick={handleReconnectSaved}
                  className="px-3 py-1.5 rounded-xl bg-[#173D32] hover:bg-[#1F5143] text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  Sambungkan
                </button>
              )}
            </div>
          )}

          <div className="space-y-3 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DFD3]">
            <p className="text-xs text-[#5C554C]">
              Sandingkan printer thermal Bluetooth (58mm/80mm). Data perangkat disimpan di browser (
              <code className="font-mono">localStorage</code>).
            </p>
            <p className="text-xs text-[#5C554C]">
              Tips Chrome: Agar tersambung otomatis tanpa pilih ulang setelah refresh halaman, aktifkan{' '}
              <code className="font-mono text-[#173D32]">
                chrome://flags/#enable-web-bluetooth-new-permissions-backend
              </code>
              .
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleConnectBle}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#173D32] hover:bg-[#1F5143] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                {savedPrinter ? 'Ganti Printer Bluetooth' : 'Scan & Hubungkan Bluetooth'}
              </button>
              {savedPrinter && (
                <button
                  type="button"
                  onClick={handleDisconnectPrinter}
                  className="py-2.5 px-3 rounded-xl bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA] text-xs font-semibold cursor-pointer transition-colors"
                >
                  Hapus
                </button>
              )}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#1E1B18] cursor-pointer">
            <input
              type="checkbox"
              checked={autoPrint}
              onChange={(e) => {
                const val = e.target.checked;
                setAutoPrint(val);
                localStorage.setItem('pawon_printer_autoprint', val ? '1' : '0');
              }}
              className="rounded border-[#E5DFD3] text-[#173D32]"
            />
            <span>Otomatis cetak struk thermal setelah pembayaran berhasil</span>
          </label>

          {printerStatus && (
            <div
              className={`p-3 rounded-xl text-xs font-medium ${
                printerStatus.ok
                  ? 'bg-[#E8F1ED] text-[#173D32]'
                  : 'bg-[#FEE2E2] text-[#B91C1C]'
              }`}
            >
              {printerStatus.text}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E5DFD3]">
            <button
              type="button"
              onClick={handleTestPrint}
              disabled={!isPrinterConnected || printingThermal}
              className="px-4 py-2 rounded-xl border border-[#173D32] text-[#173D32] hover:bg-[#E8F1ED] text-xs font-semibold disabled:opacity-40 cursor-pointer transition-colors"
            >
              {printingThermal ? 'Mencetak...' : 'Tes Cetak'}
            </button>
            <button
              type="button"
              onClick={() => setPrinterModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-[#F2EDE4] text-[#1E1B18] hover:bg-[#E8E0D2] text-xs font-semibold cursor-pointer transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

Kasir.layout = (page) => page;
