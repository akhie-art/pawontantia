import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  CheckCircle2,
  ChefHat,
  Flame,
  Receipt,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import Pagination from '@/Components/Pagination';
import CustomSelect from '@/Components/ui/select';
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

  const recentOrderRows =
    recentOrders?.data ?? (Array.isArray(recentOrders) ? recentOrders : []);

  if (isKasir || user?.role === 'kasir') {
    const dayIndex = new Date().getDate() % MOTIVATIONAL_QUOTES.length;
    const dailyQuote = MOTIVATIONAL_QUOTES[dayIndex];

    return (
      <div className="p-5 sm:p-8 max-w-5xl mx-auto">
        <Head title="Dashboard Kasir" />

        <div className="relative overflow-hidden rounded-3xl bg-[#173D32] text-white p-8 sm:p-12 shadow-lg">
          <img
            src="/images/hero-banner.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#173D32] via-[#173D32]/90 to-[#173D32]/70" />

          <div className="relative z-10 max-w-2xl space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[#C8943A] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Portal Kasir • {user?.toko?.nama_toko ?? 'Pawon Tantia'}
            </span>

            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight"
              style={{ fontFamily: "'Playfair', Georgia, serif" }}
            >
              Selamat Datang, {user?.name ?? 'Kasir'}!
            </h1>

            <p className="text-sm sm:text-base text-[#E2ECE8] leading-relaxed italic border-l-2 border-[#C8943A] pl-4">
              “{dailyQuote}”
            </p>

            <div className="pt-2">
              <Link
                href="/kasir"
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#B85C38] hover:bg-[#9E4C2C] text-white text-sm font-semibold shadow-md transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Buka Kasir POS</span>
                <ArrowUpRight className="w-4 h-4" />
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
  const labaBersih =
    (stats?.totalPenjualan ?? 0) - (stats?.totalUangKeluar ?? 0);

  return (
    <div className="p-5 sm:p-7 max-w-[1440px] mx-auto space-y-6">
      <Head title="Dashboard Operasional" />

      {/* Editorial Header + Period Controls */}
      <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B85C38]">
            Pawon Tantia • Command Center
          </p>
          <h1
            className="text-2xl sm:text-[30px] font-bold text-[#1E1B18] tracking-tight leading-tight mt-0.5"
            style={{ fontFamily: "'Playfair', Georgia, serif" }}
          >
            Ringkasan Operasional Warung
          </h1>
          <p className="text-sm text-[#5C554C] mt-1">
            Pantau performa omzet, arus kas dapur, kuota porsi, dan transaksi terbaru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#F2EDE4] border border-[#E5DFD3]">
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPeriod(tab.id);
                  if (tab.id !== 'kustom') applyFilters({ period: tab.id });
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  period === tab.id
                    ? 'bg-[#173D32] text-white shadow-xs'
                    : 'text-[#5C554C] hover:text-[#1E1B18]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {period === 'kustom' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#E5DFD3] bg-white text-xs text-[#1E1B18]"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#E5DFD3] bg-white text-xs text-[#1E1B18]"
              />
              <button
                type="button"
                onClick={() => applyFilters({ period: 'kustom', start_date: startDate, end_date: endDate })}
                className="h-9 px-3.5 rounded-xl bg-[#B85C38] hover:bg-[#9E4C2C] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Terapkan
              </button>
            </div>
          )}

          {listToko.length > 1 && (
            <CustomSelect
              className="w-44"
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

      {/* Bento KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Featured Hero Revenue Card */}
        <div className="relative overflow-hidden rounded-2xl bg-[#173D32] text-white p-5 flex flex-col justify-between gap-4 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8943A]">
              Total Omzet
            </span>
            <span className="w-9 h-9 rounded-xl bg-white/10 text-[#C8943A] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums">
              {formatRupiah(stats?.totalPenjualan)}
            </p>
            <div className="flex items-center gap-2 mt-2 text-xs text-[#C6D9D1] tabular-nums">
              <span className="px-2 py-0.5 rounded-full bg-white/10">
                {formatNumber(stats?.totalTransaksi)} nota
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10">
                {formatNumber(stats?.totalPorsiTerjual)} porsi
              </span>
            </div>
          </div>
        </div>

        {/* Pengeluaran */}
        <div className="rounded-2xl bg-white border border-[#E5DFD3] p-5 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5C554C]">
              Pengeluaran Dapur
            </span>
            <span className="w-9 h-9 rounded-xl bg-[#FAEDE7] text-[#B85C38] flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold text-[#1E1B18] tabular-nums">
              {formatRupiah(stats?.totalUangKeluar)}
            </p>
            <p className="text-xs text-[#8A8176] mt-1.5">
              Biaya bahan &amp; operasional periode ini
            </p>
          </div>
        </div>

        {/* Laba Bersih */}
        <div className="rounded-2xl bg-white border border-[#E5DFD3] p-5 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5C554C]">
              Estimasi Laba Bersih
            </span>
            <span className="w-9 h-9 rounded-xl bg-[#E8F1ED] text-[#173D32] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p
              className={`text-2xl font-bold tabular-nums ${
                labaBersih >= 0 ? 'text-[#173D32]' : 'text-[#B91C1C]'
              }`}
            >
              {formatRupiah(labaBersih)}
            </p>
            <p className="text-xs text-[#8A8176] mt-1.5">
              Selisih omzet terhadap pengeluaran
            </p>
          </div>
        </div>

        {/* Menu & Kuota */}
        <div className="rounded-2xl bg-white border border-[#E5DFD3] p-5 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5C554C]">
              Katalog &amp; Kuota Porsi
            </span>
            <span className="w-9 h-9 rounded-xl bg-[#FDF6E7] text-[#9A6B16] flex items-center justify-center">
              <UtensilsCrossed className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold text-[#1E1B18] tabular-nums">
              {formatNumber(stats?.totalMenu)} Menu
            </p>
            <p className="text-xs text-[#8A8176] mt-1.5 tabular-nums">
              {formatNumber(stats?.totalPorsiTersedia)} total porsi siap saji
            </p>
          </div>
        </div>
      </div>

      {/* Main Bento Analytics + Kitchen Utility */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Daily Revenue Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E5DFD3] p-6 shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2
                className="text-lg font-bold text-[#1E1B18]"
                style={{ fontFamily: "'Playfair', Georgia, serif" }}
              >
                Grafik Omzet Harian
              </h2>
              <p className="text-xs text-[#8A8176] mt-0.5">
                Arahkan kursor pada batang untuk melihat nominal omzet
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#E8F1ED] text-[#173D32]">
              {PERIOD_TABS.find((t) => t.id === period)?.label ?? 'Periode'}
            </span>
          </div>

          {labels.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#8A8176]">
              Belum ada data penjualan pada periode ini.
            </div>
          ) : (
            <div className="flex items-end gap-2.5 h-60 pt-6 overflow-x-auto pb-1">
              {labels.map((label, idx) => {
                const val = values[idx] ?? 0;
                const pct = Math.max(5, Math.round((val / maxVal) * 100));
                return (
                  <div
                    key={idx}
                    className="flex-1 min-w-[42px] flex flex-col items-center h-full justify-end group"
                  >
                    <div className="text-[10px] font-bold text-[#173D32] bg-[#FAF7F2] border border-[#E5DFD3] px-1.5 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity mb-1.5 whitespace-nowrap tabular-nums">
                      {formatRupiah(val)}
                    </div>
                    <div
                      className="w-full max-w-[38px] bg-gradient-to-t from-[#173D32] to-[#2B6B58] group-hover:from-[#B85C38] group-hover:to-[#D47A55] rounded-t-lg transition-all duration-200"
                      style={{ height: `${val === 0 ? 5 : pct}%` }}
                      title={`${label}: ${formatRupiah(val)}`}
                    />
                    <span className="mt-2.5 text-[11px] font-medium text-[#5C554C] whitespace-nowrap">
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Kitchen Utility Column */}
        <div className="lg:col-span-4 space-y-5">
          {/* Top Stock Card */}
          <div className="bg-white rounded-2xl border border-[#E5DFD3] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C8943A]" />
                <h2 className="text-sm font-bold text-[#1E1B18]">
                  Kuota Porsi Tertinggi
                </h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E8F1ED] text-[#173D32]">
                Siap Saji
              </span>
            </div>
            {bestSeller ? (
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DFD3] flex items-center gap-3.5">
                {bestSeller.gambar ? (
                  <img
                    src={`/storage/${bestSeller.gambar}`}
                    alt={bestSeller.nama_barang}
                    className="w-14 h-14 rounded-xl object-cover border border-[#E5DFD3] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-[#E8F1ED] text-[#173D32] flex items-center justify-center shrink-0">
                    <ChefHat className="w-6 h-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1E1B18] truncate">
                    {bestSeller.nama_barang}
                  </p>
                  <p className="text-xs text-[#8A8176] truncate">
                    {bestSeller.toko?.nama_toko ?? '-'}
                  </p>
                  <p className="text-base font-bold text-[#173D32] mt-1 tabular-nums">
                    {formatNumber(bestSeller.stok_barang)} porsi
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#8A8176]">Belum ada data menu.</p>
            )}
          </div>

          {/* Low Quota Alert */}
          <div className="bg-white rounded-2xl border border-[#E5DFD3] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#B85C38]" />
                <h2 className="text-sm font-bold text-[#1E1B18]">
                  Kuota Menipis (&le; 5)
                </h2>
              </div>
              <Link
                href="/menu"
                className="text-xs font-semibold text-[#B85C38] hover:underline"
              >
                Kelola →
              </Link>
            </div>
            {stokMenipis.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-[#E8F1ED] text-[#173D32] text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Semua kuota porsi menu warung aman.
              </div>
            ) : (
              <ul className="divide-y divide-[#E5DFD3] text-sm">
                {stokMenipis.map((b) => (
                  <li
                    key={b.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1E1B18] truncate">
                        {b.nama_barang}
                      </p>
                      <p className="text-xs text-[#8A8176]">
                        {b.toko?.nama_toko ?? '-'}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FAEDE7] text-[#B85C38] tabular-nums shrink-0">
                      <AlertCircle className="w-3 h-3" />
                      {b.stok_barang} porsi
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Transaksi & Pesanan Terbaru (Table + Pagination) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-[#B85C38]" />
            <h2
              className="text-xl font-bold text-[#1E1B18]"
              style={{ fontFamily: "'Playfair', Georgia, serif" }}
            >
              Transaksi &amp; Pesanan Terbaru
            </h2>
          </div>
          <Link
            href="/penjualan"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#173D32] hover:text-[#B85C38] transition-colors"
          >
            <span>Lihat Semua Penjualan</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentOrderRows.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5DFD3] p-8 text-center text-sm text-[#8A8176]">
            Belum ada pesanan warung tercatat.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E5DFD3] shadow-[0_1px_2px_rgba(30,27,24,0.04)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E5DFD3]">
                <thead className="bg-[#F2EDE4] text-[11px] font-bold text-[#5C554C] uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5 text-left">Kode Transaksi</th>
                    <th className="px-5 py-3.5 text-left">Pelanggan</th>
                    <th className="px-5 py-3.5 text-left">Cabang</th>
                    <th className="px-5 py-3.5 text-right">Porsi</th>
                    <th className="px-5 py-3.5 text-right">Total</th>
                    <th className="px-5 py-3.5 text-left">Waktu</th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD3] text-sm">
                  {recentOrderRows.map((order) => (
                    <tr
                      key={order.kode_transaksi}
                      className="hover:bg-[#FAF7F2] transition-colors"
                    >
                      <td
                        className="px-5 py-3.5 text-xs font-semibold text-[#173D32] whitespace-nowrap"
                        style={{ fontFamily: "'Spline Sans Mono', monospace" }}
                      >
                        {order.kode_transaksi}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#1E1B18] whitespace-nowrap">
                        {order.nama_pelanggan}
                      </td>
                      <td className="px-5 py-3.5 text-[#5C554C] whitespace-nowrap">
                        {order.nama_toko}
                      </td>
                      <td className="px-5 py-3.5 text-right text-[#5C554C] tabular-nums whitespace-nowrap">
                        {formatNumber(order.total_porsi)} porsi
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-[#173D32] tabular-nums whitespace-nowrap">
                        {formatRupiah(order.total_harga)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#8A8176] whitespace-nowrap">
                        {formatDateTime(order.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-center whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E8F1ED] text-[#173D32]">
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
    </div>
  );
}
