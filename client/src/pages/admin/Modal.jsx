import Icon from '../../components/Icon';

/** Khung popup dùng chung cho các hộp thoại quản trị cỡ nhỏ. */
export default function Modal({ title, onClose, children, footer }) {
  return (
    <div onMouseDown={onClose} className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4">
      <div onMouseDown={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="text-slate-400 hover:text-slate-700">
            <Icon name="close" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}
