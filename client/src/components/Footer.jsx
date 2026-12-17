import { useSite } from '../site';
import Logo from './Logo';

export default function Footer() {
  const { overview } = useSite();
  const s = overview?.settings;
  const hasContact = s && (s.organizer || s.contactEmail || s.hotline);
  return (
    <footer className="bg-[#0b2922] px-5 py-12 text-white">
      <div className="mx-auto grid max-w-[1240px] gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-sm text-xs leading-6 text-white/45">
            Cuộc thi tìm hiểu Y đức và Đạo đức nghề nghiệp Quân y dành cho học viên trong Học viện.
          </p>
        </div>
        <div>
          <p className="text-xs font-bold text-[#d4bc7d]">
            Liên hệ Ban tổ chức
          </p>
          <p className="mt-4 text-xs leading-6 text-white/50">
            {hasContact ? (
              <>
                {s.organizer && <>{s.organizer}<br /></>}
                {s.contactEmail && <>Email: {s.contactEmail}<br /></>}
                {s.hotline && <>Hotline: {s.hotline}</>}
              </>
            ) : (
              'Thông tin liên hệ sẽ được Ban tổ chức cập nhật.'
            )}
          </p>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-[1240px] flex-wrap justify-between gap-2 border-t border-white/10 pt-5 text-xs text-white/35">
        <span>© {new Date().getFullYear()} Học viên thông thái — Học viện Quân y.</span>
      </div>
    </footer>
  );
}
