import ReportLayout from '../../Components/ReportLayout';
import { formatDateTime, formatNumber, formatRupiah } from '../../Utils/format';

export default function LaporanPenjualan({ rows, summary, listToko, isKasir, filters }) {
  const data = rows?.data ?? [];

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
      summaryCards={[
        { label: 'Total Item Terjual', value: formatNumber(summary?.totalBarangTerjual) },
        { label: 'Total Pendapatan', value: formatRupiah(summary?.totalPendapatan), color: 'text-[#00655A]' },
        { label: 'Total Modal', value: formatRupiah(summary?.totalModal), color: 'text-[#3E4946]' },
        { label: 'Keuntungan Bersih', value: formatRupiah(summary?.totalKeuntungan), color: 'text-emerald-700' },
      ]}
    >
      <table className="min-w-full divide-y divide-[#D5DDD9] text-sm">
        <thead className="bg-[#F0F4F2] text-xs font-semibold text-[#3E4946] uppercase">
          <tr>
            <th className="p-4 text-left">Kode Transaksi</th>
            <th className="p-4 text-left">Barang</th>
            <th className="p-4 text-left">Pelanggan</th>
            <th className="p-4 text-left">Toko</th>
            <th className="p-4 text-right">Qty</th>
            <th className="p-4 text-right">Total</th>
            <th className="p-4 text-left">Tanggal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#D5DDD9]">
          {data.length === 0 ? (
            <tr>
              <td colSpan={7} className="p-8 text-center text-[#6E7976]">
                Tidak ada data penjualan pada periode ini.
              </td>
            </tr>
          ) : (
            data.map((item) => (
              <tr key={item.id} className="hover:bg-[#F6FAF8] transition-colors">
                <td className="p-4 font-mono text-xs text-[#00655A]">{item.kode_transaksi}</td>
                <td className="p-4 font-semibold text-[#181D1B]">{item.barang?.nama_barang ?? '-'}</td>
                <td className="p-4 text-[#3E4946]">{item.nama_pelanggan}</td>
                <td className="p-4 text-[#3E4946]">{item.toko?.nama_toko ?? '-'}</td>
                <td className="p-4 text-right">{formatNumber(item.jumlah_barang)}</td>
                <td className="p-4 text-right font-bold text-[#181D1B]">{formatRupiah(item.total_harga)}</td>
                <td className="p-4 text-xs text-[#6E7976]">{formatDateTime(item.created_at)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </ReportLayout>
  );
}
