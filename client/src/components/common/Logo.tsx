import { Link } from 'react-router-dom';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#243B2A] shadow-sm ring-1 ring-[#D5A449]/40 transition-transform duration-200 group-hover:scale-105">
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M16 4C16 4 8 13.2 8 19.2C8 23.6183 11.5817 27.2 16 27.2C20.4183 27.2 24 23.6183 24 19.2C24 13.2 16 4 16 4Z"
            fill="#D5A449"
          />
          <path
            d="M16 10.5C13.5 14 12.2 17 12.2 19.5C12.2 21.6 13.9 23.3 16 23.3"
            stroke="#FFF9F0"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display text-xl font-bold tracking-[0.12em] ${
            light ? 'text-[#FFF9F0]' : 'text-[#243B2A]'
          }`}
        >
          PUREDROP
        </span>
        <span
          className={`text-[10px] font-medium tracking-[0.16em] uppercase ${
            light ? 'text-[#D5A449]' : 'text-[#76533A]'
          }`}
        >
          Traditional Oil Mill
        </span>
      </div>
    </Link>
  );
}
