import { useState, type FormEvent } from 'react';
import { ChevronDown, MapPin, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CATEGORIES } from '../data/seed';
import type { CategoryId, ListingType } from '../types';

interface SearchBarProps {
  initialType?: ListingType;
  initialLocation?: string;
  initialCategory?: string;
  className?: string;
}

const microLabel =
  'block text-[9.5px] font-bold uppercase leading-none tracking-[0.16em] text-muted';

export default function SearchBar({
  initialType = 'sale',
  initialLocation = '',
  initialCategory = '',
  className = '',
}: SearchBarProps) {
  const navigate = useNavigate();
  const [type, setType] = useState<ListingType>(initialType);
  const [location, setLocation] = useState(initialLocation);
  const [category, setCategory] = useState(initialCategory);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    params.set('type', type);
    if (location.trim()) params.set('location', location.trim());
    if (category) params.set('category', category as CategoryId);
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label="Search land for sale or rent"
      className={`rounded-[22px] border border-white/50 bg-paper p-2.5 hero-search-shadow ${className}`}
    >
      <div className="flex flex-col lg:flex-row lg:items-stretch">
        <div className="flex flex-col justify-center px-1.5 py-1.5 lg:pr-2">
          <span className={microLabel} id="search-looking-label">
            Looking to
          </span>
          <div
            className="mt-2 grid grid-cols-2 rounded-[12px] bg-sand p-1"
            role="group"
            aria-labelledby="search-looking-label"
          >
            {(['sale', 'rent'] as const).map((option) => {
              const active = type === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setType(option)}
                  className={`h-9 min-w-[88px] rounded-[9px] px-5 text-[11px] font-bold uppercase tracking-[0.1em] transition-all duration-300 ${
                    active
                      ? 'bg-ink text-cream shadow-[0_2px_8px_-2px_rgba(35,35,33,0.45)]'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {option === 'sale' ? 'Buy' : 'Rent'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mx-1 hidden w-px self-stretch bg-line lg:block" aria-hidden="true" />

        <label className="flex min-w-0 flex-1 flex-col justify-center border-t border-line px-4 py-3 lg:border-t-0 lg:py-0">
          <span className={microLabel}>Location</span>
          <span className="mt-2 flex min-w-0 items-center gap-2.5">
            <MapPin size={17} className="shrink-0 text-gold-dark" aria-hidden="true" />
            <input
              type="text"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="City, state, or region"
              className="h-8 w-full min-w-0 border-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-[#9c978e]"
            />
          </span>
        </label>

        <div className="mx-1 hidden w-px self-stretch bg-line lg:block" aria-hidden="true" />

        <label className="relative flex flex-col justify-center border-t border-line px-4 py-3 lg:w-[230px] lg:border-t-0 lg:py-0">
          <span className={microLabel}>Property type</span>
          <span className="relative mt-2 flex items-center">
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="h-8 w-full cursor-pointer appearance-none border-0 bg-transparent pr-6 text-[15px] text-ink outline-none"
            >
              <option value="">All property types</option>
              {CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-0 text-muted"
              aria-hidden="true"
            />
          </span>
        </label>

        <button
          type="submit"
          className="btn btn-gold mt-2 h-[54px] shrink-0 self-stretch px-6 lg:ml-2 lg:mt-0 lg:self-center"
        >
          <Search size={15} aria-hidden="true" />
          Search
        </button>
      </div>
    </form>
  );
}
