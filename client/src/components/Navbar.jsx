import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import Logo from './Logo';
import { initials } from '../format';
import { useSite } from '../site';

/** Menu tài khoản thí sinh đã đăng nhập: xem kết quả, sửa hồ sơ / đổi mật khẩu, đăng xuất. */
function UserMenu({ student, go, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  const { fullName, studentId } = student.info;
  const item = 'flex w-full items-center px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50';
  const pick = (fn) => () => {
    setOpen(false);
    fn();
  };
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-xs font-semibold hover:bg-white/10">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#c8ad6b] text-[11px] font-bold text-[#173a31]">{initials(fullName)}</span>
        <span className="max-w-[120px] truncate">{fullName}</span>
        <Icon name="chevron" size={13} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl bg-white py-1 text-[#17352e] shadow-xl">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="truncate text-sm font-semibold">{fullName}</p>
            <p className="font-mono text-xs text-slate-400">{studentId}</p>
          </div>
          <button role="menuitem" className={item} onClick={pick(() => go('waiting'))}>
            Phòng chờ thi
          </button>
          <button role="menuitem" className={item} onClick={pick(() => go('lookup'))}>
            Kết quả của tôi
          </button>
          <button role="menuitem" className={item} onClick={pick(() => go('profile'))}>
            Thông tin cá nhân
          </button>
          <button role="menuitem" className={`${item} border-t border-slate-100 text-red-600 hover:bg-red-50`} onClick={pick(onLogout)}>
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar({ go, student, onLogout }) {
  const loggedIn = !!student;
  // Nút chính: đã đăng nhập → phòng chờ; vòng đang mở → điền thông tin thi ngay; chưa mở → đăng ký tài khoản.
  const open = useSite().overview?.current?.status === 'open';
  const [joinTo, joinLabel] = loggedIn ? ['waiting', 'Vào cuộc thi'] : open ? ['quick', 'Thi ngay'] : ['register', 'Đăng ký'];
  let [n, r] = useState(false),
    i = [
      [`Cuộc thi`, `about`],
      [`Vòng thi & Lịch thi`, `rounds`],
      [`Lộ trình`, `schedule`],
      [`Tin tức`, `news`],
    ],
    a = (e) => {
      (document.getElementById(e)?.scrollIntoView({
        behavior: `smooth`,
      }),
        r(false));
    };
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#0e2e27]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-[1380px] items-center justify-between px-5 lg:px-8">
        <button onClick={() => go(`home`)}>
          <Logo light />
        </button>
        <nav className="hidden items-center gap-7 lg:flex">
          {i.map(([e, t]) => (
            <button
              key={t}
              onClick={() => a(t)}
              className="text-[12px] font-semibold text-white/75 transition hover:text-white"
            >
              {e}
            </button>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <button
            onClick={() => go(`leaderboard`)}
            className="px-3 text-xs font-semibold text-white/70"
          >
            Bảng xếp hạng
          </button>
          <button onClick={() => go(`lookup`)} className="px-3 text-xs font-semibold text-white/70">
            Tra cứu kết quả
          </button>
          {loggedIn ? (
            <UserMenu student={student} go={go} onLogout={onLogout} />
          ) : (
            <button onClick={() => go(`login`)} className="px-3 text-xs font-semibold">
              Đăng nhập
            </button>
          )}
          <button
            onClick={() => go(joinTo)}
            className="rounded-full bg-[#c8ad6b] px-5 py-2.5 text-sm font-bold text-[#173a31] transition hover:bg-[#e1ca8b]"
          >
            {joinLabel}
          </button>
        </div>
        <button onClick={() => r(!n)} className="lg:hidden">
          <Icon name={n ? `close` : `menu`} />
        </button>
      </div>
      {n && (
        <div className="border-t border-white/10 bg-[#0e2e27] px-5 py-5 lg:hidden">
          {i.map(([e, t]) => (
            <button
              key={t}
              onClick={() => a(t)}
              className="block w-full border-b border-white/10 py-3 text-left text-sm"
            >
              {e}
            </button>
          ))}
          <button
            onClick={() => go(`leaderboard`)}
            className="block w-full border-b border-white/10 py-3 text-left text-sm"
          >
            Bảng xếp hạng
          </button>
          <button
            onClick={() => go(`lookup`)}
            className="block w-full border-b border-white/10 py-3 text-left text-sm"
          >
            Tra cứu kết quả
          </button>
          {loggedIn && (
            <>
              <button onClick={() => { r(false); go(`profile`); }} className="block w-full border-b border-white/10 py-3 text-left text-sm">
                {`Thông tin cá nhân · ${student.info.fullName}`}
              </button>
              <button onClick={() => { r(false); onLogout(); }} className="block w-full border-b border-white/10 py-3 text-left text-sm text-red-300">
                Đăng xuất
              </button>
            </>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              onClick={() => go(loggedIn ? `waiting` : `login`)}
              className="rounded-full border border-white/25 py-3 text-sm font-bold"
            >
              {loggedIn ? `Phòng chờ` : `Đăng nhập`}
            </button>
            <button
              onClick={() => go(joinTo)}
              className="rounded-full bg-[#c8ad6b] py-3 text-sm font-bold text-[#173a31]"
            >
              {joinLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
