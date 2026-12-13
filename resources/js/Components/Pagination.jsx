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
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 bg-white border-t border-[#D5DDD9]">
      <div className="text-sm text-[#3E4946]">
        Menampilkan <span className="font-semibold text-[#181D1B]">{meta.from ?? 0}</span> -{' '}
        <span className="font-semibold text-[#181D1B]">{meta.to ?? 0}</span> dari{' '}
        <span className="font-semibold text-[#181D1B]">{meta.total}</span> data
      </div>

      {links.length > 3 && (
        <div className="flex flex-wrap items-center gap-1">
          {links.map((link, idx) => {
            const content = renderLabel(link.label, idx, links.length);
            const ariaLabel = getAriaLabel(link.label, idx, links.length);

            if (!link.url) {
              return (
                <span
                  key={idx}
                  aria-label={ariaLabel}
                  aria-disabled="true"
                  className="inline-flex items-center justify-center min-w-[32px] h-8 px-2.5 text-xs font-medium text-[#6E7976]/60 bg-[#F6FAF8] border border-[#D5DDD9] rounded-[8px] cursor-not-allowed"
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
                className={`inline-flex items-center justify-center min-w-[32px] h-8 px-2.5 text-xs font-medium rounded-[8px] border transition-colors ${
                  link.active
                    ? 'bg-[#00655A] text-white border-[#00655A]'
                    : 'bg-white text-[#3E4946] border-[#D5DDD9] hover:bg-[#F0F4F2]'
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
