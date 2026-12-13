import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import { formatNumber, formatRupiah } from '@/Utils/format';
import {
  clearSavedBluetoothPrinter,
  connectBluetoothPrinter,
  getSavedBluetoothPrinter,
  reconnectSavedBluetoothPrinter,
  writeEscPosToBluetooth,
} from '@/Utils/thermalPrinter';

const PAYMENT_METHODS = [
  { id: 'Tunai', label: 'Tunai', icon: 'payments' },
  { id: 'QRIS', label: 'QRIS', icon: 'qr_code_scanner' },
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
  const [autoPrint, setAutoPrint] = useState(() => localStorage.getItem('pawon_printer_autoprint') === '1');
  const [printerStatus, setPrinterStatus] = useState(null);
  const [printingThermal, setPrintingThermal] = useState(false);

  const isPrinterConnected = Boolean(blePrinter);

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
      setPrinterStatus({ ok: false, text: err.message || 'Gagal menghubungkan printer Bluetooth.' });
    }
  };

  const handleReconnectSaved = async () => {
    setPrinterStatus(null);
    try {
      if (savedPrinter?.id) {
        const conn = await reconnectSavedBluetoothPrinter(savedPrinter);
        if (conn) {
          setBlePrinter(conn);
          setPrinterStatus({ ok: true, text: `Terhubung kembali ke "${savedPrinter.name}".` });
          return conn;
        }
      }
      const ble = await connectBluetoothPrinter(savedPrinter?.name);
      setBlePrinter(ble);
      setSavedPrinter(ble.saved);
      setPrinterStatus({ ok: true, text: `Terhubung ke "${ble.saved.name}".` });
      return ble;
    } catch (err) {
      setPrinterStatus({ ok: false, text: err.message || 'Gagal menyambung ulang printer.' });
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
    setPrinterStatus({ ok: true, text: 'Data printer dihapus dari perangkat ini.' });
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
        setPrinterStatus({ ok: false, text: 'Silakan hubungkan printer Bluetooth terlebih dahulu.' });
        return;
      }
      await writeEscPosToBluetooth(activeConn, data);
      setPrinterStatus({ ok: true, text: 'Struk berhasil dicetak ke printer Bluetooth.' });
    } catch (err) {
      setPrinterStatus({ ok: false, text: err.message || 'Gagal mencetak struk thermal.' });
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
      items: [{ nama_barang: 'Paket Tes Catering', qty: 1, harga: 25000, subtotal: 25000 }],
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
    return listBarang.filter((b) => {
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
  }, [listBarang, search, activeFilter]);

  const totalQty = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.harga_jual * item.qty, 0),
    [cart]
  );

  const diskonNum = Math.max(0, Number(form.data.diskon || 0));
  const grandTotal = Math.max(0, subtotal - diskonNum);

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

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;
    const exactMatch = listBarang.find(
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

  const handleCheckout = (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    form.transform((data) => ({
      ...data,
      metode_pembayaran: payMethod,
      uang_customer:
        payMethod === 'Tunai' ? data.uang_customer : String(grandTotal),
      items: cart.map((c) => ({
        barang_id: c.id,
        jumlah_barang: c.qty,
      })),
    }));

    form.post('/kasir', {
      preserveScroll: true,
      onSuccess: () => {
        setCart([]);
        form.setData({
          toko_id: activeTokoId,
          nama_pelanggan: 'Umum',
          diskon: '0',
          uang_customer: '',
          items: [],
        });
      },
    });
  };

  const activeToko = listToko.find(
    (t) => String(t.id) === String(activeTokoId)
  );

  const categories = [
    {
      id: 'all',
      name: 'Semua',
      count: listBarang.length,
      icon: 'dinner_dining',
      iconColor: 'text-[#00655A]',
    },
    ...listKategori.map((k) => ({
      id: String(k.id),
      name: k.nama_kategori,
      count: listBarang.filter((b) => String(b.kategori_id) === String(k.id)).length,
      icon: k.ikon || 'restaurant',
      iconColor: 'text-[#00655A]',
    })),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAF8] text-[#181D1B]">
      <Head title="Kasir POS — Pawon Tantia" />

      {/* Main 2-Zone Full-Page POS Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row print:hidden">
        {/* Zone 1: Center Main POS Area */}
        <main className="flex-1 min-w-0 p-5 sm:p-6 flex flex-col gap-6">
          {(flash?.success || flash?.error) && (
            <div>
              {flash?.success && (
                <div className="p-3 rounded-[8px] bg-[#CBECE6] border border-[#00655A] text-[#181D1B] text-xs font-medium flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00655A] text-lg">
                    check_circle
                  </span>
                  <span>{flash.success}</span>
                </div>
              )}
              {flash?.error && (
                <div className="p-3 rounded-[8px] bg-[#FFDAD6] border border-[#BA1A1A] text-[#93000A] text-xs font-medium flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#BA1A1A] text-lg">
                    error
                  </span>
                  <span>{flash.error}</span>
                </div>
              )}
            </div>
          )}

          {/* Section 1: Daftar Menu & Kategori */}
          <section className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-white border border-[#D5DDD9] text-[#3E4946] hover:border-[#00655A] hover:text-[#00655A] transition-colors"
                  title="Kembali ke Dashboard"
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">
                    arrow_back
                  </span>
                </Link>
                <div>
                  <h1
                    className="text-2xl font-bold text-[#181D1B] tracking-tight leading-none"
                    style={{ fontFamily: "'Red Hat Text', sans-serif" }}
                  >
                    Daftar Menu Catering
                  </h1>
                  <span className="text-xs font-medium text-[#3E4946] tabular-nums">
                    {activeToko?.nama_toko ?? 'Pawon Tantia'} • {filteredBarang.length} menu tersedia
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <form
                  onSubmit={handleSearchSubmit}
                  role="search"
                  className="flex items-center w-full sm:w-64 bg-white border border-[#D5DDD9] rounded-[8px] px-3 py-1.5 focus-within:border-[#00655A] transition-colors duration-120"
                >
                  <span
                    className="material-symbols-outlined text-lg text-[#3E4946] mr-2"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Cari menu atau kode"
                    placeholder="Cari menu atau scan kode..."
                    className="w-full bg-transparent border-0 p-0 text-sm text-[#181D1B] placeholder:text-[#3E4946] focus:outline-none focus:ring-0"
                    autoFocus
                  />
                </form>

                {!isKasir && (
                  <select
                    value={activeTokoId}
                    onChange={(e) => handleTokoChange(e.target.value)}
                    className="px-3 py-1.5 rounded-[8px] border border-[#D5DDD9] bg-white text-xs font-semibold text-[#181D1B] focus:border-[#00655A] focus:outline-none"
                  >
                    {listToko.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nama_toko}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => setPrinterModalOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                    isPrinterConnected || savedPrinter
                      ? 'bg-[#E7F3EF] border-[#00655A] text-[#00655A]'
                      : 'bg-white border-[#D5DDD9] text-[#3E4946] hover:border-[#00655A] hover:text-[#00655A]'
                  }`}
                >
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    bluetooth
                  </span>
                  <span className="hidden sm:inline">
                    {isPrinterConnected
                      ? savedPrinter?.name || 'Printer Terhubung'
                      : savedPrinter
                      ? `${savedPrinter.name} (Tersimpan)`
                      : 'Hubungkan Printer'}
                  </span>
                  {isPrinterConnected && (
                    <span className="w-2 h-2 rounded-full bg-[#15803D]" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Category Selector Cards */}
            <div className="flex flex-wrap gap-2.5">
              {categories.map((cat) => {
                const isSelected = activeFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveFilter(cat.id)}
                    className={`min-w-[130px] px-3 py-2.5 rounded-[12px] border flex items-center gap-2.5 text-left transition-colors duration-120 cursor-pointer ${
                      isSelected
                        ? 'bg-[#E7F3EF] border-[#00655A]'
                        : 'bg-white border-[#D5DDD9] hover:border-[#00655A]/50'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-white' : 'bg-[#F0F4F2]'
                      } ${cat.iconColor}`}
                    >
                      <span className="material-symbols-outlined text-base" aria-hidden="true">
                        {cat.icon}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#181D1B] truncate">
                        {cat.name}
                      </p>
                      <p className="text-[11px] font-medium text-[#3E4946] tabular-nums">
                        {cat.count} item
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 4-Column Menu Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
              {filteredBarang.length === 0 ? (
                <div className="col-span-full bg-white rounded-[12px] border border-[#D5DDD9] p-12 text-center text-sm text-[#3E4946]">
                  Tidak ada menu catering tersedia.
                </div>
              ) : (
                filteredBarang.map((barang) => {
                  const inCart = cart.find((c) => c.id === barang.id);
                  const qty = inCart?.qty ?? 0;
                  const maxStok = Number(barang.stok_barang);

                  return (
                    <article
                      key={barang.id}
                      className={`h-full p-3.5 rounded-[12px] border flex flex-col justify-between gap-3 transition-colors duration-120 ${
                        qty > 0
                          ? 'bg-[#E7F3EF] border-[#00655A]'
                          : 'bg-white border-[#D5DDD9] hover:border-[#00655A]/50'
                      }`}
                    >
                      <div className="flex flex-col gap-3">
                        <div className="w-full aspect-square rounded-[8px] bg-[#F0F4F2] overflow-hidden flex items-center justify-center">
                          {barang.gambar ? (
                            <img
                              src={`/storage/${barang.gambar}`}
                              alt={barang.nama_barang}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span
                              className="material-symbols-outlined text-4xl text-[#6E7976]/50"
                              aria-hidden="true"
                            >
                              restaurant
                            </span>
                          )}
                        </div>

                        <header className="flex flex-col gap-0.5">
                          <span className="text-xs font-medium text-[#3E4946] tabular-nums">
                            {formatNumber(maxStok)} porsi tersedia
                          </span>
                          <h3 className="text-[15px] font-semibold text-[#181D1B] leading-snug line-clamp-2">
                            {barang.nama_barang}
                          </h3>
                        </header>
                      </div>

                      <footer className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-sm font-semibold text-[#181D1B] tabular-nums whitespace-nowrap">
                          {formatRupiah(barang.harga_jual)}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateCartQty(barang.id, -1)}
                            disabled={qty === 0}
                            aria-label={`Kurangi ${barang.nama_barang}`}
                            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 ${
                              qty > 0
                                ? 'bg-white border-[#D5DDD9] text-[#181D1B] hover:bg-[#E5E9E7]'
                                : 'bg-[#F0F4F2] border-[#D5DDD9] text-[#3E4946]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-sm">
                              remove
                            </span>
                          </button>

                          <span
                            className="text-xs font-medium text-[#181D1B] tabular-nums min-w-[16px] text-center"
                            style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                          >
                            {qty}
                          </span>

                          <button
                            type="button"
                            onClick={() => addToCart(barang)}
                            disabled={qty >= maxStok}
                            aria-label={`Tambah ${barang.nama_barang}`}
                            className="w-7 h-7 rounded-full bg-[#E7F3EF] text-[#00655A] border border-[#00655A]/40 flex items-center justify-center hover:bg-[#00655A] hover:text-white transition-colors duration-120 cursor-pointer disabled:opacity-40"
                          >
                            <span className="material-symbols-outlined text-sm">
                              add
                            </span>
                          </button>
                        </div>
                      </footer>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </main>

        {/* Zone 2: Right Order & Payment Summary Panel (360px) */}
        <aside className="w-full lg:w-[370px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#D5DDD9] lg:sticky lg:top-0 lg:h-screen flex flex-col">
          {/* Panel Header */}
          <div className="px-5 py-4 border-b border-[#D5DDD9] flex items-center justify-between shrink-0">
            <h2
              className="text-lg font-bold text-[#181D1B]"
              style={{ fontFamily: "'Red Hat Text', sans-serif" }}
            >
              Ringkasan Pesanan
            </h2>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="px-2.5 py-1 rounded-full bg-[#FFDAD6]/60 text-[#BA1A1A] hover:bg-[#FFDAD6] text-xs font-semibold transition-colors cursor-pointer"
              >
                Kosongkan
              </button>
            )}
          </div>

          {/* Customer & Discount */}
          <div className="px-5 py-3.5 border-b border-[#D5DDD9] bg-[#F6FAF8]/60 grid grid-cols-2 gap-3 shrink-0">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#3E4946] mb-1">
                Pelanggan
              </label>
              <input
                type="text"
                value={form.data.nama_pelanggan}
                onChange={(e) =>
                  form.setData('nama_pelanggan', e.target.value)
                }
                className="w-full px-3 py-1.5 rounded-[8px] border border-[#D5DDD9] bg-white text-sm text-[#181D1B] focus:border-[#00655A] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#3E4946] mb-1">
                Diskon (Rp)
              </label>
              <input
                type="number"
                min="0"
                value={form.data.diskon}
                onChange={(e) => form.setData('diskon', e.target.value)}
                className="w-full px-3 py-1.5 rounded-[8px] border border-[#D5DDD9] bg-white text-sm text-[#181D1B] tabular-nums focus:border-[#00655A] focus:outline-none"
              />
            </div>
          </div>

          {/* Ordered Items List (Scrollable middle area) */}
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3
                className="text-sm font-semibold text-[#181D1B]"
                style={{ fontFamily: "'Red Hat Text', sans-serif" }}
              >
                Item Pesanan
              </h3>
              <span
                className="px-2 py-0.5 rounded-full bg-[#E7F3EF] text-[#00655A] text-xs font-semibold tabular-nums"
                style={{ fontFamily: "'Spline Sans Mono', monospace" }}
              >
                {String(totalQty).padStart(2, '0')} item
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 text-center rounded-[12px] bg-[#F6FAF8] border border-dashed border-[#D5DDD9] px-4">
                <span className="material-symbols-outlined text-3xl text-[#6E7976]/60 mb-1.5">
                  shopping_bag
                </span>
                <p className="text-xs text-[#3E4946]">
                  Belum ada menu dipilih. Tekan tombol <strong>+</strong> pada kartu menu.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#D5DDD9]/60">
                {cart.map((item) => (
                  <li
                    key={item.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-sm group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="px-1.5 py-0.5 rounded bg-[#F0F4F2] text-xs font-semibold text-[#00655A] tabular-nums shrink-0"
                        style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                      >
                        {item.qty}x
                      </span>
                      <span className="text-[#181D1B] font-medium truncate">
                        {item.nama_barang}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-semibold text-[#181D1B] tabular-nums text-xs sm:text-sm">
                        {formatRupiah(item.harga_jual * item.qty)}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id, -item.qty)}
                        title="Hapus item"
                        className="p-0.5 rounded text-[#6E7976] hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/50 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-base">
                          close
                        </span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Payment Summary & Checkout Action (Pinned bottom) */}
          <form
            onSubmit={handleCheckout}
            className="px-5 py-4 border-t border-[#D5DDD9] bg-[#F6FAF8]/50 flex flex-col gap-3.5 shrink-0"
          >
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex items-center justify-between text-xs text-[#3E4946]">
                <span>Subtotal</span>
                <span className="text-[#181D1B] font-medium tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>

              {diskonNum > 0 && (
                <div className="flex items-center justify-between text-xs text-[#BA1A1A]">
                  <span>Diskon</span>
                  <span className="tabular-nums">-{formatRupiah(diskonNum)}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#D5DDD9]">
                <span
                  className="text-sm font-bold text-[#181D1B]"
                  style={{ fontFamily: "'Red Hat Text', sans-serif" }}
                >
                  Total Bayar
                </span>
                <span
                  className="text-xl font-bold text-[#00655A] tabular-nums"
                  style={{ fontFamily: "'Red Hat Text', sans-serif" }}
                >
                  {formatRupiah(grandTotal)}
                </span>
              </div>
            </div>

            {/* Metode Pembayaran */}
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((pm) => {
                const active = payMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPayMethod(pm.id)}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-[8px] border text-xs font-medium transition-colors duration-120 cursor-pointer ${
                      active
                        ? 'bg-[#E7F3EF] border-[#00655A] text-[#00655A] font-semibold'
                        : 'bg-white border-[#D5DDD9] text-[#3E4946] hover:bg-[#F0F4F2]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-base">
                      {pm.icon}
                    </span>
                    <span>{pm.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Nominal Tunai (jika metode Tunai) */}
            {payMethod === 'Tunai' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-medium text-[#3E4946]">
                    Uang Diterima (Rp)
                  </label>
                  <span className="font-semibold text-[#00655A] tabular-nums">
                    Kembali: {formatRupiah(kembalian)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={form.data.uang_customer}
                    onChange={(e) =>
                      form.setData('uang_customer', e.target.value)
                    }
                    placeholder="Nominal tunai..."
                    className="flex-1 px-3 py-2 rounded-[8px] border border-[#D5DDD9] bg-white text-sm font-semibold text-[#181D1B] tabular-nums focus:border-[#00655A] focus:outline-none"
                    required
                  />
                  {grandTotal > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        form.setData('uang_customer', String(grandTotal))
                      }
                      className="px-3 py-2 rounded-[8px] bg-[#E7F3EF] border border-[#00655A]/30 hover:bg-[#00655A] hover:text-white text-xs font-semibold text-[#00655A] transition-colors cursor-pointer shrink-0"
                    >
                      Pas
                    </button>
                  )}
                </div>
                {grandTotal > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'Rp 20rb', val: 20000 },
                      { label: 'Rp 50rb', val: 50000 },
                      { label: 'Rp 100rb', val: 100000 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          form.setData('uang_customer', String(preset.val))
                        }
                        className="px-2.5 py-1 rounded-full bg-white border border-[#D5DDD9] hover:border-[#00655A] text-[11px] font-medium text-[#181D1B] cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Primary Pay CTA */}
            <button
              type="submit"
              disabled={
                cart.length === 0 ||
                form.processing ||
                (payMethod === 'Tunai' && uangBayar < grandTotal)
              }
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[8px] bg-[#00655A] hover:bg-[#158073] text-white text-sm font-semibold tabular-nums transition-colors duration-120 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                receipt_long
              </span>
              <span>
                {form.processing
                  ? 'Memproses...'
                  : `Bayar Sekarang — ${formatRupiah(grandTotal)}`}
              </span>
            </button>
          </form>
        </aside>
      </div>

      {/* Modal Struk Pembayaran */}
      <Modal
        open={Boolean(receipt)}
        onClose={() => setReceipt(null)}
        title="Struk Transaksi Catering"
        maxWidth="max-w-md"
      >
        {receipt && (
          <div className="space-y-4 text-xs">
            <div className="text-center border-b border-dashed border-[#D5DDD9] pb-3">
              <p className="font-bold text-base text-[#181D1B]">
                {receipt.toko_nama}
              </p>
              {receipt.toko_alamat && (
                <p className="text-[#3E4946]">{receipt.toko_alamat}</p>
              )}
              {receipt.toko_nomor && (
                <p className="text-[#3E4946]">Telp/WA: {receipt.toko_nomor}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-y-1 gap-x-4 text-[#3E4946] border-b border-dashed border-[#D5DDD9] pb-3">
              <div>
                <span>No. Nota: </span>
                <span
                  className="font-semibold text-[#00655A]"
                  style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                >
                  {receipt.kode_transaksi}
                </span>
              </div>
              <div className="text-right">{receipt.created_at}</div>
              <div>
                <span>Pelanggan: </span>
                <span className="font-semibold text-[#181D1B]">
                  {receipt.nama_pelanggan}
                </span>
              </div>
              <div className="text-right">
                <span>Kasir: </span>
                <span className="font-semibold text-[#181D1B]">
                  {receipt.kasir_nama || 'Kasir'}
                </span>
              </div>
              <div className="col-span-2">
                <span>Metode Bayar: </span>
                <span className="px-2 py-0.5 rounded-full bg-[#E7F3EF] text-[#00655A] font-semibold">
                  {receipt.metode_pembayaran || 'Tunai'}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto border-b border-dashed border-[#D5DDD9] pb-3">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-[11px] uppercase text-[#3E4946] border-b border-[#D5DDD9]">
                    <th className="py-1.5 font-semibold">Menu</th>
                    <th className="py-1.5 font-semibold text-center">Qty</th>
                    <th className="py-1.5 font-semibold text-right">Harga</th>
                    <th className="py-1.5 font-semibold text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DDD9]/50">
                  {receipt.items?.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2 pr-2 font-medium text-[#181D1B]">
                        {it.nama_barang}
                      </td>
                      <td className="py-2 px-1 text-center tabular-nums">
                        {it.qty}
                      </td>
                      <td className="py-2 px-1 text-right tabular-nums text-[#3E4946]">
                        {formatRupiah(it.harga)}
                      </td>
                      <td className="py-2 pl-1 text-right font-semibold tabular-nums text-[#181D1B]">
                        {formatRupiah(it.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[#3E4946]">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatRupiah(receipt.subtotal ?? receipt.grand_total)}
                </span>
              </div>
              {receipt.diskon > 0 && (
                <div className="flex justify-between text-[#BA1A1A]">
                  <span>Diskon</span>
                  <span className="tabular-nums">
                    -{formatRupiah(receipt.diskon)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm text-[#181D1B] pt-1.5 border-t border-[#D5DDD9]">
                <span>TOTAL BAYAR</span>
                <span className="tabular-nums text-[#00655A]">
                  {formatRupiah(receipt.grand_total)}
                </span>
              </div>
              <div className="flex justify-between text-[#3E4946]">
                <span>Dibayar</span>
                <span className="tabular-nums">
                  {formatRupiah(receipt.uang_customer)}
                </span>
              </div>
              <div className="flex justify-between text-[#00655A] font-semibold">
                <span>Kembali</span>
                <span className="tabular-nums">
                  {formatRupiah(receipt.kembalian)}
                </span>
              </div>
            </div>

            <div className="text-center text-[11px] text-[#6E7976] pt-2 border-t border-dashed border-[#D5DDD9]">
              <p>Terima kasih telah memesan di Pawon Tantia</p>
              <p>@pawontantia.id</p>
            </div>

            {printerStatus && (
              <div
                className={`p-2.5 rounded-[8px] text-xs font-medium print:hidden ${
                  printerStatus.ok
                    ? 'bg-[#CBECE6] text-[#00655A]'
                    : 'bg-[#FFDAD6] text-[#93000A]'
                }`}
              >
                {printerStatus.text}
              </div>
            )}

            <button
              type="button"
              onClick={() => handlePrintThermal(receipt)}
              disabled={printingThermal}
              className="w-full py-2.5 px-3 text-xs font-sans font-semibold text-white bg-[#00655A] hover:bg-[#158073] rounded-[8px] cursor-pointer disabled:opacity-50 print:hidden"
            >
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
      >
        <div className="space-y-4 text-sm">
          {savedPrinter && (
            <div className="p-3.5 rounded-[12px] bg-[#E7F3EF] border border-[#00655A]/30 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#00655A]">
                  Printer Tersimpan di Browser
                </p>
                <p className="text-sm font-bold text-[#181D1B] truncate">
                  {savedPrinter.name}
                </p>
                <p className="text-[11px] text-[#3E4946]">
                  Status: {isPrinterConnected ? 'Terhubung' : 'Siap disambungkan'}
                </p>
              </div>
              {!isPrinterConnected && (
                <button
                  type="button"
                  onClick={handleReconnectSaved}
                  className="px-3 py-1.5 rounded-[8px] bg-[#00655A] hover:bg-[#158073] text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  Sambungkan
                </button>
              )}
            </div>
          )}

          <div className="space-y-3 p-4 rounded-[12px] bg-[#F6FAF8] border border-[#D5DDD9]">
            <p className="text-xs text-[#3E4946]">
              Sandingkan printer thermal Bluetooth (58mm/80mm). Data perangkat disimpan di browser (<code className="font-mono">localStorage</code>).
            </p>
            <p className="text-[11px] text-[#6E7976]">
              Tips Chrome: Agar tersambung otomatis tanpa pilih ulang setelah refresh halaman, aktifkan{' '}
              <code className="font-mono text-[#00655A]">chrome://flags/#enable-web-bluetooth-new-permissions-backend</code>.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleConnectBle}
                className="flex-1 py-2 px-3 rounded-[8px] bg-[#00655A] hover:bg-[#158073] text-white text-xs font-semibold cursor-pointer"
              >
                {savedPrinter ? 'Ganti Printer Bluetooth' : 'Scan & Hubungkan Bluetooth'}
              </button>
              {savedPrinter && (
                <button
                  type="button"
                  onClick={handleDisconnectPrinter}
                  className="py-2 px-3 rounded-[8px] bg-[#FFDAD6] text-[#93000A] text-xs font-semibold cursor-pointer"
                >
                  Hapus
                </button>
              )}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#181D1B] cursor-pointer">
            <input
              type="checkbox"
              checked={autoPrint}
              onChange={(e) => {
                const val = e.target.checked;
                setAutoPrint(val);
                localStorage.setItem('pawon_printer_autoprint', val ? '1' : '0');
              }}
              className="rounded border-[#D5DDD9] text-[#00655A]"
            />
            <span>Otomatis cetak struk thermal setelah pembayaran berhasil</span>
          </label>

          {printerStatus && (
            <div
              className={`p-3 rounded-[8px] text-xs font-medium ${
                printerStatus.ok
                  ? 'bg-[#CBECE6] text-[#00655A]'
                  : 'bg-[#FFDAD6] text-[#93000A]'
              }`}
            >
              {printerStatus.text}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#D5DDD9]">
            <button
              type="button"
              onClick={handleTestPrint}
              disabled={!isPrinterConnected || printingThermal}
              className="px-4 py-2 rounded-[8px] border border-[#00655A] text-[#00655A] hover:bg-[#E7F3EF] text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              {printingThermal ? 'Mencetak...' : 'Tes Cetak'}
            </button>
            <button
              type="button"
              onClick={() => setPrinterModalOpen(false)}
              className="px-4 py-2 rounded-[8px] bg-[#F0F4F2] text-[#181D1B] text-xs font-semibold cursor-pointer"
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
