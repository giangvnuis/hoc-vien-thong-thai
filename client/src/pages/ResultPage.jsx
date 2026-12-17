import Icon from '../components/Icon';
import Popup from '../components/Popup';

export default function ResultPage({ result, student, go }) {
  const n = result.percent;
  return (
    <Popup title="Kết quả bài thi" onClose={() => go('home')} width="max-w-3xl" backdrop={false}>
      <div>
          <div className="bg-[#173b32] px-6 py-10 text-center text-white">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-[#d8c383]/50 text-[#d8c383]">
              <Icon name="award" size={32} />
            </div>
            <p className="mt-5 text-xs font-bold text-[#d8c383]">
              {`Hoàn thành ${result.round || `bài thi`}`}
            </p>
            <h1 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">Chúc mừng {student.info.fullName}!</h1>
          </div>
          <div className="p-6 md:p-10">
            <div className="grid grid-cols-3 gap-2 text-center sm:gap-4">
              <div className="rounded-lg bg-[#f7f5ef] p-3 sm:p-5">
                <p className="font-serif text-3xl font-bold text-[#9d3339] sm:text-4xl">
                  {result.score10.toFixed(1)}
                </p>
                <p className="mt-2 text-xs text-slate-400">Điểm số</p>
              </div>
              <div className="rounded-lg bg-[#f7f5ef] p-3 sm:p-5">
                <p className="font-serif text-3xl font-bold sm:text-4xl">
                  {result.correct}/{result.total}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Câu trả lời đúng
                </p>
              </div>
              <div className="rounded-lg bg-[#f7f5ef] p-3 sm:p-5">
                <p className="font-serif text-3xl font-bold sm:text-4xl">{n}%</p>
                <p className="mt-2 text-xs text-slate-400">
                  Tỷ lệ chính xác
                </p>
              </div>
            </div>
            <div className="mt-7 rounded-lg border-l-2 border-[#c1a55d] bg-[#fffaf0] p-5">
              <p className="text-sm font-bold">
                {n >= 70 ? `Kết quả tốt!` : `Hãy tiếp tục ôn luyện!`}
              </p>
              <p className="mt-2 text-xs leading-6 text-slate-500">
                {n >= 70
                  ? `Bạn đã thể hiện sự hiểu biết vững vàng về y đức và đạo đức nghề nghiệp.`
                  : `Mỗi tình huống là một cơ hội để củng cố bản lĩnh nghề nghiệp. Hãy tiếp tục ôn luyện cho các đợt thi sau.`}
              </p>
            </div>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => go(`home`)}
                className="rounded-lg bg-[#173b32] px-6 py-3 text-sm font-bold text-white"
              >
                Đóng
              </button>
              <button
                onClick={() => go(`lookup`)}
                className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-bold"
              >
                Tra cứu kết quả
              </button>
            </div>
          </div>
      </div>
    </Popup>
  );
}
