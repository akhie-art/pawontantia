import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
  Calendar,
  ClipboardList,
  GripVertical,
  Kanban,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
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
import { Card } from '@/Components/ui/card';
import CustomSelect from '@/Components/ui/select';
import { usePermission } from '@/Utils/usePermission';
import { formatDate, formatRupiah } from '@/Utils/format';

const STATUS_META = {
  menunggu: {
    label: 'Menunggu',
    bg: 'bg-[#FAEDE7]',
    text: 'text-[#B85C38]',
    dot: 'bg-[#B85C38]',
  },
  diproses: {
    label: 'Di Dapur',
    bg: 'bg-[#FDF6E7]',
    text: 'text-[#9A6B16]',
    dot: 'bg-[#C8943A]',
  },
  siap_saji: {
    label: 'Siap Saji',
    bg: 'bg-[#E8F1ED]',
    text: 'text-[#173D32]',
    dot: 'bg-[#173D32]',
  },
  selesai: {
    label: 'Selesai',
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#15803D]',
    dot: 'bg-[#15803D]',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    bg: 'bg-[#FEE2E2]',
    text: 'text-[#B91C1C]',
    dot: 'bg-[#B91C1C]',
  },
};

const KANBAN_STAGES = ['menunggu', 'diproses', 'siap_saji', 'selesai'];

function extractOrderDetails(item) {
  if (Array.isArray(item?.menu_items) && item.menu_items.length > 0) {
    return {
      menuItems: item.menu_items,
      note: item?.catatan ? String(item.catatan).trim() : '',
    };
  }

  const raw = String(item?.catatan ?? '').trim();
  if (!raw) return { menuItems: [], note: '' };

  if (raw.startsWith('Pesanan dari Landing Page:')) {
    const lines = raw.split('\n').slice(1);
    const menuItems = [];
    const noteLines = [];
    for (const line of lines) {
      const trimmed = line.trim();
      const match = trimmed.match(/^-\s+(.+?)\s+x(\d+)\s*(?:\(([^)]+)\))?$/);
      if (match) {
        menuItems.push({
          nama: match[1],
          qty: Number(match[2]),
          subtotalText: match[3] ?? '',
        });
      } else if (trimmed.toLowerCase().startsWith('catatan:')) {
        const cleaned = trimmed.replace(/^catatan:\s*/i, '').trim();
        if (cleaned) noteLines.push(cleaned);
      } else if (trimmed) {
        noteLines.push(trimmed);
      }
    }
    return { menuItems, note: noteLines.join('\n') };
  }

  return { menuItems: [], note: raw };
}

export default function Pesanan({
  pesanans,
  statusCounts = {},
  listToko = [],
  isKasir,
  filters,
}) {
  const { can } = usePermission();
  const [viewMode, setViewMode] = useState('board');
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
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);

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
  const cancelledRows = rows.filter((r) => r.status === 'dibatalkan');

  return (
    <div className="p-4 sm:p-7 max-w-[1440px] mx-auto space-y-5 sm:space-y-6">
      <Head title="Pesanan Warung" />

      <PageHeader
        eyebrow="Produksi & Jadwal Acara"
        title="Pesanan Warung"
        subtitle="Pantau alur persiapan dapur, pengiriman acara, dan komunikasi pelanggan"
        actions={
          <div className="w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-2">
            {/* Board vs Table Switcher */}
            <div className="inline-flex items-center p-1 rounded-xl bg-[#F2EDE4] border border-[#E5DFD3]">
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'board'
                    ? 'bg-[#173D32] text-white shadow-xs'
                    : 'text-[#5C554C] hover:text-[#1E1B18]'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                Papan Dapur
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
                  <span>Buat Pesanan</span>
                </Button>
              )}
            </div>
          </div>
        }
      />

      {/* Pipeline Summary + Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:flex-wrap no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setStatus('');
              applyFilters({ status: '' });
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              status === ''
                ? 'bg-[#173D32] text-white shadow-xs'
                : 'bg-white border border-[#E5DFD3] text-[#5C554C] hover:border-[#173D32]'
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
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                status === key
                  ? 'bg-[#173D32] text-white shadow-xs'
                  : 'bg-white border border-[#E5DFD3] text-[#5C554C] hover:border-[#173D32]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${status === key ? 'bg-[#C8943A]' : meta.dot}`}
              />
              {meta.label} ({statusCounts[key] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters({ search });
            }}
            className="flex items-center gap-2 w-full sm:w-72"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8176]" />
              <Input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode, pelanggan, HP..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm" className="h-9 shrink-0">
              Cari
            </Button>
          </form>

          {!isKasir && (
            <CustomSelect
              className="w-full sm:w-44"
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
        </div>
      </div>

      {/* KANBAN BOARD VIEW */}
      {viewMode === 'board' ? (
        <div className="space-y-5">
          {rows.length === 0 ? (
            <Card className="p-12 text-center">
              <ClipboardList className="w-10 h-10 mx-auto mb-3 text-[#8A8176]/60" />
              <p className="text-sm font-semibold text-[#1E1B18]">
                Belum ada pesanan warung
              </p>
              <p className="text-xs text-[#8A8176] mt-1">
                Pesanan dari landing page atau input manual akan muncul di papan ini.
              </p>
            </Card>
          ) : (
            <div className="flex overflow-x-auto gap-4 pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory 2xl:grid 2xl:grid-cols-4 2xl:overflow-visible 2xl:pb-0 items-start">
              {KANBAN_STAGES.map((stageKey) => {
                const meta = STATUS_META[stageKey];
                const stageItems = rows.filter((r) => r.status === stageKey);
                const isDropTarget = dragOverStage === stageKey;
                return (
                  <div
                    key={stageKey}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverStage !== stageKey) setDragOverStage(stageKey);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget)) {
                        setDragOverStage((prev) => (prev === stageKey ? null : prev));
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const droppedId = Number(e.dataTransfer.getData('text/plain') || draggingId);
                      setDragOverStage(null);
                      setDraggingId(null);
                      if (!droppedId) return;
                      const found = rows.find((r) => r.id === droppedId);
                      if (found && found.status !== stageKey) {
                        handleStatusChange(droppedId, stageKey);
                      }
                    }}
                    className={`w-[84vw] sm:w-[300px] lg:w-[295px] 2xl:w-auto shrink-0 snap-start rounded-2xl border p-3.5 space-y-3 min-h-[220px] transition-all ${
                      isDropTarget
                        ? 'bg-[#E8F1ED]/80 border-[#173D32] ring-2 ring-[#173D32]/25'
                        : 'bg-[#F2EDE4]/70 border-[#E5DFD3]'
                    }`}
                  >
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                        <h3 className="text-sm font-bold text-[#1E1B18]">{meta.label}</h3>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-white text-[#5C554C] border border-[#E5DFD3] tabular-nums">
                        {stageItems.length}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {stageItems.length === 0 ? (
                        <div
                          className={`rounded-xl border border-dashed p-5 text-center text-xs transition-colors ${
                            isDropTarget
                              ? 'border-[#173D32] text-[#173D32] bg-white/70 font-semibold'
                              : 'border-[#D4CBB8] text-[#8A8176]'
                          }`}
                        >
                          {isDropTarget ? `Lepaskan untuk pindah ke ${meta.label}` : 'Tidak ada pesanan'}
                        </div>
                      ) : (
                        stageItems.map((item) => {
                          const { menuItems, note } = extractOrderDetails(item);
                          return (
                          <div
                            key={item.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggingId(item.id);
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', String(item.id));
                            }}
                            onDragEnd={() => {
                              setDraggingId(null);
                              setDragOverStage(null);
                            }}
                            className={`group rounded-2xl bg-white border overflow-hidden shadow-[0_1px_3px_rgba(30,27,24,0.05)] transition-all cursor-grab active:cursor-grabbing ${
                              draggingId === item.id
                                ? 'opacity-45 scale-[0.98] border-[#173D32]'
                                : 'border-[#E5DFD3] hover:border-[#173D32]/40 hover:shadow-md'
                            }`}
                          >
                            <div className={`h-1 w-full ${meta.dot}`} />

                            <div className="p-3.5 space-y-3">
                              {/* Top Row: Code + Total */}
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <GripVertical
                                    className="w-3.5 h-3.5 text-[#8A8176]/60 group-hover:text-[#5C554C] shrink-0 transition-colors"
                                    aria-hidden="true"
                                  />
                                  <span
                                    className="px-2 py-0.5 rounded-md bg-[#FAF7F2] border border-[#E5DFD3] text-[10px] font-bold text-[#B85C38] truncate"
                                    style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                                  >
                                    {item.kode_pesanan}
                                  </span>
                                </div>
                                <span className="text-sm font-bold text-[#173D32] tabular-nums whitespace-nowrap">
                                  {formatRupiah(item.total_harga)}
                                </span>
                              </div>

                              {/* Customer & Compact Meta */}
                              <div className="space-y-1.5">
                                <h4 className="text-[15px] font-bold text-[#1E1B18] leading-snug truncate">
                                  {item.nama_pelanggan}
                                </h4>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5C554C]">
                                  <span className="inline-flex items-center gap-1 font-medium">
                                    <Calendar className="w-3 h-3 text-[#B85C38] shrink-0" />
                                    {formatDate(item.tanggal_acara)}
                                  </span>
                                  {item.no_telepon && (
                                    <span className="inline-flex items-center gap-1 tabular-nums">
                                      <Phone className="w-3 h-3 text-[#8A8176] shrink-0" />
                                      {item.no_telepon}
                                    </span>
                                  )}
                                </div>

                                {item.alamat_pengiriman && (
                                  <p className="flex items-start gap-1 text-[11px] text-[#8A8176] leading-snug">
                                    <MapPin className="w-3 h-3 text-[#8A8176] shrink-0 mt-0.5" />
                                    <span className="line-clamp-2">{item.alamat_pengiriman}</span>
                                  </p>
                                )}
                              </div>

                              {/* Separate Menu Dipesan Section */}
                              {menuItems.length > 0 && (
                                <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DFD3] p-2.5 space-y-1.5">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#173D32] flex items-center gap-1">
                                    <UtensilsCrossed className="w-3 h-3 text-[#B85C38]" />
                                    Menu Dipesan
                                  </p>
                                  <ul className="space-y-1 text-xs">
                                    {menuItems.map((m, idx) => (
                                      <li
                                        key={idx}
                                        className="flex items-center justify-between gap-2 text-[#1E1B18]"
                                      >
                                        <span className="truncate">
                                          <span className="font-bold text-[#173D32] tabular-nums">
                                            {m.qty}x
                                          </span>{' '}
                                          {m.nama}
                                        </span>
                                        <span className="text-[11px] font-semibold text-[#5C554C] tabular-nums shrink-0">
                                          {m.subtotal != null
                                            ? formatRupiah(m.subtotal)
                                            : m.subtotalText ?? ''}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Separate Customer Note Section */}
                              {note && (
                                <div className="bg-[#FDF6E7]/70 border-l-2 border-[#C8943A] rounded-r-lg px-2.5 py-2 text-[11px] text-[#5C554C]">
                                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#9A6B16] mb-0.5">
                                    Catatan
                                  </span>
                                  <p className="leading-relaxed line-clamp-3 whitespace-pre-line">
                                    {note}
                                  </p>
                                </div>
                              )}

                              {/* Footer Actions */}
                              <div className="pt-2.5 border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2">
                                <CustomSelect
                                  className="w-auto min-w-0"
                                  triggerClassName={`h-7 px-2.5 py-1 rounded-lg text-[11px] font-bold border-0 ${meta.bg} ${meta.text}`}
                                  value={item.status}
                                  onChange={(val) => handleStatusChange(item.id, val)}
                                  options={Object.entries(STATUS_META).map(([k, m]) => ({
                                    value: k,
                                    label: m.label,
                                    dotClass: m.dot,
                                  }))}
                                />

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    title="Kirim Pesan WhatsApp"
                                    onClick={() => openMessageModal(item)}
                                    className="w-7 h-7 rounded-lg bg-[#E8F1ED] text-[#173D32] hover:bg-[#173D32] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </button>
                                  {can('edit') && (
                                    <button
                                      type="button"
                                      title="Edit Pesanan"
                                      onClick={() => openEdit(item)}
                                      className="w-7 h-7 rounded-lg bg-[#F2EDE4] text-[#5C554C] hover:text-[#1E1B18] flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {can('delete') && (
                                    <button
                                      type="button"
                                      title="Hapus Pesanan"
                                      onClick={() => setDeleteTarget(item)}
                                      className="w-7 h-7 rounded-lg bg-[#FEE2E2]/70 text-[#B91C1C] hover:bg-[#FEE2E2] flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {cancelledRows.length > 0 && (
            <Card className="p-4 bg-[#FAF7F2]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C] mb-2.5">
                Dibatalkan ({cancelledRows.length})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {cancelledRows.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white border border-[#E5DFD3] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1E1B18] truncate">
                        {item.kode_pesanan} • {item.nama_pelanggan}
                      </p>
                      <p className="text-[11px] text-[#8A8176]">
                        {formatDate(item.tanggal_acara)} • {formatRupiah(item.total_harga)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openMessageModal(item)}
                        className="p-1.5 rounded-lg bg-[#E8F1ED] text-[#173D32] cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                      {can('edit') && (
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg bg-[#F2EDE4] text-[#5C554C] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="overflow-hidden">
            <Pagination meta={pesanans} />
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
                  <th className="p-4 text-left">Kode Pesanan</th>
                  <th className="p-4 text-left">Pelanggan</th>
                  <th className="p-4 text-left">Tanggal Acara</th>
                  <th className="p-4 text-left">Cabang</th>
                  <th className="p-4 text-right">Total</th>
                  <th className="p-4 text-left">Status</th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD3] text-sm">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-[#8A8176]">
                      <ClipboardList className="w-8 h-8 mx-auto mb-2 text-[#8A8176]/50" />
                      Belum ada pesanan warung ditemukan.
                    </td>
                  </tr>
                ) : (
                  rows.map((item) => {
                    const st = STATUS_META[item.status] ?? STATUS_META.menunggu;
                    return (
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
                        <td
                          className="p-4 text-xs font-bold text-[#B85C38]"
                          style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                        >
                          {item.kode_pesanan}
                        </td>
                        <td className="p-4">
                          <p className="font-semibold text-[#1E1B18]">{item.nama_pelanggan}</p>
                          {item.no_telepon && (
                            <p className="text-xs text-[#8A8176]">{item.no_telepon}</p>
                          )}
                        </td>
                        <td className="p-4 text-[#1E1B18]">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                            <Calendar className="w-3.5 h-3.5 text-[#B85C38]" />
                            {formatDate(item.tanggal_acara)}
                          </span>
                        </td>
                        <td className="p-4 text-[#5C554C]">{item.toko?.nama_toko ?? '-'}</td>
                        <td className="p-4 text-right font-bold text-[#173D32] tabular-nums">
                          {formatRupiah(item.total_harga)}
                        </td>
                        <td className="p-4">
                          <CustomSelect
                            className="w-auto"
                            triggerClassName={`h-7 px-2.5 py-1 rounded-full text-xs font-semibold border-0 ${st.bg} ${st.text}`}
                            value={item.status}
                            onChange={(val) => handleStatusChange(item.id, val)}
                            options={Object.entries(STATUS_META).map(([k, m]) => ({
                              value: k,
                              label: m.label,
                              dotClass: m.dot,
                            }))}
                          />
                        </td>
                        <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                          <Button
                            size="sm"
                            variant="outline"
                            title="Kirim Pesan WhatsApp"
                            aria-label={`Kirim pesan ke ${item.nama_pelanggan}`}
                            onClick={() => openMessageModal(item)}
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#173D32]" />
                          </Button>
                          {can('edit') && (
                            <Button size="sm" variant="outline" onClick={() => openEdit(item)}>
                              <Pencil className="w-3.5 h-3.5 text-[#5C554C]" />
                            </Button>
                          )}
                          {can('delete') && (
                            <Button size="sm" variant="outline" onClick={() => setDeleteTarget(item)}>
                              <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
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
      )}

      {/* Slide-Over Drawer: Create / Edit Pesanan */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Pesanan Warung' : 'Buat Pesanan Warung'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                Cabang / Dapur *
              </label>
              <CustomSelect
                disabled={isKasir}
                value={form.data.toko_id}
                onChange={(val) => form.setData('toko_id', val)}
                placeholder="-- Pilih Cabang --"
                options={[
                  { value: '', label: '-- Pilih Cabang --' },
                  ...listToko.map((t) => ({ value: String(t.id), label: t.nama_toko })),
                ]}
              />
              {form.errors.toko_id && (
                <p className="text-xs text-[#B91C1C] mt-1">{form.errors.toko_id}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                Tanggal Acara *
              </label>
              <Input
                type="date"
                required
                value={form.data.tanggal_acara}
                onChange={(e) => form.setData('tanggal_acara', e.target.value)}
              />
              {form.errors.tanggal_acara && (
                <p className="text-xs text-[#B91C1C] mt-1">{form.errors.tanggal_acara}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                Nama Pelanggan *
              </label>
              <Input
                type="text"
                required
                value={form.data.nama_pelanggan}
                onChange={(e) => form.setData('nama_pelanggan', e.target.value)}
                placeholder="Nama pemesan / instansi"
              />
              {form.errors.nama_pelanggan && (
                <p className="text-xs text-[#B91C1C] mt-1">{form.errors.nama_pelanggan}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                No. WhatsApp / Telepon
              </label>
              <Input
                type="text"
                value={form.data.no_telepon}
                onChange={(e) => form.setData('no_telepon', e.target.value)}
                placeholder="08xxxxxxxxxx"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                Total Harga *
              </label>
              <CurrencyInput
                required
                value={form.data.total_harga}
                onValueChange={(val) => form.setData('total_harga', val)}
                placeholder="0"
              />
              {form.errors.total_harga && (
                <p className="text-xs text-[#B91C1C] mt-1">{form.errors.total_harga}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                Status *
              </label>
              <CustomSelect
                value={form.data.status}
                onChange={(val) => form.setData('status', val)}
                options={Object.entries(STATUS_META).map(([k, m]) => ({
                  value: k,
                  label: m.label,
                  dotClass: m.dot,
                }))}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
              Alamat Pengiriman
            </label>
            <Input
              type="text"
              value={form.data.alamat_pengiriman}
              onChange={(e) => form.setData('alamat_pengiriman', e.target.value)}
              placeholder="Alamat lengkap lokasi acara..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
              Catatan &amp; Rincian Menu
            </label>
            <textarea
              rows={4}
              value={form.data.catatan}
              onChange={(e) => form.setData('catatan', e.target.value)}
              placeholder="Rincian paket menu, jumlah pax, permintaan khusus..."
              className="w-full px-3.5 py-2.5 border border-[#E5DFD3] rounded-xl text-sm text-[#1E1B18] focus:border-[#173D32] focus:outline-none focus:ring-2 focus:ring-[#173D32]/15"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E5DFD3]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={form.processing}>
              {form.processing ? 'Menyimpan...' : 'Simpan Pesanan'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Slide-Over Drawer: Kirim Pesan WhatsApp */}
      <Modal
        open={Boolean(messageTarget)}
        onClose={() => setMessageTarget(null)}
        title={`Kirim Pesan — ${messageTarget?.nama_pelanggan ?? ''}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={sendWhatsAppMessage} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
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
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-2">
              Template Cepat:
            </span>
            <div className="flex flex-wrap gap-2">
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
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#E8F1ED] text-[#173D32] hover:bg-[#173D32] hover:text-white transition-colors cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
              Isi Pesan *
            </label>
            <textarea
              rows={8}
              required
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#E5DFD3] rounded-xl text-sm text-[#1E1B18] focus:border-[#173D32] focus:outline-none focus:ring-2 focus:ring-[#173D32]/15"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E5DFD3]">
            <Button type="button" variant="outline" onClick={() => setMessageTarget(null)}>
              Batal
            </Button>
            <Button type="submit" variant="accent">
              <Send className="w-3.5 h-3.5" />
              Kirim via WhatsApp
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
    </div>
  );
}
