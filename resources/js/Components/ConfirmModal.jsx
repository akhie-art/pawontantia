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
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start space-x-3">
          <div
            className={`w-10 h-10 rounded-[8px] flex items-center justify-center flex-shrink-0 ${
              danger ? 'bg-[#FEE2E2] text-[#B91C1C]' : 'bg-[#E7F3EF] text-[#00655A]'
            }`}
          >
            <i className={`bi ${danger ? 'bi-exclamation-triangle-fill' : 'bi-question-circle-fill'} text-xl`}></i>
          </div>
          <p className="text-sm text-[#3E4946] leading-relaxed pt-1">{message}</p>
        </div>

        <div className="flex justify-end space-x-3 pt-3 border-t border-[#D5DDD9]">
          <button
            type="button"
            onClick={onClose}
            disabled={processing}
            className="px-4 py-2 text-sm font-medium text-[#3E4946] bg-white border border-[#D5DDD9] rounded-[8px] hover:bg-[#F0F4F2] cursor-pointer transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={processing}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-[8px] disabled:opacity-50 cursor-pointer transition-colors ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#00655A] hover:bg-[#005249]'
            }`}
          >
            {processing ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
