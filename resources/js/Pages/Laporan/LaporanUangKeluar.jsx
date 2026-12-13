import ReportLayout from '../../Components/ReportLayout';
import { formatDateTime, formatNumber, formatRupiah } from '../../Utils/format';

export default function LaporanUangKeluar({ rows, summary, listToko, isKasir, filters }) {
  const data = rows?.data ?? [];

  return (
    <ReportLayout
      title="Laporan Uang Keluar"
      subtitle="Rekapitulasi pengeluaran operasional per toko"
      routePath="/laporan-uang-keluar"
      pdfPath="/laporan-uang-keluar/pdf"
      listToko={listToko}
      isKasir={isKasir}
      filters={filters}
      paginationMeta={rows}
      summaryCards={[
        { label: 'Total Transaksi', value: formatNumber(summary?.totalTransaksi) },
        { label: 'Total Pengeluaran', value: formatRupiah(summary?.totalPengeluaran), color: 'text-rose-700' },
      ]}
    >
      <table className="min-w-full divide-y divide-[#E5DFD3] text-sm">
        <thead className="bg-[#F2EDE4] text-xs font-semibold text-[#5C554C] uppercase">
          <tr>
            <th className="p-4 text-left">Toko</th>
            <th className="p-4 text-left">Keterangan</th>
            <th className="p-4 text-right">Jumlah Keluar</th>
            <th className="p-4 text-left">Tanggal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5DFD3]">
          {data.length === 0 ? (
            <tr>
              <td colSpan={4} className="p-8 text-center text-[#5C554C]">
                Tidak ada data uang keluar pada periode ini.
              </td>
            </tr>
          ) : (
            data.map((item) => (
              <tr key={item.id} className="hover:bg-[#F7F4EE] transition-colors">
                <td className="p-4 font-semibold text-[#1E1B18]">{item.toko?.nama_toko ?? '-'}</td>
                <td className="p-4 text-[#5C554C]">{item.keterangan}</td>
                <td className="p-4 text-right font-bold text-rose-700">{formatRupiah(item.jumlah_keluar)}</td>
                <td className="p-4 text-xs text-[#5C554C]">{formatDateTime(item.created_at)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </ReportLayout>
  );
}
