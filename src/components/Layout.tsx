import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Footer from './Footer';
import Header from './Header';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      const timer = window.setTimeout(() => {
        const target = document.getElementById(id);
        if (target) {
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        }
      }, 90);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    return undefined;
    // Only pathname and hash changes scroll the page; filter changes on the
    // listings page keep the visitor's current position in the results.
  }, [pathname, hash]);

  return null;
}

export default function Layout() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isAuth = location.pathname === '/login' || location.pathname === '/register';
  const isListLand = location.pathname === '/list-land';
  const hideFooter = isAuth;
  const overlayHeader = isHome || isAuth || isListLand;

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollManager />
      <Header />
      <main className={`flex-1 ${overlayHeader ? '' : 'pt-[68px]'}`}>
        <Outlet />
      </main>
      {!hideFooter && <Footer />}
    </div>
  );
}
