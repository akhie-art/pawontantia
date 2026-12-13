import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import PageHeader from '@/Components/PageHeader';
import Modal from '@/Components/Modal';
import ConfirmModal from '@/Components/ConfirmModal';
import Pagination from '@/Components/Pagination';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { Card } from '@/Components/ui/card';
import { usePermission } from '@/Utils/usePermission';

const ICON_OPTIONS = [
  { value: 'dinner_dining', label: 'Nasi Kotak / Paket' },
  { value: 'local_fire_department', label: 'Spesial / Unggulan' },
  { value: 'ramen_dining', label: 'Prasmanan / Mie' },
  { value: 'cake', label: 'Snack Box / Dessert' },
  { value: 'local_cafe', label: 'Minuman' },
  { value: 'set_meal', label: 'Tumpeng / Hantaran' },
];

export default function Kategori({ kategoris, filters }) {
  const { can } = usePermission();
  const [search, setSearch] = useState(filters.search ?? '');
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const form = useForm({
    nama_kategori: '',
    ikon: 'dinner_dining',
    keterangan: '',
  });

  const rows = kategoris?.data ?? [];

  const openCreate = () => {
    setEditing(null);
    form.setData({ nama_kategori: '', ikon: 'dinner_dining', keterangan: '' });
    form.clearErrors();
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    form.setData({
      nama_kategori: item.nama_kategori ?? '',
      ikon: item.ikon ?? 'dinner_dining',
      keterangan: item.keterangan ?? '',
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editing) {
      form.put(`/kategori/${editing.id}`, { onSuccess: () => setModalOpen(false) });
    } else {
      form.post('/kategori', { onSuccess: () => setModalOpen(false) });
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    router.delete(`/kategori/${deleteTarget.id}`, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const handleBulkDelete = () => {
    router.post(
      '/kategori/bulk-delete',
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
    <div className="p-5 sm:p-6">
      <Head title="Kategori Menu Catering" />

      <PageHeader
        title="Kategori Menu"
        subtitle="Kelompokkan paket menu catering agar mudah dicari di Kasir POS"
        actions={
          <>
            {selectedIds.length > 0 && can('delete') && (
              <Button variant="destructive" onClick={() => setBulkDeleteOpen(true)}>
                <Trash2 className="w-4 h-4" />
                Hapus Terpilih ({selectedIds.length})
              </Button>
            )}
            {can('create') && (
              <Button
                onClick={openCreate}
                className="bg-[#00655A] hover:bg-[#158073]"
              >
                <Plus className="w-4 h-4" />
                Tambah Kategori
              </Button>
            )}
          </>
        }
      />

      <Card className="overflow-hidden border-[#D5DDD9]">
        <div className="p-4 border-b border-[#D5DDD9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.get('/kategori', { search }, { preserveState: true, replace: true });
            }}
            className="flex items-center gap-2 sm:w-80"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6E7976]" />
              <Input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama kategori..."
                className="pl-9 border-[#D5DDD9]"
              />
            </div>
            <Button type="submit" variant="secondary">
              Cari
            </Button>
          </form>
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
                <th className="p-4 text-left">Kategori</th>
                <th className="p-4 text-left">Keterangan</th>
                <th className="p-4 text-right">Jumlah Menu</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DDD9] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-[#3E4946]">
                    <Tag className="w-8 h-8 mx-auto mb-2 text-[#6E7976]/50" />
                    Belum ada kategori menu catering.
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
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-[8px] bg-[#E7F3EF] text-[#00655A] flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-lg">
                            {item.ikon || 'dinner_dining'}
                          </span>
                        </span>
                        <span className="font-semibold text-[#181D1B]">
                          {item.nama_kategori}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-[#3E4946]">{item.keterangan || '-'}</td>
                    <td className="p-4 text-right">
                      <Badge className="bg-[#CBECE6] text-[#00655A]">
                        {item.barang_count ?? 0} menu
                      </Badge>
                    </td>
                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      {can('edit') && (
                        <Button size="sm" variant="outline" onClick={() => openEdit(item)}>
                          <Pencil className="w-3.5 h-3.5 text-[#00655A]" />
                        </Button>
                      )}
                      {can('delete') && (
                        <Button size="sm" variant="outline" onClick={() => setDeleteTarget(item)}>
                          <Trash2 className="w-3.5 h-3.5 text-[#BA1A1A]" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination meta={kategoris} />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Kategori Menu' : 'Tambah Kategori Menu'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#181D1B] mb-1">
              Nama Kategori
            </label>
            <Input
              type="text"
              value={form.data.nama_kategori}
              onChange={(e) => form.setData('nama_kategori', e.target.value)}
              placeholder="Contoh: Nasi Kotak"
              required
            />
            {form.errors.nama_kategori && (
              <p className="mt-1 text-xs text-[#BA1A1A]">{form.errors.nama_kategori}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#181D1B] mb-1">Ikon</label>
            <select
              value={form.data.ikon}
              onChange={(e) => form.setData('ikon', e.target.value)}
              className="w-full h-9 px-3 border border-[#D5DDD9] rounded-[8px] text-sm bg-white"
            >
              {ICON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#181D1B] mb-1">
              Keterangan <span className="text-xs text-[#6E7976]">(Opsional)</span>
            </label>
            <Input
              type="text"
              value={form.data.keterangan}
              onChange={(e) => form.setData('keterangan', e.target.value)}
              placeholder="Deskripsi singkat kategori..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#D5DDD9]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={form.processing}
              className="bg-[#00655A] hover:bg-[#158073]"
            >
              {form.processing ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Yakin ingin menghapus kategori "${deleteTarget?.nama_kategori}"?`}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Hapus Banyak Kategori"
        message={`Yakin ingin menghapus ${selectedIds.length} kategori terpilih?`}
      />
    </div>
  );
}
