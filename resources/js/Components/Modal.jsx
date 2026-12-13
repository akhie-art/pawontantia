import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
  variant = 'drawer',
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  if (variant === 'center') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1B18]/45 backdrop-blur-[2px]">
        <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
        <div
          role="dialog"
          aria-modal="true"
          className={`relative w-full ${maxWidth} bg-white rounded-2xl border border-[#E5DFD3] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col`}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5DFD3] bg-[#FAF7F2]">
            <h3
              className="text-lg font-bold text-[#1E1B18]"
              style={{ fontFamily: "'Playfair', Georgia, serif" }}
            >
              {title}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#8A8176] hover:bg-[#F2EDE4] hover:text-[#1E1B18] cursor-pointer transition-colors"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-6 overflow-y-auto">{children}</div>
        </div>
      </div>
    );
  }

  // Default: Modern Right-Side Slide-Over Drawer for Portal Forms
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1E1B18]/45 backdrop-blur-[2px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${maxWidth} bg-white h-full border-l border-[#E5DFD3] shadow-2xl flex flex-col`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5DFD3] bg-[#FAF7F2] shrink-0">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#B85C38]">
              Pawon Tantia Studio
            </p>
            <h3
              className="text-xl font-bold text-[#1E1B18] mt-0.5"
              style={{ fontFamily: "'Playfair', Georgia, serif" }}
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[#E5DFD3] bg-white text-[#5C554C] hover:bg-[#F2EDE4] hover:text-[#1E1B18] flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
