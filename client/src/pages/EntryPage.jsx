import { useState } from 'react';
import { LoginForm, RegisterForm } from '../components/AccountForms';
import Popup from '../components/Popup';

const linkClass = 'font-semibold text-[#173b32] hover:underline';

/** Hộp tài khoản thí sinh: đăng nhập hoặc đăng ký; chuyển qua lại ngay trong hộp. */
export default function EntryPage({ go, onContinue, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const login = mode === 'login';
  return (
    <Popup title={login ? 'Đăng nhập' : 'Đăng ký tài khoản'} onClose={() => go('home')} width="max-w-md" backdrop={false}>
      {login ? <LoginForm onContinue={onContinue} /> : <RegisterForm onContinue={onContinue} />}
      <div className="space-y-1.5 border-t border-slate-100 px-6 py-4 text-center text-sm text-slate-500">
        <p>
          {login ? 'Bạn chưa có tài khoản? ' : 'Đã có tài khoản? '}
          <button type="button" onClick={() => setMode(login ? 'register' : 'login')} className={linkClass}>
            {login ? 'Đăng ký ngay' : 'Đăng nhập'}
          </button>
        </p>
        {login && <p className="text-xs">Quên mật khẩu? Liên hệ Ban tổ chức để được cấp lại.</p>}
        <p className="text-xs">
          Ban tổ chức?{' '}
          <button type="button" onClick={() => go('auth')} className={linkClass}>
            Đăng nhập quản trị
          </button>
        </p>
      </div>
    </Popup>
  );
}
