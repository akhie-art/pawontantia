import { useEffect, useRef, useState } from 'react';
import { Palette, RotateCcw, Type, X } from 'lucide-react';

const STORAGE_KEY = 'pawon_portal_appearance';

const FONT_OPTIONS = [
  { id: 'sedang', label: 'Sedang', sample: 'Aa', desc: 'Kompak' },
  { id: 'besar', label: 'Besar', sample: 'Aa', desc: 'Default' },
  { id: 'ekstra', label: 'Ekstra', sample: 'Aa', desc: 'Sangat jelas' },
];

const THEME_OPTIONS = [
  {
    id: 'krem',
    label: 'Krem Hangat',
    swatchBg: '#F7F4EE',
    swatchAccent: '#173D32',
    swatchBorder: '#E5DFD3',
  },
  {
    id: 'terang',
    label: 'Putih Tajam',
    swatchBg: '#FFFFFF',
    swatchAccent: '#0F172A',
    swatchBorder: '#CBD5E1',
  },
  {
    id: 'sepia',
    label: 'Sepia Hangat',
    swatchBg: '#EFE4CE',
    swatchAccent: '#5C4A35',
    swatchBorder: '#D9C8AA',
  },
  {
    id: 'gelap',
    label: 'Mode Gelap',
    swatchBg: '#1B2320',
    swatchAccent: '#34D399',
    swatchBorder: '#2F3D37',
  },
];

const DEFAULT_PREFS = { font: 'besar', theme: 'krem' };

function readSavedPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      font: FONT_OPTIONS.some((f) => f.id === parsed?.font) ? parsed.font : DEFAULT_PREFS.font,
      theme: THEME_OPTIONS.some((t) => t.id === parsed?.theme) ? parsed.theme : DEFAULT_PREFS.theme,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export default function PortalAppearanceWidget({ buttonClassName = '' }) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(readSavedPrefs);
  const panelRef = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('portal-root');
    root.setAttribute('data-portal-font', prefs.font);
    root.setAttribute('data-portal-theme', prefs.theme);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs]);

  useEffect(() => {
    return () => {
      const root = document.documentElement;
      root.classList.remove('portal-root');
      root.removeAttribute('data-portal-font');
      root.removeAttribute('data-portal-theme');
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onMouseDown = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [open]);

  const isDefault = prefs.font === DEFAULT_PREFS.font && prefs.theme === DEFAULT_PREFS.theme;

  return (
    <div ref={panelRef} className="relative print:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Ubah warna dan ukuran huruf portal"
        aria-expanded={open}
        title="Tampilan & Ukuran Huruf"
        className={`inline-flex items-center gap-2 h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border border-[#E5DFD3] bg-white hover:bg-[#F2EDE4] hover:border-[#173D32]/30 text-[#1E1B18] transition-colors cursor-pointer ${buttonClassName}`}
      >
        <Palette className="w-4 h-4 text-[#B85C38] shrink-0" />
        <span className="hidden sm:inline text-xs font-semibold">Tampilan</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Pengaturan Tampilan Portal"
          className="absolute right-0 mt-2 w-[300px] sm:w-[330px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E5DFD3] bg-white p-4 shadow-2xl space-y-4 z-50"
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-[#E5DFD3]">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#173D32]" />
              <span className="text-sm font-bold text-[#1E1B18]">
                Tampilan &amp; Ukuran Huruf
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup pengaturan tampilan"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C554C] hover:bg-[#F2EDE4] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Ukuran Huruf */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5C554C]">
              <Type className="w-3.5 h-3.5 text-[#B85C38]" />
              <span>Ukuran Huruf</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {FONT_OPTIONS.map((opt) => {
                const active = prefs.font === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, font: opt.id }))}
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-[#173D32] text-white border-[#173D32] shadow-xs'
                        : 'bg-[#FAF7F2] text-[#1E1B18] border-[#E5DFD3] hover:border-[#173D32]/50'
                    }`}
                  >
                    <span
                      className={`font-bold leading-none ${
                        opt.id === 'sedang'
                          ? 'text-sm'
                          : opt.id === 'besar'
                          ? 'text-base'
                          : 'text-lg'
                      }`}
                    >
                      {opt.sample}
                    </span>
                    <span className="text-xs font-semibold mt-1">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Warna Tema */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5C554C]">
              <Palette className="w-3.5 h-3.5 text-[#B85C38]" />
              <span>Warna Tampilan</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map((t) => {
                const active = prefs.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, theme: t.id }))}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#173D32] bg-[#E8F1ED] ring-1 ring-[#173D32]'
                        : 'border-[#E5DFD3] bg-[#FAF7F2] hover:border-[#173D32]/40'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full border shrink-0 flex items-center justify-center"
                      style={{
                        backgroundColor: t.swatchBg,
                        borderColor: t.swatchBorder,
                      }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: t.swatchAccent }}
                      />
                    </span>
                    <span className="text-xs font-semibold text-[#1E1B18] leading-tight">
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reset */}
          <div className="pt-2 border-t border-[#E5DFD3] flex justify-end">
            <button
              type="button"
              disabled={isDefault}
              onClick={() => setPrefs(DEFAULT_PREFS)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#5C554C] hover:bg-[#F2EDE4] hover:text-[#1E1B18] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
