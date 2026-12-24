import { ArrowUpRight, Heart, MapPin, Maximize2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFavorites } from '../context/FavoritesContext';
import { useToast } from '../context/ToastContext';
import { getCategoryName } from '../data/seed';
import { formatAcreage, formatPrice } from '../lib/format';
import type { Property } from '../types';

interface PropertyCardProps {
  property: Property;
  priority?: boolean;
}

export default function PropertyCard({ property, priority = false }: PropertyCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { showToast } = useToast();
  const favorite = isFavorite(property.id);
  const cover = property.images[0] ?? '/images/rolling-hills.webp';

  const handleFavorite = () => {
    const added = toggleFavorite(property.id);
    showToast(added ? 'Saved to your shortlist.' : 'Removed from your shortlist.');
  };

  return (
    <article className="group card-lift glass-card relative flex h-full flex-col rounded-[26px] p-2.5">
      <Link
        to={`/properties/${property.id}`}
        className="absolute inset-0 z-10 rounded-[26px]"
        aria-label={`View ${property.title} in ${property.location}`}
      />

      <div className="relative aspect-[4/3] overflow-hidden rounded-[19px] bg-sand">
        <img
          src={cover}
          alt={`${property.title} — ${property.location}`}
          loading="eager"
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className="img-zoom h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent opacity-70" />
        <span className="absolute left-4 top-4 rounded-[10px] border border-white/70 bg-cream/70 px-2.5 py-1.5 text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-ink shadow-[0_10px_22px_-14px_rgba(0,0,0,0.55)] backdrop-blur-md">
          {property.listing_type === 'rent' ? 'For Rent' : 'For Sale'}
        </span>
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={favorite ? `Remove ${property.title} from shortlist` : `Save ${property.title} to shortlist`}
          aria-pressed={favorite}
          className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-cream/65 text-ink shadow-[0_10px_22px_-14px_rgba(0,0,0,0.55)] backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-cream active:scale-95"
        >
          <Heart
            size={16}
            strokeWidth={1.8}
            className={favorite ? 'fill-gold-dark text-gold-dark' : 'text-ink'}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="relative z-[1] -mt-7 mx-1.5 flex flex-1 flex-col rounded-[19px] border border-white/75 bg-cream/80 p-5 shadow-[0_22px_44px_-30px_rgba(35,35,33,0.5)] backdrop-blur-xl sm:p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] font-bold uppercase tracking-[0.13em] text-muted">
          <span>{getCategoryName(property.category)}</span>
          <span className="h-1 w-1 rounded-full bg-gold" aria-hidden="true" />
          <span className="inline-flex items-center gap-1">
            <Maximize2 size={11} aria-hidden="true" />
            {formatAcreage(property.acreage)}
          </span>
        </div>

        <h3 className="mt-2.5 font-display text-[25px] leading-[1.12] text-ink sm:text-[26px]">
          {property.title}
        </h3>

        <p className="mt-2 flex items-center gap-1.5 text-[13px] text-muted">
          <MapPin size={13.5} className="shrink-0 text-gold-dark" aria-hidden="true" />
          <span className="truncate">{property.location}</span>
        </p>

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-3 border-t border-ink/10 pt-4">
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.15em] text-muted">
                {property.listing_type === 'rent' ? 'Monthly lease' : 'Asking price'}
              </p>
              <p className="mt-1 text-[19px] font-bold leading-none tracking-[-0.01em] text-ink">
                {formatPrice(property.price, property.listing_type)}
              </p>
            </div>
            <span className="arrow-link mb-0.5 shrink-0">
              View land
              <ArrowUpRight size={14} aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
