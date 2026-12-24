import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Home,
  Inbox,
  Layers,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getCategoryName } from '../data/seed';
import { api } from '../lib/api';
import {
  formatAcreage,
  formatDate,
  formatPrice,
  initials,
  timeAgo,
} from '../lib/format';
import type { Inquiry, Property } from '../types';

type DashboardTab = 'listings' | 'inquiries';

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [listings, setListings] = useState<Property[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<DashboardTab>('listings');
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.title = 'Owner Dashboard — SoilSync';
  }, []);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [mine, messages] = await Promise.all([
        api.properties.list({ status: 'all', ownerId: user.id }),
        api.properties.listInquiries(user),
      ]);
      setListings(mine);
      setInquiries(messages);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'We couldn’t load your dashboard right now.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const live = listings.filter((item) => item.status === 'approved').length;
    const pending = listings.filter((item) => item.status === 'pending').length;
    const rejected = listings.filter((item) => item.status === 'rejected').length;
    return { total: listings.length, live, pending, rejected };
  }, [listings]);

  const handleDelete = async () => {
    if (!deleteTarget || !user) return;
    setDeleting(true);
    try {
      await api.properties.remove(deleteTarget.id, user);
      showToast(`“${deleteTarget.title}” was removed.`);
      setDeleteTarget(null);
      await load();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'We couldn’t remove this listing. Please try again.',
        'error',
      );
    } finally {
      setDeleting(false);
    }
  };

  const firstName = user?.full_name.split(' ')[0] || 'there';
  const isAdmin = user?.role === 'admin';

  const statCards = [
    {
      label: 'Total listings',
      value: stats.total,
      note: 'Across all statuses',
      icon: Layers,
    },
    {
      label: 'Live listings',
      value: stats.live,
      note: 'Visible to buyers',
      icon: Sparkles,
    },
    {
      label: 'In review',
      value: stats.pending,
      note:
        stats.rejected > 0
          ? `${stats.rejected} ${stats.rejected === 1 ? 'needs' : 'need'} changes`
          : 'Usually reviewed within 1 day',
      icon: Clock,
    },
    {
      label: 'Inquiries',
      value: inquiries.length,
      note: 'Messages from buyers',
      icon: MessageSquare,
    },
  ];

  const glassBtn =
    'inline-flex h-9 items-center justify-center gap-1.5 rounded-[12px] border border-white/85 bg-white/55 px-3.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink shadow-[0_10px_22px_-18px_rgba(35,35,33,0.45)] backdrop-blur-md transition-all duration-200 hover:border-gold hover:bg-white/85';
  const glassIconBtn =
    'flex h-9 w-9 items-center justify-center rounded-[12px] border border-white/85 bg-white/55 text-muted shadow-[0_10px_22px_-18px_rgba(35,35,33,0.45)] backdrop-blur-md transition-all duration-200 hover:border-danger hover:bg-white/85 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40';

  return (
    <div className="relative isolate overflow-hidden">
      {/* Ambient backdrop spanning hero + workspace */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-cream">
        <img
          src="/images/golden-highlands.webp"
          alt=""
          className="absolute inset-0 h-full w-full scale-105 object-cover opacity-[0.16]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-cream/70 via-cream/50 to-cream/90" />
        <div className="absolute -left-28 top-[420px] h-[480px] w-[480px] rounded-full bg-gold-light/55 blur-3xl" />
        <div className="absolute -right-24 top-[56%] h-[560px] w-[560px] rounded-full bg-[#c9d2b8]/55 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 h-[460px] w-[460px] rounded-full bg-sand/80 blur-3xl" />
      </div>

      {/* Immersive hero band */}
      <section className="relative isolate overflow-hidden bg-ink">
        <img
          src="/images/golden-highlands.webp"
          alt=""
          className="absolute inset-0 -z-20 h-full w-full scale-[1.01] object-cover object-[50%_58%]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/92 via-ink/68 to-ink/25" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/95 via-ink/20 to-ink/45" />
        <div className="pointer-events-none absolute -right-24 top-1/4 -z-10 h-[420px] w-[420px] rounded-full bg-gold-light/25 blur-3xl" />

        <div className="container-x relative pb-28 pt-16 lg:pb-32 lg:pt-20">
          <div className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="eyebrow eyebrow-light">
                {isAdmin ? 'Your workspace' : 'Owner dashboard'}
              </span>
              <h1 className="mt-4 text-balance text-[40px] font-semibold leading-[1.02] tracking-[-0.04em] text-cream sm:text-[54px]">
                Welcome back, <span className="text-gold-light">{firstName}.</span>
              </h1>
              <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-cream/75">
                {isAdmin
                  ? 'Track your listings and inquiries. Head to the admin console to review new submissions.'
                  : 'Here’s how your land is performing and who’s been in touch.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex h-12 items-center justify-center rounded-[12px] border border-white/30 bg-white/10 px-5 text-[11px] font-bold uppercase tracking-[0.09em] text-cream backdrop-blur-md transition-all duration-200 hover:border-white/60 hover:bg-white/20"
                >
                  Admin console
                </Link>
              )}
              <Link to="/list-land" className="btn btn-gold h-12 px-6">
                <Plus size={15} aria-hidden="true" />
                List new land
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="relative pb-16 lg:pb-20">
        <div className="container-x">
          {/* Stats */}
          <div className="relative z-10 -mt-16 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="glass-card metric-card group rounded-[24px] p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.15em] text-gold-dark">
                      {card.label}
                    </p>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-white/80 bg-white/55 text-gold-dark shadow-[0_10px_22px_-16px_rgba(35,35,33,0.45)] backdrop-blur-md transition-colors duration-300 group-hover:bg-white/80">
                      <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-4 text-[36px] font-semibold leading-none tracking-[-0.045em] text-ink tabular-nums sm:text-[40px]">
                    {loading ? '—' : card.value}
                  </p>
                  <p className="mt-3 text-[12px] leading-relaxed text-muted">{card.note}</p>
                </div>
              );
            })}
          </div>

          {loadError && (
            <div
              role="alert"
              className="glass-panel mt-6 flex flex-col justify-between gap-4 rounded-[20px] border-[#e9cbc3]/80 bg-[#f8eae6]/85 px-4 py-4 text-sm text-danger sm:flex-row sm:items-center"
            >
              <span className="flex items-start gap-2.5">
                <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                {loadError}
              </span>
              <button
                type="button"
                onClick={() => void load()}
                className="btn btn-outline btn-sm h-9 self-start sm:self-auto"
              >
                <RefreshCw size={13} aria-hidden="true" />
                Try again
              </button>
            </div>
          )}

          {/* Tabs */}
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="inline-flex w-fit items-center gap-1 rounded-full border border-white/80 bg-white/45 p-1.5 shadow-[0_18px_36px_-30px_rgba(35,35,33,0.45)] backdrop-blur-xl"
              role="tablist"
              aria-label="Dashboard sections"
            >
              {(
                [
                  { id: 'listings', label: 'My listings', count: listings.length },
                  { id: 'inquiries', label: 'Inquiries', count: inquiries.length },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[12.5px] font-semibold tracking-[-0.005em] transition-all duration-300 sm:px-5 ${
                      active
                        ? 'bg-ink text-cream shadow-[0_12px_24px_-16px_rgba(35,35,33,0.85)]'
                        : 'text-muted hover:bg-white/60 hover:text-ink'
                    }`}
                  >
                    {item.label}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                        active ? 'bg-cream/20 text-cream' : 'bg-white/70 text-muted'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[12px] leading-relaxed text-muted">
              {tab === 'listings'
                ? 'Every parcel you’ve listed, with its current review status.'
                : 'Everything buyers have sent you about your parcels.'}
            </p>
          </div>

          {/* Content */}
          <div className="mt-5">
            {loading ? (
              <div className="space-y-3.5" aria-hidden="true">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="glass-panel flex flex-col gap-4 rounded-[24px] p-4 sm:flex-row sm:items-center">
                    <div className="h-36 w-full shrink-0 animate-pulse rounded-[18px] bg-white/55 sm:h-24 sm:w-40" />
                    <div className="flex-1 space-y-3">
                      <div className="h-3 w-24 animate-pulse rounded-md bg-white/60" />
                      <div className="h-5 w-2/3 animate-pulse rounded-md bg-white/60" />
                      <div className="h-3 w-1/2 animate-pulse rounded-md bg-white/60" />
                    </div>
                  </div>
                ))}
              </div>
            ) : tab === 'listings' ? (
              listings.length === 0 ? (
                <div className="glass-panel flex flex-col items-center rounded-[28px] border-dashed border-white/85 px-6 py-16 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-[18px] border border-white/80 bg-white/55 text-gold-dark shadow-[0_16px_32px_-22px_rgba(35,35,33,0.45)] backdrop-blur-md">
                    <Home size={22} aria-hidden="true" />
                  </span>
                  <h2 className="mt-5 text-[24px] font-semibold leading-tight tracking-[-0.03em] text-ink">
                    No listings yet.
                  </h2>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                    Add your first parcel and we’ll help you put it in front of the right buyers.
                  </p>
                  <Link to="/list-land" className="btn btn-primary mt-6">
                    <Plus size={15} aria-hidden="true" />
                    List your land
                  </Link>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {listings.map((property) => (
                    <article
                      key={property.id}
                      className="glass-card card-lift flex flex-col gap-4 rounded-[26px] p-3 sm:p-3.5 lg:flex-row lg:items-center lg:gap-5"
                    >
                      <Link
                        to={`/properties/${property.id}`}
                        className="group relative h-40 w-full shrink-0 overflow-hidden rounded-[19px] bg-sand sm:h-28 sm:w-44"
                        aria-label={`View ${property.title}`}
                      >
                        <img
                          src={property.images[0] ?? '/images/rolling-hills.webp'}
                          alt=""
                          className="img-zoom h-full w-full object-cover"
                        />
                        <span className="pointer-events-none absolute inset-0 rounded-[19px] ring-1 ring-inset ring-white/35" />
                      </Link>

                      <div className="min-w-0 flex-1 px-1 pb-1 lg:py-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={property.status} />
                          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                            {getCategoryName(property.category)} ·{' '}
                            {property.listing_type === 'rent' ? 'For Rent' : 'For Sale'}
                          </span>
                          {property.featured && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-cream/70 px-2 py-1 text-[9.5px] font-bold uppercase leading-none tracking-[0.08em] text-[#866a35] backdrop-blur-md">
                              <Star size={10} className="fill-current" aria-hidden="true" />
                              Featured
                            </span>
                          )}
                        </div>

                        <h3 className="mt-2 font-land text-[19px] font-medium leading-[1.25] tracking-[-0.025em] text-ink sm:text-[20px]">
                          <Link
                            to={`/properties/${property.id}`}
                            className="transition-colors hover:text-gold-dark"
                          >
                            {property.title}
                          </Link>
                        </h3>

                        <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin size={13} className="text-gold-dark" aria-hidden="true" />
                            {property.location}
                          </span>
                          <span className="h-1 w-1 rounded-full bg-ink/15" aria-hidden="true" />
                          <span>{formatAcreage(property.acreage)}</span>
                          <span className="h-1 w-1 rounded-full bg-ink/15" aria-hidden="true" />
                          <span className="font-semibold text-ink-soft">
                            {formatPrice(property.price, property.listing_type)}
                          </span>
                        </p>

                        {property.status === 'pending' && (
                          <p className="mt-2 text-[12px] leading-relaxed text-[#866a35]">
                            Under review — our team usually responds within one business day.
                          </p>
                        )}
                        {property.status === 'rejected' && (
                          <p className="mt-2 text-[12px] leading-relaxed text-danger">
                            This listing needs changes before it can go live. Edit and resubmit it
                            for review.
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 px-1 pb-1 lg:justify-end lg:pr-1.5">
                        <Link to={`/properties/${property.id}`} className={glassBtn}>
                          View
                        </Link>
                        <Link
                          to={`/dashboard/listings/${property.id}/edit`}
                          className={glassBtn}
                        >
                          <Pencil size={12} aria-hidden="true" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(property)}
                          aria-label={`Delete ${property.title}`}
                          className={glassIconBtn}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : inquiries.length === 0 ? (
              <div className="glass-panel flex flex-col items-center rounded-[28px] border-dashed border-white/85 px-6 py-16 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-[18px] border border-white/80 bg-white/55 text-gold-dark shadow-[0_16px_32px_-22px_rgba(35,35,33,0.45)] backdrop-blur-md">
                  <Inbox size={22} aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-[24px] font-semibold leading-tight tracking-[-0.03em] text-ink">
                  No inquiries yet.
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                  When someone sends a message about one of your listings, it will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {inquiries.map((inquiry) => (
                  <article
                    key={inquiry.id}
                    className="glass-card card-lift rounded-[26px] p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-white/80 bg-white/55 text-[14px] font-semibold tracking-[-0.02em] text-gold-dark shadow-[0_12px_26px_-18px_rgba(35,35,33,0.45)] backdrop-blur-md">
                          {initials(inquiry.name)}
                        </span>
                        <div>
                          <p className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
                            {inquiry.name}
                          </p>
                          <p className="mt-0.5 text-[12px] text-muted">
                            {timeAgo(inquiry.created_at)} · {formatDate(inquiry.created_at)}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full border border-white/70 bg-cream/70 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#866a35] backdrop-blur-md">
                        New inquiry
                      </span>
                    </div>

                    <p className="mt-4 rounded-[16px] border border-white/70 bg-white/40 px-4 py-3.5 text-[13.5px] leading-relaxed text-ink-soft backdrop-blur-md">
                      {inquiry.message}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-ink/10 pt-4 text-[12.5px]">
                      <a
                        href={`mailto:${inquiry.email}`}
                        className="inline-flex items-center gap-2 font-medium text-ink transition-colors hover:text-gold-dark"
                      >
                        <Mail size={14} className="text-gold-dark" aria-hidden="true" />
                        {inquiry.email}
                      </a>
                      {inquiry.phone && (
                        <a
                          href={`tel:${inquiry.phone.replace(/[^\d+]/g, '')}`}
                          className="inline-flex items-center gap-2 text-ink-soft transition-colors hover:text-gold-dark"
                        >
                          <Phone size={14} className="text-gold-dark" aria-hidden="true" />
                          {inquiry.phone}
                        </a>
                      )}
                      <Link
                        to={`/properties/${inquiry.property_id}`}
                        className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-gold-dark"
                      >
                        <Home size={14} aria-hidden="true" />
                        {inquiry.property_title}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Remove this listing?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” and its inquiries will be permanently deleted. This can’t be undone.`
            : ''
        }
        confirmLabel="Delete listing"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
