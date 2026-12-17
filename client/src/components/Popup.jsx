import { useEffect, useRef } from 'react';
import Icon from './Icon';

/**
 * Hộp thoại nổi trên trang chủ: mọi bước của thí sinh (đăng ký, phòng chờ, bảng xếp hạng, tra cứu, kết quả)
 * hiện trong đây thay vì chuyển sang trang khác. Esc và nút đóng luôn đóng được;
 * `backdrop={false}` để bấm ra ngoài không đóng (tránh mất dữ liệu đang nhập).
 */
export default function Popup({ title, onClose, width = 'max-w-2xl', backdrop = true, children }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const esc = (e) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', esc);
    };
  }, []);

  return (
    <div onMouseDown={backdrop ? onClose : undefined} className="fixed inset-0 z-50 overflow-y-auto bg-[#0e2e27]/80 backdrop-blur-md">
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          role="dialog"
          aria-label={title}
          onMouseDown={(e) => e.stopPropagation()}
          className={`w-full ${width} overflow-hidden rounded-2xl bg-white text-left text-[#17352e] shadow-xl`}
        >
          <div className="flex items-center justify-between px-6 pb-1 pt-5">
            <h2 className="text-base font-semibold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Đóng" className="-mr-1.5 grid h-8 w-8 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700">
              <Icon name="close" size={18} />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
