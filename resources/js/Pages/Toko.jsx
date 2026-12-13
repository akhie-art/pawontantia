import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import PageHeader from '../Components/PageHeader';
import Modal from '../Components/Modal';
import ConfirmModal from '../Components/ConfirmModal';
import Pagination from '../Components/Pagination';
import CustomSelect from '../Components/ui/select';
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
    <div className="p-5 sm:p-7 max-w-[1440px] mx-auto">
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
                <i className="bi bi-plus-lg mr-2"></i>
                Tambah Toko
              </button>
            )}
          </>
        }
      />

      <div className="bg-white rounded-2xl border border-[#E5DFD3] overflow-hidden">
        <div className="p-4 border-b border-[#E5DFD3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters({ search });
            }}
            className="flex items-center gap-2 w-full sm:w-80"
          >
            <div className="relative flex-1">
              <i className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8176]"></i>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, alamat, atau telepon..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5DFD3] rounded-xl form-input"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 text-sm font-medium bg-[#F2EDE4] hover:bg-[#E8F1ED] text-[#5C554C] rounded-xl cursor-pointer"
            >
              Cari
            </button>
          </form>

          <div className="flex items-center gap-2 text-sm text-[#5C554C]">
            <span>Tampilkan</span>
            <CustomSelect
              className="w-20"
              triggerClassName="h-9 text-xs"
              value={String(perPage)}
              onChange={(val) => {
                const num = Number(val);
                setPerPage(num);
                applyFilters({ perPage: num });
              }}
              options={[10, 25, 50, 100].map((n) => ({
                value: String(n),
                label: String(n),
              }))}
            />
            <span>baris</span>
          </div>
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
                <th
                  onClick={() => toggleSort('nama_toko')}
                  className="p-4 text-left cursor-pointer hover:text-[#173D32]"
                >
                  Nama Toko
                </th>
                <th
                  onClick={() => toggleSort('alamat_toko')}
                  className="p-4 text-left cursor-pointer hover:text-[#173D32]"
                >
                  Alamat
                </th>
                <th
                  onClick={() => toggleSort('nomor_toko')}
                  className="p-4 text-left cursor-pointer hover:text-[#173D32]"
                >
                  No. Telepon
                </th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DFD3] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#8A8176]">
                    Tidak ada data toko ditemukan.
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
                    <td className="p-4 font-semibold text-[#1E1B18]">{item.nama_toko}</td>
                    <td className="p-4 text-[#5C554C]">{item.alamat_toko}</td>
                    <td className="p-4 text-[#5C554C]">{item.nomor_toko}</td>
                    <td className="p-4 text-right space-x-2">
                      {can('edit') && (
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#173D32] bg-[#E8F1ED] rounded-xl hover:bg-[#D4E5DD] cursor-pointer"
                        >
                          <i className="bi bi-pencil mr-1"></i> Edit
                        </button>
                      )}
                      {can('delete') && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-xl hover:bg-red-100 cursor-pointer"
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
            <label className="block text-sm font-medium text-[#5C554C] mb-1">
              Nama Toko
            </label>
            <input
              type="text"
              value={form.data.nama_toko}
              onChange={(e) => form.setData('nama_toko', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DFD3] rounded-xl text-sm form-input"
              required
            />
            {form.errors.nama_toko && (
              <p className="mt-1 text-xs text-red-600">{form.errors.nama_toko}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#5C554C] mb-1">
              Alamat Toko
            </label>
            <textarea
              rows={3}
              value={form.data.alamat_toko}
              onChange={(e) => form.setData('alamat_toko', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DFD3] rounded-xl text-sm form-input"
              required
            />
            {form.errors.alamat_toko && (
              <p className="mt-1 text-xs text-red-600">{form.errors.alamat_toko}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#5C554C] mb-1">
              No. Telepon Toko
            </label>
            <input
              type="text"
              value={form.data.nomor_toko}
              onChange={(e) => form.setData('nomor_toko', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DFD3] rounded-xl text-sm form-input"
              required
            />
            {form.errors.nomor_toko && (
              <p className="mt-1 text-xs text-red-600">{form.errors.nomor_toko}</p>
            )}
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
