import ReportLayout from '../../Components/ReportLayout';
import { formatDateTime, formatNumber, formatRupiah } from '../../Utils/format';

export default function LaporanFakturPenjualan({ fakturs = [], summary, listToko, isKasir, filters }) {
  return (
    <ReportLayout
      title="Laporan Faktur Penjualan"
      subtitle="Rekapitulasi transaksi dikelompokkan per nomor faktur"
      routePath="/laporan-faktur-penjualan"
      pdfPath="/laporan-faktur-penjualan/pdf"
      listToko={listToko}
      isKasir={isKasir}
      filters={filters}
      summaryCards={[
        { label: 'Total Faktur', value: formatNumber(summary?.totalFaktur) },
        { label: 'Total Item', value: formatNumber(summary?.totalJumlahItem) },
        { label: 'Total Pendapatan', value: formatRupiah(summary?.totalPendapatan), color: 'text-[#173D32]' },
        { label: 'Total Keuntungan', value: formatRupiah(summary?.totalKeuntungan), color: 'text-emerald-700' },
      ]}
    >
      <table className="min-w-full divide-y divide-[#E5DFD3] text-sm">
        <thead className="bg-[#F2EDE4] text-xs font-semibold text-[#5C554C] uppercase">
          <tr>
            <th className="p-4 text-left">No. Faktur</th>
            <th className="p-4 text-left">Pelanggan</th>
            <th className="p-4 text-left">Toko</th>
            <th className="p-4 text-right">Jumlah Item</th>
            <th className="p-4 text-right">Total Pendapatan</th>
            <th className="p-4 text-right">Keuntungan</th>
            <th className="p-4 text-left">Tanggal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5DFD3]">
          {fakturs.length === 0 ? (
            <tr>
              <td colSpan={7} className="p-8 text-center text-[#5C554C]">
                Tidak ada faktur pada periode ini.
              </td>
            </tr>
          ) : (
            fakturs.map((f) => (
              <tr key={f.kode_transaksi} className="hover:bg-[#F7F4EE] transition-colors">
                <td className="p-4 font-mono text-xs font-bold text-[#173D32]">{f.kode_transaksi}</td>
                <td className="p-4 text-gray-800">{f.nama_pelanggan}</td>
                <td className="p-4 text-[#5C554C]">{f.nama_toko}</td>
                <td className="p-4 text-right">{formatNumber(f.jumlah_item)}</td>
                <td className="p-4 text-right font-bold text-[#1E1B18]">{formatRupiah(f.total_harga)}</td>
                <td className="p-4 text-right font-semibold text-emerald-700">{formatRupiah(f.keuntungan)}</td>
                <td className="p-4 text-xs text-[#5C554C]">{formatDateTime(f.created_at)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </ReportLayout>
  );
}
