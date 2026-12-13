import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import Pagination from '@/Components/Pagination';
import { formatDateTime, formatNumber, formatRupiah } from '@/Utils/format';

const PERIOD_TABS = [
  { id: 'hari ini', label: 'Hari Ini' },
  { id: 'minggu ini', label: '7 Hari' },
  { id: 'bulan ini', label: 'Bulan Ini' },
  { id: 'kustom', label: 'Kustom' },
];

const MOTIVATIONAL_QUOTES = [
  'Setiap senyuman dan pelayanan tulus hari ini adalah alasan pelanggan kembali besok. Semangat berkarya!',
  'Kerja keras yang dilakukan dengan hati yang ikhlas akan selalu menghadirkan hasil terbaik dan berkah.',
  'Kualitas rasa dimulai dari dapur, dan kebahagiaan pelanggan dimulai dari keramahanmu hari ini.',
  'Hal-hal besar selalu dimulai dari ketelitian pada detail kecil. Terus berikan yang terbaik!',
  'Hari baru adalah kesempatan baru untuk melayani lebih baik, belajar lebih banyak, dan tumbuh bersama Pawon Tantia.',
];

export default function Dashboard({
  stats,
  salesData,
  recentOrders = [],
  bestSeller,
  stokMenipis = [],
  listToko = [],
  isKasir,
  filters,
}) {
  const { auth } = usePage().props;
  const user = auth?.user;
  const [period, setPeriod] = useState(filters.period ?? 'minggu ini');
  const [tokoId, setTokoId] = useState(filters.toko_id ?? '');
  const [startDate, setStartDate] = useState(filters.start_date ?? '');
  const [endDate, setEndDate] = useState(filters.end_date ?? '');

  const recentOrderRows = recentOrders?.data ?? (Array.isArray(recentOrders) ? recentOrders : []);

  if (isKasir || user?.role === 'kasir') {
    const dayIndex = new Date().getDate() % MOTIVATIONAL_QUOTES.length;
    const dailyQuote = MOTIVATIONAL_QUOTES[dayIndex];

    return (
      <div className="p-5 sm:p-6">
        <Head title="Dashboard Kasir" />

        <div className="relative overflow-hidden rounded-[16px] bg-[#00655A] text-white p-6 sm:p-10 border border-[#00655A]">
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[#E1FFF8] text-xs font-semibold">
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                waving_hand
              </span>
              Portal Kasir • {user?.toko?.nama_toko ?? 'Pawon Tantia'}
            </span>

            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight"
              style={{ fontFamily: "'Red Hat Text', sans-serif" }}
            >
              Selamat Datang, {user?.name ?? 'Kasir'}!
            </h1>

            <p className="text-sm sm:text-base text-[#E1FFF8]/90 leading-relaxed italic">
              “{dailyQuote}”
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/kasir"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-white text-[#00655A] hover:bg-[#E7F3EF] text-sm font-semibold transition-colors"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  point_of_sale
                </span>
                <span>Buka Kasir POS</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const applyFilters = (next = {}) => {
    router.get(
      '/dashboard',
      {
        period: next.period ?? period,
        toko_id: next.toko_id ?? tokoId,
        start_date: next.start_date ?? startDate,
        end_date: next.end_date ?? endDate,
      },
      { preserveState: true, replace: true }
    );
  };

  const labels = salesData?.labels ?? [];
  const values = salesData?.values ?? [];
  const maxVal = Math.max(1, ...values);

  return (
    <div className="p-5 sm:p-6 space-y-6">
      <Head title="Dashboard Operasional" />

      {/* Header & Filter Chips (Tasty Station Style) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-bold text-[#181D1B] tracking-tight"
            style={{ fontFamily: "'Red Hat Text', sans-serif" }}
          >
            Ringkasan Operasional Catering
          </h1>
          <p className="text-sm text-[#3E4946] mt-0.5">
            Pantau omzet pesanan, antrean transaksi, dan kuota porsi dapur secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Pill Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPeriod(tab.id);
                  if (tab.id !== 'kustom') applyFilters({ period: tab.id });
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-120 cursor-pointer ${
                  period === tab.id
                    ? 'bg-[#00655A] text-white'
                    : 'bg-white text-[#3E4946] border border-[#D5DDD9] hover:border-[#00655A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {period === 'kustom' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-[8px] border border-[#D5DDD9] bg-white text-xs text-[#181D1B]"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-[8px] border border-[#D5DDD9] bg-white text-xs text-[#181D1B]"
              />
              <button
                type="button"
                onClick={() =>
                  applyFilters({
                    period: 'kustom',
                    start_date: startDate,
                    end_date: endDate,
                  })
                }
                className="px-3 py-1.5 rounded-[8px] bg-[#00655A] text-white text-xs font-semibold cursor-pointer"
              >
                Terapkan
              </button>
            </div>
          )}

          {!isKasir && (
            <select
              value={tokoId}
              onChange={(e) => {
                setTokoId(e.target.value);
                applyFilters({ toko_id: e.target.value });
              }}
              className="px-3 py-1.5 rounded-[8px] border border-[#D5DDD9] bg-white text-xs font-medium text-[#181D1B] focus:border-[#00655A] focus:outline-none"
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
      </div>

      {/* 4 Flat Editorial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-[12px] border border-[#D5DDD9] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#3E4946]">
              Total Omzet Penjualan
            </span>
            <span className="w-8 h-8 rounded-[8px] bg-[#CBECE6] text-[#00655A] flex items-center justify-center">
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                payments
              </span>
            </span>
          </div>
          <div>
            <p
              className="text-2xl font-bold text-[#181D1B] tabular-nums"
              style={{ fontFamily: "'Red Hat Text', sans-serif" }}
            >
              {formatRupiah(stats?.totalPenjualan)}
            </p>
            <p className="text-xs text-[#3E4946] mt-1 tabular-nums">
              {formatNumber(stats?.totalPorsiTerjual)} porsi terjual
            </p>
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#D5DDD9] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#3E4946]">
              Pesanan Diproses
            </span>
            <span className="w-8 h-8 rounded-[8px] bg-[#DFD5EE] text-[#6B21A8] flex items-center justify-center">
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                receipt_long
              </span>
            </span>
          </div>
          <div>
            <p
              className="text-2xl font-bold text-[#181D1B] tabular-nums"
              style={{ fontFamily: "'Red Hat Text', sans-serif" }}
            >
              {formatNumber(stats?.totalTransaksi)}
            </p>
            <p className="text-xs text-[#3E4946] mt-1">Transaksi pada periode ini</p>
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#D5DDD9] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#3E4946]">
              Pengeluaran Dapur
            </span>
            <span className="w-8 h-8 rounded-[8px] bg-[#F7DCD3] text-[#9E3818] flex items-center justify-center">
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                account_balance_wallet
              </span>
            </span>
          </div>
          <div>
            <p
              className="text-2xl font-bold text-[#181D1B] tabular-nums"
              style={{ fontFamily: "'Red Hat Text', sans-serif" }}
            >
              {formatRupiah(stats?.totalUangKeluar)}
            </p>
            <p className="text-xs text-[#3E4946] mt-1">Biaya operasional tercatat</p>
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#D5DDD9] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#3E4946]">
              Menu &amp; Kuota Porsi
            </span>
            <span className="w-8 h-8 rounded-[8px] bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                restaurant_menu
              </span>
            </span>
          </div>
          <div>
            <p
              className="text-2xl font-bold text-[#181D1B] tabular-nums"
              style={{ fontFamily: "'Red Hat Text', sans-serif" }}
            >
              {formatNumber(stats?.totalMenu)} Menu
            </p>
            <p className="text-xs text-[#3E4946] mt-1 tabular-nums">
              {formatNumber(stats?.totalPorsiTersedia)} total porsi tersedia
            </p>
          </div>
        </div>
      </div>

      {/* Antrean / Pesanan Terbaru Strip (Inspired by Order Queue in halaman_kasir_pos.html) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            className="text-lg font-semibold text-[#181D1B]"
            style={{ fontFamily: "'Red Hat Text', sans-serif" }}
          >
            Transaksi &amp; Pesanan Terbaru
          </h2>
          <Link
            href="/penjualan"
            className="text-xs font-semibold text-[#00655A] hover:underline"
          >
            Lihat Semua Penjualan →
          </Link>
        </div>

        {recentOrderRows.length === 0 ? (
          <div className="bg-white rounded-[12px] border border-[#D5DDD9] p-6 text-center text-sm text-[#3E4946]">
            Belum ada pesanan catering tercatat.
          </div>
        ) : (
          <div className="bg-white rounded-[12px] border border-[#D5DDD9] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#D5DDD9]">
                <thead className="bg-[#F0F4F2] text-xs font-semibold text-[#3E4946] uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Kode Transaksi</th>
                    <th className="px-4 py-3 text-left">Pelanggan</th>
                    <th className="px-4 py-3 text-left">Cabang</th>
                    <th className="px-4 py-3 text-right">Porsi</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-left">Waktu</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DDD9] text-sm">
                  {recentOrderRows.map((order) => (
                    <tr
                      key={order.kode_transaksi}
                      className="hover:bg-[#F6FAF8] transition-colors"
                    >
                      <td
                        className="px-4 py-3 text-xs font-medium text-[#3E4946] whitespace-nowrap"
                        style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                      >
                        {order.kode_transaksi}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#181D1B] whitespace-nowrap">
                        {order.nama_pelanggan}
                      </td>
                      <td className="px-4 py-3 text-[#3E4946] whitespace-nowrap">
                        {order.nama_toko}
                      </td>
                      <td className="px-4 py-3 text-right text-[#3E4946] tabular-nums whitespace-nowrap">
                        {formatNumber(order.total_porsi)} porsi
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#00655A] tabular-nums whitespace-nowrap">
                        {formatRupiah(order.total_harga)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6E7976] whitespace-nowrap">
                        {formatDateTime(order.created_at)}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D]">
                          Selesai
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={recentOrders} />
          </div>
        )}
      </section>

      {/* Main Analytics + Stock Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Daily Revenue Chart */}
        <div className="lg:col-span-8 bg-white rounded-[12px] border border-[#D5DDD9] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2
              className="text-base font-semibold text-[#181D1B]"
              style={{ fontFamily: "'Red Hat Text', sans-serif" }}
            >
              Grafik Omzet Harian
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E7F3EF] text-[#00655A]">
              {PERIOD_TABS.find((t) => t.id === period)?.label ?? 'Periode'}
            </span>
          </div>

          {labels.length === 0 ? (
            <p className="text-sm text-[#3E4946] py-16 text-center">
              Belum ada data penjualan pada periode ini.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-60 pt-6 overflow-x-auto">
              {labels.map((label, idx) => {
                const val = values[idx] ?? 0;
                const pct = Math.max(4, Math.round((val / maxVal) * 100));
                return (
                  <div
                    key={idx}
                    className="flex-1 min-w-[38px] flex flex-col items-center h-full justify-end group"
                  >
                    <div className="text-[10px] font-semibold text-[#00655A] opacity-0 group-hover:opacity-100 transition-opacity mb-1 whitespace-nowrap tabular-nums">
                      {formatRupiah(val)}
                    </div>
                    <div
                      className="w-full max-w-[36px] bg-[#00655A] hover:bg-[#158073] rounded-t-[6px] transition-all duration-180"
                      style={{ height: `${val === 0 ? 4 : pct}%` }}
                      title={`${label}: ${formatRupiah(val)}`}
                    />
                    <span className="mt-2 text-[11px] text-[#3E4946] whitespace-nowrap">
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Utility Panel (Menu Terlaris + Kuota Menipis) */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-[12px] border border-[#D5DDD9] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2
                className="text-base font-semibold text-[#181D1B]"
                style={{ fontFamily: "'Red Hat Text', sans-serif" }}
              >
                Kuota Porsi Tertinggi
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#CBECE6] text-[#00655A]">
                Siap Saji
              </span>
            </div>
            {bestSeller ? (
              <div className="p-4 rounded-[12px] bg-[#E7F3EF] border border-[#00655A]/20">
                <p className="text-sm font-bold text-[#181D1B]">
                  {bestSeller.nama_barang}
                </p>
                <p className="text-xs text-[#3E4946] mt-0.5">
                  {bestSeller.toko?.nama_toko ?? '-'}
                </p>
                <p
                  className="text-xl font-bold text-[#00655A] mt-2 tabular-nums"
                  style={{ fontFamily: "'Red Hat Text', sans-serif" }}
                >
                  {formatNumber(bestSeller.stok_barang)} porsi
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#3E4946]">Belum ada data menu.</p>
            )}
          </div>

          <div className="bg-white rounded-[12px] border border-[#D5DDD9] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2
                className="text-base font-semibold text-[#181D1B]"
                style={{ fontFamily: "'Red Hat Text', sans-serif" }}
              >
                Kuota Porsi Menipis (&le; 5)
              </h2>
              <Link
                href="/menu"
                className="text-xs font-semibold text-[#00655A] hover:underline"
              >
                Kelola Menu
              </Link>
            </div>
            {stokMenipis.length === 0 ? (
              <div className="p-3 rounded-[8px] bg-[#DCFCE7] text-[#15803D] text-xs font-medium">
                Semua kuota porsi menu catering aman.
              </div>
            ) : (
              <ul className="divide-y divide-[#D5DDD9] text-sm">
                {stokMenipis.map((b) => (
                  <li
                    key={b.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#181D1B] truncate">
                        {b.nama_barang}
                      </p>
                      <p className="text-xs text-[#3E4946]">
                        {b.toko?.nama_toko ?? '-'}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F7DCD3] text-[#9E3818] tabular-nums shrink-0">
                      {b.stok_barang} porsi
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
