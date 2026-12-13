import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
  Eye,
  ImagePlus,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import PageHeader from '@/Components/PageHeader';
import CurrencyInput from '@/Components/CurrencyInput';
import Modal from '@/Components/Modal';
import ConfirmModal from '@/Components/ConfirmModal';
import Pagination from '@/Components/Pagination';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { Card } from '@/Components/ui/card';
import CustomSelect from '@/Components/ui/select';
import { usePermission } from '@/Utils/usePermission';
import { formatNumber, formatRupiah } from '@/Utils/format';

export default function Menu({ menus, listKategori = [], listToko = [], isKasir, filters }) {
  const { can } = usePermission();
  const [viewMode, setViewMode] = useState('grid');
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
    <div className="p-5 sm:p-7 max-w-[1440px] mx-auto space-y-6">
      <Head title="Daftar Menu Warung" />

      <PageHeader
        eyebrow="Katalog Hidangan"
        title="Daftar Menu Warung"
        subtitle="Kelola foto hidangan, kategori, harga modal, harga jual, dan kuota porsi per dapur"
        actions={
          <div className="w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-2">
            <div className="inline-flex items-center p-1 rounded-xl bg-[#F2EDE4] border border-[#E5DFD3]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#173D32] text-white shadow-xs'
                    : 'text-[#5C554C] hover:text-[#1E1B18]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Katalog
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#173D32] text-white shadow-xs'
                    : 'text-[#5C554C] hover:text-[#1E1B18]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                Tabel
              </button>
            </div>

            <div className="flex items-center gap-2">
              {selectedIds.length > 0 && can('delete') && (
                <Button variant="destructive" size="sm" className="h-9 sm:h-10 sm:px-4" onClick={() => setBulkDeleteOpen(true)}>
                  <Trash2 className="w-4 h-4" />
                  Hapus ({selectedIds.length})
                </Button>
              )}
              {can('create') && (
                <Button size="sm" className="h-9 sm:h-10 sm:px-4" onClick={openCreate}>
                  <Plus className="w-4 h-4" />
                  Tambah Menu
                </Button>
              )}
            </div>
          </div>
        }
      />

      {/* Filter Bar */}
      <Card className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters({ search });
          }}
          className="flex items-center gap-2 w-full lg:w-80"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8176]" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama menu..."
              className="pl-9 h-9 text-xs"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="h-9 shrink-0">
            Cari
          </Button>
        </form>

        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          {!isKasir && (
            <CustomSelect
              className="flex-1 sm:flex-none sm:w-44"
              triggerClassName="h-9 text-xs"
              value={tokoId}
              onChange={(val) => {
                setTokoId(val);
                applyFilters({ toko_id: val });
              }}
              options={[
                { value: '', label: 'Semua Cabang' },
                ...listToko.map((t) => ({ value: String(t.id), label: t.nama_toko })),
              ]}
            />
          )}

          <div className="flex items-center gap-1.5 text-xs font-medium text-[#5C554C] shrink-0">
            <span className="hidden sm:inline">Tampilkan</span>
            <CustomSelect
              className="w-[70px]"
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
            <span>menu</span>
          </div>
        </div>
      </Card>

      {/* VISUAL CATALOG VIEW */}
      {viewMode === 'grid' ? (
        <div className="space-y-5">
          {rows.length === 0 ? (
            <Card className="p-12 text-center">
              <UtensilsCrossed className="w-10 h-10 mx-auto mb-3 text-[#8A8176]/60" />
              <p className="text-sm font-semibold text-[#1E1B18]">
                Belum ada menu warung terdaftar.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:gap-5">
              {rows.map((item) => {
                const margin = Number(item.harga_jual ?? 0) - Number(item.harga_beli ?? 0);
                return (
                  <div
                    key={item.id}
                    className="group rounded-xl sm:rounded-2xl bg-white border border-[#E5DFD3] shadow-[0_1px_2px_rgba(30,27,24,0.04)] hover:border-[#173D32]/40 overflow-hidden flex flex-col transition-all"
                  >
                    <div className="relative aspect-square sm:aspect-[4/3] bg-[#F2EDE4] overflow-hidden flex items-center justify-center">
                      {item.gambar ? (
                        <img
                          src={`/storage/${item.gambar}`}
                          alt={item.nama_barang}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-[#8A8176]">
                          <UtensilsCrossed className="w-6 h-6 sm:w-8 sm:h-8 opacity-50" />
                          <span className="hidden sm:inline text-[11px] font-medium">Belum ada foto</span>
                        </div>
                      )}
                      {item.kategori && (
                        <div className="hidden sm:flex absolute top-3 left-3 flex-wrap gap-1.5">
                          <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#173D32] text-[11px] font-bold shadow-xs">
                            {item.kategori.nama_kategori}
                          </span>
                        </div>
                      )}
                      <div className="absolute bottom-1.5 left-1.5 sm:bottom-auto sm:left-auto sm:top-3 sm:right-3">
                        <Badge
                          variant={
                            Number(item.stok_barang) > 10
                              ? 'success'
                              : Number(item.stok_barang) > 0
                              ? 'warning'
                              : 'destructive'
                          }
                          className="shadow-xs text-[9px] sm:text-xs px-1.5 py-0.5 sm:px-2.5"
                        >
                          {formatNumber(item.stok_barang)} porsi
                        </Badge>
                      </div>
                    </div>

                    <div className="p-2 sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-3">
                      <div>
                        <p className="hidden sm:block text-[11px] font-medium text-[#8A8176] truncate">
                          {item.toko?.nama_toko ?? '-'}
                        </p>
                        <h3 className="text-xs sm:text-base font-bold text-[#1E1B18] sm:mt-1 line-clamp-2 leading-snug">
                          {item.nama_barang}
                        </h3>
                      </div>

                      <div className="space-y-2 sm:space-y-3">
                        <div className="flex items-baseline justify-between pt-1.5 sm:pt-2 border-t border-[#E5DFD3]">
                          <div>
                            <p className="hidden sm:block text-[10px] uppercase tracking-wider text-[#8A8176] font-semibold">
                              Harga Jual
                            </p>
                            <p className="text-xs sm:text-base font-bold text-[#173D32] tabular-nums">
                              {formatRupiah(item.harga_jual)}
                            </p>
                          </div>
                          <div className="hidden sm:block text-right">
                            <p className="text-[10px] uppercase tracking-wider text-[#8A8176] font-semibold">
                              Margin
                            </p>
                            <p className="text-xs font-bold text-[#B85C38] tabular-nums">
                              +{formatRupiah(margin)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 sm:gap-1.5">
                          {can('view') && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setViewItem(item)}
                              title="Detail"
                              className="flex-1 h-7 sm:h-8 px-1.5 sm:px-3"
                            >
                              <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                              <span className="hidden sm:inline">Detail</span>
                            </Button>
                          )}
                          {can('edit') && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => openEdit(item)}
                              title="Edit"
                              className="flex-1 h-7 sm:h-8 px-1.5 sm:px-3"
                            >
                              <Pencil className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                              <span className="hidden sm:inline">Edit</span>
                            </Button>
                          )}
                          {can('delete') && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDeleteTarget(item)}
                              title="Hapus Menu"
                              className="flex-1 sm:flex-none h-7 sm:h-8 px-1.5 sm:px-2.5"
                            >
                              <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#B91C1C]" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <Card className="overflow-hidden">
            <Pagination meta={menus} />
          </Card>
        </div>
      ) : (
        /* TABLE VIEW */
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E5DFD3]">
              <thead className="bg-[#F2EDE4] text-[11px] font-bold text-[#5C554C] uppercase tracking-wider">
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
                    onClick={() => toggleSort('nama_barang')}
                    className="p-4 text-left cursor-pointer hover:text-[#173D32]"
                  >
                    Nama Menu
                  </th>
                  <th className="p-4 text-left">Cabang / Dapur</th>
                  <th
                    onClick={() => toggleSort('harga_beli')}
                    className="p-4 text-right cursor-pointer hover:text-[#173D32]"
                  >
                    Harga Modal
                  </th>
                  <th
                    onClick={() => toggleSort('harga_jual')}
                    className="p-4 text-right cursor-pointer hover:text-[#173D32]"
                  >
                    Harga Jual
                  </th>
                  <th
                    onClick={() => toggleSort('stok_barang')}
                    className="p-4 text-right cursor-pointer hover:text-[#173D32]"
                  >
                    Porsi Tersedia
                  </th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD3] text-sm">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-[#8A8176]">
                      <UtensilsCrossed className="w-8 h-8 mx-auto mb-2 text-[#8A8176]/50" />
                      Belum ada menu warung terdaftar.
                    </td>
                  </tr>
                ) : (
                  rows.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAF7F2] transition-colors">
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
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {item.gambar ? (
                            <img
                              src={`/storage/${item.gambar}`}
                              alt={item.nama_barang}
                              className="w-11 h-11 rounded-xl object-cover border border-[#E5DFD3] shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-[#F2EDE4] border border-[#E5DFD3] flex items-center justify-center text-[#8A8176] shrink-0">
                              <UtensilsCrossed className="w-4 h-4" />
                            </div>
                          )}
                          <div>
                            <span className="font-semibold text-[#1E1B18] block">{item.nama_barang}</span>
                            {item.kategori && (
                              <span className="text-xs text-[#B85C38] font-semibold">{item.kategori.nama_kategori}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-[#5C554C]">{item.toko?.nama_toko ?? '-'}</td>
                      <td className="p-4 text-right text-[#5C554C] tabular-nums">{formatRupiah(item.harga_beli)}</td>
                      <td className="p-4 text-right font-bold text-[#173D32] tabular-nums">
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
                          <Button size="sm" variant="outline" onClick={() => setViewItem(item)} title="Lihat Detail">
                            <Eye className="w-3.5 h-3.5 text-[#5C554C]" />
                          </Button>
                        )}
                        {can('edit') && (
                          <Button size="sm" variant="outline" onClick={() => openEdit(item)} title="Edit Menu">
                            <Pencil className="w-3.5 h-3.5 text-[#173D32]" />
                          </Button>
                        )}
                        {can('delete') && (
                          <Button size="sm" variant="outline" onClick={() => setDeleteTarget(item)} title="Hapus Menu">
                            <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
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
      )}

      {/* Slide-Over Drawer: Create / Edit Menu */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Menu Warung' : 'Tambah Menu Warung'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                Cabang / Dapur
              </label>
              <CustomSelect
                disabled={isKasir}
                value={form.data.toko_id}
                onChange={(val) => form.setData('toko_id', val)}
                placeholder="Pilih Cabang"
                options={[
                  { value: '', label: 'Pilih Cabang' },
                  ...listToko.map((t) => ({ value: String(t.id), label: t.nama_toko })),
                ]}
              />
              {form.errors.toko_id && (
                <p className="mt-1 text-xs text-[#B91C1C]">{form.errors.toko_id}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                Kategori Menu
              </label>
              <CustomSelect
                value={form.data.kategori_id}
                onChange={(val) => form.setData('kategori_id', val)}
                placeholder="Tanpa Kategori"
                options={[
                  { value: '', label: 'Tanpa Kategori' },
                  ...listKategori.map((k) => ({
                    value: String(k.id),
                    label: k.nama_kategori,
                  })),
                ]}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
              Nama Menu / Paket Warung
            </label>
            <Input
              type="text"
              value={form.data.nama_barang}
              onChange={(e) => form.setData('nama_barang', e.target.value)}
              placeholder="Contoh: Nasi Kotak Ayam Bakar Madu"
              required
            />
            {form.errors.nama_barang && (
              <p className="mt-1 text-xs text-[#B91C1C]">{form.errors.nama_barang}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
              Foto Menu <span className="normal-case font-normal text-[#8A8176]">(Opsional, maks. 2 MB)</span>
            </label>
            <div className="flex items-center gap-4 p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DFD3]">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview menu"
                  className="w-16 h-16 rounded-xl object-cover border border-[#E5DFD3] shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-white border border-dashed border-[#D4CBB8] flex items-center justify-center text-[#8A8176] shrink-0">
                  <ImagePlus className="w-6 h-6" />
                </div>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-xs text-[#5C554C] file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#173D32] file:text-white hover:file:bg-[#1F5143] cursor-pointer"
              />
            </div>
            {form.errors.gambar && (
              <p className="mt-1 text-xs text-[#B91C1C]">{form.errors.gambar}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                Harga Modal
              </label>
              <CurrencyInput
                value={form.data.harga_beli}
                onValueChange={(val) => form.setData('harga_beli', val)}
                required
              />
              {form.errors.harga_beli && (
                <p className="mt-1 text-xs text-[#B91C1C]">{form.errors.harga_beli}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                Harga Jual
              </label>
              <CurrencyInput
                value={form.data.harga_jual}
                onValueChange={(val) => form.setData('harga_jual', val)}
                required
              />
              {form.errors.harga_jual && (
                <p className="mt-1 text-xs text-[#B91C1C]">{form.errors.harga_jual}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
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
                <p className="mt-1 text-xs text-[#B91C1C]">{form.errors.stok_barang}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E5DFD3]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={form.processing}>
              {form.processing ? 'Menyimpan...' : 'Simpan Menu'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Slide-Over Drawer: Detail Menu */}
      <Modal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title="Detail Menu Warung"
      >
        {viewItem && (
          <div className="space-y-5 text-sm">
            {viewItem.gambar && (
              <div className="rounded-2xl overflow-hidden border border-[#E5DFD3] aspect-[16/10] bg-[#F2EDE4]">
                <img
                  src={`/storage/${viewItem.gambar}`}
                  alt={viewItem.nama_barang}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 bg-[#FAF7F2] p-5 rounded-2xl border border-[#E5DFD3]">
              <div className="col-span-2">
                <p className="text-[#8A8176] text-xs">Nama Menu</p>
                <p className="font-bold text-[#1E1B18] text-base mt-0.5">{viewItem.nama_barang}</p>
              </div>
              <div>
                <p className="text-[#8A8176] text-xs">Kategori</p>
                <p className="font-bold text-[#1E1B18] mt-0.5">{viewItem.kategori?.nama_kategori ?? '-'}</p>
              </div>
              <div>
                <p className="text-[#8A8176] text-xs">Cabang / Dapur</p>
                <p className="font-bold text-[#1E1B18] mt-0.5">{viewItem.toko?.nama_toko ?? '-'}</p>
              </div>
              <div>
                <p className="text-[#8A8176] text-xs">Harga Modal</p>
                <p className="font-semibold text-[#5C554C] mt-0.5 tabular-nums">{formatRupiah(viewItem.harga_beli)}</p>
              </div>
              <div>
                <p className="text-[#8A8176] text-xs">Harga Jual</p>
                <p className="font-bold text-[#173D32] mt-0.5 tabular-nums">{formatRupiah(viewItem.harga_jual)}</p>
              </div>
              <div>
                <p className="text-[#8A8176] text-xs">Kuota Porsi Tersedia</p>
                <p className="font-bold text-[#B85C38] mt-0.5 tabular-nums">{formatNumber(viewItem.stok_barang)} porsi</p>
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
        message={`Yakin ingin menghapus ${selectedIds.length} menu warung yang dipilih?`}
      />
    </div>
  );
}
