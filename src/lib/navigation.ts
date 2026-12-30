import type { User } from '../context/AuthContext';

/**
 * Pages are opened from Quick Actions, like apps on a phone home screen, and the
 * sidebar only holds a back button. Set to true to bring back the full sidebar menu
 * (and the back buttons inside the pages' own title bars).
 */
export const SHOW_FULL_SIDEBAR: boolean = false;

/** Name shown for the signed-in person. */
export const personNameOf = (user: User | null): string =>
  user?.role === 'ADMIN'
    ? 'Administrator'
    : user?.role === 'FINANCIAL_INSTITUTION'
    ? user.financialInstitution?.representativeName || 'Banker'
    : user?.business?.ownerName || 'Business owner';
