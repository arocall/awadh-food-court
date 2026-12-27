import { Link } from 'react-router-dom';
import { BRAND } from '../config/brand';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-royal-border/70 bg-[#070f1d]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2.5 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <img
            src={BRAND.emblemSrc}
            alt=""
            className="h-5 w-5 rounded bg-[#062f65] object-contain p-0.5"
          />
          <span>
            <strong className="font-medium text-slate-200">{BRAND.name}</strong> — Food Court,{' '}
            {BRAND.city}
          </span>
        </div>

        <Link
          to="/login"
          className="text-slate-400 transition hover:text-royal-gold-light"
        >
          Stall / Admin Login →
        </Link>
      </div>
    </footer>
  );
}
