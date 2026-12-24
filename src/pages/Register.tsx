import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Home,
  Loader2,
  Lock,
  Mail,
  Search,
  User,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { friendlyAuthError, isEmailValid, sanitizeNext } from '../lib/format';
import type { UserRole } from '../types';

function destinationFor(role: UserRole): string {
  if (role === 'admin') return '/admin';
  if (role === 'owner') return '/dashboard';
  return '/';
}

const INTENTS = [
  {
    value: 'user' as const,
    title: 'I’m looking for land',
    description: 'Save parcels and message owners.',
    icon: Search,
  },
  {
    value: 'owner' as const,
    title: 'I want to list land',
    description: 'Publish and manage your listings.',
    icon: Home,
  },
];

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = sanitizeNext(searchParams.get('next'));
  const { user, initializing, signUp } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'user' | 'owner'>('user');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  useEffect(() => {
    document.title = 'Create an Account — SoilSync';
  }, []);

  useEffect(() => {
    if (!initializing && user && !needsConfirmation) {
      navigate(next || destinationFor(user.role), { replace: true });
    }
  }, [user, initializing, next, navigate, needsConfirmation]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isEmailValid(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Your password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
      if (result.needsConfirmation) {
        setNeedsConfirmation(true);
        return;
      }
      if (result.profile) {
        showToast('Welcome to SoilSync. Your account is ready.');
        navigate(next || destinationFor(result.profile.role), { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? friendlyAuthError(err.message) : 'Unable to create your account.');
    } finally {
      setSubmitting(false);
    }
  };

  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : '/login';

  return (
    <AuthShell
      image="/images/big-tree.webp"
      eyebrow="Join SoilSync"
      headline="The land is the beginning."
      subline="Create an account to shortlist parcels, speak directly with owners, and list your own land in minutes."
    >
      <div className="w-full max-w-[460px]">
        {needsConfirmation ? (
          <div>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-gold-dark">
              <Mail size={21} aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-display text-[40px] leading-[1.03] tracking-[-0.008em]">
              Check your inbox.
            </h1>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-muted">
              We sent a confirmation link to <span className="font-semibold text-ink">{email}</span>.
              Open it to activate your SoilSync account, then sign in.
            </p>
            <Link to={loginHref} className="btn btn-primary mt-7">
              Go to sign in
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <span className="eyebrow">Create an account</span>
            <h1 className="mt-4 font-display text-[40px] leading-[1.03] tracking-[-0.008em] sm:text-[44px]">
              Start your land journey.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              It takes less than a minute. No listing fees, no obligations.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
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
                <label htmlFor="register-name" className="field-label">
                  Full name
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Jordan Ellis"
                    className="field h-12 pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="register-email" className="field-label">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="register-email"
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
                <label htmlFor="register-password" className="field-label">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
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

              <div>
                <p className="field-label">How will you use SoilSync?</p>
                <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Account type">
                  {INTENTS.map((intent) => {
                    const active = role === intent.value;
                    const Icon = intent.icon;
                    return (
                      <button
                        key={intent.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setRole(intent.value)}
                        className={`flex items-start gap-3 rounded-[18px] border p-3.5 text-left transition-all duration-300 ${
                          active
                            ? 'border-gold bg-paper shadow-[0_10px_24px_-20px_rgba(35,35,33,0.5)]'
                            : 'border-line bg-paper/60 hover:border-[#cfc7b9] hover:bg-paper'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                            active ? 'bg-gold/25 text-ink' : 'bg-sand text-muted'
                          }`}
                        >
                          <Icon size={15} aria-hidden="true" />
                        </span>
                        <span>
                          <span className="block text-[13px] font-semibold leading-snug text-ink">
                            {intent.title}
                          </span>
                          <span className="mt-1 block text-[11.5px] leading-snug text-muted">
                            {intent.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary mt-2 h-12 w-full"
              >
                {submitting ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight size={15} aria-hidden="true" />
                )}
                {submitting ? 'Creating account…' : 'Create account'}
              </button>

              <p className="text-center text-[11.5px] leading-relaxed text-muted">
                By creating an account you agree to SoilSync’s fair-use listing standards.
              </p>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              Already have an account?{' '}
              <Link
                to={loginHref}
                className="font-semibold text-ink underline decoration-gold/60 underline-offset-4 transition-colors hover:text-gold-dark"
              >
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </AuthShell>
  );
}
