import { AlertTriangle, HelpCircle } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = 'Konfirmasi Hapus',
  message = 'Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.',
  confirmLabel = 'Ya, Hapus',
  processing = false,
  danger = true,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md" variant="center">
      <div className="space-y-5">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              danger ? 'bg-[#FEE2E2] text-[#B91C1C]' : 'bg-[#E8F1ED] text-[#173D32]'
            }`}
          >
            {danger ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <HelpCircle className="w-5 h-5" />
            )}
          </div>
          <p className="text-sm text-[#5C554C] leading-relaxed pt-0.5">{message}</p>
        </div>

        <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E5DFD3]">
          <button
            type="button"
            onClick={onClose}
            disabled={processing}
            className="px-4 py-2 text-sm font-medium text-[#5C554C] bg-white border border-[#E5DFD3] rounded-xl hover:bg-[#F7F4EE] cursor-pointer transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={processing}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-xl disabled:opacity-50 cursor-pointer transition-colors ${
              danger ? 'bg-[#B91C1C] hover:bg-[#991B1B]' : 'bg-[#173D32] hover:bg-[#1F5143]'
            }`}
          >
            {processing ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
