import { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import PageHeader from '../Components/PageHeader';
import Modal from '../Components/Modal';
import ConfirmModal from '../Components/ConfirmModal';
import Pagination from '../Components/Pagination';
import { usePermission } from '../Utils/usePermission';
import { formatDateTime, formatNumber, formatRupiah } from '../Utils/format';

export default function Penjualan({
  penjualans,
  listToko = [],
  listBarang = [],
  isKasir,
  filters,
}) {
  const { can } = usePermission();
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

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6">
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
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-[8px] hover:bg-red-700 cursor-pointer"
              >
                <i className="bi bi-trash mr-2"></i>
                Hapus Terpilih ({selectedIds.length})
              </button>
            )}
            {can('create') && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#00655A] hover:bg-[#005249] transition-colors rounded-[8px] cursor-pointer"
              >
                <i className="bi bi-cart-plus mr-2"></i>
                Transaksi Baru
              </button>
            )}
          </>
        }
      />

      <div className="bg-white rounded-[12px] border border-[#D5DDD9] overflow-hidden">
        <div className="p-4 border-b border-[#D5DDD9] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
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
              className="flex-1 px-3 py-2 text-sm border border-[#D5DDD9] rounded-[8px] form-input"
            />
            <button
              type="submit"
              className="px-3.5 py-2 text-sm font-medium bg-[#F0F4F2] hover:bg-[#E7F3EF] text-[#3E4946] rounded-[8px] cursor-pointer"
            >
              Cari
            </button>
          </form>

          {!isKasir && (
            <select
              value={tokoId}
              onChange={(e) => {
                setTokoId(e.target.value);
                applyFilters({ toko_id: e.target.value });
              }}
              className="px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-select"
            >
              <option value="">Semua Toko</option>
              {listToko.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama_toko}
                </option>
              ))}
            </select>
          )}

          <input
            type="date"
            value={tanggalAwal}
            onChange={(e) => {
              setTanggalAwal(e.target.value);
              applyFilters({ tanggal_awal: e.target.value });
            }}
            className="px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm"
          />

          <input
            type="date"
            value={tanggalAkhir}
            onChange={(e) => {
              setTanggalAkhir(e.target.value);
              applyFilters({ tanggal_akhir: e.target.value });
            }}
            className="px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#D5DDD9]">
            <thead className="bg-[#F0F4F2] text-xs font-semibold text-[#3E4946] uppercase">
              <tr>
                <th className="p-4 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? rows.map((r) => r.id) : [])
                    }
                    className="rounded border-[#D5DDD9] text-[#00655A]"
                  />
                </th>
                <th className="p-4 text-left">Kode Transaksi</th>
                <th className="p-4 text-left">Pelanggan</th>
                <th className="p-4 text-left">Barang</th>
                <th className="p-4 text-left">Toko</th>
                <th className="p-4 text-right">Qty</th>
                <th className="p-4 text-right">Total</th>
                <th className="p-4 text-left">Tanggal</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DDD9] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-[#6E7976]">
                    Tidak ada data penjualan ditemukan.
                  </td>
                </tr>
              ) : (
                rows.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F6FAF8] transition-colors">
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
                        className="rounded border-[#D5DDD9] text-[#00655A]"
                      />
                    </td>
                    <td className="p-4 font-mono text-xs font-semibold text-[#00655A]">
                      {item.kode_transaksi}
                    </td>
                    <td className="p-4 text-gray-800">{item.nama_pelanggan}</td>
                    <td className="p-4 font-medium text-[#181D1B]">
                      {item.barang?.nama_barang ?? '-'}
                    </td>
                    <td className="p-4 text-[#3E4946]">{item.toko?.nama_toko ?? '-'}</td>
                    <td className="p-4 text-right">{formatNumber(item.jumlah_barang)}</td>
                    <td className="p-4 text-right font-bold text-[#181D1B]">
                      {formatRupiah(item.total_harga)}
                    </td>
                    <td className="p-4 text-[#6E7976] text-xs">{formatDateTime(item.created_at)}</td>
                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      {can('print') && (
                        <button
                          type="button"
                          onClick={() => setNotaItem(item)}
                          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#00655A] bg-[#E7F3EF] rounded-[8px] hover:bg-[#D5EBE3] cursor-pointer"
                          title="Cetak Nota"
                        >
                          <i className="bi bi-receipt"></i>
                        </button>
                      )}
                      {can('delete') && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-[8px] hover:bg-red-100 cursor-pointer"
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
              <label className="block text-sm font-medium text-[#3E4946] mb-1">Toko</label>
              <select
                value={form.data.toko_id}
                disabled={isKasir}
                onChange={(e) =>
                  form.setData({
                    ...form.data,
                    toko_id: e.target.value,
                    items: [{ barang_id: '', jumlah_barang: 1 }],
                  })
                }
                className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-select disabled:bg-gray-100"
                required
              >
                <option value="">Pilih Toko</option>
                {listToko.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nama_toko}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#3E4946] mb-1">
                Nama Pelanggan
              </label>
              <input
                type="text"
                value={form.data.nama_pelanggan}
                onChange={(e) => form.setData('nama_pelanggan', e.target.value)}
                className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#3E4946]">Item Belanja</label>
              <button
                type="button"
                onClick={addItemRow}
                className="text-xs font-semibold text-[#00655A] hover:underline cursor-pointer"
              >
                + Tambah Item
              </button>
            </div>

            {form.data.items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  value={item.barang_id}
                  onChange={(e) => updateItemRow(idx, 'barang_id', e.target.value)}
                  className="flex-1 px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-select"
                  required
                >
                  <option value="">Pilih Barang...</option>
                  {availableBarang.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nama_barang} (Stok: {b.stok_barang} | {formatRupiah(b.harga_jual)})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={item.jumlah_barang}
                  onChange={(e) => updateItemRow(idx, 'jumlah_barang', e.target.value)}
                  className="w-24 px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
                  required
                />
                {form.data.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItemRow(idx)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-[8px] cursor-pointer"
                  >
                    <i className="bi bi-x-lg"></i>
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#D5DDD9]">
            <div>
              <label className="block text-sm font-medium text-[#3E4946] mb-1">Diskon (Rp)</label>
              <input
                type="number"
                min="0"
                value={form.data.diskon}
                onChange={(e) => form.setData('diskon', e.target.value)}
                className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#3E4946] mb-1">
                Uang Bayar (Rp)
              </label>
              <input
                type="number"
                min="0"
                value={form.data.uang_customer}
                onChange={(e) => form.setData('uang_customer', e.target.value)}
                className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
                required
              />
            </div>
          </div>

          <div className="bg-[#F6FAF8] rounded-[8px] p-4 border border-[#D5DDD9] flex flex-wrap justify-between gap-4 text-sm">
            <div>
              <p className="text-[#6E7976] text-xs">Total Belanja</p>
              <p className="text-lg font-extrabold text-[#00655A]">{formatRupiah(grandTotal)}</p>
            </div>
            <div className="text-right">
              <p className="text-[#6E7976] text-xs">Kembalian</p>
              <p className="text-lg font-extrabold text-emerald-700">{formatRupiah(kembalian)}</p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#D5DDD9]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#3E4946] bg-white border border-[#D5DDD9] rounded-[8px] hover:bg-[#F6FAF8] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={form.processing}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#00655A] hover:bg-[#005249] transition-colors rounded-[8px] disabled:opacity-50 cursor-pointer"
            >
              {form.processing ? 'Memproses...' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Nota */}
      <Modal
        open={Boolean(notaItem)}
        onClose={() => setNotaItem(null)}
        title="Nota Penjualan Catering"
        maxWidth="max-w-md"
      >
        {notaItem && (
          <div className="space-y-4 text-xs">
            <div className="text-center border-b border-dashed border-[#D5DDD9] pb-3">
              <p className="font-bold text-base text-[#181D1B]">
                {notaItem.toko?.nama_toko ?? 'Pawon Tantia'}
              </p>
              <p className="text-[#00655A] font-mono font-semibold mt-0.5">
                {notaItem.kode_transaksi}
              </p>
              <p className="text-[#3E4946]">{formatDateTime(notaItem.created_at)}</p>
              <p className="text-[#181D1B] mt-1">
                Pelanggan: <span className="font-semibold">{notaItem.nama_pelanggan}</span>
              </p>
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
                <tbody>
                  <tr>
                    <td className="py-2 pr-2 font-medium text-[#181D1B]">
                      {notaItem.barang?.nama_barang ?? '-'}
                    </td>
                    <td className="py-2 px-1 text-center tabular-nums">
                      {notaItem.jumlah_barang}
                    </td>
                    <td className="py-2 px-1 text-right tabular-nums text-[#3E4946]">
                      {formatRupiah(notaItem.harga_barang)}
                    </td>
                    <td className="py-2 pl-1 text-right font-semibold tabular-nums text-[#181D1B]">
                      {formatRupiah(notaItem.total_harga)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-bold text-sm text-[#181D1B]">
                <span>TOTAL</span>
                <span className="tabular-nums text-[#00655A]">
                  {formatRupiah(notaItem.total_harga)}
                </span>
              </div>
              <div className="flex justify-between text-[#3E4946]">
                <span>Bayar</span>
                <span className="tabular-nums">{formatRupiah(notaItem.uang_customer)}</span>
              </div>
              <div className="flex justify-between text-[#00655A] font-semibold">
                <span>Kembali</span>
                <span className="tabular-nums">{formatRupiah(notaItem.kembalian_diberikan)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 text-sm font-sans font-semibold text-white bg-[#00655A] hover:bg-[#158073] rounded-[8px] cursor-pointer print:hidden"
            >
              <i className="bi bi-printer mr-2"></i>Cetak Nota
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
