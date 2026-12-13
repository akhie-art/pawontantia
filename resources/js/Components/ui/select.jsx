import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Pilih...',
  disabled = false,
  className,
  triggerClassName,
  menuClassName,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 180, openUp: false });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const selected = options.find((opt) => String(opt.value) === String(value ?? ''));

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = Math.min(240, options.length * 38 + 12);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 150),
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
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onScrollOrResize = () => updatePosition();

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, options.length]);

  const handleSelect = (optValue) => {
    setOpen(false);
    if (String(optValue) !== String(value ?? '')) {
      onChange?.(String(optValue));
    }
  };

  return (
    <div className={cn('relative inline-block w-full', className)}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          setOpen((v) => !v);
        }}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-left text-sm font-medium text-[#1E1B18] transition-all focus:border-[#173D32] focus:outline-none focus:ring-2 focus:ring-[#173D32]/15 disabled:cursor-not-allowed disabled:bg-[#F2EDE4] disabled:opacity-70 cursor-pointer',
          open && 'border-[#173D32] ring-2 ring-[#173D32]/15',
          triggerClassName
        )}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selected?.dotClass && (
            <span className={cn('w-2 h-2 rounded-full shrink-0', selected.dotClass)} />
          )}
          <span className={cn('truncate', !selected && 'text-[#8A8176] font-normal')}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 shrink-0 text-[#8A8176] transition-transform duration-150',
            open && 'rotate-180 text-[#173D32]'
          )}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              top: coords.top,
              left: coords.left,
              minWidth: coords.width,
              transform: coords.openUp ? 'translateY(-100%)' : 'none',
            }}
            className={cn(
              'fixed z-[1200] max-h-60 overflow-y-auto rounded-xl border border-[#E5DFD3] bg-white p-1.5 shadow-xl',
              menuClassName
            )}
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-xs text-[#8A8176]">Tidak ada pilihan</div>
            ) : (
              options.map((opt) => {
                const isSelected = String(opt.value) === String(value ?? '');
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.value)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-[#E8F1ED] text-[#173D32] font-semibold'
                        : 'text-[#1E1B18] hover:bg-[#FAF7F2]'
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0 truncate">
                      {opt.dotClass && (
                        <span className={cn('w-2 h-2 rounded-full shrink-0', opt.dotClass)} />
                      )}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[#173D32]" />}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
