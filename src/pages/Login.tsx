import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DEMO_PASSWORD } from '../data/seed';
import { api } from '../lib/api';
import { friendlyAuthError, isEmailValid, sanitizeNext } from '../lib/format';
import type { Profile, UserRole } from '../types';

function destinationFor(role: UserRole): string {
  if (role === 'admin') return '/admin';
  if (role === 'owner') return '/dashboard';
  return '/';
}

const DEMO_ACCOUNTS = [
  { role: 'Owner', email: 'owner@soilsync.com', note: 'Manage listings & inquiries' },
  { role: 'Admin', email: 'admin@soilsync.com', note: 'Review & approve listings' },
  { role: 'Buyer', email: 'buyer@soilsync.com', note: 'Browse, save & inquire' },
];

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = sanitizeNext(searchParams.get('next'));
  const { user, initializing, signIn } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoBusy, setDemoBusy] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Sign In — SoilSync';
  }, []);

  useEffect(() => {
    if (!initializing && user) {
      navigate(next || destinationFor(user.role), { replace: true });
    }
  }, [user, initializing, next, navigate]);

  const finishSignIn = (profile: Profile, greeting = true) => {
    if (greeting) showToast(`Welcome back, ${profile.full_name.split(' ')[0] || 'friend'}.`);
    navigate(next || destinationFor(profile.role), { replace: true });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!isEmailValid(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setSubmitting(true);
    try {
      const profile = await signIn(email, password);
      finishSignIn(profile);
    } catch (err) {
      setError(err instanceof Error ? friendlyAuthError(err.message) : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (demoEmail: string) => {
    setError(null);
    setDemoBusy(demoEmail);
    try {
      const profile = await signIn(demoEmail, DEMO_PASSWORD);
      finishSignIn(profile);
    } catch (err) {
      setError(err instanceof Error ? friendlyAuthError(err.message) : 'Unable to sign in.');
    } finally {
      setDemoBusy(null);
    }
  };

  const registerHref = next ? `/register?next=${encodeURIComponent(next)}` : '/register';

  return (
    <AuthShell
      image="/images/golden-field.webp"
      eyebrow="SoilSync"
      headline="Ground for what comes next."
      subline="Sign in to manage your listings, follow up on inquiries, and keep your shortlisted parcels in one calm place."
    >
      <div className="w-full max-w-[430px]">
        <span className="eyebrow">Welcome back</span>
        <h1 className="mt-4 font-display text-[40px] leading-[1.03] tracking-[-0.008em] sm:text-[44px]">
          Sign in to <em className="italic text-gold-dark">SoilSync</em>.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Enter your details to access your dashboard and saved land.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-3.5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[10px] border border-[#e9cbc3] bg-[#f8eae6] px-3.5 py-3 text-[13px] leading-relaxed text-danger"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>{error}</p>
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="field-label">
              Email address
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="field h-12 pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="field-label">
              Password
            </label>
            <div className="relative">
              <Lock
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="field h-12 px-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
              >
                {showPassword ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting || demoBusy !== null} className="btn btn-primary mt-2 h-12 w-full">
            {submitting ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight size={15} aria-hidden="true" />
            )}
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {!api.isRemote && (
          <div className="mt-6">
            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-[0.17em] text-muted">
                Or explore with a demo account
              </span>
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
            </div>

            <div className="mt-3 overflow-hidden rounded-[18px] border border-line bg-paper">
              {DEMO_ACCOUNTS.map((account, index) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => handleDemoSignIn(account.email)}
                  disabled={demoBusy !== null || submitting}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-200 hover:bg-sand/60 disabled:cursor-wait disabled:opacity-70 ${
                    index > 0 ? 'border-t border-line' : ''
                  }`}
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2">
                      <span className="text-[13px] font-semibold text-ink">{account.role}</span>
                      <span className="text-[11.5px] text-muted">{account.email}</span>
                    </span>
                    <span className="mt-0.5 block text-[11.5px] text-muted">{account.note}</span>
                  </span>
                  {demoBusy === account.email ? (
                    <Loader2 size={15} className="shrink-0 animate-spin text-gold-dark" aria-hidden="true" />
                  ) : (
                    <ChevronRight size={16} className="shrink-0 text-gold-dark" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-center text-[11.5px] text-muted">
              One click signs you in. Password for all demo accounts:{' '}
              <span className="font-semibold text-ink-soft">soilsync123</span>
            </p>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          New to SoilSync?{' '}
          <Link
            to={registerHref}
            className="font-semibold text-ink underline decoration-gold/60 underline-offset-4 transition-colors hover:text-gold-dark"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
