import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
const sizeClasses = {
    xs: { dot: 'w-1 h-1', gap: 'gap-1', text: 'text-xs' },
    sm: { dot: 'w-1.5 h-1.5', gap: 'gap-1.5', text: 'text-xs' },
    md: { dot: 'w-2 h-2', gap: 'gap-2', text: 'text-xs' },
    lg: { dot: 'w-2.5 h-2.5', gap: 'gap-2.5', text: 'text-sm' },
    xl: { dot: 'w-3 h-3', gap: 'gap-3', text: 'text-base' },
};
export const ThreeDotsLoader = ({ size = 'md', color = 'bg-brand', text, textPosition = 'right', className = '', centered = false, overlay = false, }) => {
    const currentSize = sizeClasses[size] || sizeClasses.md;
    const dots = (_jsxs("div", { className: `inline-flex items-center ${currentSize.gap}`, "aria-label": "Loading", children: [_jsx("span", { className: `rounded-full animate-bounce shrink-0 ${currentSize.dot} ${color}`, style: { animationDelay: '-0.32s', animationDuration: '0.8s' } }), _jsx("span", { className: `rounded-full animate-bounce shrink-0 ${currentSize.dot} ${color}`, style: { animationDelay: '-0.16s', animationDuration: '0.8s' } }), _jsx("span", { className: `rounded-full animate-bounce shrink-0 ${currentSize.dot} ${color}`, style: { animationDelay: '0s', animationDuration: '0.8s' } })] }));
    const content = (_jsxs("div", { className: `inline-flex items-center ${textPosition === 'bottom' ? 'flex-col gap-2 text-center' : 'flex-row gap-2.5'} ${className}`, children: [dots, text && (_jsx("span", { className: `font-medium text-slate-600 tracking-normal ${currentSize.text}`, children: text }))] }));
    if (overlay) {
        return (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in duration-200", children: _jsx("div", { className: "bg-white/95 border border-slate-200 shadow-xl rounded-xl px-5 py-4 flex items-center gap-3", children: content }) }));
    }
    if (centered) {
        return (_jsx("div", { className: "w-full py-10 flex items-center justify-center", children: content }));
    }
    return content;
};
export default ThreeDotsLoader;
