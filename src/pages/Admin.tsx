import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getCategoryName } from '../data/seed';
import { api, type PropertyPatch } from '../lib/api';
import { formatAcreage, formatPrice, timeAgo } from '../lib/format';
import type { ListingStatus, Property } from '../types';

type StatusTab = 'all' | ListingStatus;

const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: 'all', label: 'All listings' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

export default function Admin() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [listings, setListings] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusTab>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.title = 'Admin Console — SoilSync';
  }, []);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await api.properties.list({ status: 'all' });
      setListings(data);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'We couldn’t load listings right now.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    return {
      total: listings.length,
      live: listings.filter((item) => item.status === 'approved').length,
      pending: listings.filter((item) => item.status === 'pending').length,
      featured: listings.filter((item) => item.featured && item.status === 'approved').length,
    };
  }, [listings]);

  const counts = useMemo(() => {
    return {
      all: listings.length,
      pending: listings.filter((item) => item.status === 'pending').length,
      approved: listings.filter((item) => item.status === 'approved').length,
      rejected: listings.filter((item) => item.status === 'rejected').length,
    };
  }, [listings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings
      .filter((item) => statusFilter === 'all' || item.status === statusFilter)
      .filter((item) => {
        if (!q) return true;
        return `${item.title} ${item.location} ${item.owner_name} ${item.owner_email} ${getCategoryName(item.category)}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const aPending = a.status === 'pending' ? 0 : 1;
        const bPending = b.status === 'pending' ? 0 : 1;
        if (aPending !== bPending) return aPending - bPending;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [listings, statusFilter, query]);

  const runUpdate = async (property: Property, patch: PropertyPatch, message: string) => {
    if (!user) return;
    setBusyId(property.id);
    try {
      await api.properties.update(property.id, patch, user);
      showToast(message);
      await load();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'We couldn’t update this listing. Please try again.',
        'error',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = (property: Property) =>
    runUpdate(property, { status: 'approved' }, `“${property.title}” is now live.`);

  const handleReject = (property: Property) =>
    runUpdate(
      property,
      { status: 'rejected', featured: false },
      property.status === 'approved'
        ? `“${property.title}” has been unlisted.`
        : `“${property.title}” was rejected.`,
    );

  const handleFeature = (property: Property) =>
    runUpdate(
      property,
      { featured: !property.featured },
      property.featured
        ? `“${property.title}” was removed from featured.`
        : `“${property.title}” is now featured on the homepage.`,
    );

  const handleDelete = async () => {
    if (!deleteTarget || !user) return;
    setDeleting(true);
    try {
      await api.properties.remove(deleteTarget.id, user);
      showToast(`“${deleteTarget.title}” was permanently deleted.`);
      setDeleteTarget(null);
      await load();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'We couldn’t delete this listing. Please try again.',
        'error',
      );
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setStatusFilter('all');
    setQuery('');
  };

  return (
    <>
      {/* Dark admin header */}
      <section className="dark-section">
        <div className="container-x py-10 lg:py-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow eyebrow-light">Admin console</span>
              <h1 className="mt-4 font-display text-[38px] leading-[1.03] tracking-[-0.005em] text-cream sm:text-[46px]">
                Listing management.
              </h1>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-cream/65">
                Review new submissions, feature standout parcels, and keep the marketplace
                accurate.
              </p>
            </div>
            <p className="text-xs text-cream/55">
              Signed in as <span className="font-semibold text-cream/85">{user?.full_name}</span> ·
              Administrator
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/10 pt-7 sm:grid-cols-4">
            {[
              { label: 'Total listings', value: stats.total },
              { label: 'Live', value: stats.live },
              { label: 'Awaiting review', value: stats.pending },
              { label: 'Featured', value: stats.featured },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cream/50">
                  {stat.label}
                </p>
                <p className="mt-2 font-display text-[34px] leading-none text-cream">
                  {loading ? '—' : stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-cream py-8 lg:py-10">
        <div className="container-x">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab.value;
                const count = counts[tab.value];
                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(tab.value)}
                    className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[12.5px] font-semibold transition-all duration-300 ${
                      active
                        ? 'bg-ink text-cream'
                        : 'border border-line bg-paper text-muted hover:border-gold hover:text-ink'
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                        active ? 'bg-cream/15 text-cream' : 'bg-sand text-muted'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full xl:w-80">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search title, owner, or location…"
                aria-label="Search listings"
                className="field h-11 pl-9 pr-9 text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {loadError && (
            <div
              role="alert"
              className="mt-6 flex flex-col justify-between gap-4 rounded-[18px] border border-[#e9cbc3] bg-[#f8eae6] px-4 py-4 text-sm text-danger sm:flex-row sm:items-center"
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

          <div className="mt-6 overflow-hidden rounded-[18px] border border-line bg-paper">
            <div className="hidden items-center gap-4 border-b border-line bg-sand/45 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted lg:grid lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.8fr)_104px_52px_272px] lg:gap-x-3">
              <span>Property</span>
              <span>Owner</span>
              <span>Status</span>
              <span>Featured</span>
              <span className="text-right">Actions</span>
            </div>

            {loading ? (
              <div className="divide-y divide-line" aria-hidden="true">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="flex items-center gap-4 px-5 py-5">
                    <div className="h-16 w-24 shrink-0 animate-pulse rounded-[10px] bg-sand" />
                    <div className="flex-1 space-y-2.5">
                      <div className="h-5 w-1/3 animate-pulse rounded-md bg-sand" />
                      <div className="h-3 w-1/2 animate-pulse rounded-md bg-sand" />
                    </div>
                    <div className="hidden h-8 w-24 animate-pulse rounded-full bg-sand sm:block" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-16 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-gold-dark">
                  <Search size={20} aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-[28px] leading-tight">No listings found.</h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                  {listings.length === 0
                    ? 'Once owners submit listings, they will appear here for review.'
                    : 'Try a different status or search term.'}
                </p>
                {(statusFilter !== 'all' || query) && (
                  <button type="button" onClick={clearFilters} className="btn btn-outline btn-sm mt-5">
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-line">
                {filtered.map((property) => {
                  const busy = busyId === property.id;
                  return (
                    <div
                      key={property.id}
                      className="grid gap-4 px-4 py-4 transition-colors duration-200 hover:bg-cream/60 sm:px-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.8fr)_104px_52px_272px] lg:items-center lg:gap-3"
                    >
                      {/* Property */}
                      <div className="flex min-w-0 items-center gap-3.5">
                        <Link
                          to={`/properties/${property.id}`}
                          className="group relative h-16 w-24 shrink-0 overflow-hidden rounded-[10px] bg-sand"
                          aria-label={`Preview ${property.title}`}
                        >
                          <img
                            src={property.images[0] ?? '/images/rolling-hills.webp'}
                            alt=""
                                  className="img-zoom h-full w-full object-cover"
                          />
                        </Link>
                        <div className="min-w-0">
                          <Link
                            to={`/properties/${property.id}`}
                            className="block truncate font-display text-[21px] leading-tight text-ink transition-colors hover:text-gold-dark"
                          >
                            {property.title}
                          </Link>
                          <p className="mt-1 truncate text-xs text-muted">
                            {property.location} · {getCategoryName(property.category)}
                          </p>
                          <p className="mt-1 text-[13px] font-bold text-ink">
                            {formatPrice(property.price, property.listing_type)}
                            <span className="font-medium text-muted">
                              {' '}
                              · {formatAcreage(property.acreage)}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Owner */}
                      <div className="min-w-0 text-sm">
                        <p className="truncate font-semibold text-ink-soft">{property.owner_name}</p>
                        <p className="truncate text-xs text-muted">{property.owner_email || '—'}</p>
                        <p className="mt-1 text-[11px] text-muted">Listed {timeAgo(property.created_at)}</p>
                      </div>

                      {/* Status */}
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted lg:hidden">
                          Status
                        </span>
                        <StatusBadge status={property.status} context="admin" />
                      </div>

                      {/* Featured */}
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleFeature(property)}
                          disabled={busyId !== null || property.status !== 'approved'}
                          aria-pressed={property.featured}
                          aria-label={
                            property.featured
                              ? `Remove ${property.title} from featured`
                              : `Feature ${property.title}`
                          }
                          title={
                            property.status !== 'approved'
                              ? 'Approve this listing before featuring it'
                              : property.featured
                                ? 'Remove from featured'
                                : 'Feature on homepage'
                          }
                          className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-40 ${
                            property.featured
                              ? 'border-gold bg-gold/20 text-gold-dark'
                              : 'border-line bg-paper text-muted hover:border-gold hover:text-gold-dark'
                          }`}
                        >
                          {busy ? (
                            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                          ) : (
                            <Star
                              size={15}
                              className={property.featured ? 'fill-gold-dark' : ''}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                        <span className="text-xs text-muted lg:hidden">
                          {property.featured ? 'Featured' : 'Not featured'}
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:justify-end">
                        {property.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleApprove(property)}
                            disabled={busyId !== null}
                            className="btn btn-primary btn-sm h-9"
                          >
                            {busy ? (
                              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <Check size={13} aria-hidden="true" />
                            )}
                            Approve
                          </button>
                        )}
                        {property.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleReject(property)}
                            disabled={busyId !== null}
                            className="btn btn-outline btn-sm h-9"
                          >
                            <X size={13} aria-hidden="true" />
                            {property.status === 'approved' ? 'Unlist' : 'Reject'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(property)}
                          disabled={busyId !== null}
                          aria-label={`Delete ${property.title}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-line text-muted transition-colors duration-200 hover:border-danger hover:text-danger disabled:opacity-50"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {!loading && filtered.length > 0 && (
            <p className="mt-4 text-xs text-muted">
              Showing {filtered.length} of {listings.length} {listings.length === 1 ? 'listing' : 'listings'}.
              Pending submissions are listed first for review.
            </p>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this listing permanently?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” belongs to ${deleteTarget.owner_name}. Deleting it also removes its inquiries and cannot be undone.`
            : ''
        }
        confirmLabel="Delete listing"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </>
  );
}
