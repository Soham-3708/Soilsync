import { ArrowUpRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { CATEGORIES } from '../data/seed';
import Logo from './Logo';

export default function Footer() {
  const year = new Date().getFullYear();
  const location = useLocation();

  const scrollTopIfOnListings = () => {
    if (location.pathname === '/properties') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  };

  return (
    <footer className="border-t border-line bg-sand">
      <div className="container-x py-16 lg:py-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.45fr_0.8fr_1fr_0.9fr] lg:gap-10">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-5 text-sm leading-relaxed text-muted">
              A considered marketplace for exceptional land. Discover verified parcels, connect
              directly with owners, and build what comes next.
            </p>
            <a
              href="mailto:hello@soilsync.com"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-gold-dark"
            >
              hello@soilsync.com
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>

          <div>
            <h3 className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink">
              Explore
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-muted">
              <li>
                <Link
                  className="transition-colors hover:text-ink"
                  to="/properties?type=sale"
                  onClick={scrollTopIfOnListings}
                >
                  Land for sale
                </Link>
              </li>
              <li>
                <Link
                  className="transition-colors hover:text-ink"
                  to="/properties?type=rent"
                  onClick={scrollTopIfOnListings}
                >
                  Land for rent
                </Link>
              </li>
              <li>
                <Link
                  className="transition-colors hover:text-ink"
                  to="/properties"
                  onClick={scrollTopIfOnListings}
                >
                  All listings
                </Link>
              </li>
              <li>
                <Link className="transition-colors hover:text-ink" to="/#how-it-works">
                  How SoilSync works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink">
              Property types
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-muted">
              {CATEGORIES.map((category) => (
                <li key={category.id}>
                  <Link
                    className="transition-colors hover:text-ink"
                    to={`/properties?category=${category.id}`}
                    onClick={scrollTopIfOnListings}
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink">
              For owners
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-muted">
              <li>
                <Link className="transition-colors hover:text-ink" to="/list-land">
                  List your land
                </Link>
              </li>
              <li>
                <Link className="transition-colors hover:text-ink" to="/dashboard">
                  Owner dashboard
                </Link>
              </li>
              <li>
                <Link className="transition-colors hover:text-ink" to="/login">
                  Sign in
                </Link>
              </li>
              <li>
                <Link className="transition-colors hover:text-ink" to="/register">
                  Create an account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <p>© {year} SoilSync. All rights reserved.</p>
          <p className="flex items-center gap-2">
            Curated land. Clear process.
            <span className="h-1 w-1 rounded-full bg-gold" aria-hidden="true" />
            Built for what comes next.
          </p>
        </div>
      </div>
    </footer>
  );
}
