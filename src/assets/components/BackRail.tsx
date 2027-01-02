import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useBackTarget } from '../../lib/useBackTarget';

/** Slim sidebar holding only the back button (on phones it sits in AppHeader). */
export default function BackRail() {
  const back = useBackTarget();
  return (
    <aside className="hidden w-14 shrink-0 justify-center bg-header-deep pt-3 md:flex">
      <Link
        to={back.to}
        title={back.label}
        aria-label={back.label}
        className="flex h-32 w-11 items-center justify-center rounded-lg bg-brand text-white transition hover:bg-white hover:text-brand-strong"
      >
        <ArrowLeft className="size-7" />
      </Link>
    </aside>
  );
}
