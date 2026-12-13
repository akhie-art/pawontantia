import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import PageHeader from '../../Components/PageHeader';
import Modal from '../../Components/Modal';
import ConfirmModal from '../../Components/ConfirmModal';
import Pagination from '../../Components/Pagination';
import CustomSelect from '../../Components/ui/select';

export default function Pengguna({ users, listToko = [], filters }) {
  const [search, setSearch] = useState(filters.search ?? '');
  const [perPage, setPerPage] = useState(filters.perPage ?? 10);
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const form = useForm({
    name: '',
    email: '',
    role: 'kasir',
    toko_id: '',
    password: '',
  });

  const rows = users?.data ?? [];

  const applyFilters = (next = {}) => {
    router.get(
      '/pengelolaan-pengguna',
      {
        search: next.search ?? search,
        perPage: next.perPage ?? perPage,
        sortBy: next.sortBy ?? filters.sortBy,
        sortDir: next.sortDir ?? filters.sortDir,
      },
      { preserveState: true, replace: true }
    );
  };

  const openCreate = () => {
    setEditing(null);
    form.setData({ name: '', email: '', role: 'kasir', toko_id: '', password: '' });
    form.clearErrors();
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    form.setData({
      name: item.name ?? '',
      email: item.email ?? '',
      role: item.role ?? 'kasir',
      toko_id: item.toko_id ? String(item.toko_id) : '',
      password: '',
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editing) {
      form.put(`/pengelolaan-pengguna/${editing.id}`, {
        onSuccess: () => setModalOpen(false),
      });
    } else {
      form.post('/pengelolaan-pengguna', {
        onSuccess: () => setModalOpen(false),
      });
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    router.delete(`/pengelolaan-pengguna/${deleteTarget.id}`, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const handleBulkDelete = () => {
    router.post(
      '/pengelolaan-pengguna/bulk-delete',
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
      <Head title="Pengelolaan Pengguna" />

      <PageHeader
        title="Pengelolaan Pengguna"
        subtitle="Kelola akun Owner dan Kasir beserta toko penempatannya"
        actions={
          <>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkDeleteOpen(true)}
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700 cursor-pointer"
              >
                <i className="bi bi-trash mr-2"></i>
                Hapus Terpilih ({selectedIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#173D32] hover:bg-[#1F5143] transition-colors rounded-xl cursor-pointer"
            >
              <i className="bi bi-plus-lg mr-2"></i>
              Tambah Pengguna
            </button>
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
                placeholder="Cari nama, email, role..."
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
              options={[10, 25, 50].map((n) => ({
                value: String(n),
                label: String(n),
              }))}
            />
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
                <th className="p-4 text-left">Nama</th>
                <th className="p-4 text-left">Email</th>
                <th className="p-4 text-left">Role</th>
                <th className="p-4 text-left">Toko</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DFD3] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#8A8176]">
                    Tidak ada data pengguna ditemukan.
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
                    <td className="p-4 font-semibold text-[#1E1B18]">{item.name}</td>
                    <td className="p-4 text-[#5C554C]">{item.email}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          item.role === 'owner'
                            ? 'bg-[#E8F1ED] text-[#173D32]'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {item.role}
                      </span>
                    </td>
                    <td className="p-4 text-[#5C554C]">{item.toko?.nama_toko ?? '-'}</td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#173D32] bg-[#E8F1ED] rounded-xl hover:bg-[#D4E5DD] cursor-pointer"
                      >
                        <i className="bi bi-pencil mr-1"></i> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-xl hover:bg-red-100 cursor-pointer"
                      >
                        <i className="bi bi-trash mr-1"></i> Hapus
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination meta={users} />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Pengguna' : 'Tambah Pengguna'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#5C554C] mb-1">Nama</label>
            <input
              type="text"
              value={form.data.name}
              onChange={(e) => form.setData('name', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DFD3] rounded-xl text-sm form-input"
              required
            />
            {form.errors.name && <p className="mt-1 text-xs text-red-600">{form.errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#5C554C] mb-1">Email</label>
            <input
              type="email"
              value={form.data.email}
              onChange={(e) => form.setData('email', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DFD3] rounded-xl text-sm form-input"
              required
            />
            {form.errors.email && <p className="mt-1 text-xs text-red-600">{form.errors.email}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#5C554C] mb-1">Role</label>
              <CustomSelect
                value={form.data.role}
                onChange={(val) => form.setData('role', val)}
                options={[
                  { value: 'kasir', label: 'Kasir' },
                  { value: 'owner', label: 'Owner' },
                ]}
              />
            </div>

            {form.data.role === 'kasir' && (
              <div>
                <label className="block text-sm font-medium text-[#5C554C] mb-1">Toko</label>
                <CustomSelect
                  value={form.data.toko_id}
                  onChange={(val) => form.setData('toko_id', val)}
                  placeholder="Pilih Toko"
                  options={[
                    { value: '', label: 'Pilih Toko' },
                    ...listToko.map((t) => ({ value: String(t.id), label: t.nama_toko })),
                  ]}
                />
                {form.errors.toko_id && (
                  <p className="mt-1 text-xs text-red-600">{form.errors.toko_id}</p>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#5C554C] mb-1">
              Password {editing && <span className="text-xs text-[#8A8176]">(kosongkan jika tidak diubah)</span>}
            </label>
            <input
              type="password"
              value={form.data.password}
              onChange={(e) => form.setData('password', e.target.value)}
              className="w-full px-3 py-2 border border-[#E5DFD3] rounded-xl text-sm form-input"
              required={!editing}
            />
            {form.errors.password && (
              <p className="mt-1 text-xs text-red-600">{form.errors.password}</p>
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
        message={`Yakin ingin menghapus pengguna "${deleteTarget?.name}"?`}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Hapus Banyak Pengguna"
        message={`Yakin ingin menghapus ${selectedIds.length} pengguna yang dipilih?`}
      />
    </div>
  );
}
