import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ListingForm from '../components/ListingForm';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import type { Property, PropertyInput } from '../types';

export default function EditListing() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Edit Listing — SoilSync';
  }, []);

  useEffect(() => {
    if (!user || !id) return;
    let active = true;
    setLoading(true);
    setLoadError(null);

    api.properties
      .get(id, user)
      .then((found) => {
        if (!active) return;
        if (!found) {
          setLoadError('This listing could not be found. It may have been removed.');
          return;
        }
        if (found.owner_id !== user.id && user.role !== 'admin') {
          setLoadError('You don’t have permission to edit this listing.');
          return;
        }
        setProperty(found);
      })
      .catch((error) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Unable to load this listing.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user]);

  const cancelTo = user?.role === 'admin' ? '/admin' : '/dashboard';

  const handleSubmit = async (input: PropertyInput) => {
    if (!user || !property) throw new Error('This listing is no longer available.');
    await api.properties.update(property.id, input, user);
    showToast(
      property.status === 'rejected'
        ? 'Changes saved. Your listing has been resubmitted for review.'
        : 'Your listing has been updated.',
    );
    navigate(cancelTo);
  };

  return (
    <>
      <section className="border-b border-line bg-sand/70">
        <div className="container-x py-9 lg:py-11">
          <nav className="flex items-center gap-2 text-xs text-muted" aria-label="Breadcrumb">
            <Link to="/" className="transition-colors hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to={cancelTo} className="transition-colors hover:text-ink">
              {user?.role === 'admin' ? 'Admin console' : 'Dashboard'}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-ink-soft">Edit listing</span>
          </nav>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="eyebrow">Owner tools</span>
              <h1 className="mt-3 font-display text-[38px] leading-[1.03] tracking-[-0.005em] sm:text-[44px]">
                Edit listing.
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
                {property
                  ? `Update the details for “${property.title}”.`
                  : 'Update your property details, photos, and pricing.'}
              </p>
            </div>
            <Link
              to={cancelTo}
              className="inline-flex items-center gap-2 self-start text-[13px] font-semibold text-ink-soft transition-colors hover:text-gold-dark sm:self-auto"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back to {user?.role === 'admin' ? 'admin console' : 'dashboard'}
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-cream py-8 lg:py-12">
        <div className="container-x">
          {loading ? (
            <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-muted">
              <Loader2 size={22} className="animate-spin text-gold-dark" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-[0.16em]">Loading listing</p>
            </div>
          ) : loadError || !property ? (
            <div className="mx-auto flex max-w-lg flex-col items-center rounded-[18px] border border-dashed border-line bg-paper px-6 py-16 text-center">
              <span className="eyebrow">Unable to edit</span>
              <h2 className="mt-4 font-display text-[30px] leading-tight">We couldn’t open this listing.</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {loadError ?? 'This listing is no longer available.'}
              </p>
              <Link to={cancelTo} className="btn btn-primary mt-6">
                Back to {user?.role === 'admin' ? 'admin console' : 'dashboard'}
              </Link>
            </div>
          ) : (
            <ListingForm
              key={property.id}
              mode="edit"
              initial={property}
              onSubmit={handleSubmit}
              cancelTo={cancelTo}
            />
          )}
        </div>
      </section>
    </>
  );
}
