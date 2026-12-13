import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

export default function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('pawon_pwa_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    if (standalone) {
      setInstalled(true);
      return;
    }

    const ua = window.navigator.userAgent || '';
    const iosDevice = /iphone|ipad|ipod/i.test(ua) && !window.MSStream;
    setIsIos(iosDevice);

    const onBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (installed || dismissed || (!deferredPrompt && !isIos)) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    if (isIos) {
      setShowIosGuide((v) => !v);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    setShowIosGuide(false);
    try {
      sessionStorage.setItem('pawon_pwa_dismissed', '1');
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed bottom-5 left-5 z-50 flex flex-col items-start gap-2 print:hidden">
      {showIosGuide && isIos && (
        <div className="max-w-[260px] rounded-2xl bg-white border border-[#E5DFD3] shadow-xl p-3.5 text-xs text-[#1E1B18] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#173D32] flex items-center gap-1.5">
              <Share className="w-3.5 h-3.5 text-[#B85C38]" />
              Pasang di iPhone / iPad
            </span>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="text-[#8A8176] hover:text-[#1E1B18] cursor-pointer"
              aria-label="Tutup panduan"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[#5C554C] leading-relaxed">
            Ketuk tombol <strong>Bagikan (Share)</strong> di Safari, lalu pilih{' '}
            <strong>Tambah ke Layar Utama</strong>.
          </p>
        </div>
      )}

      <div className="inline-flex items-center rounded-full bg-[#173D32] text-white shadow-lg border border-white/15 pl-3.5 pr-1.5 py-1.5 gap-2">
        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex items-center gap-2 text-xs font-semibold hover:text-[#F7F4EE] cursor-pointer"
        >
          <span className="w-6 h-6 rounded-full bg-[#C8943A] text-white flex items-center justify-center shrink-0">
            <Download className="w-3.5 h-3.5" />
          </span>
          <span>Pasang Aplikasi</span>
        </button>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Sembunyikan tombol pasang aplikasi"
          className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center text-[#D4E2DC] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
