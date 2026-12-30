import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SHOW_FULL_SIDEBAR } from '../../lib/navigation';

interface BackToQuickActionsProps {
  /** `dark` sits on the blue title bars, `light` on white headers. */
  variant?: 'dark' | 'light';
}

/** Back button placed inside a page's own title bar; always returns to Quick Actions. */
export default function BackToQuickActions({ variant = 'dark' }: BackToQuickActionsProps) {
  const navigate = useNavigate();
  // The slim sidebar already has the back button.
  if (!SHOW_FULL_SIDEBAR) return null;
  const tone =
    variant === 'dark'
      ? 'bg-white/15 text-white hover:bg-white hover:text-brand-strong'
      : 'border border-line bg-white text-body hover:border-brand hover:text-brand-strong';

  return (
    <button
      type="button"
      onClick={() => navigate('/quick-actions')}
      title="Back to quick actions"
      aria-label="Back to quick actions"
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-md transition ${tone}`}
    >
      <ArrowLeft className="h-5 w-5" />
    </button>
  );
}
