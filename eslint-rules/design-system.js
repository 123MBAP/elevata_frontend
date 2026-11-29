/**
 * Local ESLint rule: keep Tailwind classes on the Elevata design system.
 * See DESIGN_SYSTEM.md for the tokens to use instead.
 *
 * Checks every string literal and template-literal chunk (className strings,
 * cn()/clsx() arguments, class maps…) for off-system utilities.
 */

const CHECKS = [
  {
    // bg-[#2998d6], hover:text-[#181818], border-[#e0e0e0]/50 …
    re: /\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|accent|decoration|placeholder|caret)-\[#[0-9a-fA-F]{3,8}\]/g,
    message: (m) => `Hard-coded colour "${m}". Use a token (bg-brand, text-ink, border-line, bg-success-soft…).`,
  },
  {
    re: /\btext-\[\d+(?:\.\d+)?px\]/g,
    message: (m) => `Ad-hoc text size "${m}". Use text-xs (smallest), text-sm, text-base…`,
  },
  {
    re: /\b(?:bg|text|border|ring|divide|placeholder|from|to|via)-gray-\d{2,3}\b/g,
    message: (m) => `"${m}" — neutrals are slate only. Use slate-* or ink/body/muted/line/surface.`,
  },
  {
    re: /\b(?:bg|text|border|ring|divide|from|to|via)-red-\d{2,3}\b/g,
    message: (m) => `"${m}" — use the danger tokens (bg-danger, text-danger, bg-danger-soft…).`,
  },
  {
    re: /\b(?:bg|text|border|ring|divide|from|to|via)-blue-\d{2,3}\b/g,
    message: (m) => `"${m}" — use the brand tokens (bg-brand, text-brand, bg-brand-soft…).`,
  },
  {
    re: /\brounded(?:-[tblrse]{1,2})?-\[\d+px\]/g,
    message: (m) => `Ad-hoc radius "${m}". Use rounded-lg (controls), rounded-xl (cards), rounded-2xl (modals).`,
  },
  {
    re: /\bfont-(?:black|extrabold)\b/g,
    message: (m) => `"${m}" — the heaviest weight is font-bold.`,
  },
];

export default {
  rules: {
    'no-off-system-classes': {
      meta: {
        type: 'suggestion',
        docs: { description: 'Disallow Tailwind classes outside the Elevata design system' },
        schema: [],
      },
      create(context) {
        const check = (node, text) => {
          if (typeof text !== 'string' || text.length < 4) return;
          for (const { re, message } of CHECKS) {
            re.lastIndex = 0;
            let m;
            while ((m = re.exec(text))) context.report({ node, message: message(m[0]) });
          }
        };
        return {
          Literal: (node) => check(node, node.value),
          TemplateElement: (node) => check(node, node.value.cooked ?? node.value.raw),
        };
      },
    },
  },
};
