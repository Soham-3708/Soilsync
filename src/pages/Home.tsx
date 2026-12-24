import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';
import Reveal from '../components/Reveal';
import SearchBar from '../components/SearchBar';
import { CATEGORIES } from '../data/seed';
import { api } from '../lib/api';
import type { CategoryId, Property } from '../types';

const delayStyle = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties;

const STEPS = [
  {
    title: 'Browse with confidence',
    description:
      'Filter by land type, location, budget, and acreage. Every live listing is reviewed by our team before it appears.',
  },
  {
    title: 'Talk to the owner directly',
    description:
      'Send an inquiry straight from the listing. No middlemen and no pressure — just a real conversation about the land.',
  },
  {
    title: 'Make it yours',
    description:
      'Ask questions, arrange a visit, and move forward with clear next steps. Your future starts with solid ground.',
  },
];

export default function Home() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'SoilSync — Find Land. Build Your Future.';
    let active = true;
    api.properties
      .list({ status: 'approved' })
      .then((items) => {
        if (active) setProperties(items);
      })
      .catch(() => {
        if (active) setProperties([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const featured = useMemo(() => {
    const featuredOnly = properties.filter((property) => property.featured);
    const rest = properties.filter((property) => !property.featured);
    return [...featuredOnly, ...rest].slice(0, 6);
  }, [properties]);

  const categoryCounts = useMemo(() => {
    return properties.reduce<Record<string, number>>((acc, property) => {
      acc[property.category] = (acc[property.category] ?? 0) + 1;
      return acc;
    }, {});
  }, [properties]);

  return (
    <>
      {/* ---------------------------------------------------------------- */}
      {/* Hero                                                             */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative flex min-h-[100svh] items-center overflow-hidden bg-ink">
        <img
          src="/images/hero.webp"
          alt="Rolling highland pasture with a winding road beneath a golden evening sky"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full scale-[1.01] object-cover object-[58%_52%]"
        />
        <div className="hero-overlay absolute inset-0" aria-hidden="true" />

        <div className="container-x relative z-10 w-full pb-14 pt-36 lg:pb-20 lg:pt-36">
          <div className="max-w-3xl">
            <p className="eyebrow eyebrow-light hero-anim" style={delayStyle(80)}>
              Curated land &amp; estates
            </p>
            <h1
              className="hero-anim mt-5 font-display text-[50px] leading-[0.98] tracking-[-0.012em] text-cream sm:text-[64px] lg:text-[78px]"
              style={delayStyle(180)}
            >
              Find Land.
              <br />
              Build Your <em className="italic text-gold-light">Future.</em>
            </h1>
            <p
              className="hero-anim mt-6 max-w-[520px] text-[15px] leading-relaxed text-cream/80 sm:text-base"
              style={delayStyle(300)}
            >
              Verified parcels, farms, and estates across the country — with transparent pricing
              and direct access to the people who own them.
            </p>
          </div>

          <div className="hero-anim mt-9 max-w-[980px]" style={delayStyle(420)}>
            <SearchBar />
          </div>

          <div
            className="hero-anim mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] font-medium tracking-wide text-cream/75"
            style={delayStyle(540)}
          >
            <span className="inline-flex items-center gap-2">
              <Check size={13.5} className="text-gold-light" aria-hidden="true" />
              Every listing reviewed by our team
            </span>
            <span className="inline-flex items-center gap-2">
              <Check size={13.5} className="text-gold-light" aria-hidden="true" />
              Direct owner contact
            </span>
            <span className="inline-flex items-center gap-2">
              <Check size={13.5} className="text-gold-light" aria-hidden="true" />
              No hidden fees
            </span>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Featured listings                                                */}
      {/* ---------------------------------------------------------------- */}
      <section className="bg-cream py-20 lg:py-28">
        <div className="container-x">
          <Reveal>
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <span className="eyebrow">Featured land</span>
                <h2 className="mt-4 font-display text-[38px] leading-[1.05] tracking-[-0.005em] sm:text-[46px]">
                  Land worth <em className="italic text-gold-dark">building on.</em>
                </h2>
                <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">
                  A hand-picked selection of parcels and estates with clear title, honest details,
                  and room to make your own.
                </p>
              </div>
              <Link to="/properties" className="arrow-link shrink-0 pb-1.5">
                View all listings
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          {loading ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3 lg:mt-12">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-[18px] border border-line/80 bg-paper"
                  aria-hidden="true"
                >
                  <div className="aspect-[4/3] animate-pulse bg-sand" />
                  <div className="space-y-3 p-6">
                    <div className="h-2.5 w-1/3 animate-pulse rounded-md bg-sand" />
                    <div className="h-6 w-3/4 animate-pulse rounded-md bg-sand" />
                    <div className="h-3 w-1/2 animate-pulse rounded-md bg-sand" />
                    <div className="h-9 w-full animate-pulse rounded-md bg-sand/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : featured.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3 lg:mt-12 lg:gap-7">
              {featured.map((property, index) => (
                <Reveal key={property.id} delay={(index % 3) * 80} className="h-full">
                  <PropertyCard property={property} priority={index < 3} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-[18px] border border-dashed border-line bg-paper px-6 py-14 text-center">
              <p className="font-display text-2xl">New listings are on their way.</p>
              <p className="mt-2 text-sm text-muted">Check back soon, or list your own land today.</p>
              <Link to="/list-land" className="btn btn-primary mt-6">
                List your land
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Browse by category                                               */}
      {/* ---------------------------------------------------------------- */}
      <section
        id="categories"
        className="scroll-mt-20 border-y border-line/70 bg-paper py-20 lg:py-28"
      >
        <div className="container-x">
          <Reveal className="max-w-2xl">
            <span className="eyebrow">Browse by land type</span>
            <h2 className="mt-4 font-display text-[38px] leading-[1.05] tracking-[-0.005em] sm:text-[46px]">
              Find your kind of <em className="italic text-gold-dark">ground.</em>
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">
              From build-ready plots to working farmland and quiet waterfront retreats — start
              with the landscape that fits your plans.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:mt-12 lg:grid-cols-3 lg:gap-6">
            {CATEGORIES.map((category, index) => {
              const count = categoryCounts[category.id as CategoryId] ?? 0;
              return (
                <Reveal key={category.id} delay={(index % 3) * 70}>
                  <Link
                    to={`/properties?category=${category.id}`}
                    className="group card-lift relative block aspect-[4/3] overflow-hidden rounded-[18px] border border-line/70 bg-sand"
                  >
                    <img
                      src={category.image}
                      alt={category.name}
                      decoding="async"
                      className="img-zoom h-full w-full object-cover"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent"
                      aria-hidden="true"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-cream sm:p-6">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-light">
                          {loading ? 'Explore land' : `${count} ${count === 1 ? 'listing' : 'listings'}`}
                        </p>
                        <h3 className="mt-1.5 font-display text-[27px] leading-tight sm:text-[29px]">
                          {category.name}
                        </h3>
                      </div>
                      <span className="mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cream/40 bg-ink/25 text-cream transition-all duration-300 group-hover:border-gold group-hover:bg-gold group-hover:text-ink">
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How SoilSync works                                                  */}
      {/* ---------------------------------------------------------------- */}
      <section id="how-it-works" className="scroll-mt-20 bg-sand py-20 lg:py-28">
        <div className="container-x grid gap-14 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-20">
          <Reveal>
            <div className="relative mx-auto max-w-[500px] lg:mx-0">
              <div className="zoom-parent aspect-[4/5] overflow-hidden rounded-[18px] bg-sand-dark">
                <img
                  src="/images/big-tree.webp"
                  alt="A broad, mature tree standing in an open meadow under a clear sky"
                  decoding="async"
                  className="img-zoom h-full w-full object-cover"
                />
              </div>
              <div className="absolute -bottom-6 right-4 hidden max-w-[240px] rounded-[18px] border border-line bg-paper p-5 shadow-lift sm:block lg:-right-6">
                <p className="font-display text-[22px] leading-[1.15] text-ink">
                  Every parcel is reviewed before it goes live.
                </p>
                <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.15em] text-gold-dark">
                  The SoilSync standard
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <span className="eyebrow">How SoilSync works</span>
            <h2 className="mt-4 font-display text-[38px] leading-[1.05] tracking-[-0.005em] sm:text-[46px]">
              Land, without the <em className="italic text-gold-dark">guesswork.</em>
            </h2>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted">
              We keep the process simple and transparent — whether you’re buying your first acre
              or listing land that has been in the family for generations.
            </p>

            <div className="mt-9 border-t border-ink/10">
              {STEPS.map((step, index) => (
                <div
                  key={step.title}
                  className="grid grid-cols-[42px_1fr] gap-4 border-b border-ink/10 py-6 sm:grid-cols-[56px_1fr]"
                >
                  <span className="pt-1 font-display text-[24px] leading-none text-gold-dark">
                    0{index + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-[25px] leading-tight text-ink">{step.title}</h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <Link to="/properties" className="btn btn-primary mt-8">
              Explore the collection
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* List your land CTA                                               */}
      {/* ---------------------------------------------------------------- */}
      <section className="bg-cream py-20 lg:py-24">
        <div className="container-x">
          <Reveal>
            <div className="grid overflow-hidden rounded-[20px] bg-ink lg:grid-cols-[1.05fr_0.95fr]">
              <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
                <span className="eyebrow eyebrow-light">For landowners</span>
                <h2 className="mt-4 font-display text-[37px] leading-[1.05] tracking-[-0.005em] text-cream sm:text-[45px]">
                  Your land deserves the <em className="italic text-gold-light">right audience.</em>
                </h2>
                <p className="mt-5 max-w-md text-[15px] leading-relaxed text-cream/70">
                  List your parcel on SoilSync and put it in front of buyers and lessees who are
                  actively looking. Free to list and reviewed within one business day.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                  <Link to="/list-land" className="btn btn-gold">
                    List Your Land
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                  <a
                    href="mailto:hello@soilsync.com"
                    className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-cream/70 transition-colors hover:text-cream"
                  >
                    Talk to our team
                  </a>
                </div>
              </div>

              <div className="zoom-parent relative min-h-[250px] overflow-hidden lg:min-h-[430px]">
                <img
                  src="/images/red-barn.webp"
                  alt="A red barn on open pasture at sunset"
                  decoding="async"
                  className="img-zoom absolute inset-0 h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0 hidden bg-gradient-to-r from-ink/30 to-transparent lg:block"
                  aria-hidden="true"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
