import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import PageHeader from '../Components/PageHeader';
import Modal from '../Components/Modal';
import ConfirmModal from '../Components/ConfirmModal';
import Pagination from '../Components/Pagination';
import { usePermission } from '../Utils/usePermission';
import { formatDateTime, formatRupiah } from '../Utils/format';

export default function UangKeluar({ uangKeluars, listToko = [], isKasir, filters }) {
  const { can } = usePermission();
  const [search, setSearch] = useState(filters.search ?? '');
  const [tokoId, setTokoId] = useState(filters.toko_id ?? '');
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const form = useForm({
    toko_id: isKasir && listToko[0] ? String(listToko[0].id) : '',
    jumlah_keluar: '',
    keterangan: '',
  });

  const rows = uangKeluars?.data ?? [];

  const applyFilters = (next = {}) => {
    router.get(
      '/uang-keluar',
      {
        search: next.search ?? search,
        toko_id: next.toko_id ?? tokoId,
      },
      { preserveState: true, replace: true }
    );
  };

  const openCreate = () => {
    setEditing(null);
    form.setData({
      toko_id: isKasir && listToko[0] ? String(listToko[0].id) : '',
      jumlah_keluar: '',
      keterangan: '',
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    form.setData({
      toko_id: String(item.toko_id ?? ''),
      jumlah_keluar: String(item.jumlah_keluar ?? ''),
      keterangan: item.keterangan ?? '',
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editing) {
      form.put(`/uang-keluar/${editing.id}`, { onSuccess: () => setModalOpen(false) });
    } else {
      form.post('/uang-keluar', { onSuccess: () => setModalOpen(false) });
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    router.delete(`/uang-keluar/${deleteTarget.id}`, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const handleBulkDelete = () => {
    router.post(
      '/uang-keluar/bulk-delete',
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
      <Head title="Uang Keluar" />

      <PageHeader
        title="Uang Keluar"
        subtitle="Catat biaya operasional dan pengeluaran toko"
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
                <i className="bi bi-plus-lg mr-2"></i>
                Tambah Pengeluaran
              </button>
            )}
          </>
        }
      />

      <div className="bg-white rounded-[12px] border border-[#D5DDD9] overflow-hidden">
        <div className="p-4 border-b border-[#D5DDD9] flex flex-col sm:flex-row gap-3 justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters({ search });
            }}
            className="flex items-center gap-2 sm:w-80"
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari keterangan pengeluaran..."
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
                <th className="p-4 text-left">Toko</th>
                <th className="p-4 text-left">Keterangan</th>
                <th className="p-4 text-right">Jumlah Keluar</th>
                <th className="p-4 text-left">Tanggal</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DDD9] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#6E7976]">
                    Tidak ada data uang keluar.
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
                    <td className="p-4 font-semibold text-[#181D1B]">
                      {item.toko?.nama_toko ?? '-'}
                    </td>
                    <td className="p-4 text-[#3E4946]">{item.keterangan}</td>
                    <td className="p-4 text-right font-bold text-rose-700">
                      {formatRupiah(item.jumlah_keluar)}
                    </td>
                    <td className="p-4 text-xs text-[#6E7976]">{formatDateTime(item.created_at)}</td>
                    <td className="p-4 text-right space-x-2">
                      {can('edit') && (
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#00655A] bg-[#E7F3EF] rounded-[8px] hover:bg-[#D5EBE3] cursor-pointer"
                        >
                          <i className="bi bi-pencil"></i>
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

        <Pagination meta={uangKeluars} />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Uang Keluar' : 'Tambah Uang Keluar'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1">Toko</label>
            <select
              value={form.data.toko_id}
              disabled={isKasir}
              onChange={(e) => form.setData('toko_id', e.target.value)}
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
              Jumlah Keluar (Rp)
            </label>
            <input
              type="number"
              min="1"
              value={form.data.jumlah_keluar}
              onChange={(e) => form.setData('jumlah_keluar', e.target.value)}
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1">Keterangan</label>
            <textarea
              rows={3}
              value={form.data.keterangan}
              onChange={(e) => form.setData('keterangan', e.target.value)}
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
              required
            />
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
              {form.processing ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Hapus pengeluaran "${deleteTarget?.keterangan}"?`}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Hapus Banyak Pengeluaran"
        message={`Yakin ingin menghapus ${selectedIds.length} data terpilih?`}
      />
    </div>
  );
}
