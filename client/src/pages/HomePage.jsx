import { useEffect, useState } from 'react';
import { api } from '../api';
import Eyebrow from '../components/Eyebrow';
import Footer from '../components/Footer';
import { IMAGES } from '../data/images';
import Icon from '../components/Icon';
import Navbar from '../components/Navbar';
import { STATUS_LABEL, fmtDate, fmtRange, two } from '../format';
import { useSite } from '../site';

const nf = (n) => Number(n).toLocaleString('vi-VN');
const NO_DATA = 'Chưa có';

export default function HomePage({ go, student, onLogout }) {
  const loggedIn = !!student;
  const { overview } = useSite();
  const [board, setBoard] = useState({ rows: [], roundId: '', rounds: [] });
  useEffect(() => {
    let cancelled = false;
    api('/leaderboard')
      .then((d) => !cancelled && setBoard(d))
      .catch(() => !cancelled && setBoard({ rows: [], roundId: '', rounds: [] }));
    return () => {
      cancelled = true;
    };
  }, []);
  const stats = overview?.stats;
  const rounds = overview?.rounds ?? [];
  const current = overview?.current;
  // Vòng đang mở: đã đăng nhập → phòng chờ; chưa có tài khoản → điền thông tin để thi ngay.
  const open = current?.status === 'open';
  const joinTo = loggedIn ? 'waiting' : open ? 'quick' : 'register';
  const boardLabel = board.rounds.find((x) => x.id === board.roundId)?.label;
  return (
    <div className="bg-[#faf8f2] text-[#17352e]">
      <Navbar go={go} student={student} onLogout={onLogout} />
      <main>
        <section className="hero relative flex min-h-[760px] items-center overflow-hidden pt-20 text-white max-md:min-h-0 max-md:flex-col max-md:items-stretch">
          <img
            src={IMAGES.hero}
            alt="Nhân viên quân y chăm sóc người bệnh"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#092a23]/95 via-[#123c32]/82 to-[#123c32]/15" />
          <div className="absolute inset-0 bg-[#092a23]/50 md:hidden" />
          <div className="hero-grid absolute inset-0 opacity-20" />
          <div className="relative mx-auto w-full max-w-[1380px] px-5 py-20 lg:px-8">
            <div className="max-w-3xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d6bd7d]/40 bg-[#d6bd7d]/10 px-4 py-2 text-xs font-bold text-[#e4ce95]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e4ce95]" />
                {' Học viên thông thái · Mùa thi 2026'}
              </div>
              <h1 className="font-serif text-5xl font-bold leading-[1.08] tracking-[-.035em] sm:text-6xl lg:text-[78px]">
                Vững tri thức,
                <br />
                <span className="text-[#d7bd7a]">sáng y đức quân y</span>
              </h1>
              <p className="mt-7 max-w-2xl text-base leading-8 text-white/72 lg:text-lg">
                Sân chơi trí tuệ dành cho học viên Học viện Quân y — nơi kiến thức, bản lĩnh và
                trách nhiệm của người thầy thuốc quân đội cùng được thử thách.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <button
                  onClick={() => go(joinTo)}
                  className="group flex items-center gap-3 rounded-full bg-[#b89449] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#caaa64]"
                >
                  {open && !loggedIn ? 'Thi ngay' : 'Tham gia ngay'}{' '}
                  <Icon name="arrow" size={17} className="transition group-hover:translate-x-1" />
                </button>
                <button
                  onClick={() =>
                    document.getElementById(`about`)?.scrollIntoView({
                      behavior: `smooth`,
                    })
                  }
                  className="flex items-center gap-2 rounded-full border border-white/35 px-6 py-3.5 text-sm font-semibold backdrop-blur-sm hover:bg-white/10"
                >
                  <Icon name="play" size={16} />
                  {' Khám phá cuộc thi'}
                </button>
              </div>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 max-md:relative">
            <div className="mx-auto grid max-w-[1240px] grid-cols-3 border-x border-t border-white/15 bg-[#0d3129]/88 backdrop-blur-md md:grid-cols-4">
              {[
                [stats ? nf(stats.rounds) : '—', `Vòng thi`],
                [stats ? nf(stats.students) : '—', `Học viên`],
                [stats ? nf(stats.questions) : '—', `Câu hỏi`],
                [current ? current.name : NO_DATA, current ? STATUS_LABEL[current.status] : `Chưa có lịch thi`],
              ].map(([e, t]) => (
                <div
                  key={t}
                  className="border-r border-white/10 px-2 py-4 text-center last:col-span-3 max-md:last:border-t max-md:last:border-white/10 md:px-5 md:py-5 md:last:col-span-1"
                >
                  <p title={e} className="truncate px-1 text-2xl font-bold text-[#dcc588]">
                    {e}
                  </p>
                  <p className="mt-1 text-xs text-white/55">{t}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section id="about" className="relative overflow-hidden bg-white py-24">
          <div className="mx-auto grid max-w-[1240px] items-center gap-14 px-5 lg:grid-cols-2 lg:px-8">
            <div className="relative">
              <div className="absolute -left-5 -top-5 h-full w-full rounded-[2px] border border-[#c8ad6b]" />
              <img
                src={IMAGES.story}
                alt="Lễ tốt nghiệp bác sĩ y khoa quân sự tại Học viện Quân y"
                className="relative h-[500px] w-full object-cover grayscale-[15%]"
              />
              <div className="absolute -bottom-7 right-0 max-w-[250px] bg-[#9d3339] p-6 text-white shadow-xl">
                <Icon name="heart" size={30} />
                <p className="mt-3 font-serif text-xl font-bold">“Lương y phải như từ mẫu”</p>
                <p className="mt-2 text-xs text-white/65">
                  Lời dạy của Chủ tịch Hồ Chí Minh
                </p>
              </div>
            </div>
            <div className="lg:pl-8">
              <Eyebrow>Về cuộc thi</Eyebrow>
              <h2 className="mt-4 font-serif text-4xl font-bold leading-tight lg:text-5xl">
                {'Nuôi dưỡng '}
                <span className="text-[#9d3339]">cái tâm</span>,<br />
                rèn luyện cái tầm
              </h2>
              <div className="my-7 h-px w-20 bg-[#c8ad6b]" />
              <p className="text-sm leading-7 text-slate-600">
                “Học viên thông thái” là sân chơi trí tuệ dành cho học viên Học viện Quân y, hướng
                tới củng cố kiến thức chuyên môn, y đức, quy tắc ứng xử và trách nhiệm nghề nghiệp
                của người thầy thuốc quân đội.
              </p>
              <p className="mt-4 text-sm leading-7 text-slate-600">
                Thông qua tình huống thực tiễn, thí sinh được thử thách khả năng tư duy, ra quyết
                định và bảo vệ những giá trị cốt lõi của ngành Quân y.
              </p>
              <div className="mt-8 grid grid-cols-2 gap-4">
                {[
                  [`Bản lĩnh`, `Vững vàng trước mọi thử thách`],
                  [`Nhân ái`, `Tận tâm vì người bệnh`],
                ].map(([e, t]) => (
                  <div key={e} className="border-l-2 border-[#c8ad6b] pl-4">
                    <p className="font-bold">{e}</p>
                    <p className="mt-1 text-xs text-slate-500">{t}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section id="rounds" className="bg-[#f1eee5] py-24">
          <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <Eyebrow>Chặng đường tranh tài</Eyebrow>
                <h2 className="mt-4 font-serif text-4xl font-bold">Các vòng thi</h2>
              </div>
              <p className="max-w-lg text-sm leading-7 text-slate-600">
                Mỗi vòng thi được thiết kế với cấu trúc và độ khó riêng, giúp học viên phát huy toàn
                diện kiến thức, tư duy và bản lĩnh.
              </p>
            </div>
            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {rounds.length === 0 && (
                <p className="col-span-full border border-dashed border-[#d3cbb6] bg-white p-10 text-center text-sm text-slate-500">
                  Ban tổ chức chưa công bố vòng thi nào.
                </p>
              )}
              {rounds
                .map((r, i) => [
                  two(i + 1),
                  r.name,
                  `${r.questionCount} câu hỏi`,
                  `${r.durationMinutes} phút`,
                  STATUS_LABEL[r.status],
                  r.startAt ? fmtRange(r.startAt, r.endAt) : `Chưa có lịch`,
                  r.status,
                ])
                .map(([e, t, n, r, i, a, status], o) => (
                <article
                  key={e}
                  className="topic-card group relative overflow-hidden border border-[#ded8c9] bg-white p-7"
                >
                  <span className="absolute right-5 top-2 font-serif text-7xl font-bold text-[#17352e]/[.04]">
                    {e}
                  </span>
                  <div className="mb-8 flex items-center justify-between">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-[#e8e2d2] text-[#8e763f] transition group-hover:bg-[#173b32] group-hover:text-white">
                      <Icon name={o === 0 ? `book` : o === 1 ? `target` : `award`} size={22} />
                    </div>
                    <span
                      className={`relative z-10 rounded-full px-3 py-1.5 text-xs font-bold   ${i === `Đang diễn ra` ? `bg-emerald-50 text-emerald-700` : `bg-amber-50 text-amber-700`}`}
                    >
                      {i}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-bold">{t}</h3>
                  <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-[#8e763f]">
                    <Icon name="calendar" size={13} /> {a}
                  </p>
                  <div className="my-6 grid grid-cols-2 border-y border-slate-100 py-4 text-xs">
                    <div>
                      <p className="text-xs text-slate-400">Nội dung</p>
                      <b className="mt-1 block">{n}</b>
                    </div>
                    <div className="border-l border-slate-100 pl-4">
                      <p className="text-xs text-slate-400">
                        Thời lượng
                      </p>
                      <b className="mt-1 block">{r}</b>
                    </div>
                  </div>
                  {status === 'open' && (
                    <button
                      onClick={() => go(joinTo === 'register' ? 'quick' : joinTo)}
                      className="relative z-10 w-full rounded-full bg-[#173b32] py-3 text-sm font-bold text-white transition hover:bg-[#1f4d41]"
                    >
                      {loggedIn ? 'Vào phòng chờ' : 'Thi ngay'}
                    </button>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="schedule" className="bg-[#143b31] py-24 text-white">
          <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <Eyebrow light>Lịch thi</Eyebrow>
                <h2 className="mt-4 font-serif text-4xl font-bold">Lịch thi các vòng</h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-white/55">
                Mỗi thí sinh nhận một đề riêng, rút ngẫu nhiên từ ngân hàng câu hỏi. Hoàn thành bài
                thi trong thời gian quy định để tích lũy điểm xếp hạng.
              </p>
            </div>
            <div className="mt-12 overflow-hidden border border-white/15">
              {rounds.length === 0 && (
                <p className="p-10 text-center text-sm text-white/55">
                  Chưa có lịch thi. Vui lòng quay lại sau.
                </p>
              )}
              {rounds
                .map((x) => [
                  x.name,
                  x.topics.length ? x.topics.join(` · `) : `Tất cả chủ đề`,
                  x.startAt ? fmtRange(x.startAt, x.endAt) : `Chưa có lịch`,
                  STATUS_LABEL[x.status],
                  x.status === `upcoming`
                    ? `Mở ngày ${fmtDate(x.startAt)}`
                    : x.status === `unscheduled`
                      ? ``
                      : `${nf(x.submissionCount)} lượt thi`,
                ])
                .map(([e, t, n, r, i], a) => (
                <article
                  key={e}
                  className={`grid gap-4 border-b border-white/10 p-5 last:border-0 md:grid-cols-[100px_1fr_160px_130px_130px] md:items-center ${r === `Đang diễn ra` ? `bg-white/[.07]` : ``}`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`grid h-9 w-9 place-items-center rounded-full text-xs font-bold ${r === `Đang diễn ra` ? `bg-[#d4bc7d] text-[#143b31]` : `border border-white/25`}`}
                    >
                      {String(a + 1).padStart(2, `0`)}
                    </span>
                    <b className="text-xs md:hidden">{e}</b>
                  </div>
                  <div>
                    <p className="hidden text-xs text-white/35 md:block">
                      {e}
                    </p>
                    <h3 className="mt-1 font-serif text-lg font-bold">{t}</h3>
                  </div>
                  <p className="flex items-center gap-2 text-xs text-white/55">
                    <Icon name="calendar" size={14} /> {n}
                  </p>
                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${r === `Đang diễn ra` ? `bg-[#d4bc7d] text-[#143b31]` : r === `Đã kết thúc` ? `bg-white/10 text-white/55` : `border border-white/15 text-white/45`}`}
                  >
                    {r}
                  </span>
                  <p className="text-xs text-white/40 md:text-right">{i}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="bg-[#f1eee5] py-24">
          <div className="mx-auto grid max-w-[1240px] gap-12 px-5 lg:grid-cols-[.8fr_1.2fr] lg:px-8">
            <div>
              <Eyebrow>Vinh danh trí tuệ</Eyebrow>
              <h2 className="mt-4 font-serif text-4xl font-bold leading-tight">
                Bảng xếp hạng
                <br />
                {boardLabel || `chưa có dữ liệu`}
              </h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-slate-600">
                Thành tích được cập nhật liên tục dựa trên điểm số và thời gian hoàn thành bài thi.
              </p>
            </div>
            <div className="border border-[#ddd5c3] bg-white">
              {board.rows.length === 0 && (
                <p className="px-6 py-10 text-center text-sm text-slate-500">
                  Chưa có kết quả nào được ghi nhận.
                </p>
              )}
              {board.rows
                .slice(0, 5)
                .map((x) => [two(x.rank), x.studentId, x.className ? `Lớp ${x.className}` : ``, x.score.toFixed(1), x.time])
                .map(([e, t, n, r, i]) => (
                <div
                  key={e}
                  className="grid grid-cols-[44px_1fr_auto] items-center gap-3 border-b border-slate-100 px-4 py-4 last:border-0 sm:grid-cols-[52px_1fr_80px_70px]"
                >
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-full font-serif text-sm font-bold ${e === `01` ? `bg-[#c9a86a] text-[#26372f]` : `bg-[#f1eee5] text-slate-500`}`}
                  >
                    {e}
                  </span>
                  <div>
                    <p className="text-xs font-bold">{t}</p>
                    <p className="mt-1 text-xs text-slate-400">{n}</p>
                  </div>
                  <p className="font-serif text-lg font-bold text-[#9d3339]">{r}</p>
                  <p className="hidden font-mono text-xs text-slate-400 sm:block">{i}</p>
                </div>
              ))}
              <button
                onClick={() => go(`leaderboard`)}
                className="flex w-full items-center justify-center gap-2 border-t border-slate-100 py-4 text-sm font-bold text-[#806a38]"
              >
                {'Xem toàn bộ bảng xếp hạng '}
                <Icon name="arrow" size={14} />
              </button>
            </div>
          </div>
        </section>
        <section id="news" className="bg-white py-24">
          <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
            <div className="flex items-end justify-between">
              <div>
                <Eyebrow>Góc quân y</Eyebrow>
                <h2 className="mt-4 font-serif text-4xl font-bold">{'Tin tức & hoạt động'}</h2>
              </div>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {(overview?.posts ?? []).length === 0 && (
                <p className="col-span-full border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                  Chưa có bài viết nào được đăng.
                </p>
              )}
              {(overview?.posts ?? [])
                .map((p) => [p.imageUrl, p.category, p.title, fmtDate(p.createdAt), p.sourceUrl])
                .map(([e, t, n, r, u]) => (
                <article key={n} className="news-card group flex flex-col">
                  <div className="h-56 overflow-hidden bg-[#e8e2d2]">
                    {e && (
                      <img
                        src={e}
                        alt=""
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="flex-1 border border-t-0 border-slate-200 p-5">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-[#9d3339]">{t}</span>
                      <span className="text-slate-400">{r}</span>
                    </div>
                    <h3 className="mt-3 font-serif text-lg font-bold leading-7">
                      {u ? (
                        <a href={u} target="_blank" rel="noopener noreferrer" className="hover:text-[#9d3339]">
                          {n}
                        </a>
                      ) : (
                        n
                      )}
                    </h3>
                    {u && (
                      <a href={u} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs font-bold text-[#8e763f]">
                        Đọc bài gốc →
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="relative overflow-hidden bg-[#9b3238] py-20 text-white">
          <div className="hero-grid absolute inset-0 opacity-10" />
          <div className="relative mx-auto max-w-[900px] px-5 text-center">
            <Icon name="award" size={42} className="mx-auto text-[#e3ca8d]" />
            <h2 className="mt-5 font-serif text-4xl font-bold">Sẵn sàng khẳng định bản lĩnh?</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/70">
              Cùng lan tỏa những giá trị cao đẹp của người thầy thuốc quân đội và viết tiếp truyền
              thống ngành Quân y Việt Nam.
            </p>
            <button
              onClick={() => go(joinTo)}
              className="mt-7 rounded-full bg-[#e0c583] px-7 py-3.5 text-sm font-bold text-[#54201f]"
            >
              {open && !loggedIn ? 'Thi ngay' : 'Đăng ký tham gia'}
            </button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
