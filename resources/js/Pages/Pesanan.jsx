import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Calendar, ClipboardList, MessageCircle, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react';
import PageHeader from '@/Components/PageHeader';
import Modal from '@/Components/Modal';
import ConfirmModal from '@/Components/ConfirmModal';
import Pagination from '@/Components/Pagination';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Card } from '@/Components/ui/card';
import { usePermission } from '@/Utils/usePermission';
import { formatDate, formatRupiah } from '@/Utils/format';

const STATUS_META = {
  menunggu: { label: 'Menunggu', bg: 'bg-[#F7DCD3]', text: 'text-[#9E3818]' },
  diproses: { label: 'Di Dapur', bg: 'bg-[#CBECE6]', text: 'text-[#00655A]' },
  siap_saji: { label: 'Siap Saji', bg: 'bg-[#DFD5EE]', text: 'text-[#6B21A8]' },
  selesai: { label: 'Selesai', bg: 'bg-[#DCFCE7]', text: 'text-[#15803D]' },
  dibatalkan: { label: 'Dibatalkan', bg: 'bg-[#FFDAD6]', text: 'text-[#93000A]' },
};

export default function Pesanan({
  pesanans,
  statusCounts = {},
  listToko = [],
  isKasir,
  filters,
}) {
  const { can } = usePermission();
  const [search, setSearch] = useState(filters.search ?? '');
  const [status, setStatus] = useState(filters.status ?? '');
  const [tokoId, setTokoId] = useState(filters.toko_id ?? '');
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [messageTarget, setMessageTarget] = useState(null);
  const [messagePhone, setMessagePhone] = useState('');
  const [messageText, setMessageText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const form = useForm({
    toko_id: isKasir && listToko[0] ? String(listToko[0].id) : '',
    nama_pelanggan: '',
    no_telepon: '',
    tanggal_acara: new Date().toISOString().slice(0, 10),
    alamat_pengiriman: '',
    catatan: '',
    total_harga: '',
    status: 'menunggu',
  });

  const rows = pesanans?.data ?? [];

  const applyFilters = (next = {}) => {
    router.get(
      '/pesanan',
      {
        search: next.search ?? search,
        status: next.status ?? status,
        toko_id: next.toko_id ?? tokoId,
      },
      { preserveState: true, replace: true }
    );
  };

  const openCreate = () => {
    setEditing(null);
    form.setData({
      toko_id: isKasir && listToko[0] ? String(listToko[0].id) : '',
      nama_pelanggan: '',
      no_telepon: '',
      tanggal_acara: new Date().toISOString().slice(0, 10),
      alamat_pengiriman: '',
      catatan: '',
      total_harga: '',
      status: 'menunggu',
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    form.setData({
      toko_id: item.toko_id ? String(item.toko_id) : '',
      nama_pelanggan: item.nama_pelanggan ?? '',
      no_telepon: item.no_telepon ?? '',
      tanggal_acara: item.tanggal_acara ?? '',
      alamat_pengiriman: item.alamat_pengiriman ?? '',
      catatan: item.catatan ?? '',
      total_harga: String(item.total_harga ?? ''),
      status: item.status ?? 'menunggu',
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editing) {
      form.put(`/pesanan/${editing.id}`, { onSuccess: () => setModalOpen(false) });
    } else {
      form.post('/pesanan', { onSuccess: () => setModalOpen(false) });
    }
  };

  const handleStatusChange = (id, nextStatus) => {
    router.patch(`/pesanan/${id}/status`, { status: nextStatus }, { preserveScroll: true });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    router.delete(`/pesanan/${deleteTarget.id}`, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const handleBulkDelete = () => {
    router.post(
      '/pesanan/bulk-delete',
      { ids: selectedIds },
      {
        onSuccess: () => {
          setSelectedIds([]);
          setBulkDeleteOpen(false);
        },
      }
    );
  };

  const buildMessageTemplate = (item, type = item?.status ?? 'konfirmasi') => {
    const statusMessages = {
      konfirmasi: 'Pesanan Anda telah kami terima dan sedang menunggu konfirmasi.',
      menunggu: 'Pesanan Anda telah kami terima dan sedang menunggu konfirmasi.',
      diproses: 'Pesanan Anda saat ini sedang dalam proses persiapan di dapur kami.',
      siap_saji: 'Pesanan Anda sudah siap saji dan siap untuk dikirim/diambil.',
      selesai: 'Pesanan Anda telah selesai. Terima kasih telah mempercayakan acara Anda kepada Pawon Tantia!',
      dibatalkan: 'Mohon maaf, pesanan Anda telah dibatalkan. Silakan hubungi kami jika ada pertanyaan.',
    };

    const note = statusMessages[type] ?? statusMessages.konfirmasi;
    return [
      `Halo ${item.nama_pelanggan},`,
      '',
      note,
      '',
      `Kode Pesanan: ${item.kode_pesanan}`,
      `Tanggal Acara: ${formatDate(item.tanggal_acara)}`,
      `Total: ${formatRupiah(item.total_harga)}`,
      '',
      'Salam hangat,',
      'Pawon Tantia',
    ].join('\n');
  };

  const openMessageModal = (item) => {
    setMessageTarget(item);
    setMessagePhone(item.no_telepon ?? '');
    setMessageText(buildMessageTemplate(item));
  };

  const sendWhatsAppMessage = (e) => {
    e.preventDefault();
    const digits = String(messagePhone ?? '').replace(/\D/g, '');
    if (!digits) return;
    const normalized = digits.startsWith('0')
      ? '62' + digits.slice(1)
      : digits.startsWith('62')
        ? digits
        : '62' + digits;
    const url = `https://wa.me/${normalized}?text=${encodeURIComponent(messageText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setMessageTarget(null);
  };

  const allSelected = rows.length > 0 && rows.every((r) => selectedIds.includes(r.id));

  return (
    <div className="p-5 sm:p-6 space-y-5">
      <Head title="Pesanan Catering" />

      <PageHeader
        title="Pesanan Catering"
        subtitle="Kelola jadwal pesanan acara, pengiriman, dan status produksi dapur"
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
                Buat Pesanan
              </Button>
            )}
          </>
        }
      />

      {/* Status Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setStatus('');
            applyFilters({ status: '' });
          }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            status === ''
              ? 'bg-[#00655A] text-white'
              : 'bg-white border border-[#D5DDD9] text-[#3E4946] hover:border-[#00655A]'
          }`}
        >
          Semua
        </button>
        {Object.entries(STATUS_META).map(([key, meta]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setStatus(key);
              applyFilters({ status: key });
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              status === key
                ? 'bg-[#00655A] text-white'
                : 'bg-white border border-[#D5DDD9] text-[#3E4946] hover:border-[#00655A]'
            }`}
          >
            {meta.label} ({statusCounts[key] ?? 0})
          </button>
        ))}
      </div>

      <Card className="overflow-hidden border-[#D5DDD9]">
        <div className="p-4 border-b border-[#D5DDD9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                placeholder="Cari kode, pelanggan, no. HP..."
                className="pl-9 border-[#D5DDD9]"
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
              className="h-9 px-3 border border-[#D5DDD9] rounded-[8px] text-sm bg-white"
            >
              <option value="">Semua Cabang / Dapur</option>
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
                <th className="p-4 text-left">Kode Pesanan</th>
                <th className="p-4 text-left">Pelanggan</th>
                <th className="p-4 text-left">Tanggal Acara</th>
                <th className="p-4 text-left">Cabang</th>
                <th className="p-4 text-right">Total</th>
                <th className="p-4 text-left">Status</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DDD9] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-[#3E4946]">
                    <ClipboardList className="w-8 h-8 mx-auto mb-2 text-[#6E7976]/50" />
                    Belum ada pesanan catering ditemukan.
                  </td>
                </tr>
              ) : (
                rows.map((item) => {
                  const st = STATUS_META[item.status] ?? STATUS_META.menunggu;
                  return (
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
                      <td
                        className="p-4 text-xs font-semibold text-[#00655A]"
                        style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                      >
                        {item.kode_pesanan}
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-[#181D1B]">{item.nama_pelanggan}</p>
                        {item.no_telepon && (
                          <p className="text-xs text-[#3E4946]">{item.no_telepon}</p>
                        )}
                      </td>
                      <td className="p-4 text-[#181D1B]">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                          <Calendar className="w-3.5 h-3.5 text-[#00655A]" />
                          {formatDate(item.tanggal_acara)}
                        </span>
                      </td>
                      <td className="p-4 text-[#3E4946]">{item.toko?.nama_toko ?? '-'}</td>
                      <td className="p-4 text-right font-bold text-[#181D1B] tabular-nums">
                        {formatRupiah(item.total_harga)}
                      </td>
                      <td className="p-4">
                        <select
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value)}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold border-0 cursor-pointer ${st.bg} ${st.text}`}
                        >
                          {Object.entries(STATUS_META).map(([k, m]) => (
                            <option key={k} value={k} className="bg-white text-[#181D1B]">
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          title="Kirim Pesan WhatsApp"
                          aria-label={`Kirim pesan ke ${item.nama_pelanggan}`}
                          onClick={() => openMessageModal(item)}
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#00655A]" />
                        </Button>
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination meta={pesanans} />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Pesanan Catering' : 'Buat Pesanan Catering'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#181D1B] mb-1">
                Nama Pelanggan
              </label>
              <Input
                type="text"
                value={form.data.nama_pelanggan}
                onChange={(e) => form.setData('nama_pelanggan', e.target.value)}
                required
              />
              {form.errors.nama_pelanggan && (
                <p className="mt-1 text-xs text-[#BA1A1A]">{form.errors.nama_pelanggan}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#181D1B] mb-1">
                No. Telepon / WhatsApp
              </label>
              <Input
                type="text"
                value={form.data.no_telepon}
                onChange={(e) => form.setData('no_telepon', e.target.value)}
                placeholder="0812..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#181D1B] mb-1">
                Cabang / Dapur
              </label>
              <select
                value={form.data.toko_id}
                disabled={isKasir}
                onChange={(e) => form.setData('toko_id', e.target.value)}
                className="w-full h-9 px-3 border border-[#D5DDD9] rounded-[8px] text-sm bg-white disabled:bg-[#F0F4F2]"
                required
              >
                <option value="">Pilih Cabang</option>
                {listToko.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nama_toko}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#181D1B] mb-1">
                Tanggal Acara
              </label>
              <Input
                type="date"
                value={form.data.tanggal_acara}
                onChange={(e) => form.setData('tanggal_acara', e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#181D1B] mb-1">
                Total Harga (Rp)
              </label>
              <Input
                type="number"
                min="0"
                value={form.data.total_harga}
                onChange={(e) => form.setData('total_harga', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#181D1B] mb-1">
                Alamat Pengiriman
              </label>
              <Input
                type="text"
                value={form.data.alamat_pengiriman}
                onChange={(e) => form.setData('alamat_pengiriman', e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#181D1B] mb-1">Status</label>
              <select
                value={form.data.status}
                onChange={(e) => form.setData('status', e.target.value)}
                className="w-full h-9 px-3 border border-[#D5DDD9] rounded-[8px] text-sm bg-white"
              >
                {Object.entries(STATUS_META).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#181D1B] mb-1">
              Catatan / Rincian Menu
            </label>
            <textarea
              rows={3}
              value={form.data.catatan}
              onChange={(e) => form.setData('catatan', e.target.value)}
              placeholder="Contoh: 50 box Nasi Liwet, kirim jam 10.00 WIB..."
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm"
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
              {form.processing ? 'Menyimpan...' : 'Simpan Pesanan'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Yakin ingin menghapus pesanan "${deleteTarget?.kode_pesanan}"?`}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Hapus Banyak Pesanan"
        message={`Yakin ingin menghapus ${selectedIds.length} pesanan terpilih?`}
      />

      <Modal
        open={Boolean(messageTarget)}
        onClose={() => setMessageTarget(null)}
        title={`Kirim Pesan — ${messageTarget?.nama_pelanggan ?? ''}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={sendWhatsAppMessage} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#181D1B] mb-1">
              Nomor WhatsApp Pelanggan *
            </label>
            <Input
              type="tel"
              required
              value={messagePhone}
              onChange={(e) => setMessagePhone(e.target.value)}
              placeholder="Contoh: 081234567890"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#3E4946] mb-1.5">
              Template Cepat:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'konfirmasi', label: 'Konfirmasi' },
                { key: 'diproses', label: 'Di Dapur' },
                { key: 'siap_saji', label: 'Siap Diantar' },
                { key: 'selesai', label: 'Selesai' },
              ].map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() =>
                    messageTarget && setMessageText(buildMessageTemplate(messageTarget, tpl.key))
                  }
                  className="px-2.5 py-1 rounded-[8px] text-xs font-medium bg-[#E7F3EF] text-[#00655A] hover:bg-[#D5EBE3] transition-colors cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#181D1B] mb-1">
              Isi Pesan *
            </label>
            <textarea
              rows={7}
              required
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm text-[#181D1B] focus:border-[#00655A] focus:outline-none focus:ring-2 focus:ring-[#00655A]/20"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#D5DDD9]">
            <Button type="button" variant="outline" onClick={() => setMessageTarget(null)}>
              Batal
            </Button>
            <Button type="submit" className="bg-[#00655A] hover:bg-[#005249]">
              <Send className="w-3.5 h-3.5" />
              Kirim via WhatsApp
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
