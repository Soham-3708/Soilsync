import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  MapPin,
  Maximize2,
  Phone,
  Send,
  X,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';
import Reveal from '../components/Reveal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useToast } from '../context/ToastContext';
import { getCategoryName } from '../data/seed';
import { api } from '../lib/api';
import {
  formatAcreage,
  formatDate,
  formatPrice,
  initials,
  isEmailValid,
} from '../lib/format';
import type { Property } from '../types';

const FALLBACK_IMAGE = '/images/rolling-hills.webp';

export default function PropertyDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, initializing } = useAuth();
  const { showToast } = useToast();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [property, setProperty] = useState<Property | null | undefined>(undefined);
  const [similar, setSimilar] = useState<Property[]>([]);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (initializing) return;
    let active = true;
    setProperty(undefined);
    setSimilar([]);
    setLightbox(null);
    setSent(false);
    setInquiryError(null);

    if (!id) {
      setProperty(null);
      return;
    }

    Promise.all([api.properties.get(id, user), api.properties.list({ status: 'approved' })])
      .then(([found, approved]) => {
        if (!active) return;
        setProperty(found);
        if (found) {
          const others = approved.filter((item) => item.id !== found.id);
          const sameCategory = others.filter((item) => item.category === found.category);
          const rest = others.filter((item) => item.category !== found.category);
          setSimilar([...sameCategory, ...rest].slice(0, 3));
        }
      })
      .catch(() => {
        if (active) setProperty(null);
      });

    return () => {
      active = false;
    };
  }, [id, user, initializing]);

  useEffect(() => {
    if (user) {
      setInquiryName((current) => current || user.full_name);
      setInquiryEmail((current) => current || user.email);
      setInquiryPhone((current) => current || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    document.title = property
      ? `${property.title} — ${property.location} | SoilSync`
      : 'Property — SoilSync';
  }, [property]);

  const images = useMemo(() => {
    if (property && property.images.length > 0) return property.images;
    return [FALLBACK_IMAGE];
  }, [property]);

  useEffect(() => {
    if (lightbox === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(null);
      if (event.key === 'ArrowRight') {
        setLightbox((current) => (current === null ? null : (current + 1) % images.length));
      }
      if (event.key === 'ArrowLeft') {
        setLightbox((current) =>
          current === null ? null : (current - 1 + images.length) % images.length,
        );
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [lightbox, images.length]);

  if (property === undefined) {
    return (
      <div className="container-x py-9 lg:py-12" aria-busy="true" aria-label="Loading listing">
        <div className="h-3 w-52 animate-pulse rounded-md bg-sand" />
        <div className="mt-7 h-12 w-2/3 animate-pulse rounded-md bg-sand lg:h-14" />
        <div className="mt-4 h-4 w-48 animate-pulse rounded-md bg-sand" />
        <div className="mt-8 grid gap-3 lg:h-[500px] lg:grid-cols-[1.9fr_1fr]">
          <div className="aspect-[16/10] animate-pulse rounded-[18px] bg-sand lg:aspect-auto lg:h-full" />
          <div className="hidden animate-pulse rounded-[18px] bg-sand lg:block" />
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <div className="h-px w-full bg-line" />
            <div className="h-4 w-full animate-pulse rounded-md bg-sand" />
            <div className="h-4 w-11/12 animate-pulse rounded-md bg-sand" />
            <div className="h-4 w-4/5 animate-pulse rounded-md bg-sand" />
          </div>
          <div className="h-72 animate-pulse rounded-[18px] bg-sand" />
        </div>
      </div>
    );
  }

  if (property === null) {
    return (
      <section className="bg-cream">
        <div className="container-x flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
          <span className="eyebrow">Listing unavailable</span>
          <h1 className="mt-4 max-w-xl text-balance font-display text-[40px] leading-[1.05] sm:text-[48px]">
            This listing isn’t available right now.
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
            It may have been removed or is no longer public. Explore the rest of the collection to
            find your next parcel.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/properties" className="btn btn-primary">
              Browse all land
            </Link>
            <Link to="/" className="btn btn-outline">
              Back home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const favorite = isFavorite(property.id);
  const sideImages = images.slice(1, 3);
  const hasTwoSides = sideImages.length === 2;
  const ownerFirstName = property.owner_name.split(' ')[0] || 'there';
  const isOwnListing = Boolean(user && property.owner_id === user.id);

  const handleFavorite = () => {
    const added = toggleFavorite(property.id);
    showToast(added ? 'Saved to your shortlist.' : 'Removed from your shortlist.');
  };

  const openLightbox = (index: number) => setLightbox(index);

  const handleInquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!inquiryName.trim()) {
      setInquiryError('Please add your full name.');
      return;
    }
    if (!isEmailValid(inquiryEmail)) {
      setInquiryError('Please enter a valid email address so the owner can reply.');
      return;
    }
    if (inquiryMessage.trim().length < 10) {
      setInquiryError('Please include a short message (at least 10 characters).');
      return;
    }

    setSending(true);
    setInquiryError(null);
    try {
      await api.properties.createInquiry({
        property_id: property.id,
        property_title: property.title,
        owner_id: property.owner_id,
        name: inquiryName.trim(),
        email: inquiryEmail.trim(),
        phone: inquiryPhone.trim() || undefined,
        message: inquiryMessage.trim(),
      });
      setSent(true);
      showToast('Your inquiry has been sent to the owner.');
    } catch (error) {
      setInquiryError(
        error instanceof Error
          ? error.message
          : 'We couldn’t send your message right now. Please try again.',
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <section className="bg-cream pt-7 lg:pt-9">
        <div className="container-x">
          <nav className="flex items-center gap-2 text-xs text-muted" aria-label="Breadcrumb">
            <Link to="/" className="transition-colors hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/properties" className="transition-colors hover:text-ink">
              Land for {property.listing_type === 'rent' ? 'rent' : 'sale'}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-ink-soft">{property.title}</span>
          </nav>

          <div className="mt-5 flex flex-col gap-6 lg:mt-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-[10px] bg-ink px-2.5 py-1.5 text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-cream">
                  {property.listing_type === 'rent' ? 'For Rent' : 'For Sale'}
                </span>
                <span className="rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-ink-soft">
                  {getCategoryName(property.category)}
                </span>
                {property.status !== 'approved' && (
                  <StatusBadge status={property.status} context="admin" />
                )}
              </div>
              <h1 className="mt-3.5 text-balance font-display text-[40px] leading-[1.02] tracking-[-0.008em] sm:text-[50px] lg:text-[56px]">
                {property.title}
              </h1>
              <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                <MapPin size={16} className="shrink-0 text-gold-dark" aria-hidden="true" />
                {property.location}
              </p>
            </div>

            <div className="flex items-end justify-between gap-5 sm:items-center lg:flex-col lg:items-end lg:gap-3">
              <div className="lg:text-right">
                <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-muted">
                  {property.listing_type === 'rent' ? 'Monthly lease' : 'Asking price'}
                </p>
                <p className="mt-1.5 font-display text-[38px] leading-none text-ink sm:text-[42px]">
                  {formatPrice(property.price, property.listing_type)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleFavorite}
                aria-pressed={favorite}
                className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[12.5px] font-semibold transition-all duration-300 ${
                  favorite
                    ? 'border-gold bg-gold/15 text-ink'
                    : 'border-line bg-paper text-ink-soft hover:border-gold'
                }`}
              >
                <Heart
                  size={15}
                  className={favorite ? 'fill-gold-dark text-gold-dark' : ''}
                  aria-hidden="true"
                />
                {favorite ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>

          {/* Gallery */}
          <div className="mt-7 lg:mt-9">
            <div
              className={`grid gap-3 ${
                sideImages.length > 0 ? 'lg:grid-cols-[1.9fr_1fr]' : 'grid-cols-1'
              } ${hasTwoSides ? 'lg:h-[520px] lg:grid-rows-2' : 'lg:h-[500px]'}`}
            >
              <button
                type="button"
                onClick={() => openLightbox(0)}
                className={`group relative block h-full w-full overflow-hidden rounded-[18px] bg-sand ${
                  hasTwoSides ? 'lg:row-span-2' : ''
                } ${sideImages.length > 0 ? 'aspect-[16/10] lg:aspect-auto' : 'aspect-[16/9] lg:aspect-auto'}`}
                aria-label={`Open photo gallery for ${property.title}`}
              >
                <img
                  src={images[0]}
                  alt={`${property.title} — ${property.location}`}
                  className="img-zoom h-full w-full object-cover"
                />
                <span className="absolute bottom-4 left-4 rounded-[10px] bg-ink/70 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-cream backdrop-blur-[2px]">
                  {images.length} {images.length === 1 ? 'photo' : 'photos'}
                </span>
                <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-cream/95 text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <Maximize2 size={15} aria-hidden="true" />
                </span>
              </button>

              {sideImages.map((image, index) => (
                <button
                  key={`${image.slice(0, 40)}-${index}`}
                  type="button"
                  onClick={() => openLightbox(index + 1)}
                  className="group relative hidden h-full w-full overflow-hidden rounded-[18px] bg-sand lg:block"
                  aria-label={`Open photo ${index + 2} of ${images.length}`}
                >
                  <img
                    src={image}
                    alt={`${property.title} view ${index + 2}`}
                    className="img-zoom h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>

            {sideImages.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 lg:hidden">
                {sideImages.map((image, index) => (
                  <button
                    key={`mobile-${image.slice(0, 40)}-${index}`}
                    type="button"
                    onClick={() => openLightbox(index + 1)}
                    className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-sand"
                    aria-label={`Open photo ${index + 2} of ${images.length}`}
                  >
                    <img src={image} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="bg-cream pb-20 pt-10 lg:pb-28 lg:pt-14">
        <div className="container-x">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-16">
            <div className="min-w-0">
              <Reveal>
                <div className="grid grid-cols-2 gap-6 border-y border-line py-6 sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                      Acreage
                    </p>
                    <p className="mt-2 font-display text-[25px] leading-none text-ink">
                      {formatAcreage(property.acreage)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                      Property type
                    </p>
                    <p className="mt-2 font-display text-[22px] leading-[1.1] text-ink sm:text-[24px]">
                      {getCategoryName(property.category)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                      Offered
                    </p>
                    <p className="mt-2 font-display text-[25px] leading-none text-ink">
                      {property.listing_type === 'rent' ? 'For Rent' : 'For Sale'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                      Listed
                    </p>
                    <p className="mt-2 font-display text-[25px] leading-none text-ink">
                      {formatDate(property.created_at)}
                    </p>
                  </div>
                </div>

                <div className="mt-10">
                  <span className="eyebrow">The property</span>
                  <h2 className="mt-3 font-display text-[32px] leading-[1.1] sm:text-[36px]">
                    Space to make your own.
                  </h2>
                  <p className="mt-4 max-w-2xl text-[15px] leading-[1.8] text-ink-soft">
                    {property.description}
                  </p>
                </div>

                {property.highlights.length > 0 && (
                  <div className="mt-10">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink">
                      Highlights
                    </h3>
                    <ul className="mt-5 grid gap-3.5 sm:grid-cols-2 sm:gap-x-8">
                      {property.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sand text-gold-dark">
                            <Check size={12} aria-hidden="true" />
                          </span>
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-10 border-t border-line pt-9">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink">
                    Location
                  </h3>
                  <div className="mt-4 flex flex-col justify-between gap-5 rounded-[18px] border border-line bg-paper p-5 sm:flex-row sm:items-center sm:p-6">
                    <div className="flex items-start gap-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand text-gold-dark">
                        <MapPin size={18} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-semibold text-ink">{property.location}</p>
                        <p className="mt-0.5 text-sm text-muted">
                          {property.latitude != null && property.longitude != null
                            ? `Approx. ${property.latitude.toFixed(3)}° N, ${Math.abs(property.longitude).toFixed(3)}° W`
                            : 'Exact address is shared by the owner after your inquiry.'}
                        </p>
                      </div>
                    </div>
                    {property.latitude != null && property.longitude != null && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline btn-sm h-10 shrink-0"
                      >
                        Open in Maps
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Contact card */}
            <aside className="lg:sticky lg:top-[92px] lg:self-start">
              <Reveal delay={100}>
                <div className="rounded-[18px] border border-line bg-paper p-6 shadow-[0_24px_50px_-38px_rgba(35,35,33,0.4)] sm:p-7">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-sand font-display text-[20px] text-ink">
                      {initials(property.owner_name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                        Listed by
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-ink">{property.owner_name}</p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                        <BadgeCheck size={13} className="text-gold-dark" aria-hidden="true" />
                        Verified owner
                      </p>
                    </div>
                  </div>

                  {property.owner_phone && (
                    <a
                      href={`tel:${property.owner_phone.replace(/[^\d+]/g, '')}`}
                      className="mt-4 inline-flex items-center gap-2 text-sm text-ink-soft transition-colors hover:text-gold-dark"
                    >
                      <Phone size={14} className="text-gold-dark" aria-hidden="true" />
                      {property.owner_phone}
                    </a>
                  )}

                  {isOwnListing && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-line bg-sand/60 px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
                      <BadgeCheck size={15} className="mt-0.5 shrink-0 text-gold-dark" aria-hidden="true" />
                      <span>
                        This is your listing.{' '}
                        <Link to="/dashboard" className="font-semibold underline underline-offset-2 hover:text-gold-dark">
                          Manage it in your dashboard
                        </Link>
                        .
                      </span>
                    </div>
                  )}

                  <div className="my-5 border-t border-line" />

                  {sent ? (
                    <div className="py-4 text-center">
                      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#eaf1eb] text-success">
                        <CheckCircle2 size={22} aria-hidden="true" />
                      </span>
                      <h2 className="mt-4 font-display text-[27px] leading-tight text-ink">
                        Message sent.
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        Thanks, {inquiryName.split(' ')[0] || 'there'}. {ownerFirstName} will be in
                        touch at {inquiryEmail}.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSent(false);
                          setInquiryMessage('');
                        }}
                        className="btn btn-outline btn-sm mt-5"
                      >
                        Send another inquiry
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleInquiry} noValidate>
                      <h2 className="font-display text-[27px] leading-tight text-ink">
                        Arrange a viewing
                      </h2>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                        Send {ownerFirstName} a message about this land. Owners typically reply
                        within one business day.
                      </p>

                      {inquiryError && (
                        <div
                          role="alert"
                          className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-[#e9cbc3] bg-[#f8eae6] px-3.5 py-3 text-xs leading-relaxed text-danger"
                        >
                          <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                          <p>{inquiryError}</p>
                        </div>
                      )}

                      <div className="mt-5 space-y-3.5">
                        <div>
                          <label htmlFor="inquiry-name" className="field-label">
                            Full name
                          </label>
                          <input
                            id="inquiry-name"
                            type="text"
                            autoComplete="name"
                            value={inquiryName}
                            onChange={(event) => setInquiryName(event.target.value)}
                            placeholder="Your name"
                            className="field h-11 text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="inquiry-email" className="field-label">
                            Email
                          </label>
                          <input
                            id="inquiry-email"
                            type="email"
                            autoComplete="email"
                            value={inquiryEmail}
                            onChange={(event) => setInquiryEmail(event.target.value)}
                            placeholder="you@example.com"
                            className="field h-11 text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="inquiry-phone" className="field-label">
                            Phone <span className="font-normal text-muted">(optional)</span>
                          </label>
                          <input
                            id="inquiry-phone"
                            type="tel"
                            autoComplete="tel"
                            value={inquiryPhone}
                            onChange={(event) => setInquiryPhone(event.target.value)}
                            placeholder="(555) 000-0000"
                            className="field h-11 text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="inquiry-message" className="field-label">
                            Message
                          </label>
                          <textarea
                            id="inquiry-message"
                            rows={4}
                            value={inquiryMessage}
                            onChange={(event) => setInquiryMessage(event.target.value)}
                            placeholder={`Hello ${ownerFirstName}, I’m interested in ${property.title}. Could you tell me more about the property?`}
                            className="field min-h-[112px] text-sm"
                          />
                        </div>
                      </div>

                      <button type="submit" disabled={sending} className="btn btn-primary mt-5 w-full">
                        {sending ? (
                          <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Send size={14} aria-hidden="true" />
                        )}
                        {sending ? 'Sending…' : 'Send inquiry'}
                      </button>
                      <p className="mt-3 text-center text-[11.5px] leading-relaxed text-muted">
                        No commitment. Your details are only shared with the owner.
                      </p>
                    </form>
                  )}
                </div>

                <Link
                  to="/properties"
                  className="mt-5 inline-flex items-center gap-2 text-[13px] font-semibold text-muted transition-colors hover:text-ink"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  Back to all listings
                </Link>
              </Reveal>
            </aside>
          </div>
        </div>
      </section>

      {similar.length > 0 && (
        <section className="border-t border-line bg-paper py-16 lg:py-24">
          <div className="container-x">
            <Reveal>
              <div className="flex items-end justify-between gap-6">
                <div>
                  <span className="eyebrow">You may also like</span>
                  <h2 className="mt-4 font-display text-[34px] leading-[1.05] sm:text-[40px]">
                    More land to <em className="italic text-gold-dark">consider.</em>
                  </h2>
                </div>
                <Link to="/properties" className="arrow-link hidden pb-1.5 sm:inline-flex">
                  View all
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3">
              {similar.map((item, index) => (
                <Reveal key={item.id} delay={index * 70} className="h-full">
                  <PropertyCard property={item} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="soft-fade fixed inset-0 z-[100] flex flex-col bg-ink/95"
          role="dialog"
          aria-modal="true"
          aria-label="Property photo gallery"
        >
          <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <p className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-cream/75">
              {lightbox + 1} / {images.length} · {property.title}
            </p>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close gallery"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 text-cream transition-colors hover:bg-white/10"
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4 pb-4 sm:px-20">
            {images.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightbox((current) =>
                    current === null ? null : (current - 1 + images.length) % images.length,
                  )
                }
                aria-label="Previous photo"
                className="absolute left-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-ink/40 text-cream transition-colors hover:bg-white/15 sm:left-6"
              >
                <ChevronLeft size={21} aria-hidden="true" />
              </button>
            )}
            <img
              src={images[lightbox]}
              alt={`${property.title} — photo ${lightbox + 1}`}
              className="max-h-[76vh] max-w-full rounded-[10px] object-contain shadow-2xl"
            />
            {images.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightbox((current) => (current === null ? null : (current + 1) % images.length))
                }
                aria-label="Next photo"
                className="absolute right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-ink/40 text-cream transition-colors hover:bg-white/15 sm:right-6"
              >
                <ChevronRight size={21} aria-hidden="true" />
              </button>
            )}
          </div>
          {images.length > 1 && (
            <div className="no-scrollbar flex justify-center gap-2 overflow-x-auto px-4 pb-5">
              {images.map((image, index) => (
                <button
                  key={`thumb-${index}`}
                  type="button"
                  onClick={() => setLightbox(index)}
                  aria-label={`View photo ${index + 1}`}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-[10px] border-2 transition-all duration-200 ${
                    index === lightbox
                      ? 'border-gold opacity-100'
                      : 'border-transparent opacity-55 hover:opacity-90'
                  }`}
                >
                  <img src={image} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
