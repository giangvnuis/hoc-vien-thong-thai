export default function Eyebrow({ children, light = false }) {
  return (
    <p
      className={`flex items-center gap-3 text-xs font-bold   ${light ? `text-[#d4bc7d]` : `text-[#8e763f]`}`}
    >
      <span className="h-px w-8 bg-current" />
      {children}
    </p>
  );
}
