import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import PageHeader from '../Components/PageHeader';
import Modal from '../Components/Modal';
import ConfirmModal from '../Components/ConfirmModal';
import Pagination from '../Components/Pagination';
import { usePermission } from '../Utils/usePermission';

export default function Toko({ tokos, filters }) {
  const { can } = usePermission();
  const [search, setSearch] = useState(filters.search ?? '');
  const [perPage, setPerPage] = useState(filters.perPage ?? 10);
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const form = useForm({
    nama_toko: '',
    alamat_toko: '',
    nomor_toko: '',
  });

  const rows = tokos?.data ?? [];

  const applyFilters = (next = {}) => {
    router.get(
      '/toko',
      {
        search: next.search ?? search,
        perPage: next.perPage ?? perPage,
        sortBy: next.sortBy ?? filters.sortBy,
        sortDir: next.sortDir ?? filters.sortDir,
      },
      { preserveState: true, replace: true }
    );
  };

  const toggleSort = (col) => {
    const nextDir = filters.sortBy === col && filters.sortDir === 'asc' ? 'desc' : 'asc';
    applyFilters({ sortBy: col, sortDir: nextDir });
  };

  const openCreate = () => {
    setEditing(null);
    form.reset();
    form.clearErrors();
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    form.setData({
      nama_toko: item.nama_toko ?? '',
      alamat_toko: item.alamat_toko ?? '',
      nomor_toko: item.nomor_toko ?? '',
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editing) {
      form.put(`/toko/${editing.id}`, {
        onSuccess: () => setModalOpen(false),
      });
    } else {
      form.post('/toko', {
        onSuccess: () => setModalOpen(false),
      });
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    router.delete(`/toko/${deleteTarget.id}`, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const handleBulkDelete = () => {
    router.post(
      '/toko/bulk-delete',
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
      <Head title="Manajemen Toko" />

      <PageHeader
        title="Manajemen Toko"
        subtitle="Kelola daftar cabang / dapur Pawon Tantia"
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
                Tambah Toko
              </button>
            )}
          </>
        }
      />

      <div className="bg-white rounded-[12px] border border-[#D5DDD9] overflow-hidden">
        <div className="p-4 border-b border-[#D5DDD9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters({ search });
            }}
            className="flex items-center gap-2 w-full sm:w-80"
          >
            <div className="relative flex-1">
              <i className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-[#6E7976]"></i>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, alamat, atau telepon..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#D5DDD9] rounded-[8px] form-input"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 text-sm font-medium bg-[#F0F4F2] hover:bg-[#E7F3EF] text-[#3E4946] rounded-[8px] cursor-pointer"
            >
              Cari
            </button>
          </form>

          <div className="flex items-center gap-2 text-sm text-[#3E4946]">
            <span>Tampilkan</span>
            <select
              value={perPage}
              onChange={(e) => {
                const val = Number(e.target.value);
                setPerPage(val);
                applyFilters({ perPage: val });
              }}
              className="px-2.5 py-1.5 border border-[#D5DDD9] rounded-[8px] text-sm form-select"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span>baris</span>
          </div>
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
                <th
                  onClick={() => toggleSort('nama_toko')}
                  className="p-4 text-left cursor-pointer hover:text-[#00655A]"
                >
                  Nama Toko
                </th>
                <th
                  onClick={() => toggleSort('alamat_toko')}
                  className="p-4 text-left cursor-pointer hover:text-[#00655A]"
                >
                  Alamat
                </th>
                <th
                  onClick={() => toggleSort('nomor_toko')}
                  className="p-4 text-left cursor-pointer hover:text-[#00655A]"
                >
                  No. Telepon
                </th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DDD9] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#6E7976]">
                    Tidak ada data toko ditemukan.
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
                    <td className="p-4 font-semibold text-[#181D1B]">{item.nama_toko}</td>
                    <td className="p-4 text-[#3E4946]">{item.alamat_toko}</td>
                    <td className="p-4 text-[#3E4946]">{item.nomor_toko}</td>
                    <td className="p-4 text-right space-x-2">
                      {can('edit') && (
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#00655A] bg-[#E7F3EF] rounded-[8px] hover:bg-[#D5EBE3] cursor-pointer"
                        >
                          <i className="bi bi-pencil mr-1"></i> Edit
                        </button>
                      )}
                      {can('delete') && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-[8px] hover:bg-red-100 cursor-pointer"
                        >
                          <i className="bi bi-trash mr-1"></i> Hapus
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination meta={tokos} />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Toko' : 'Tambah Toko'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1">
              Nama Toko
            </label>
            <input
              type="text"
              value={form.data.nama_toko}
              onChange={(e) => form.setData('nama_toko', e.target.value)}
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
              required
            />
            {form.errors.nama_toko && (
              <p className="mt-1 text-xs text-red-600">{form.errors.nama_toko}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1">
              Alamat Toko
            </label>
            <textarea
              rows={3}
              value={form.data.alamat_toko}
              onChange={(e) => form.setData('alamat_toko', e.target.value)}
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
              required
            />
            {form.errors.alamat_toko && (
              <p className="mt-1 text-xs text-red-600">{form.errors.alamat_toko}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1">
              No. Telepon Toko
            </label>
            <input
              type="text"
              value={form.data.nomor_toko}
              onChange={(e) => form.setData('nomor_toko', e.target.value)}
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
              required
            />
            {form.errors.nomor_toko && (
              <p className="mt-1 text-xs text-red-600">{form.errors.nomor_toko}</p>
            )}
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
        message={`Yakin ingin menghapus toko "${deleteTarget?.nama_toko}"?`}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Hapus Banyak Toko"
        message={`Yakin ingin menghapus ${selectedIds.length} toko yang dipilih?`}
      />
    </div>
  );
}
