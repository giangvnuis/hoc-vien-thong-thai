import Icon from './Icon';

export default function Logo({ light = false }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`relative grid h-11 w-11 place-items-center rounded-full border-2 ${light ? `border-white/60` : `border-[#bca264]`}`}
      >
        <Icon name="shield" size={24} />
        <span
          className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 ${light ? `border-[#143b31] bg-[#e2c77e]` : `border-white bg-[#9f2f36]`}`}
        />
      </div>
      <div>
        <p className="text-[15px] font-bold uppercase tracking-[.08em]">Học viên thông thái</p>
        <p
          className={`text-[9px] font-semibold uppercase tracking-[.22em] ${light ? `text-white/55` : `text-[#7c6c4b]`}`}
        >
          Học viện Quân y
        </p>
      </div>
    </div>
  );
}
