import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  titleId: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ titleId, onClose, children }: ModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-[16px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-[10px] bg-white p-[24px] shadow-xl"
      >
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          className="absolute top-[16px] right-[16px] w-[32px] h-[32px] rounded-[6px] bg-wyze-gray-200 text-wyze-obsidian text-[18px] font-semibold leading-none flex items-center justify-center hover:bg-wyze-gray-300 cursor-pointer border-0"
        >
          ×
        </button>
        {children}
      </div>
    </div>
  );
}
