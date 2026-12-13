import ReportLayout from '../../Components/ReportLayout';
import { formatNumber, formatRupiah } from '../../Utils/format';

export default function LaporanGudang({ rows, summary, listToko, isKasir, filters }) {
  const data = rows?.data ?? [];

  return (
    <ReportLayout
      title="Laporan Gudang"
      subtitle="Posisi stok barang dan nilai aset modal gudang saat ini"
      routePath="/laporan-gudang"
      pdfPath="/laporan-gudang/pdf"
      listToko={listToko}
      isKasir={isKasir}
      filters={filters}
      showDateRange={false}
      paginationMeta={rows}
      summaryCards={[
        { label: 'Total Jenis Barang', value: formatNumber(summary?.totalJenisBarang) },
        { label: 'Total Jumlah Stok', value: formatNumber(summary?.totalJumlahStok), color: 'text-[#173D32]' },
        { label: 'Total Nilai Modal Stok', value: formatRupiah(summary?.totalModalStok), color: 'text-emerald-700' },
      ]}
    >
      <table className="min-w-full divide-y divide-[#E5DFD3] text-sm">
        <thead className="bg-[#F2EDE4] text-xs font-semibold text-[#5C554C] uppercase">
          <tr>
            <th className="p-4 text-left">Kode Barang</th>
            <th className="p-4 text-left">Nama Barang</th>
            <th className="p-4 text-left">Toko</th>
            <th className="p-4 text-right">Harga Beli</th>
            <th className="p-4 text-right">Harga Jual</th>
            <th className="p-4 text-right">Stok</th>
            <th className="p-4 text-right">Nilai Modal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5DFD3]">
          {data.length === 0 ? (
            <tr>
              <td colSpan={7} className="p-8 text-center text-[#8A8176]">
                Tidak ada data barang di gudang.
              </td>
            </tr>
          ) : (
            data.map((item) => {
              const nilaiModal = Number(item.harga_beli ?? 0) * Number(item.stok_barang ?? 0);
              return (
                <tr key={item.id} className="hover:bg-[#F7F4EE] transition-colors">
                  <td className="p-4 font-mono text-xs text-[#5C554C]">{item.kode_barang}</td>
                  <td className="p-4 font-semibold text-[#1E1B18]">{item.nama_barang}</td>
                  <td className="p-4 text-[#5C554C]">{item.toko?.nama_toko ?? '-'}</td>
                  <td className="p-4 text-right text-[#5C554C]">{formatRupiah(item.harga_beli)}</td>
                  <td className="p-4 text-right text-[#1E1B18]">{formatRupiah(item.harga_jual)}</td>
                  <td className="p-4 text-right font-bold text-[#173D32]">{formatNumber(item.stok_barang)}</td>
                  <td className="p-4 text-right font-semibold text-emerald-700">{formatRupiah(nilaiModal)}</td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </ReportLayout>
  );
}
