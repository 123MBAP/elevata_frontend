import { twMerge } from "tailwind-merge";

/**
 * Join class names; later Tailwind classes win over earlier conflicting ones,
 * so `className` passed to a shared component reliably overrides its defaults.
 */
export function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(inputs.filter(Boolean).join(" "));
}
