import voltaleLogo from '../images/voltale.png';
import { cn } from '../../lib/utils';

/** "Powered by VOLTALE LTD" link to the parent company's site. */
export default function PoweredBy({ className }: { className?: string }) {
  return (
    <a
      href="https://www.voltaleltd.com"
      target="_blank"
      rel="noopener noreferrer"
      className={cn('inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-ink', className)}
    >
      Powered by
      <img src={voltaleLogo} alt="" className="size-4 object-contain" />
      <span className="font-semibold tracking-wide text-ink">VOLTALE LTD</span>
    </a>
  );
}
