import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import PageHeader from '../../Components/PageHeader';
import Modal from '../../Components/Modal';
import ConfirmModal from '../../Components/ConfirmModal';
import Pagination from '../../Components/Pagination';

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
    <div className="px-4 sm:px-6 lg:px-8 py-6">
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
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-[8px] hover:bg-red-700 cursor-pointer"
              >
                <i className="bi bi-trash mr-2"></i>
                Hapus Terpilih ({selectedIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#00655A] hover:bg-[#005249] transition-colors rounded-[8px] cursor-pointer"
            >
              <i className="bi bi-plus-lg mr-2"></i>
              Tambah Pengguna
            </button>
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
                placeholder="Cari nama, email, role..."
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
              {[10, 25, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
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
                <th className="p-4 text-left">Nama</th>
                <th className="p-4 text-left">Email</th>
                <th className="p-4 text-left">Role</th>
                <th className="p-4 text-left">Toko</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DDD9] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#6E7976]">
                    Tidak ada data pengguna ditemukan.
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
                    <td className="p-4 font-semibold text-[#181D1B]">{item.name}</td>
                    <td className="p-4 text-[#3E4946]">{item.email}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          item.role === 'owner'
                            ? 'bg-[#E7F3EF] text-[#00655A]'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {item.role}
                      </span>
                    </td>
                    <td className="p-4 text-[#3E4946]">{item.toko?.nama_toko ?? '-'}</td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#00655A] bg-[#E7F3EF] rounded-[8px] hover:bg-[#D5EBE3] cursor-pointer"
                      >
                        <i className="bi bi-pencil mr-1"></i> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-[8px] hover:bg-red-100 cursor-pointer"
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
            <label className="block text-sm font-medium text-[#3E4946] mb-1">Nama</label>
            <input
              type="text"
              value={form.data.name}
              onChange={(e) => form.setData('name', e.target.value)}
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
              required
            />
            {form.errors.name && <p className="mt-1 text-xs text-red-600">{form.errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1">Email</label>
            <input
              type="email"
              value={form.data.email}
              onChange={(e) => form.setData('email', e.target.value)}
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
              required
            />
            {form.errors.email && <p className="mt-1 text-xs text-red-600">{form.errors.email}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#3E4946] mb-1">Role</label>
              <select
                value={form.data.role}
                onChange={(e) => form.setData('role', e.target.value)}
                className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-select"
              >
                <option value="kasir">Kasir</option>
                <option value="owner">Owner</option>
              </select>
            </div>

            {form.data.role === 'kasir' && (
              <div>
                <label className="block text-sm font-medium text-[#3E4946] mb-1">Toko</label>
                <select
                  value={form.data.toko_id}
                  onChange={(e) => form.setData('toko_id', e.target.value)}
                  className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-select"
                  required
                >
                  <option value="">Pilih Toko</option>
                  {listToko.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama_toko}
                    </option>
                  ))}
                </select>
                {form.errors.toko_id && (
                  <p className="mt-1 text-xs text-red-600">{form.errors.toko_id}</p>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1">
              Password {editing && <span className="text-xs text-[#6E7976]">(kosongkan jika tidak diubah)</span>}
            </label>
            <input
              type="password"
              value={form.data.password}
              onChange={(e) => form.setData('password', e.target.value)}
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-input"
              required={!editing}
            />
            {form.errors.password && (
              <p className="mt-1 text-xs text-red-600">{form.errors.password}</p>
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
