import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import voltaleLogo from '../images/voltale.png';
import { cn } from '../../lib/utils';
/** "Powered by VOLTALE LTD" link to the parent company's site. */
export default function PoweredBy({ className }) {
    return (_jsxs("a", { href: "https://www.voltaleltd.com", target: "_blank", rel: "noopener noreferrer", className: cn('inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-ink', className), children: ["Powered by", _jsx("img", { src: voltaleLogo, alt: "", className: "size-4 object-contain" }), _jsx("span", { className: "font-semibold tracking-wide text-ink", children: "VOLTALE LTD" })] }));
}
