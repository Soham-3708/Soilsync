import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Page Not Found — SoilSync';
  }, []);

  return (
    <section className="bg-cream">
      <div className="container-x flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
        <span className="eyebrow">Error 404</span>
        <p className="mt-5 font-display text-[84px] leading-none text-gold-dark sm:text-[104px]">404</p>
        <h1 className="mt-4 max-w-xl text-balance font-display text-[36px] leading-[1.05] sm:text-[44px]">
          This path doesn’t lead anywhere yet.
        </h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
          The page you’re looking for may have moved. Let’s get you back to solid ground.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary">
            Back to home
          </Link>
          <Link to="/properties" className="btn btn-outline">
            Browse land
          </Link>
        </div>
      </div>
    </section>
  );
}
