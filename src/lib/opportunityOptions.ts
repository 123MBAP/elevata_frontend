/** Credit history the lender expects from the business. */
export const CREDIT_HISTORY_OPTIONS = [
  { value: 'not_checked', label: 'No credit history check' },
  { value: 'clean_record', label: 'Clean credit record (no current arrears or defaults)' },
  { value: 'no_recent_default', label: 'No loan default in the last 12 months' },
  { value: 'assessed', label: 'Assessed case by case by the lender' }
] as const;
