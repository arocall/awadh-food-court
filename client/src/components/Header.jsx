import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BRAND } from '../config/brand';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const dashboardPath = user?.role === 'admin' ? '/admin' : '/dashboard';
  const isOnDashboard =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/dashboard');

  return (
    <header className="sticky top-0 z-40 border-b border-royal-border/80 bg-[#091324]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link to="/" className="group flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-royal-gold/40 bg-[#062f65] p-0.5">
            <img
              src={BRAND.emblemSrc}
              alt={`${BRAND.name} Emblem`}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0 leading-tight">
            <span className="font-brand block truncate text-sm font-semibold tracking-wider text-slate-50 sm:text-base">
              {BRAND.name}
            </span>
            <span className="block truncate text-[10px] font-medium uppercase tracking-[0.18em] text-royal-gold">
              {BRAND.courtTitle} • {BRAND.city}
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2">
          {isOnDashboard && (
            <Link
              to="/"
              className="rounded-lg border border-royal-border px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-royal-gold/50 hover:text-white"
            >
              Stalls
            </Link>
          )}

          {user ? (
            <>
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-lg border border-royal-gold/40 bg-royal-gold/10 px-2.5 py-1.5 text-xs font-semibold text-royal-gold-light transition hover:bg-royal-gold/20"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {user.role === 'admin' ? 'Admin' : 'My Stall'}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1 rounded-lg border border-royal-border px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-red-400/50 hover:bg-red-500/15 hover:text-red-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-royal-border bg-royal-cream px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-royal-gold/60 hover:text-royal-gold-light"
              aria-label="Stall and Admin Login"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
