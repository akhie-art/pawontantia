import { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Loader2, Printer } from 'lucide-react';
import PageHeader from '../Components/PageHeader';
import CurrencyInput from '../Components/CurrencyInput';
import Modal from '../Components/Modal';
import ConfirmModal from '../Components/ConfirmModal';
import Pagination from '../Components/Pagination';
import CustomSelect from '../Components/ui/select';
import CustomDatePicker from '../Components/ui/date-picker';
import { usePermission } from '../Utils/usePermission';
import { formatDateTime, formatNumber, formatRupiah } from '../Utils/format';
import {
  connectBluetoothPrinter,
  getSavedBluetoothPrinter,
  reconnectSavedBluetoothPrinter,
  writeEscPosToBluetooth,
} from '../Utils/thermalPrinter';

export default function Penjualan({
  penjualans,
  notaGroups = {},
  listToko = [],
  listBarang = [],
  isKasir,
  filters,
}) {
  const { auth } = usePage().props;
  const { can } = usePermission();
  const [blePrinter, setBlePrinter] = useState(null);
  const [printingThermal, setPrintingThermal] = useState(false);
  const [thermalStatus, setThermalStatus] = useState(null);
  const [search, setSearch] = useState(filters.search ?? '');
  const [perPage, setPerPage] = useState(filters.perPage ?? 10);
  const [tokoId, setTokoId] = useState(filters.toko_id ?? '');
  const [tanggalAwal, setTanggalAwal] = useState(filters.tanggal_awal ?? '');
  const [tanggalAkhir, setTanggalAkhir] = useState(filters.tanggal_akhir ?? '');
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [notaItem, setNotaItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const defaultToko = isKasir && listToko[0] ? String(listToko[0].id) : '';

  const form = useForm({
    toko_id: defaultToko,
    nama_pelanggan: 'Umum',
    uang_customer: '',
    diskon: '0',
    metode_pembayaran: 'Tunai',
    items: [{ barang_id: '', jumlah_barang: 1 }],
  });

  const rows = penjualans?.data ?? [];

  const availableBarang = useMemo(() => {
    if (!form.data.toko_id) return listBarang;
    return listBarang.filter((b) => String(b.toko_id) === String(form.data.toko_id));
  }, [listBarang, form.data.toko_id]);

  const subtotal = useMemo(() => {
    return form.data.items.reduce((sum, item) => {
      const b = listBarang.find((x) => String(x.id) === String(item.barang_id));
      const harga = Number(b?.harga_jual ?? 0);
      const qty = Number(item.jumlah_barang ?? 0);
      return sum + harga * qty;
    }, 0);
  }, [form.data.items, listBarang]);

  const grandTotal = Math.max(0, subtotal - Number(form.data.diskon ?? 0));
  const kembalian = Math.max(0, Number(form.data.uang_customer ?? 0) - grandTotal);

  const applyFilters = (next = {}) => {
    router.get(
      '/penjualan',
      {
        search: next.search ?? search,
        perPage: next.perPage ?? perPage,
        toko_id: next.toko_id ?? tokoId,
        tanggal_awal: next.tanggal_awal ?? tanggalAwal,
        tanggal_akhir: next.tanggal_akhir ?? tanggalAkhir,
      },
      { preserveState: true, replace: true }
    );
  };

  const openCreate = () => {
    form.setData({
      toko_id: defaultToko || (listToko[0] ? String(listToko[0].id) : ''),
      nama_pelanggan: 'Umum',
      uang_customer: '',
      diskon: '0',
      metode_pembayaran: 'Tunai',
      items: [{ barang_id: '', jumlah_barang: 1 }],
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const addItemRow = () => {
    form.setData('items', [...form.data.items, { barang_id: '', jumlah_barang: 1 }]);
  };

  const removeItemRow = (index) => {
    if (form.data.items.length === 1) return;
    form.setData(
      'items',
      form.data.items.filter((_, idx) => idx !== index)
    );
  };

  const updateItemRow = (index, field, value) => {
    const next = form.data.items.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    form.setData('items', next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    form.post('/penjualan', {
      onSuccess: () => setModalOpen(false),
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    router.delete(`/penjualan/${deleteTarget.id}`, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const handleBulkDelete = () => {
    router.post(
      '/penjualan/bulk-delete',
      { ids: selectedIds },
      {
        onSuccess: () => {
          setSelectedIds([]);
          setBulkDeleteOpen(false);
        },
      }
    );
  };

  const allSelected = rows.length > 0 && rows.every((r) => selectedIds.includes(r.id));

  const notaRows = useMemo(() => {
    if (!notaItem) return [];
    const grouped = notaGroups?.[notaItem.kode_transaksi];
    if (Array.isArray(grouped) && grouped.length > 0) return grouped;
    const sameCode = rows.filter((r) => r.kode_transaksi === notaItem.kode_transaksi);
    return sameCode.length > 0 ? sameCode : [notaItem];
  }, [notaItem, notaGroups, rows]);

  const notaDiskon = useMemo(
    () => notaRows.reduce((sum, r) => sum + Number(r.diskon ?? 0), 0),
    [notaRows]
  );

  const notaOngkir = useMemo(
    () => notaRows.reduce((sum, r) => sum + Number(r.ongkir ?? 0), 0),
    [notaRows]
  );

  const notaSubtotal = useMemo(
    () =>
      notaRows.reduce(
        (sum, r) => sum + Number(r.harga_barang ?? 0) * Number(r.jumlah_barang ?? 0),
        0
      ),
    [notaRows]
  );

  const notaGrandTotal = useMemo(
    () => notaRows.reduce((sum, r) => sum + Number(r.total_harga ?? 0), 0),
    [notaRows]
  );

  const handlePrintThermal = async () => {
    if (!notaItem || printingThermal) return;
    setPrintingThermal(true);
    setThermalStatus(null);

    const receiptPayload = {
      kode_transaksi: notaItem.kode_transaksi,
      toko_nama: notaItem.toko?.nama_toko ?? 'Warung Pawon Tantia',
      toko_alamat: notaItem.toko?.alamat_toko ?? '',
      toko_nomor: notaItem.toko?.nomor_toko ?? '',
      kasir_nama: auth?.user?.name ?? 'Kasir',
      nama_pelanggan: notaItem.nama_pelanggan ?? 'Umum',
      metode_pembayaran: notaItem.metode_pembayaran ?? 'Tunai',
      created_at: formatDateTime(notaItem.created_at),
      items: notaRows.map((row) => ({
        nama_barang: row.barang?.nama_barang ?? '-',
        qty: Number(row.jumlah_barang ?? 0),
        harga: Number(row.harga_barang ?? 0),
        subtotal: Number(row.harga_barang ?? 0) * Number(row.jumlah_barang ?? 0),
      })),
      subtotal: notaSubtotal,
      diskon: notaDiskon,
      ongkir: notaOngkir,
      grand_total: notaGrandTotal,
      uang_customer: Number(notaItem.uang_customer ?? 0),
      kembalian: Number(notaItem.kembalian_diberikan ?? 0),
    };

    try {
      let activeConn = blePrinter;
      if (!activeConn?.characteristic) {
        const saved = getSavedBluetoothPrinter();
        if (saved?.id) {
          activeConn = await reconnectSavedBluetoothPrinter(saved);
        }
        if (!activeConn?.characteristic) {
          activeConn = await connectBluetoothPrinter(saved?.name);
        }
        if (activeConn) setBlePrinter(activeConn);
      }

      await writeEscPosToBluetooth(activeConn, receiptPayload);
      setThermalStatus({
        ok: true,
        text: 'Struk berhasil dicetak ke printer thermal.',
      });
    } catch (err) {
      setThermalStatus({
        ok: false,
        text: err?.message || 'Gagal mencetak ke printer thermal.',
      });
    } finally {
      setPrintingThermal(false);
    }
  };

  return (
    <div className="p-5 sm:p-7 max-w-[1440px] mx-auto">
      <Head title="Transaksi Penjualan" />

      <PageHeader
        title="Penjualan"
        subtitle="Catat transaksi penjualan kasir dan cetak nota"
        actions={
          <>
            {selectedIds.length > 0 && can('delete') && (
              <button
                type="button"
                onClick={() => setBulkDeleteOpen(true)}
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700 cursor-pointer"
              >
                <i className="bi bi-trash mr-2"></i>
                Hapus Terpilih ({selectedIds.length})
              </button>
            )}
            {can('create') && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#173D32] hover:bg-[#1F5143] transition-colors rounded-xl cursor-pointer"
              >
                <i className="bi bi-cart-plus mr-2"></i>
                Transaksi Baru
              </button>
            )}
          </>
        }
      />

      <div className="bg-white rounded-2xl border border-[#E5DFD3] overflow-hidden">
        <div className="p-4 border-b border-[#E5DFD3] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters({ search });
            }}
            className="flex items-center gap-2 lg:col-span-2"
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode transaksi, pelanggan, barang..."
              className="flex-1 px-3 py-2 text-sm border border-[#E5DFD3] rounded-xl form-input"
            />
            <button
              type="submit"
              className="px-3.5 py-2 text-sm font-medium bg-[#F2EDE4] hover:bg-[#E8F1ED] text-[#5C554C] rounded-xl cursor-pointer"
            >
              Cari
            </button>
          </form>

          {!isKasir && (
            <CustomSelect
              value={tokoId}
              onChange={(val) => {
                setTokoId(val);
                applyFilters({ toko_id: val });
              }}
              options={[
                { value: '', label: 'Semua Toko' },
                ...listToko.map((t) => ({ value: String(t.id), label: t.nama_toko })),
              ]}
            />
          )}

          <CustomDatePicker
            ariaLabel="Tanggal awal"
            placeholder="Dari tanggal"
            value={tanggalAwal}
            onChange={(val) => {
              setTanggalAwal(val);
              applyFilters({ tanggal_awal: val });
            }}
            triggerClassName="h-10"
          />

          <CustomDatePicker
            ariaLabel="Tanggal akhir"
            placeholder="Sampai tanggal"
            value={tanggalAkhir}
            onChange={(val) => {
              setTanggalAkhir(val);
              applyFilters({ tanggal_akhir: val });
            }}
            triggerClassName="h-10"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E5DFD3]">
            <thead className="bg-[#F2EDE4] text-xs font-semibold text-[#5C554C] uppercase">
              <tr>
                <th className="p-4 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? rows.map((r) => r.id) : [])
                    }
                    className="rounded border-[#E5DFD3] text-[#173D32]"
                  />
                </th>
                <th className="p-4 text-left">Kode Transaksi</th>
                <th className="p-4 text-left">Pelanggan</th>
                <th className="p-4 text-left">Barang</th>
                <th className="p-4 text-left">Toko</th>
                <th className="p-4 text-right">Qty</th>
                <th className="p-4 text-left">Pembayaran</th>
                <th className="p-4 text-right">Total</th>
                <th className="p-4 text-left">Tanggal</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DFD3] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-[#5C554C]">
                    Tidak ada data penjualan ditemukan.
                  </td>
                </tr>
              ) : (
                rows.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F7F4EE] transition-colors">
                    <td className="p-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, item.id]
                              : prev.filter((id) => id !== item.id)
                          )
                        }
                        className="rounded border-[#E5DFD3] text-[#173D32]"
                      />
                    </td>
                    <td className="p-4 font-mono text-xs font-semibold text-[#173D32]">
                      {item.kode_transaksi}
                    </td>
                    <td className="p-4 text-gray-800">{item.nama_pelanggan}</td>
                    <td className="p-4 font-medium text-[#1E1B18]">
                      {item.barang?.nama_barang ?? '-'}
                    </td>
                    <td className="p-4 text-[#5C554C]">{item.toko?.nama_toko ?? '-'}</td>
                    <td className="p-4 text-right">{formatNumber(item.jumlah_barang)}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          (item.metode_pembayaran ?? 'Tunai') === 'QRIS'
                            ? 'bg-sky-50 text-sky-700 border border-sky-200'
                            : 'bg-[#E8F1ED] text-[#173D32] border border-[#173D32]/15'
                        }`}
                      >
                        {item.metode_pembayaran ?? 'Tunai'}
                      </span>
                    </td>
                    <td className="p-4 text-right font-bold text-[#1E1B18]">
                      {formatRupiah(item.total_harga)}
                    </td>
                    <td className="p-4 text-[#5C554C] text-xs">{formatDateTime(item.created_at)}</td>
                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      {can('print') && (
                        <button
                          type="button"
                          onClick={() => setNotaItem(item)}
                          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#173D32] bg-[#E8F1ED] rounded-xl hover:bg-[#D4E5DD] cursor-pointer"
                          title="Cetak Nota"
                        >
                          <i className="bi bi-receipt"></i>
                        </button>
                      )}
                      {can('delete') && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-xl hover:bg-red-100 cursor-pointer"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination meta={penjualans} />
      </div>

      {/* Modal Transaksi Penjualan */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Transaksi Penjualan Baru"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#5C554C] mb-1">Toko</label>
              <CustomSelect
                disabled={isKasir}
                value={form.data.toko_id}
                onChange={(val) =>
                  form.setData({
                    ...form.data,
                    toko_id: val,
                    items: [{ barang_id: '', jumlah_barang: 1 }],
                  })
                }
                placeholder="Pilih Toko"
                options={[
                  { value: '', label: 'Pilih Toko' },
                  ...listToko.map((t) => ({ value: String(t.id), label: t.nama_toko })),
                ]}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#5C554C] mb-1">
                Nama Pelanggan
              </label>
              <input
                type="text"
                value={form.data.nama_pelanggan}
                onChange={(e) => form.setData('nama_pelanggan', e.target.value)}
                className="w-full px-3 py-2 border border-[#E5DFD3] rounded-xl text-sm form-input"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#5C554C] mb-1">
                Metode Pembayaran
              </label>
              <CustomSelect
                value={form.data.metode_pembayaran}
                onChange={(val) => form.setData('metode_pembayaran', val)}
                options={[
                  { value: 'Tunai', label: 'Tunai' },
                  { value: 'QRIS', label: 'QRIS' },
                ]}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#5C554C]">Item Belanja</label>
              <button
                type="button"
                onClick={addItemRow}
                className="text-xs font-semibold text-[#173D32] hover:underline cursor-pointer"
              >
                + Tambah Item
              </button>
            </div>

            {form.data.items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <CustomSelect
                  className="flex-1"
                  value={item.barang_id}
                  onChange={(val) => updateItemRow(idx, 'barang_id', val)}
                  placeholder="Pilih Barang..."
                  options={[
                    { value: '', label: 'Pilih Barang...' },
                    ...availableBarang.map((b) => ({
                      value: String(b.id),
                      label: `${b.nama_barang} (Stok: ${b.stok_barang} | ${formatRupiah(b.harga_jual)})`,
                    })),
                  ]}
                />
                <input
                  type="number"
                  min="1"
                  value={item.jumlah_barang}
                  onChange={(e) => updateItemRow(idx, 'jumlah_barang', e.target.value)}
                  className="w-24 px-3 py-2 border border-[#E5DFD3] rounded-xl text-sm form-input"
                  required
                />
                {form.data.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItemRow(idx)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-xl cursor-pointer"
                  >
                    <i className="bi bi-x-lg"></i>
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5DFD3]">
            <div>
              <label className="block text-sm font-medium text-[#5C554C] mb-1">Diskon</label>
              <CurrencyInput
                value={form.data.diskon}
                onValueChange={(val) => form.setData('diskon', val || '0')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#5C554C] mb-1">
                Uang Bayar
              </label>
              <CurrencyInput
                value={form.data.uang_customer}
                onValueChange={(val) => form.setData('uang_customer', val)}
                required
              />
            </div>
          </div>

          <div className="bg-[#F7F4EE] rounded-xl p-4 border border-[#E5DFD3] flex flex-wrap justify-between gap-4 text-sm">
            <div>
              <p className="text-[#5C554C] text-xs">Total Belanja</p>
              <p className="text-lg font-extrabold text-[#173D32]">{formatRupiah(grandTotal)}</p>
            </div>
            <div className="text-right">
              <p className="text-[#5C554C] text-xs">Kembalian</p>
              <p className="text-lg font-extrabold text-emerald-700">{formatRupiah(kembalian)}</p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E5DFD3]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#5C554C] bg-white border border-[#E5DFD3] rounded-xl hover:bg-[#F7F4EE] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={form.processing}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#173D32] hover:bg-[#1F5143] transition-colors rounded-xl disabled:opacity-50 cursor-pointer"
            >
              {form.processing ? 'Memproses...' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Nota */}
      <Modal
        open={Boolean(notaItem)}
        onClose={() => {
          setNotaItem(null);
          setThermalStatus(null);
        }}
        title="Nota Penjualan Warung"
        maxWidth="max-w-md"
        variant="center"
      >
        {notaItem && (
          <div className="space-y-4 text-xs">
            <div className="text-center border-b border-dashed border-[#E5DFD3] pb-3">
              <p className="font-bold text-base text-[#1E1B18]">
                {notaItem.toko?.nama_toko ?? 'Pawon Tantia'}
              </p>
              <p className="text-[#173D32] font-mono font-semibold mt-0.5">
                {notaItem.kode_transaksi}
              </p>
              <p className="text-[#5C554C]">{formatDateTime(notaItem.created_at)}</p>
              <p className="text-[#1E1B18] mt-1">
                Pelanggan: <span className="font-semibold">{notaItem.nama_pelanggan}</span> •{' '}
                <span className="font-semibold">{notaItem.metode_pembayaran ?? 'Tunai'}</span>
              </p>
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
                <tbody>
                  {notaRows.map((row) => {
                    const lineSubtotal =
                      Number(row.harga_barang ?? 0) * Number(row.jumlah_barang ?? 0);
                    const handlePrintThermal = async () => {
    if (!notaItem || printingThermal) return;
    setPrintingThermal(true);
    setThermalStatus(null);

    const receiptPayload = {
      kode_transaksi: notaItem.kode_transaksi,
      toko_nama: notaItem.toko?.nama_toko ?? 'Warung Pawon Tantia',
      toko_alamat: notaItem.toko?.alamat_toko ?? '',
      toko_nomor: notaItem.toko?.nomor_toko ?? '',
      kasir_nama: auth?.user?.name ?? 'Kasir',
      nama_pelanggan: notaItem.nama_pelanggan ?? 'Umum',
      metode_pembayaran: notaItem.metode_pembayaran ?? 'Tunai',
      created_at: formatDateTime(notaItem.created_at),
      items: notaRows.map((row) => ({
        nama_barang: row.barang?.nama_barang ?? '-',
        qty: Number(row.jumlah_barang ?? 0),
        harga: Number(row.harga_barang ?? 0),
        subtotal: Number(row.harga_barang ?? 0) * Number(row.jumlah_barang ?? 0),
      })),
      subtotal: notaSubtotal,
      diskon: notaDiskon,
      ongkir: notaOngkir,
      grand_total: notaGrandTotal,
      uang_customer: Number(notaItem.uang_customer ?? 0),
      kembalian: Number(notaItem.kembalian_diberikan ?? 0),
    };

    try {
      let activeConn = blePrinter;
      if (!activeConn?.characteristic) {
        const saved = getSavedBluetoothPrinter();
        if (saved?.id) {
          activeConn = await reconnectSavedBluetoothPrinter(saved);
        }
        if (!activeConn?.characteristic) {
          activeConn = await connectBluetoothPrinter(saved?.name);
        }
        if (activeConn) setBlePrinter(activeConn);
      }

      await writeEscPosToBluetooth(activeConn, receiptPayload);
      setThermalStatus({
        ok: true,
        text: 'Struk berhasil dicetak ke printer thermal.',
      });
    } catch (err) {
      setThermalStatus({
        ok: false,
        text: err?.message || 'Gagal mencetak ke printer thermal.',
      });
    } finally {
      setPrintingThermal(false);
    }
  };

  return (
                      <tr key={row.id} className="border-b border-[#E5DFD3]/50 last:border-b-0">
                        <td className="py-2 pr-2 font-medium text-[#1E1B18]">
                          {row.barang?.nama_barang ?? '-'}
                        </td>
                        <td className="py-2 px-1 text-center tabular-nums">
                          {formatNumber(row.jumlah_barang)}
                        </td>
                        <td className="py-2 px-1 text-right tabular-nums text-[#5C554C]">
                          {formatRupiah(row.harga_barang)}
                        </td>
                        <td className="py-2 pl-1 text-right font-semibold tabular-nums text-[#1E1B18]">
                          {formatRupiah(lineSubtotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5">
              {(notaDiskon > 0 || notaOngkir > 0) && (
                <>
                  <div className="flex justify-between text-[#5C554C]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatRupiah(notaSubtotal)}</span>
                  </div>
                  {notaDiskon > 0 && (
                    <div className="flex justify-between text-[#B85C38]">
                      <span>Diskon</span>
                      <span className="tabular-nums">-{formatRupiah(notaDiskon)}</span>
                    </div>
                  )}
                  {notaOngkir > 0 && (
                    <div className="flex justify-between text-[#173D32]">
                      <span>Ongkir</span>
                      <span className="tabular-nums">+{formatRupiah(notaOngkir)}</span>
                    </div>
                  )}
                </>
              )}
              <div className="flex justify-between font-bold text-sm text-[#1E1B18]">
                <span>TOTAL</span>
                <span className="tabular-nums text-[#173D32]">
                  {formatRupiah(notaGrandTotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5C554C]">
                <span>Bayar</span>
                <span className="tabular-nums">{formatRupiah(notaItem.uang_customer)}</span>
              </div>
              <div className="flex justify-between text-[#173D32] font-semibold">
                <span>Kembali</span>
                <span className="tabular-nums">{formatRupiah(notaItem.kembalian_diberikan)}</span>
              </div>
            </div>
            {thermalStatus && (
              <div
                className={`px-3 py-2 rounded-xl text-xs font-semibold ${
                  thermalStatus.ok
                    ? 'bg-[#E8F1ED] text-[#173D32] border border-[#173D32]/20'
                    : 'bg-[#FEE2E2] text-[#B91C1C] border border-[#B91C1C]/20'
                }`}
              >
                {thermalStatus.text}
              </div>
            )}
            <button
              type="button"
              onClick={handlePrintThermal}
              disabled={printingThermal}
              className="w-full py-2.5 inline-flex items-center justify-center gap-2 text-sm font-sans font-semibold text-white bg-[#173D32] hover:bg-[#1F5143] disabled:opacity-60 rounded-xl cursor-pointer transition-colors"
            >
              {printingThermal ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Printer className="w-4 h-4" />
              )}
              <span>{printingThermal ? 'Mencetak Struk...' : 'Cetak Thermal'}</span>
            </button>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Hapus transaksi "${deleteTarget?.kode_transaksi}"? Stok barang akan dikembalikan.`}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Hapus Banyak Penjualan"
        message={`Yakin ingin menghapus ${selectedIds.length} data penjualan terpilih?`}
      />
    </div>
  );
}
