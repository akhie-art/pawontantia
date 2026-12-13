import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Eye, ImagePlus, Pencil, Plus, Search, Trash2, UtensilsCrossed } from 'lucide-react';
import PageHeader from '@/Components/PageHeader';
import Modal from '@/Components/Modal';
import ConfirmModal from '@/Components/ConfirmModal';
import Pagination from '@/Components/Pagination';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { Card } from '@/Components/ui/card';
import { usePermission } from '@/Utils/usePermission';
import { formatNumber, formatRupiah } from '@/Utils/format';

export default function Menu({ menus, listKategori = [], listToko = [], isKasir, filters }) {
  const { can } = usePermission();
  const [search, setSearch] = useState(filters.search ?? '');
  const [perPage, setPerPage] = useState(filters.perPage ?? 10);
  const [tokoId, setTokoId] = useState(filters.toko_id ?? '');
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const form = useForm({
    kode_barang: '',
    nama_barang: '',
    kategori_id: '',
    gambar: null,
    harga_beli: '',
    harga_jual: '',
    stok_barang: '',
    toko_id: isKasir && listToko[0] ? String(listToko[0].id) : '',
  });

  const rows = menus?.data ?? [];

  const applyFilters = (next = {}) => {
    router.get(
      '/menu',
      {
        search: next.search ?? search,
        perPage: next.perPage ?? perPage,
        toko_id: next.toko_id ?? tokoId,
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
    setPreviewUrl(null);
    form.setData({
      kode_barang: '',
      nama_barang: '',
      kategori_id: '',
      gambar: null,
      harga_beli: '',
      harga_jual: '',
      stok_barang: '',
      toko_id: isKasir && listToko[0] ? String(listToko[0].id) : '',
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setPreviewUrl(item.gambar ? `/storage/${item.gambar}` : null);
    form.setData({
      kode_barang: String(item.kode_barang ?? ''),
      nama_barang: item.nama_barang ?? '',
      kategori_id: item.kategori_id ? String(item.kategori_id) : '',
      gambar: null,
      harga_beli: String(item.harga_beli ?? ''),
      harga_jual: String(item.harga_jual ?? ''),
      stok_barang: String(item.stok_barang ?? ''),
      toko_id: String(item.toko_id ?? ''),
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] ?? null;
    form.setData('gambar', file);
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(editing?.gambar ? `/storage/${editing.gambar}` : null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editing) {
      router.post(
        `/menu/${editing.id}`,
        {
          ...form.data,
          _method: 'put',
        },
        {
          forceFormData: true,
          onSuccess: () => setModalOpen(false),
        }
      );
    } else {
      form.post('/menu', {
        forceFormData: true,
        onSuccess: () => setModalOpen(false),
      });
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    router.delete(`/menu/${deleteTarget.id}`, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const handleBulkDelete = () => {
    router.post(
      '/menu/bulk-delete',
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
      <Head title="Daftar Menu Catering" />

      <PageHeader
        title="Daftar Menu Catering"
        subtitle="Kelola paket menu, harga modal, harga jual, dan kuota porsi per dapur/cabang"
        actions={
          <>
            {selectedIds.length > 0 && can('delete') && (
              <Button variant="destructive" onClick={() => setBulkDeleteOpen(true)}>
                <Trash2 className="w-4 h-4" />
                Hapus Terpilih ({selectedIds.length})
              </Button>
            )}
            {can('create') && (
              <Button onClick={openCreate}>
                <Plus className="w-4 h-4" />
                Tambah Menu
              </Button>
            )}
          </>
        }
      />

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-[#D5DDD9] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyFilters({ search });
              }}
              className="flex items-center gap-2 sm:w-80"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6E7976]" />
                <Input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kode atau nama menu..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" variant="secondary">
                Cari
              </Button>
            </form>

            {!isKasir && (
              <select
                value={tokoId}
                onChange={(e) => {
                  setTokoId(e.target.value);
                  applyFilters({ toko_id: e.target.value });
                }}
                className="h-9 px-3 border border-[#D5DDD9] rounded-[8px] text-sm bg-white form-select"
              >
                <option value="">Semua Cabang</option>
                {listToko.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nama_toko}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 text-sm text-[#3E4946]">
            <span>Tampilkan</span>
            <select
              value={perPage}
              onChange={(e) => {
                const val = Number(e.target.value);
                setPerPage(val);
                applyFilters({ perPage: val });
              }}
              className="h-9 px-2.5 border border-[#D5DDD9] rounded-[8px] text-sm bg-white form-select"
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
                  onClick={() => toggleSort('kode_barang')}
                  className="p-4 text-left cursor-pointer hover:text-[#00655A]"
                >
                  Kode Menu
                </th>
                <th
                  onClick={() => toggleSort('nama_barang')}
                  className="p-4 text-left cursor-pointer hover:text-[#00655A]"
                >
                  Nama Menu
                </th>
                <th className="p-4 text-left">Cabang / Dapur</th>
                <th
                  onClick={() => toggleSort('harga_beli')}
                  className="p-4 text-right cursor-pointer hover:text-[#00655A]"
                >
                  Harga Modal
                </th>
                <th
                  onClick={() => toggleSort('harga_jual')}
                  className="p-4 text-right cursor-pointer hover:text-[#00655A]"
                >
                  Harga Jual
                </th>
                <th
                  onClick={() => toggleSort('stok_barang')}
                  className="p-4 text-right cursor-pointer hover:text-[#00655A]"
                >
                  Porsi Tersedia
                </th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DDD9] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-[#6E7976]">
                    <UtensilsCrossed className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    Belum ada menu catering terdaftar.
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
                    <td className="p-4 font-mono text-xs text-[#3E4946]">{item.kode_barang}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {item.gambar ? (
                          <img
                            src={`/storage/${item.gambar}`}
                            alt={item.nama_barang}
                            className="w-10 h-10 rounded-[8px] object-cover border border-[#D5DDD9] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-[8px] bg-gray-100 border border-[#D5DDD9] flex items-center justify-center text-[#6E7976] shrink-0">
                            <UtensilsCrossed className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <span className="font-semibold text-[#181D1B] block">{item.nama_barang}</span>
                          {item.kategori && (
                            <span className="text-xs text-[#00655A] font-medium">{item.kategori.nama_kategori}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-[#3E4946]">{item.toko?.nama_toko ?? '-'}</td>
                    <td className="p-4 text-right text-[#3E4946]">{formatRupiah(item.harga_beli)}</td>
                    <td className="p-4 text-right font-semibold text-[#181D1B]">
                      {formatRupiah(item.harga_jual)}
                    </td>
                    <td className="p-4 text-right">
                      <Badge
                        variant={
                          Number(item.stok_barang) > 10
                            ? 'success'
                            : Number(item.stok_barang) > 0
                            ? 'warning'
                            : 'destructive'
                        }
                      >
                        {formatNumber(item.stok_barang)} porsi
                      </Badge>
                    </td>
                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      {can('view') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewItem(item)}
                          title="Lihat Detail"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                        </Button>
                      )}
                      {can('edit') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(item)}
                          title="Edit Menu"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#00655A]" />
                        </Button>
                      )}
                      {can('delete') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDeleteTarget(item)}
                          title="Hapus Menu"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-600" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination meta={menus} />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Menu Catering' : 'Tambah Menu Catering'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#3E4946] mb-1">
                Kode Menu
              </label>
              <Input
                type="text"
                value={form.data.kode_barang}
                onChange={(e) => form.setData('kode_barang', e.target.value)}
                required
              />
              {form.errors.kode_barang && (
                <p className="mt-1 text-xs text-red-600">{form.errors.kode_barang}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#3E4946] mb-1">
                Cabang / Dapur
              </label>
              <select
                value={form.data.toko_id}
                disabled={isKasir}
                onChange={(e) => form.setData('toko_id', e.target.value)}
                className="w-full h-9 px-3 border border-[#D5DDD9] rounded-[8px] text-sm bg-white disabled:bg-gray-100 form-select"
                required
              >
                <option value="">Pilih Cabang</option>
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
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1">
              Kategori Menu
            </label>
            <select
              value={form.data.kategori_id}
              onChange={(e) => form.setData('kategori_id', e.target.value)}
              className="w-full h-9 px-3 border border-[#D5DDD9] rounded-[8px] text-sm bg-white form-select"
            >
              <option value="">Tanpa Kategori</option>
              {listKategori.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama_kategori}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1">
              Nama Menu / Paket Catering
            </label>
            <Input
              type="text"
              value={form.data.nama_barang}
              onChange={(e) => form.setData('nama_barang', e.target.value)}
              placeholder="Contoh: Nasi Kotak Ayam Bakar Madu"
              required
            />
            {form.errors.nama_barang && (
              <p className="mt-1 text-xs text-red-600">{form.errors.nama_barang}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3E4946] mb-1.5">
              Gambar Menu <span className="text-xs text-[#6E7976]">(Opsional, maks. 2 MB)</span>
            </label>
            <div className="flex items-center gap-4">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview menu"
                  className="w-16 h-16 rounded-[8px] object-cover border border-[#D5DDD9] shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-[8px] bg-[#F6FAF8] border border-dashed border-[#D5DDD9] flex items-center justify-center text-[#6E7976] shrink-0">
                  <ImagePlus className="w-6 h-6" />
                </div>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-xs text-[#3E4946] file:mr-3 file:py-2 file:px-3.5 file:rounded-[8px] file:border-0 file:text-xs file:font-semibold file:bg-[#E7F3EF] file:text-[#00655A] hover:file:bg-[#D5EBE3] cursor-pointer"
              />
            </div>
            {form.errors.gambar && (
              <p className="mt-1 text-xs text-red-600">{form.errors.gambar}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#3E4946] mb-1">
                Harga Modal (Rp)
              </label>
              <Input
                type="number"
                min="0"
                value={form.data.harga_beli}
                onChange={(e) => form.setData('harga_beli', e.target.value)}
                required
              />
              {form.errors.harga_beli && (
                <p className="mt-1 text-xs text-red-600">{form.errors.harga_beli}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#3E4946] mb-1">
                Harga Jual (Rp)
              </label>
              <Input
                type="number"
                min="0"
                value={form.data.harga_jual}
                onChange={(e) => form.setData('harga_jual', e.target.value)}
                required
              />
              {form.errors.harga_jual && (
                <p className="mt-1 text-xs text-red-600">{form.errors.harga_jual}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#3E4946] mb-1">
                Kuota Porsi
              </label>
              <Input
                type="number"
                min="0"
                value={form.data.stok_barang}
                onChange={(e) => form.setData('stok_barang', e.target.value)}
                required
              />
              {form.errors.stok_barang && (
                <p className="mt-1 text-xs text-red-600">{form.errors.stok_barang}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#D5DDD9]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={form.processing}>
              {form.processing ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title="Detail Menu Catering"
      >
        {viewItem && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4 bg-[#F6FAF8] p-4 rounded-[8px] border border-[#D5DDD9]">
              <div>
                <p className="text-[#6E7976] text-xs">Kode Menu</p>
                <p className="font-bold text-[#181D1B]">{viewItem.kode_barang}</p>
              </div>
              <div>
                <p className="text-[#6E7976] text-xs">Cabang / Dapur</p>
                <p className="font-bold text-[#181D1B]">{viewItem.toko?.nama_toko ?? '-'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[#6E7976] text-xs">Nama Menu</p>
                <p className="font-bold text-[#181D1B] text-base">{viewItem.nama_barang}</p>
              </div>
              <div>
                <p className="text-[#6E7976] text-xs">Harga Modal</p>
                <p className="font-semibold text-[#181D1B]">{formatRupiah(viewItem.harga_beli)}</p>
              </div>
              <div>
                <p className="text-[#6E7976] text-xs">Harga Jual</p>
                <p className="font-semibold text-[#00655A]">{formatRupiah(viewItem.harga_jual)}</p>
              </div>
              <div>
                <p className="text-[#6E7976] text-xs">Kuota Porsi Tersedia</p>
                <p className="font-bold text-[#181D1B]">{formatNumber(viewItem.stok_barang)} porsi</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Yakin ingin menghapus menu "${deleteTarget?.nama_barang}"?`}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Hapus Banyak Menu"
        message={`Yakin ingin menghapus ${selectedIds.length} menu catering yang dipilih?`}
      />
    </div>
  );
}
