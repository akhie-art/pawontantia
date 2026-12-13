import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function renderLabel(label, idx, totalLinks) {
  const lower = String(label ?? '').toLowerCase();
  if (
    idx === 0 ||
    lower.includes('previous') ||
    lower.includes('sebelumnya') ||
    lower.includes('&laquo;')
  ) {
    return <ChevronLeft className="w-4 h-4" aria-hidden="true" />;
  }
  if (
    idx === totalLinks - 1 ||
    lower.includes('next') ||
    lower.includes('selanjutnya') ||
    lower.includes('&raquo;')
  ) {
    return <ChevronRight className="w-4 h-4" aria-hidden="true" />;
  }
  return <span dangerouslySetInnerHTML={{ __html: label }} />;
}

function getAriaLabel(label, idx, totalLinks) {
  const lower = String(label ?? '').toLowerCase();
  if (idx === 0 || lower.includes('previous') || lower.includes('sebelumnya')) {
    return 'Sebelumnya';
  }
  if (idx === totalLinks - 1 || lower.includes('next') || lower.includes('selanjutnya')) {
    return 'Selanjutnya';
  }
  return undefined;
}

export default function Pagination({ meta }) {
  if (!meta || meta.total === 0) return null;

  const links = meta.links ?? [];

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-5 py-3.5 bg-[#FAF7F2] border-t border-[#E5DFD3]">
      <div className="text-xs sm:text-sm text-[#5C554C]">
        Menampilkan <span className="font-semibold text-[#1E1B18] tabular-nums">{meta.from ?? 0}</span> –{' '}
        <span className="font-semibold text-[#1E1B18] tabular-nums">{meta.to ?? 0}</span> dari{' '}
        <span className="font-semibold text-[#1E1B18] tabular-nums">{meta.total}</span> data
      </div>

      {links.length > 3 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {links.map((link, idx) => {
            const content = renderLabel(link.label, idx, links.length);
            const ariaLabel = getAriaLabel(link.label, idx, links.length);

            if (!link.url) {
              return (
                <span
                  key={idx}
                  aria-label={ariaLabel}
                  aria-disabled="true"
                  className="inline-flex items-center justify-center min-w-[34px] h-8 px-2.5 text-xs font-medium text-[#8A8176]/60 bg-[#F2EDE4]/60 border border-[#E5DFD3] rounded-xl cursor-not-allowed"
                >
                  {content}
                </span>
              );
            }

            return (
              <Link
                key={idx}
                href={link.url}
                preserveScroll
                preserveState
                aria-label={ariaLabel}
                className={`inline-flex items-center justify-center min-w-[34px] h-8 px-2.5 text-xs font-semibold rounded-xl border transition-colors ${
                  link.active
                    ? 'bg-[#173D32] text-white border-[#173D32] shadow-xs'
                    : 'bg-white text-[#5C554C] border-[#E5DFD3] hover:bg-[#F2EDE4] hover:text-[#1E1B18]'
                }`}
              >
                {content}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
