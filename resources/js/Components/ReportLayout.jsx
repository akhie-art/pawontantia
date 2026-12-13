import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { FileDown, FileText, Package, ReceiptText, Search, Wallet } from 'lucide-react';
import PageHeader from './PageHeader';
import Pagination from './Pagination';
import CustomSelect from './ui/select';
import CustomDatePicker from './ui/date-picker';

const REPORT_TABS = [
  { href: '/laporan-penjualan', label: 'Penjualan', icon: ReceiptText },
  { href: '/laporan-faktur-penjualan', label: 'Faktur', icon: FileText },
  { href: '/laporan-gudang', label: 'Stok Menu', icon: Package },
  { href: '/laporan-uang-keluar', label: 'Uang Keluar', icon: Wallet },
];

export default function ReportLayout({
  title,
  subtitle,
  routePath,
  pdfPath,
  summaryCards = [],
  listToko = [],
  isKasir,
  filters,
  showDateRange = true,
  paginationMeta = null,
  extraActions = null,
  children,
}) {
  const [search, setSearch] = useState(filters.search ?? '');
  const [tokoId, setTokoId] = useState(filters.toko_id ?? '');
  const [dateFrom, setDateFrom] = useState(filters.date_from ?? '');
  const [dateTo, setDateTo] = useState(filters.date_to ?? '');

  const applyFilters = (next = {}) => {
    const params = {
      search: next.search ?? search,
      toko_id: next.toko_id ?? tokoId,
    };
    if (showDateRange) {
      params.date_from = next.date_from ?? dateFrom;
      params.date_to = next.date_to ?? dateTo;
    }
    router.get(routePath, params, { preserveState: true, replace: true });
  };

  const buildPdfUrl = () => {
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (tokoId) qs.set('toko_id', tokoId);
    if (showDateRange) {
      if (dateFrom) qs.set('date_from', dateFrom);
      if (dateTo) qs.set('date_to', dateTo);
    }
    const str = qs.toString();
    return str ? `${pdfPath}?${str}` : pdfPath;
  };

  return (
    <div className="p-5 sm:p-7 max-w-[1440px] mx-auto space-y-6">
      <Head title={title} />

      <PageHeader
        eyebrow="Hub Analitik & Laporan"
        title={title}
        subtitle={subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {extraActions}
            <a
              href={buildPdfUrl()}
              download
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#B85C38] hover:bg-[#9E4C2C] rounded-xl transition-colors shadow-xs"
            >
              <FileDown className="w-4 h-4" />
              Download PDF
            </a>
          </div>
        }
      />

      {/* Unified Report Hub Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#F2EDE4] rounded-2xl border border-[#E5DFD3] w-fit">
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = routePath === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                active
                  ? 'bg-[#173D32] text-white shadow-xs'
                  : 'text-[#5C554C] hover:text-[#1E1B18] hover:bg-white/70'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>

      {summaryCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryCards.map((card, i) => (
            <div
              key={i}
              className={`rounded-2xl p-5 border ${
                i === 0
                  ? 'bg-[#173D32] text-white border-[#173D32]'
                  : 'bg-white text-[#1E1B18] border-[#E5DFD3] shadow-[0_1px_2px_rgba(30,27,24,0.04)]'
              }`}
            >
              <p
                className={`text-xs font-bold uppercase tracking-[0.12em] ${
                  i === 0 ? 'text-[#C8943A]' : 'text-[#5C554C]'
                }`}
              >
                {card.label}
              </p>
              <p
                className={`mt-2.5 text-xl sm:text-2xl font-bold tabular-nums ${
                  i === 0 ? 'text-white' : card.color ?? 'text-[#1E1B18]'
                }`}
              >
                {card.value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E5DFD3] shadow-[0_1px_2px_rgba(30,27,24,0.04)] overflow-hidden">
        <div className="p-4 border-b border-[#E5DFD3] bg-[#FAF7F2]/60 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters({ search });
            }}
            className={`flex items-center gap-2 ${showDateRange ? 'lg:col-span-2' : 'lg:col-span-4'}`}
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5C554C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari data laporan..."
                className="w-full h-10 pl-9 pr-3 text-sm border border-[#E5DFD3] bg-white rounded-xl form-input"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 text-sm font-semibold bg-[#F2EDE4] hover:bg-[#E8E0D2] text-[#1E1B18] rounded-xl cursor-pointer transition-colors"
            >
              Cari
            </button>
          </form>

          {!isKasir && (
            <CustomSelect
              value={tokoId}
              onChange={(val) => {
                setTokoId(val);
                applyFilters({ toko_id: val });
              }}
              options={[
                { value: '', label: 'Semua Cabang' },
                ...listToko.map((t) => ({ value: String(t.id), label: t.nama_toko })),
              ]}
              placeholder="Semua Cabang"
            />
          )}

          {showDateRange && (
            <>
              <CustomDatePicker
                ariaLabel="Dari tanggal"
                placeholder="Dari tanggal"
                value={dateFrom}
                onChange={(val) => {
                  setDateFrom(val);
                  applyFilters({ date_from: val });
                }}
                triggerClassName="h-10"
              />
              <CustomDatePicker
                ariaLabel="Sampai tanggal"
                placeholder="Sampai tanggal"
                value={dateTo}
                onChange={(val) => {
                  setDateTo(val);
                  applyFilters({ date_to: val });
                }}
                triggerClassName="h-10"
              />
            </>
          )}
        </div>

        <div className="overflow-x-auto">{children}</div>

        {paginationMeta && <Pagination meta={paginationMeta} />}
      </div>
    </div>
  );
}
