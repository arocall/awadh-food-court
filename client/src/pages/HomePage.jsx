import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, Store, UtensilsCrossed, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { BRAND } from '../config/brand';

export default function HomePage() {
  const [stalls, setStalls] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const query = search.trim()
          ? `?search=${encodeURIComponent(search.trim())}`
          : '';
        const data = await apiFetch(`/api/public/stalls${query}`);
        if (active) setStalls(data.stalls || []);
      } catch (err) {
        if (active) setError(err.message || 'Could not load stalls right now.');
      } finally {
        if (active) setLoading(false);
      }
    }, search ? 240 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, retryCount]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8">
      {/* Minimalist Header Block — matching concept screenshot */}
      <section className="mb-7">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {BRAND.courtTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-400">{BRAND.tagline}</p>
          </div>

          <span className="shrink-0 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold tracking-wider text-emerald-400">
            {BRAND.badgeText}
          </span>
        </div>

        {/* Sleek Search Bar */}
        <div className="relative mt-5 max-w-2xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search stalls or dishes..."
            className="w-full rounded-xl border border-[#2a3b58] bg-[#1e2d45] py-3 pl-11 pr-10 text-sm text-slate-100 placeholder-slate-400 transition focus:border-royal-gold/70 focus:bg-[#233450] focus:outline-none focus:ring-2 focus:ring-royal-gold/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Explore Stalls Grid */}
      <section>
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Explore Stalls
          </h2>
          {!loading && !error && stalls.length > 0 && (
            <span className="text-xs font-medium text-slate-400">
              {stalls.length} {stalls.length === 1 ? 'stall' : 'stalls'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="royal-card animate-pulse rounded-2xl p-2.5 sm:p-3"
              >
                <div className="aspect-[4/3] w-full rounded-xl bg-[#1f2f4a]" />
                <div className="mt-3 space-y-2 px-0.5 pb-1">
                  <div className="h-4 w-2/3 rounded bg-[#1f2f4a]" />
                  <div className="h-3 w-1/2 rounded bg-[#1f2f4a]/70" />
                  <div className="h-3 w-20 rounded bg-emerald-500/20" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="royal-card mx-auto max-w-md rounded-2xl p-8 text-center">
            <Store className="mx-auto mb-3 h-9 w-9 text-slate-400" />
            <h3 className="text-lg font-semibold text-white">Unable to load stalls</h3>
            <p className="mt-1.5 text-sm text-slate-400">{error}</p>
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="royal-btn-gold mt-5 rounded-xl px-5 py-2 text-sm font-semibold"
            >
              Retry
            </button>
          </div>
        ) : stalls.length === 0 ? (
          <div className="royal-card mx-auto max-w-md rounded-2xl p-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-royal-parchment text-royal-gold">
              <UtensilsCrossed className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold text-white">
              {search.trim() ? 'No matches found' : 'Stalls opening soon'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-400">
              {search.trim()
                ? `No stalls or dishes match "${search.trim()}".`
                : 'Add stalls and menus from the Admin Dashboard.'}
            </p>
            {search.trim() && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="royal-btn-gold mt-5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Show All Stalls
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {stalls.map((stall) => (
              <Link
                key={stall._id}
                to={`/stalls/${stall.slug}`}
                className="royal-card group flex flex-col rounded-2xl p-2.5 transition duration-200 hover:-translate-y-0.5 hover:border-royal-gold/45 hover:bg-[#192842] sm:p-3"
              >
                {/* Clean Rounded Stall Photo */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#062f65]">
                  {stall.imageUrl ? (
                    <img
                      src={stall.imageUrl}
                      alt={stall.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#062f65] p-4">
                      <img
                        src={BRAND.emblemSrc}
                        alt=""
                        className="h-14 w-14 object-contain opacity-90"
                      />
                    </div>
                  )}
                </div>

                {/* Minimal Card Text */}
                <div className="flex flex-1 flex-col px-0.5 pb-0.5 pt-3">
                  <h3 className="line-clamp-1 text-base font-bold leading-snug text-white sm:text-lg">
                    {stall.name}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                    {stall.tagline || stall.stallCode}
                  </p>

                  <span className="mt-auto inline-flex items-center gap-1 pt-2.5 text-xs font-semibold text-emerald-400 transition group-hover:gap-1.5 group-hover:text-emerald-300 sm:text-sm">
                    View Menu
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
