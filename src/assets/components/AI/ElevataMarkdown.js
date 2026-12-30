import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export default function ElevataMarkdown({ content, isDark = true }) {
    if (!content)
        return null;
    // Split lines
    const lines = content.split('\n');
    const renderFormattedText = (text) => {
        // Process bold **text** and `code`
        const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
        return parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return (_jsx("strong", { className: isDark ? "font-bold text-white" : "font-semibold text-slate-900", children: part.slice(2, -2) }, index));
            }
            if (part.startsWith('`') && part.endsWith('`')) {
                return (_jsx("code", { className: `px-1.5 py-0.5 mx-0.5 rounded text-xs font-mono border ${isDark
                        ? "bg-slate-800/90 text-teal-300 border-slate-700"
                        : "bg-slate-100 text-brand-strong border-slate-200"}`, children: part.slice(1, -1) }, index));
            }
            return _jsx("span", { children: part }, index);
        });
    };
    return (_jsx("div", { className: `space-y-2 text-sm leading-relaxed font-sans ${isDark ? "text-slate-100" : "text-slate-700"}`, children: lines.map((line, idx) => {
            const trimmed = line.trim();
            // Empty line
            if (!trimmed) {
                return _jsx("div", { className: "h-1.5" }, idx);
            }
            // Heading 1 / 2 / 3
            if (trimmed.startsWith('### ')) {
                return (_jsxs("h4", { className: `text-sm font-bold mt-2 mb-1 flex items-center gap-1.5 ${isDark ? "text-white" : "text-slate-900"}`, children: [_jsx("span", { className: `w-1.5 h-1.5 rounded-full inline-block ${isDark ? "bg-teal-400" : "bg-brand"}` }), renderFormattedText(trimmed.replace('### ', ''))] }, idx));
            }
            if (trimmed.startsWith('## ')) {
                return (_jsx("h3", { className: `text-base font-bold mt-3 mb-1 pb-1 border-b ${isDark ? "text-white border-slate-800" : "text-slate-900 border-slate-100"}`, children: renderFormattedText(trimmed.replace('## ', '')) }, idx));
            }
            if (trimmed.startsWith('# ')) {
                return (_jsx("h2", { className: `text-lg font-bold mt-3 mb-1.5 ${isDark ? "text-white" : "text-slate-900"}`, children: renderFormattedText(trimmed.replace('# ', '')) }, idx));
            }
            // Bullet points
            if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
                const bulletText = trimmed.replace(/^[-*•]\s+/, '');
                return (_jsxs("div", { className: "flex items-start gap-2 pl-2", children: [_jsx("span", { className: `font-bold select-none ${isDark ? "text-teal-400" : "text-brand"}`, children: "\u2022" }), _jsx("div", { className: `flex-1 ${isDark ? "text-slate-100" : "text-slate-700"}`, children: renderFormattedText(bulletText) })] }, idx));
            }
            // Numbered list
            const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
            if (numMatch) {
                return (_jsxs("div", { className: "flex items-start gap-2 pl-2", children: [_jsxs("span", { className: `font-bold text-xs min-w-4 text-right pt-0.5 select-none ${isDark ? "text-teal-400" : "text-brand"}`, children: [numMatch[1], "."] }), _jsx("div", { className: `flex-1 ${isDark ? "text-slate-100" : "text-slate-700"}`, children: renderFormattedText(numMatch[2]) })] }, idx));
            }
            // Regular paragraph
            return (_jsx("p", { className: `my-1 ${isDark ? "text-slate-100" : "text-slate-700"}`, children: renderFormattedText(line) }, idx));
        }) }));
}
