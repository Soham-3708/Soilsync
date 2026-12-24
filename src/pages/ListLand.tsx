import { useEffect } from 'react';
import { Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import ListingForm from '../components/ListingForm';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import type { PropertyInput } from '../types';

const PERKS = ['Free to list', 'Human review', 'Direct buyer inquiries'];

export default function ListLand() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    document.title = 'List Your Land — SoilSync';
  }, []);

  const handleSubmit = async (input: PropertyInput) => {
    if (!user) throw new Error('Your session has expired. Please sign in again to list your land.');
    await api.properties.create(input, user);
    showToast('Listing submitted — our team will review it shortly.');
    navigate('/dashboard');
  };

  return (
    <>
      {/* Immersive hero */}
      <section className="relative isolate flex min-h-[620px] items-end overflow-hidden bg-ink lg:min-h-[72vh]">
        <img
          src="/images/forest-river.webp"
          alt=""
          className="absolute inset-0 -z-20 h-full w-full scale-[1.01] object-cover object-[50%_42%]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/90 via-ink/55 to-ink/20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/95 via-ink/20 to-ink/55" />
        <div className="pointer-events-none absolute -right-24 top-1/4 -z-10 h-[420px] w-[420px] rounded-full bg-gold-light/25 blur-3xl" />

        <div className="container-x relative w-full pb-14 pt-36 lg:pb-20 lg:pt-44">
          <nav className="flex items-center gap-2 text-xs text-cream/60" aria-label="Breadcrumb">
            <Link to="/" className="transition-colors hover:text-cream">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/dashboard" className="transition-colors hover:text-cream">
              Dashboard
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-cream/90">List your land</span>
          </nav>

          <div className="mt-6 max-w-3xl">
            <span className="eyebrow eyebrow-light">For landowners</span>
            <h1 className="mt-4 max-w-3xl text-balance text-[42px] font-semibold leading-[1.02] tracking-[-0.04em] text-cream sm:text-[56px] lg:text-[68px]">
              Your land deserves <span className="text-gold-light">the right eyes.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-cream/80 sm:text-base">
              Tell us about your parcel and we’ll present it to verified buyers and lessees across
              the country — beautifully framed, reviewed by our team, and live in about a business
              day.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-2.5">
            {PERKS.map((perk) => (
              <span
                key={perk}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-cream backdrop-blur-md"
              >
                <Check size={13} className="text-gold-light" aria-hidden="true" />
                {perk}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Listing form over an atmospheric glass backdrop */}
      <section className="relative isolate overflow-hidden bg-cream py-10 lg:py-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/images/golden-highlands.webp"
            alt=""
            className="absolute inset-0 h-full w-full scale-105 object-cover opacity-[0.16]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-cream/85 via-cream/45 to-cream/85" />
          <div className="absolute -left-28 top-24 h-[460px] w-[460px] rounded-full bg-gold-light/55 blur-3xl" />
          <div className="absolute -right-24 top-1/3 h-[540px] w-[540px] rounded-full bg-[#c9d2b8]/55 blur-3xl" />
          <div className="absolute bottom-0 left-1/4 h-[460px] w-[460px] rounded-full bg-sand/80 blur-3xl" />
        </div>

        <div className="container-x relative">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="eyebrow">Your listing</span>
              <p className="mt-2 text-[24px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[28px]">
                Four short steps. <span className="text-gold-dark">One beautiful listing.</span>
              </p>
            </div>
            <p className="max-w-sm text-[13px] leading-relaxed text-muted sm:text-right">
              Everything saves in one sitting — no account setup, no listing fees.
            </p>
          </div>

          <ListingForm mode="create" onSubmit={handleSubmit} cancelTo="/dashboard" />
        </div>
      </section>
    </>
  );
}
