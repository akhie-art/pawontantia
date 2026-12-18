import { useState } from 'react';
import { Loader2, MessageCircle } from 'lucide-react';
import ReportLayout from '../../Components/ReportLayout';
import { formatDateTime, formatNumber, formatRupiah } from '../../Utils/format';

export default function LaporanPenjualan({ rows, summary, listToko, isKasir, filters }) {
  const data = rows?.data ?? [];
  const [sendingWa, setSendingWa] = useState(false);

  const selectedToko = listToko?.find((t) => String(t.id) === String(filters?.toko_id));
  const periodeLabel =
    filters?.date_from || filters?.date_to
      ? `${filters?.date_from || '-'} s/d ${filters?.date_to || '-'}`
      : 'Semua Periode';

  const waMessage = [
    '*LAPORAN PENJUALAN PAWON TANTIA*',
    `Periode: ${periodeLabel}`,
    `Cabang: ${selectedToko?.nama_toko ?? 'Semua Cabang'}`,
    '',
    `Total Transaksi: ${formatNumber(summary?.totalTransaksi ?? 0)}`,
    `Total Item Terjual: ${formatNumber(summary?.totalBarangTerjual ?? 0)} porsi`,
    `Total Pendapatan: ${formatRupiah(summary?.totalPendapatan ?? 0)}`,
    `Total Modal: ${formatRupiah(summary?.totalModal ?? 0)}`,
    `Keuntungan Bersih: ${formatRupiah(summary?.totalKeuntungan ?? 0)}`,
  ].join('\n');

  const buildPdfUrl = () => {
    const qs = new URLSearchParams();
    if (filters?.search) qs.set('search', filters.search);
    if (filters?.toko_id) qs.set('toko_id', filters.toko_id);
    if (filters?.date_from) qs.set('date_from', filters.date_from);
    if (filters?.date_to) qs.set('date_to', filters.date_to);
    const str = qs.toString();
    return str ? `/laporan-penjualan/pdf?${str}` : '/laporan-penjualan/pdf';
  };

  const handleKirimWaDenganPdf = async () => {
    if (sendingWa) return;
    setSendingWa(true);

    const waUrl = `https://wa.me/6287833206312?text=${encodeURIComponent(waMessage)}`;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}_${pad(now.getHours())}.${pad(now.getMinutes())}`;
    const fileName = `laporan-penjualan-${stamp}.pdf`;

    try {
      const response = await fetch(buildPdfUrl(), { credentials: 'same-origin' });
      if (!response.ok) throw new Error('Gagal membuat PDF');

      const blob = await response.blob();
      const pdfFile = new File([blob], fileName, { type: 'application/pdf' });

      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        try {
          await navigator.share({
            title: 'Laporan Penjualan Pawon Tantia',
            text: waMessage,
            files: [pdfFile],
          });
          return;
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }

      // Fallback desktop: download PDF otomatis lalu buka chat WA tujuan
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } catch {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setSendingWa(false);
    }
  };

  return (
    <ReportLayout
      title="Laporan Penjualan"
      subtitle="Ringkasan transaksi penjualan, omzet, modal, dan keuntungan"
      routePath="/laporan-penjualan"
      pdfPath="/laporan-penjualan/pdf"
      listToko={listToko}
      isKasir={isKasir}
      filters={filters}
      paginationMeta={rows}
      extraActions={
        <button
          type="button"
          onClick={handleKirimWaDenganPdf}
          disabled={sendingWa}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#173D32] hover:bg-[#1F5143] disabled:opacity-60 rounded-xl transition-colors shadow-xs cursor-pointer"
        >
          {sendingWa ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <MessageCircle className="w-4 h-4" />
          )}
          {sendingWa ? 'Menyiapkan PDF...' : 'Kirim WA + PDF'}
        </button>
      }
      summaryCards={[
        { label: 'Total Item Terjual', value: formatNumber(summary?.totalBarangTerjual) },
        { label: 'Total Pendapatan', value: formatRupiah(summary?.totalPendapatan), color: 'text-[#173D32]' },
        { label: 'Total Modal', value: formatRupiah(summary?.totalModal), color: 'text-[#5C554C]' },
        { label: 'Keuntungan Bersih', value: formatRupiah(summary?.totalKeuntungan), color: 'text-emerald-700' },
      ]}
    >
      <table className="min-w-full divide-y divide-[#E5DFD3] text-sm">
        <thead className="bg-[#F2EDE4] text-xs font-semibold text-[#5C554C] uppercase">
          <tr>
            <th className="p-4 text-left">Kode Transaksi</th>
            <th className="p-4 text-left">Barang</th>
            <th className="p-4 text-left">Pelanggan</th>
            <th className="p-4 text-left">Toko</th>
            <th className="p-4 text-left">Pembayaran</th>
            <th className="p-4 text-right">Qty</th>
            <th className="p-4 text-right">Total</th>
            <th className="p-4 text-left">Tanggal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5DFD3]">
          {data.length === 0 ? (
            <tr>
              <td colSpan={8} className="p-8 text-center text-[#5C554C]">
                Tidak ada data penjualan pada periode ini.
              </td>
            </tr>
          ) : (
            data.map((item) => (
              <tr key={item.id} className="hover:bg-[#F7F4EE] transition-colors">
                <td className="p-4 font-mono text-xs text-[#173D32]">{item.kode_transaksi}</td>
                <td className="p-4 font-semibold text-[#1E1B18]">{item.barang?.nama_barang ?? '-'}</td>
                <td className="p-4 text-[#5C554C]">{item.nama_pelanggan}</td>
                <td className="p-4 text-[#5C554C]">{item.toko?.nama_toko ?? '-'}</td>
                <td className="p-4">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      (item.metode_pembayaran ?? 'Tunai') === 'QRIS'
                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                        : 'bg-[#E8F1ED] text-[#173D32] border border-[#173D32]/15'
                    }`}
                  >
                    {item.metode_pembayaran ?? 'Tunai'}
                  </span>
                </td>
                <td className="p-4 text-right">{formatNumber(item.jumlah_barang)}</td>
                <td className="p-4 text-right font-bold text-[#1E1B18]">{formatRupiah(item.total_harga)}</td>
                <td className="p-4 text-xs text-[#5C554C]">{formatDateTime(item.created_at)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </ReportLayout>
  );
}
