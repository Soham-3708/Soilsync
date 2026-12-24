import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';
import Reveal from '../components/Reveal';
import { CATEGORIES, CATEGORY_MAP } from '../data/seed';
import { api } from '../lib/api';
import type { CategoryId, Property } from '../types';

type TypeFilter = 'all' | 'sale' | 'rent';
type FilterKey = 'type' | 'location' | 'category' | 'min' | 'max' | 'acreage';

interface FiltersState {
  type: TypeFilter;
  location: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  minAcreage: string;
}

interface FilterPanelProps {
  filters: FiltersState;
  counts: Record<string, number>;
  totalCount: number;
  hasActive: boolean;
  showHeader?: boolean;
  onChange: (key: FilterKey, value: string) => void;
  onReset: () => void;
}

const CATEGORY_IDS = new Set(CATEGORIES.map((category) => category.id));

function FilterPanel({
  filters,
  counts,
  totalCount,
  hasActive,
  showHeader = true,
  onChange,
  onReset,
}: FilterPanelProps) {
  return (
    <div className="p-5 sm:p-6">
      {showHeader && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink">
            Refine search
          </h2>
          {hasActive && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-gold-dark transition-colors hover:text-ink"
            >
              <RotateCcw size={12} aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      )}

      <div className={showHeader ? 'mt-5 border-t border-line pt-5' : ''}>
        <label htmlFor="filter-location" className="field-label">
          Location
        </label>
        <div className="relative">
          <MapPin
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gold-dark"
            aria-hidden="true"
          />
          <input
            id="filter-location"
            type="text"
            value={filters.location}
            onChange={(event) => onChange('location', event.target.value)}
            placeholder="City, state, or region"
            className="field h-11 pl-9 text-[13.5px]"
          />
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-5">
        <p className="field-label">Looking to</p>
        <div className="grid grid-cols-3 rounded-[10px] bg-sand p-1" role="group" aria-label="Listing type">
          {([
            { value: 'all', label: 'All' },
            { value: 'sale', label: 'Buy' },
            { value: 'rent', label: 'Rent' },
          ] as const).map((option) => {
            const active = filters.type === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange('type', option.value)}
                className={`h-8 rounded-[10px] text-[11px] font-bold uppercase tracking-[0.08em] transition-all duration-300 ${
                  active ? 'bg-ink text-cream shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-5">
        <p className="field-label">Property type</p>
        <div className="mt-1.5 space-y-0.5">
          {[
            { id: 'all', name: 'All property types', count: totalCount },
            ...CATEGORIES.map((category) => ({
              id: category.id,
              name: category.name,
              count: counts[category.id] ?? 0,
            })),
          ].map((item) => {
            const active = filters.category === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange('category', item.id)}
                aria-pressed={active}
                className={`flex w-full items-center justify-between gap-3 rounded-[10px] px-2.5 py-2 text-left text-[13px] transition-colors duration-200 ${
                  active
                    ? 'bg-sand font-semibold text-ink'
                    : 'text-muted hover:bg-sand/50 hover:text-ink'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                      active ? 'bg-gold-dark' : 'bg-line'
                    }`}
                    aria-hidden="true"
                  />
                  {item.name}
                </span>
                <span className="text-[11px] tabular-nums text-muted">{item.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-5">
        <p className="field-label">Price range</p>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted">
              $
            </span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              aria-label="Minimum price"
              placeholder="Min"
              value={filters.minPrice}
              onChange={(event) => onChange('min', event.target.value)}
              className="field h-10 pl-7 text-[13px]"
            />
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted">
              $
            </span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              aria-label="Maximum price"
              placeholder="Max"
              value={filters.maxPrice}
              onChange={(event) => onChange('max', event.target.value)}
              className="field h-10 pl-7 text-[13px]"
            />
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-5">
        <label htmlFor="filter-acreage" className="field-label">
          Acreage
        </label>
        <select
          id="filter-acreage"
          value={filters.minAcreage}
          onChange={(event) => onChange('acreage', event.target.value)}
          className="field h-10 text-[13.5px]"
        >
          <option value="">Any size</option>
          <option value="1">1+ acre</option>
          <option value="2">2+ acres</option>
          <option value="5">5+ acres</option>
          <option value="10">10+ acres</option>
          <option value="20">20+ acres</option>
        </select>
      </div>
    </div>
  );
}

export default function Properties() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [all, setAll] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    document.title = 'Land for Sale & Rent — SoilSync';
    let active = true;
    api.properties
      .list({ status: 'approved' })
      .then((items) => {
        if (active) setAll(items);
      })
      .catch(() => {
        if (active) setAll([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const typeParam = searchParams.get('type');
  const type: TypeFilter = typeParam === 'rent' ? 'rent' : typeParam === 'sale' ? 'sale' : 'all';
  const categoryParam = searchParams.get('category') ?? 'all';
  const category = CATEGORY_IDS.has(categoryParam as CategoryId) ? categoryParam : 'all';

  const filters: FiltersState = {
    type,
    location: searchParams.get('location') ?? '',
    category,
    minPrice: searchParams.get('min') ?? '',
    maxPrice: searchParams.get('max') ?? '',
    minAcreage: searchParams.get('acreage') ?? '',
  };
  const sort = searchParams.get('sort') ?? 'newest';

  const updateParam = (key: FilterKey | 'sort', value: string) => {
    const next = new URLSearchParams(searchParams);
    const isDefault =
      value === '' ||
      value === 'all' ||
      (key === 'sort' && value === 'newest');
    if (isDefault) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const baseProperties = useMemo(() => {
    let list = [...all];
    if (filters.type !== 'all') list = list.filter((item) => item.listing_type === filters.type);
    if (filters.category !== 'all') list = list.filter((item) => item.category === filters.category);
    const query = filters.location.trim().toLowerCase();
    if (query) {
      list = list.filter((item) =>
        `${item.title} ${item.location} ${item.city} ${item.state}`.toLowerCase().includes(query),
      );
    }
    const min = Number(filters.minPrice);
    if (filters.minPrice !== '' && Number.isFinite(min)) {
      list = list.filter((item) => item.price >= min);
    }
    const max = Number(filters.maxPrice);
    if (filters.maxPrice !== '' && Number.isFinite(max)) {
      list = list.filter((item) => item.price <= max);
    }
    const minAcreage = Number(filters.minAcreage);
    if (filters.minAcreage !== '' && Number.isFinite(minAcreage)) {
      list = list.filter((item) => item.acreage >= minAcreage);
    }
    return list;
  }, [all, filters.type, filters.category, filters.location, filters.minPrice, filters.maxPrice, filters.minAcreage]);

  const filtered = useMemo(() => {
    const list = [...baseProperties];
    switch (sort) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'acreage-desc':
        list.sort((a, b) => b.acreage - a.acreage);
        break;
      default:
        list.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
    }
    return list;
  }, [baseProperties, sort]);

  const countsByType = useMemo(() => {
    const relevant = type === 'all' ? all : all.filter((item) => item.listing_type === type);
    return relevant.reduce<Record<string, number>>((acc, property) => {
      acc[property.category] = (acc[property.category] ?? 0) + 1;
      return acc;
    }, {});
  }, [all, type]);

  const hasActive =
    filters.type !== 'all' ||
    filters.location.trim() !== '' ||
    filters.category !== 'all' ||
    filters.minPrice !== '' ||
    filters.maxPrice !== '' ||
    filters.minAcreage !== '';

  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (filters.type !== 'all') {
    chips.push({
      key: 'type',
      label: filters.type === 'sale' ? 'Buy' : 'Rent',
      onRemove: () => updateParam('type', 'all'),
    });
  }
  if (filters.location.trim()) {
    chips.push({
      key: 'location',
      label: filters.location.trim(),
      onRemove: () => updateParam('location', ''),
    });
  }
  if (filters.category !== 'all') {
    chips.push({
      key: 'category',
      label: CATEGORY_MAP[filters.category as CategoryId]?.name ?? 'Property type',
      onRemove: () => updateParam('category', 'all'),
    });
  }
  if (filters.minPrice !== '') {
    chips.push({
      key: 'min',
      label: `From $${Number(filters.minPrice).toLocaleString()}`,
      onRemove: () => updateParam('min', ''),
    });
  }
  if (filters.maxPrice !== '') {
    chips.push({
      key: 'max',
      label: `Up to $${Number(filters.maxPrice).toLocaleString()}`,
      onRemove: () => updateParam('max', ''),
    });
  }
  if (filters.minAcreage !== '') {
    chips.push({
      key: 'acreage',
      label: `${filters.minAcreage}+ acres`,
      onRemove: () => updateParam('acreage', ''),
    });
  }

  const typeCount = type === 'all' ? all.length : all.filter((item) => item.listing_type === type).length;

  const filterPanelProps: FilterPanelProps = {
    filters,
    counts: countsByType,
    totalCount: typeCount,
    hasActive,
    onChange: updateParam,
    onReset: resetFilters,
  };

  const heading =
    filters.type === 'rent' ? 'Land for rent' : filters.type === 'sale' ? 'Land for sale' : 'All land';

  return (
    <>
      {/* Page header */}
      <section className="border-b border-line bg-sand/70">
        <div className="container-x py-9 lg:py-12">
          <nav className="flex items-center gap-2 text-xs text-muted" aria-label="Breadcrumb">
            <Link to="/" className="transition-colors hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink-soft">{heading}</span>
          </nav>
          <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
            <div>
              <span className="eyebrow">The collection</span>
              <h1 className="mt-3 font-display text-[38px] leading-[1.03] tracking-[-0.005em] sm:text-[46px] lg:text-[50px]">
                Find your place in the country.
              </h1>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-muted md:text-right">
              Thoughtfully selected land for sale and lease — reviewed by our team before it goes
              live.
            </p>
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-cream py-8 lg:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/images/golden-highlands.webp"
            alt=""
            className="absolute inset-0 h-full w-full scale-105 object-cover opacity-[0.16]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-cream/80 via-cream/45 to-cream/80" />
          <div className="absolute -left-28 top-24 h-[440px] w-[440px] rounded-full bg-gold-light/50 blur-3xl" />
          <div className="absolute -right-24 top-1/3 h-[520px] w-[520px] rounded-full bg-[#c9d2b8]/50 blur-3xl" />
          <div className="absolute bottom-0 left-1/4 h-[440px] w-[440px] rounded-full bg-sand/75 blur-3xl" />
        </div>

        <div className="container-x relative">
          <div className="grid gap-9 lg:grid-cols-[268px_minmax(0,1fr)] xl:gap-11">
            <aside className="hidden lg:block" aria-label="Listing filters">
              <div className="glass-panel sticky top-[92px] overflow-hidden rounded-[24px]">
                <FilterPanel {...filterPanelProps} />
              </div>
            </aside>

            <div className="min-w-0">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-[30px] leading-none text-ink">{heading}</h2>
                  <p className="mt-2.5 text-[13px] text-muted">
                    {loading
                      ? 'Loading available land…'
                      : `${filtered.length} ${filtered.length === 1 ? 'property' : 'properties'} found${
                          hasActive && all.length > 0 ? ` · ${all.length} total` : ''
                        }`}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="btn btn-outline btn-sm h-10 lg:hidden"
                  >
                    <SlidersHorizontal size={14} aria-hidden="true" />
                    Filters
                    {chips.length > 0 && (
                      <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">
                        {chips.length}
                      </span>
                    )}
                  </button>

                  <div className="relative">
                    <ArrowUpDown
                      size={13}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <select
                      aria-label="Sort listings"
                      value={sort}
                      onChange={(event) => updateParam('sort', event.target.value)}
                      className="field h-10 w-auto cursor-pointer border-white/70 bg-white/60 pl-8 pr-8 text-[12.5px] shadow-[0_14px_30px_-24px_rgba(35,35,33,0.4)] backdrop-blur-md"
                    >
                      <option value="newest">Newest first</option>
                      <option value="price-asc">Price: low to high</option>
                      <option value="price-desc">Price: high to low</option>
                      <option value="acreage-desc">Largest acreage</option>
                    </select>
                  </div>
                </div>
              </div>

              <div
                className="mt-5 flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filter by property type"
              >
                <button
                  type="button"
                  onClick={() => updateParam('category', 'all')}
                  aria-pressed={filters.category === 'all'}
                  className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-all duration-200 ${
                    filters.category === 'all'
                      ? 'border-ink bg-ink text-cream shadow-[0_14px_28px_-20px_rgba(35,35,33,0.7)]'
                      : 'border-white/75 bg-white/55 text-ink-soft shadow-[0_12px_26px_-22px_rgba(35,35,33,0.4)] backdrop-blur-md hover:border-gold hover:bg-white/80 hover:text-ink'
                  }`}
                >
                  All property types
                </button>
                {CATEGORIES.map((item) => {
                  const active = filters.category === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateParam('category', item.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-all duration-200 ${
                        active
                          ? 'border-ink bg-ink text-cream shadow-[0_14px_28px_-20px_rgba(35,35,33,0.7)]'
                          : 'border-white/75 bg-white/55 text-ink-soft shadow-[0_12px_26px_-22px_rgba(35,35,33,0.4)] backdrop-blur-md hover:border-gold hover:bg-white/80 hover:text-ink'
                      }`}
                    >
                      {item.shortName}
                      <span
                        className={`text-[10px] font-bold tabular-nums ${
                          active ? 'text-gold-light' : 'text-muted'
                        }`}
                      >
                        {countsByType[item.id] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>

              {chips.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {chips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.onRemove}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/75 bg-white/55 px-3 py-1.5 text-xs text-ink-soft backdrop-blur-md transition-colors duration-200 hover:border-gold hover:bg-white/80 hover:text-ink"
                    >
                      {chip.label}
                      <X size={12} aria-hidden="true" />
                      <span className="sr-only">Remove filter</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="ml-1 text-xs font-semibold text-gold-dark underline decoration-gold/50 underline-offset-4 transition-colors hover:text-ink"
                  >
                    Clear all
                  </button>
                </div>
              )}

              {loading ? (
                <div className="mt-7 grid gap-6 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5].map((item) => (
                    <div key={item} className="glass-card overflow-hidden rounded-[26px] p-2.5">
                      <div className="aspect-[4/3] animate-pulse rounded-[19px] bg-sand" />
                      <div className="mx-1.5 -mt-7 space-y-3 rounded-[19px] border border-white/75 bg-cream/80 p-6 backdrop-blur-xl">
                        <div className="h-2.5 w-1/3 animate-pulse rounded-md bg-sand" />
                        <div className="h-6 w-3/4 animate-pulse rounded-md bg-sand" />
                        <div className="h-3 w-1/2 animate-pulse rounded-md bg-sand" />
                        <div className="h-9 w-full animate-pulse rounded-md bg-sand/70" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filtered.length > 0 ? (
                <div className="mt-7 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {filtered.map((property, index) => (
                    <Reveal key={property.id} delay={(index % 3) * 60} className="h-full">
                      <PropertyCard property={property} priority={index < 3} />
                    </Reveal>
                  ))}
                </div>
              ) : (
                <div className="glass-panel mt-7 flex flex-col items-center rounded-[26px] border-dashed px-6 py-16 text-center sm:py-20">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-gold-dark">
                    <Search size={20} aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-[28px] leading-tight text-ink">
                    No parcels match those filters.
                  </h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                    Try widening your search area or adjusting the price and acreage ranges.
                  </p>
                  <button type="button" onClick={resetFilters} className="btn btn-primary mt-6">
                    Clear all filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile filter drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Filter listings">
          <div
            className="soft-fade absolute inset-0 bg-ink/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="drawer-in absolute right-0 top-0 flex h-full w-[min(370px,92vw)] flex-col bg-cream/95 shadow-2xl backdrop-blur-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-display text-[26px] leading-none text-ink">Filters</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-gold"
                aria-label="Close filters"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <FilterPanel {...filterPanelProps} showHeader={hasActive} />
            </div>
            <div className="border-t border-line bg-paper p-4">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="btn btn-primary w-full"
              >
                Show {filtered.length} {filtered.length === 1 ? 'property' : 'properties'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
