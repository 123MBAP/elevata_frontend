import { useLocation } from 'react-router-dom';

/** Where the back button goes: a ledger report returns to its activity, every other page to Quick Actions. */
export function useBackTarget() {
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  if (pathname === '/activities' && params.get('view') === 'report') {
    return { to: `/activities?tab=${encodeURIComponent(params.get('tab') || 'sales')}`, label: 'Back to activity' };
  }
  return { to: '/quick-actions', label: 'Back to quick actions' };
}
