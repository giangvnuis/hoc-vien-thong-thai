import Popup from '../components/Popup';
import QuickEntry from '../components/QuickEntry';

/** Thi ngay: thí sinh chưa có tài khoản điền thông tin cá nhân rồi vào phòng chờ của vòng đang mở. */
export default function QuickPage({ go, onContinue }) {
  return (
    <Popup title="Thông tin thí sinh" onClose={() => go('home')} width="max-w-md" backdrop={false}>
      <QuickEntry onContinue={onContinue} />
      <p className="border-t border-slate-100 px-6 py-4 text-center text-sm text-slate-500">
        Đã có tài khoản?{' '}
        <button type="button" onClick={() => go('login')} className="font-semibold text-[#173b32] hover:underline">
          Đăng nhập
        </button>
      </p>
    </Popup>
  );
}
