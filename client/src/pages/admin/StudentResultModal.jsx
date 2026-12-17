import { useEffect, useState } from 'react';
import { fmtDateTime } from '../../format';
import Modal from './Modal';

const GENDER = { male: 'Nam', female: 'Nữ' };
const KIND_STYLE = { account: 'bg-emerald-50 text-emerald-700', guest: 'bg-sky-50 text-sky-700' };

/** Thông tin cá nhân + kết quả từng vòng của một thí sinh, kèm bài làm chi tiết (từng câu đúng/sai). */
export default function StudentResultModal({ code, roundId, request, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [openRound, setOpenRound] = useState(''); // mặc định ẩn bài làm, bấm “Xem câu trả lời” mới hiện

  useEffect(() => {
    request(`/admin/participants/${encodeURIComponent(code)}/results`)
      .then(setData)
      .catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const p = data?.profile;
  const info = p && [
    ['Mã học viên', p.code],
    ['Lớp', p.className || '—'],
    ['Ngày sinh', p.birthDate ? p.birthDate.split('-').reverse().join('/') : '—'],
    ['Giới tính', GENDER[p.gender] || p.gender || '—'],
    ['Số điện thoại', p.phone || '—'],
    ['Email', p.email || '—'],
    [p.kind === 'guest' ? 'Vào thi lúc' : 'Đăng ký lúc', fmtDateTime(p.registeredAt)],
  ];

  return (
    <Modal title={p ? p.name : 'Thông tin thi'} onClose={onClose}>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!data && !error && <p className="text-sm text-slate-400">Đang tải...</p>}
      {data && (
        <div className="space-y-5">
          <div>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${KIND_STYLE[p.kind]}`}>{p.kindLabel}</span>
            <dl className="mt-3 space-y-2 text-sm">
              {info.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Kết quả các vòng thi</h3>
            {data.rounds.length === 0 && <p className="text-sm text-slate-500">Chưa vào thi vòng nào.</p>}
            <ul className="space-y-2">
              {data.rounds.map((r) => (
                <li key={r.roundId} className={`rounded-md border ${r.roundId === roundId ? 'border-[#173b32]' : 'border-slate-200'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2.5 text-sm">
                    <span className="font-medium">{r.round}</span>
                    {r.state === 'done' ? (
                      <span>
                        <b>{r.score.toFixed(1)}</b> điểm · {r.correct}/{r.total} câu · {r.time}
                      </span>
                    ) : (
                      <span className="text-amber-700">Đang làm bài</span>
                    )}
                  </div>
                  {r.state === 'done' && (
                    <div className="border-t border-slate-100 px-3 py-2">
                      <button onClick={() => setOpenRound(openRound === r.roundId ? '' : r.roundId)} className="text-sm font-medium text-[#173b32] hover:underline">
                        {openRound === r.roundId ? 'Ẩn câu trả lời' : 'Xem câu trả lời'}
                      </button>
                      {openRound === r.roundId && (
                        <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto text-sm">
                          {r.review.map((q) => (
                            <li key={q.no} className={`rounded border-l-2 p-2.5 ${q.isCorrect ? 'border-emerald-500 bg-emerald-50' : 'border-red-400 bg-red-50'}`}>
                              <p className="font-medium">
                                {q.no}. {q.title}
                              </p>
                              <p className="mt-0.5 text-slate-600">Trả lời: {q.yourAnswer}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  );
}
