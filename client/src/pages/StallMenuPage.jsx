import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatPrice } from '../lib/format';
import { BRAND } from '../config/brand';
import VegBadge from '../components/VegBadge';

export default function StallMenuPage() {
  const { slug } = useParams();
  const [stall, setStall] = useState(null);
  const [bestSellers, setBestSellers] = useState([]);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [dietFilter, setDietFilter] = useState('all'); // all | veg | non-veg
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSelectedCategory('All');
    setDietFilter('all');
    setSearch('');

    apiFetch(`/api/public/stalls/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (!active) return;
        setStall(data.stall);
        setBestSellers(data.bestSellers || []);
        setItems(data.items || []);
        setCategories(data.categories || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Stall could not be found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== 'All' && (item.category || 'Specials') !== selectedCategory) {
        return false;
      }
      if (dietFilter !== 'all' && item.isVeg !== dietFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.description || ''} ${item.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedCategory, dietFilter, search]);

  const groupedByCategory = useMemo(() => {
    const map = new Map();
    for (const item of filteredItems) {
      const cat = item.category || 'Specials';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-royal-gold" />
        <p className="text-sm text-slate-400">Loading menu...</p>
      </div>
    );
  }

  if (error || !stall) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="royal-card rounded-2xl p-8">
          <UtensilsCrossed className="mx-auto mb-3 h-9 w-9 text-slate-400" />
          <h1 className="text-xl font-bold text-white">Stall Not Found</h1>
          <p className="mt-2 text-sm text-slate-400">{error || 'This stall may have moved.'}</p>
          <Link
            to="/"
            className="royal-btn-gold mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Stalls
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-14 pt-5 sm:px-6 sm:pt-7">
      <Link
        to="/"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Stalls
      </Link>

      {/* Compact Stall Header Card */}
      <section className="royal-card mb-8 flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-[#062f65] sm:w-52">
          {stall.imageUrl ? (
            <img
              src={stall.imageUrl}
              alt={stall.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-4">
              <img
                src={BRAND.emblemSrc}
                alt=""
                className="h-14 w-14 object-contain opacity-90"
              />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-royal-gold/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-royal-gold-light">
              {stall.stallCode}
            </span>
            {stall.locationHint && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                <MapPin className="h-3 w-3 text-slate-400" />
                {stall.locationHint}
              </span>
            )}
            <span className="text-xs text-slate-500">• {items.length} items</span>
          </div>

          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {stall.name}
          </h1>

          {stall.tagline && (
            <p className="mt-1 text-sm text-emerald-400">{stall.tagline}</p>
          )}
          {stall.description && (
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm">
              {stall.description}
            </p>
          )}
        </div>
      </section>

      {/* Best / Top Selling Section */}
      {bestSellers.length > 0 && (
        <section className="mb-9">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-royal-gold-light" />
            <h2 className="text-lg font-bold text-white sm:text-xl">
              Best &amp; Top Selling
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-3">
            {bestSellers.map((item) => (
              <article
                key={`best-${item._id}`}
                className="royal-card flex flex-col rounded-2xl border-royal-gold/35 p-2.5 sm:p-3"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0c1627]">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#062f65]/60">
                      <Sparkles className="h-7 w-7 text-royal-gold/70" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col px-0.5 pt-2.5">
                  <div className="flex items-start gap-1.5">
                    <div className="mt-1">
                      <VegBadge type={item.isVeg} />
                    </div>
                    <h3 className="line-clamp-2 text-sm font-bold leading-snug text-white sm:text-base">
                      {item.name}
                    </h3>
                  </div>

                  {item.description && (
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-400 sm:text-xs">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between pt-2.5">
                    <span className="text-sm font-bold text-emerald-400 sm:text-base">
                      {formatPrice(item.price)}
                    </span>
                    <span className="rounded bg-royal-gold/15 px-1.5 py-0.5 text-[10px] font-semibold text-royal-gold-light">
                      Top Pick
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Full Menu Section */}
      <section>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-lg font-bold text-white sm:text-xl">Full Menu</h2>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dish..."
                className="royal-input !py-2 !pl-9 !pr-8 sm:w-52"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="inline-flex rounded-xl border border-royal-border bg-[#111c30] p-0.5 text-xs font-semibold">
              {[
                { id: 'all', label: 'All' },
                { id: 'veg', label: 'Veg' },
                { id: 'non-veg', label: 'Non-Veg' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDietFilter(opt.id)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    dietFilter === opt.id
                      ? 'bg-[#1f2f4a] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Pills */}
        {categories.length > 1 && (
          <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? 'border-royal-gold/60 bg-royal-gold/15 text-royal-gold-light'
                    : 'border-royal-border bg-[#111c30] text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {items.length === 0 ? (
          <div className="royal-card rounded-2xl p-10 text-center">
            <UtensilsCrossed className="mx-auto mb-3 h-8 w-8 text-slate-500" />
            <p className="text-sm font-medium text-slate-200">Menu coming soon</p>
            <p className="mt-1 text-xs text-slate-400">
              This stall hasn&apos;t added items yet.
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="royal-card rounded-2xl p-8 text-center">
            <p className="text-sm text-slate-300">No items match your filter.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDietFilter('all');
                setSelectedCategory('All');
              }}
              className="royal-btn-gold mt-3 rounded-xl px-4 py-1.5 text-xs font-semibold"
            >
              Reset
            </button>
          </div>
        ) : (
          <div className="space-y-7">
            {groupedByCategory.map(([categoryName, categoryItems]) => (
              <div key={categoryName}>
                <div className="mb-3 flex items-center gap-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-royal-gold">
                    {categoryName}
                  </h3>
                  <span className="h-px flex-1 bg-royal-border/80" />
                  <span className="text-xs text-slate-500">{categoryItems.length}</span>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {categoryItems.map((item) => (
                    <article
                      key={item._id}
                      className={`royal-card flex gap-3.5 rounded-2xl p-3 transition ${
                        item.isAvailable
                          ? 'hover:border-slate-600'
                          : 'opacity-55'
                      }`}
                    >
                      {item.imageUrl && (
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#0c1627] sm:h-24 sm:w-24">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      )}

                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <VegBadge type={item.isVeg} />
                              {item.isBestSeller && (
                                <span className="rounded bg-royal-gold/15 px-1.5 py-0.5 text-[10px] font-semibold text-royal-gold-light">
                                  Best
                                </span>
                              )}
                              {!item.isAvailable && (
                                <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                                  Sold Out
                                </span>
                              )}
                            </div>
                            <h4 className="mt-1 text-base font-semibold leading-snug text-white">
                              {item.name}
                            </h4>
                          </div>

                          <span className="shrink-0 text-sm font-bold text-emerald-400 sm:text-base">
                            {formatPrice(item.price)}
                          </span>
                        </div>

                        {item.description && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
