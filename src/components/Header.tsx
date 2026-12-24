import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LayoutDashboard,
  ListPlus,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { initials } from '../lib/format';
import Logo from './Logo';

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { showToast } = useToast();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isHome = location.pathname === '/';
  const isAuth = location.pathname === '/login' || location.pathname === '/register';
  const isListLand = location.pathname === '/list-land';
  const solid = !(isHome || isAuth || isListLand) || scrolled || menuOpen;

  const searchParams = new URLSearchParams(location.search);
  const activeType = location.pathname === '/properties' ? searchParams.get('type') : null;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setUserOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!userOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setUserOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [userOpen]);

  const handleSignOut = async () => {
    try {
      await signOut();
      setMenuOpen(false);
      setUserOpen(false);
      showToast('You’ve been signed out.');
      navigate('/');
    } catch {
      showToast('We couldn’t sign you out. Please try again.', 'error');
    }
  };

  const navText = solid ? 'text-ink-soft hover:text-ink' : 'text-cream/85 hover:text-white';
  const navLinkClass = `nav-link transition-colors duration-300 ${navText}`;

  const desktopLinks = (
    <>
      <Link
        to="/properties?type=sale"
        className={navLinkClass}
        data-active={activeType === 'sale'}
      >
        Buy
      </Link>
      <Link
        to="/properties?type=rent"
        className={navLinkClass}
        data-active={activeType === 'rent'}
      >
        Rent
      </Link>
      <Link
        to="/#categories"
        className={navLinkClass}
        data-active={isHome && location.hash === '#categories'}
      >
        Property types
      </Link>
      <Link
        to="/#how-it-works"
        className={navLinkClass}
        data-active={isHome && location.hash === '#how-it-works'}
      >
        How it works
      </Link>
    </>
  );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-500 ${
        solid
          ? 'border-line bg-cream shadow-[0_1px_0_rgba(35,35,33,0.02)]'
          : 'border-transparent bg-transparent'
      }`}
    >
      <div
        className={`flex w-full items-center justify-between px-5 transition-[height] duration-500 ease-out sm:px-8 lg:px-12 xl:px-16 ${
          solid ? 'h-[68px]' : 'h-[86px]'
        }`}
      >
        <Logo light={!solid} />

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary navigation">
          {desktopLinks}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3.5">
          {user ? (
            <div className="relative hidden lg:block" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={userOpen}
                className={`flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2.5 transition-colors duration-300 ${
                  solid ? 'text-ink hover:bg-sand/70' : 'text-cream hover:bg-white/10'
                }`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-[11px] font-bold tracking-wide text-ink">
                  {initials(user.full_name)}
                </span>
                <span className="hidden max-w-[110px] truncate text-[13px] font-semibold xl:inline">
                  {user.full_name.split(' ')[0]}
                </span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-300 ${userOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {userOpen && (
                <div
                  role="menu"
                  className="soft-fade absolute right-0 top-[calc(100%+14px)] w-64 rounded-[20px] border border-line bg-paper p-2 shadow-menu"
                >
                  <div className="border-b border-line px-3 pb-3 pt-2">
                    <p className="truncate text-sm font-semibold text-ink">{user.full_name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <div className="pt-1.5">
                    <Link
                      to="/dashboard"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-sand/70 hover:text-ink"
                    >
                      <LayoutDashboard size={15} className="text-gold-dark" aria-hidden="true" />
                      Owner dashboard
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-sand/70 hover:text-ink"
                      >
                        <ShieldCheck size={15} className="text-gold-dark" aria-hidden="true" />
                        Admin console
                      </Link>
                    )}
                    <Link
                      to="/list-land"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-sand/70 hover:text-ink"
                    >
                      <ListPlus size={15} className="text-gold-dark" aria-hidden="true" />
                      List a property
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-medium text-ink-soft transition-colors hover:bg-sand/70 hover:text-ink"
                    >
                      <LogOut size={15} className="text-gold-dark" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className={`hidden text-[13px] font-semibold tracking-[0.02em] transition-colors duration-300 lg:inline-flex ${
                solid ? 'text-ink-soft hover:text-gold-dark' : 'text-cream/90 hover:text-white'
              }`}
            >
              Sign in
            </Link>
          )}

          <Link
            to="/list-land"
            className={`btn btn-sm hidden h-10 px-5 sm:inline-flex ${
              solid ? 'btn-primary' : 'btn-gold'
            }`}
          >
            List Your Land
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-300 lg:hidden ${
              solid
                ? 'border-line text-ink hover:border-gold'
                : 'border-white/30 text-cream hover:border-white/70'
            }`}
          >
            {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="soft-fade max-h-[calc(100vh-68px)] overflow-y-auto border-t border-line bg-cream lg:hidden">
          <div className="container-x flex flex-col py-4">
            <nav className="flex flex-col" aria-label="Mobile navigation">
              {[
                { to: '/properties?type=sale', label: 'Buy land' },
                { to: '/properties?type=rent', label: 'Rent land' },
                { to: '/#categories', label: 'Property types' },
                { to: '/#how-it-works', label: 'How it works' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="border-b border-line/70 py-3.5 text-[15px] font-medium text-ink transition-colors hover:text-gold-dark"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="mt-5">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-xs font-bold text-ink">
                      {initials(user.full_name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{user.full_name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      to="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="btn btn-outline btn-sm h-11"
                    >
                      Dashboard
                    </Link>
                    {user.role === 'admin' ? (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="btn btn-outline btn-sm h-11"
                      >
                        Admin console
                      </Link>
                    ) : (
                      <Link
                        to="/list-land"
                        onClick={() => setMenuOpen(false)}
                        className="btn btn-gold btn-sm h-11"
                      >
                        List your land
                      </Link>
                    )}
                  </div>
                  <div className="flex gap-2.5">
                    {user.role === 'admin' && (
                      <Link
                        to="/list-land"
                        onClick={() => setMenuOpen(false)}
                        className="btn btn-gold btn-sm h-11 flex-1"
                      >
                        List land
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="btn btn-outline btn-sm h-11 flex-1"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="btn btn-outline h-11"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/list-land"
                    onClick={() => setMenuOpen(false)}
                    className="btn btn-gold h-11"
                  >
                    List your land
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
