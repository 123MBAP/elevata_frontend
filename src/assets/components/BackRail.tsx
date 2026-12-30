import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/** Slim sidebar holding only the back button to Quick Actions (on phones it sits in AppHeader). */
export default function BackRail() {
  return (
    <aside className="hidden w-14 shrink-0 justify-center bg-header-deep pt-3 md:flex">
      <Link
        to="/quick-actions"
        title="Back to quick actions"
        aria-label="Back to quick actions"
        className="flex h-32 w-11 items-center justify-center rounded-lg bg-brand text-white transition hover:bg-white hover:text-brand-strong"
      >
        <ArrowLeft className="size-7" />
      </Link>
    </aside>
  );
}
