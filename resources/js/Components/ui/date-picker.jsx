import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function parseIsoDate(val) {
  if (!val || typeof val !== 'string') return null;
  const parts = val.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  return new Date(y, m - 1, d);
}

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(val) {
  const date = parseIsoDate(val);
  if (!date) return '';
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

export default function CustomDatePicker({
  value,
  onChange,
  placeholder = 'Pilih tanggal',
  disabled = false,
  className,
  triggerClassName,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, openUp: false });
  const parsed = parseIsoDate(value);
  const initial = parsed ?? new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  useEffect(() => {
    const p = parseIsoDate(value);
    if (p) {
      setViewYear(p.getFullYear());
      setViewMonth(p.getMonth());
    }
  }, [value]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popoverWidth = 296;
    const estimatedHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const left = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - popoverWidth - 8)
    );
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(viewYear, viewMonth, d));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayIso = toIsoDate(new Date());

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel || placeholder}
        aria-expanded={open}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-[#E5DFD3] bg-white px-3.5 text-sm font-medium text-[#1E1B18] transition-colors focus:border-[#173D32] focus:outline-none focus:ring-2 focus:ring-[#173D32]/15 cursor-pointer disabled:cursor-not-allowed disabled:bg-[#F7F4EE] disabled:opacity-60',
          open && 'border-[#173D32] ring-2 ring-[#173D32]/15',
          triggerClassName
        )}
      >
        <span className={cn('truncate tabular-nums', !value && 'text-[#736A60]')}>
          {value ? formatDisplayDate(value) : placeholder}
        </span>
        <Calendar className="w-4 h-4 text-[#5C554C] shrink-0" />
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 296,
              transform: coords.openUp ? 'translateY(-100%)' : 'none',
            }}
            className="z-[9999] rounded-2xl border border-[#E5DFD3] bg-white p-3.5 shadow-xl"
          >
            {/* Header bulan & tahun */}
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#E5DFD3]">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Bulan sebelumnya"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C554C] hover:bg-[#F2EDE4] hover:text-[#1E1B18] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-[#1E1B18]">
                {MONTHS_ID[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Bulan berikutnya"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C554C] hover:bg-[#F2EDE4] hover:text-[#1E1B18] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Nama hari */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {DAYS_SHORT.map((day) => (
                <div
                  key={day}
                  className="text-center text-[11px] font-semibold text-[#8A8176] py-1"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Grid tanggal */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((dateObj, idx) => {
                if (!dateObj) {
                  return <div key={`empty-${idx}`} className="h-9" />;
                }
                const iso = toIsoDate(dateObj);
                const isSelected = iso === value;
                const isToday = iso === todayIso;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      onChange?.(iso);
                      setOpen(false);
                    }}
                    className={cn(
                      'h-9 w-full rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer flex items-center justify-center',
                      isSelected
                        ? 'bg-[#173D32] text-white shadow-xs'
                        : isToday
                        ? 'bg-[#FAEDE7] text-[#B85C38] font-bold hover:bg-[#F5DDD2]'
                        : 'text-[#1E1B18] hover:bg-[#F2EDE4]'
                    )}
                  >
                    {dateObj.getDate()}
                  </button>
                );
              })}
            </div>

            {/* Footer Hari Ini & Hapus */}
            <div className="mt-3 pt-2.5 border-t border-[#E5DFD3] flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onChange?.(todayIso);
                    setOpen(false);
                  }}
                  className="text-xs font-semibold text-[#173D32] hover:underline cursor-pointer"
                >
                  Hari Ini
                </button>
                {value && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange?.('');
                      setOpen(false);
                    }}
                    className="text-xs font-semibold text-[#B85C38] hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs font-medium text-[#5C554C] hover:text-[#1E1B18] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
