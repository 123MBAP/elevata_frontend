import { Link } from 'react-router-dom';
import { ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { personNameOf } from '../../lib/navigation';
import { useBackTarget } from '../../lib/useBackTarget';
import logo from '../images/elevata.png';

/** App header: logo and title on the left, the user's name (opens Profile) and sign out on the right. */
export default function AppHeader({ showBack }: { showBack: boolean }) {
  const { user, logout } = useAuth();
  const back = useBackTarget();
  const name = personNameOf(user);
  const initials = name.split(' ').filter(Boolean).map((n) => n[0]).slice(0, 2).join('').toUpperCase();

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-300 bg-white px-2 sm:px-4">
      {/* Phones have no side rail, so the back button sits here. */}
      {showBack && (
        <Link
          to={back.to}
          title={back.label}
          aria-label={back.label}
          className="-ml-2 flex h-full w-12 shrink-0 items-center justify-center bg-brand text-white transition hover:bg-brand-strong sm:-ml-4 md:hidden"
        >
          <ArrowLeft className="size-7" />
        </Link>
      )}
      <Link to="/quick-actions" className="flex shrink-0 items-center gap-2">
        <img src={logo} alt="" className="size-9 object-contain" />
        <span className="font-heading text-base font-bold tracking-wide text-brand-strong sm:text-lg">ELEVATA</span>
      </Link>
      <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
        <Link to="/profile" title="Profile" className="flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-surface sm:px-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-strong text-xs font-bold text-white">{initials}</span>
          <span className="truncate text-sm font-semibold text-ink">{name}</span>
        </Link>
        <button
          type="button"
          onClick={() => logout()}
          title="Sign out"
          aria-label="Sign out"
          className="flex size-10 shrink-0 items-center justify-center rounded-lg text-body transition hover:bg-danger-soft hover:text-danger"
        >
          <LogOut className="size-5" />
        </button>
      </div>
    </header>
  );
}
