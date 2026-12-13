import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import PageHeader from './PageHeader';
import Pagination from './Pagination';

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
    <div className="px-4 sm:px-6 lg:px-8 py-6">
      <Head title={title} />

      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <a
            href={buildPdfUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-[8px]"
          >
            <i className="bi bi-file-earmark-pdf mr-2"></i>
            Ekspor PDF
          </a>
        }
      />

      {summaryCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {summaryCards.map((card, i) => (
            <div key={i} className="bg-white rounded-[12px] p-5 border border-[#D5DDD9]">
              <p className="text-xs font-semibold uppercase text-[#6E7976]">{card.label}</p>
              <p className={`mt-2 text-xl sm:text-2xl font-extrabold ${card.color ?? 'text-[#181D1B]'}`}>
                {card.value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-[12px] border border-[#D5DDD9] overflow-hidden">
        <div className="p-4 border-b border-[#D5DDD9] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters({ search });
            }}
            className={`flex items-center gap-2 ${showDateRange ? 'lg:col-span-2' : 'lg:col-span-4'}`}
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari data..."
              className="flex-1 px-3 py-2 text-sm border border-[#D5DDD9] rounded-[8px] form-input"
            />
            <button
              type="submit"
              className="px-3.5 py-2 text-sm font-medium bg-[#F0F4F2] hover:bg-[#E7F3EF] text-[#3E4946] rounded-[8px] cursor-pointer"
            >
              Cari
            </button>
          </form>

          {!isKasir && (
            <select
              value={tokoId}
              onChange={(e) => {
                setTokoId(e.target.value);
                applyFilters({ toko_id: e.target.value });
              }}
              className="px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm form-select"
            >
              <option value="">Semua Toko</option>
              {listToko.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama_toko}
                </option>
              ))}
            </select>
          )}

          {showDateRange && (
            <>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  applyFilters({ date_from: e.target.value });
                }}
                className="px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  applyFilters({ date_to: e.target.value });
                }}
                className="px-3 py-2 border border-[#D5DDD9] rounded-[8px] text-sm"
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
