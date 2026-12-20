import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal.jsx';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Deletion',
  message = 'Are you sure you want to remove this record? This action updates your local demo state.',
  confirmLabel = 'Delete Record',
  tone = 'danger',
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#151A17] border border-white/15 text-xs font-medium text-white hover:border-white/30 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              tone === 'danger'
                ? 'bg-rose-500 text-white hover:bg-rose-600'
                : 'bg-[#A3FF12] text-[#080B0A] hover:brightness-110'
            }`}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
            tone === 'danger'
              ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
              : 'bg-[#A3FF12]/15 border-[#A3FF12]/30 text-[#A3FF12]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-[#9CA3AF] leading-relaxed">{message}</p>
      </div>
    </Modal>
  );
}
