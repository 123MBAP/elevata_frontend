import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link } from 'react-router-dom';
import { assetFieldLabel, saleModelConfig, visibleFields } from '../../lib/saleModels';
/**
 * The details block of a sale that depends on how the business earns money
 * (project & stage, rental period, job card, trip, exchange, commission).
 * Renders nothing for models that need no extra details.
 */
export default function SaleModelFields({ model, subType, values, onChange, footer, assets = [], suggestions = {} }) {
    const config = saleModelConfig(model);
    const assetLabel = assetFieldLabel(model, subType);
    // With a register, the vehicle is picked from it instead of typed.
    const fields = visibleFields(model, subType).filter((f) => !(assets.length > 0 && assetLabel && f.key === 'vehicleRef'));
    if (!config || fields.length === 0)
        return null;
    const pickAsset = (id) => {
        onChange('assetId', id);
        onChange('assetName', assets.find((a) => a.id === id)?.name || '');
    };
    return (_jsxs("div", { className: "ebm-form", "data-title": config.title, children: [assetLabel && assets.length > 0 && (_jsxs("div", { children: [_jsx("label", { className: "accounting-label", htmlFor: "sale-detail-asset", children: assetLabel }), _jsxs("select", { id: "sale-detail-asset", value: values.assetId || '', onChange: (e) => pickAsset(e.target.value), className: "accounting-select w-full", children: [_jsx("option", { value: "", children: "\u2014 Not linked to an asset \u2014" }), assets.map((a) => (_jsx("option", { value: a.id, children: a.name }, a.id)))] })] })), assetLabel && assets.length === 0 && (_jsxs("p", { className: "border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-xs text-slate-500", children: ["Add your vehicles, machines or properties under", ' ', _jsx(Link, { to: "/profile", className: "font-semibold text-info hover:underline", children: "Business Profile \u2192 Machinery & Equipment" }), ' ', "to see what each one earns and costs."] })), fields.map((f) => (_jsxs("div", { className: "contents", children: [_jsxs("div", { children: [_jsxs("label", { className: "accounting-label", htmlFor: `sale-detail-${f.key}`, title: f.help, children: [f.label, " ", f.required && _jsx("span", { className: "text-rose-600", children: "*" })] }), f.type === 'select' ? (_jsxs("select", { id: `sale-detail-${f.key}`, value: values[f.key] || '', onChange: (e) => onChange(f.key, e.target.value), required: f.required, className: "accounting-select w-full", children: [!f.required && _jsx("option", { value: "", children: "\u2014" }), (f.options || []).map((o) => (_jsx("option", { value: o, children: o }, o)))] })) : (_jsx("input", { id: `sale-detail-${f.key}`, type: f.type, inputMode: f.type === 'number' ? 'decimal' : undefined, min: f.type === 'number' ? 0 : undefined, step: f.type === 'number' ? 'any' : undefined, value: values[f.key] || '', onChange: (e) => onChange(f.key, e.target.value), placeholder: f.placeholder, required: f.required, list: suggestions[f.key]?.length ? `sale-detail-${f.key}-options` : undefined, className: "accounting-input w-full" })), suggestions[f.key]?.length ? (_jsx("datalist", { id: `sale-detail-${f.key}-options`, children: suggestions[f.key].map((v) => (_jsx("option", { value: v }, v))) })) : null] }), f.help && _jsx("p", { className: "border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-xs text-slate-500", children: f.help })] }, f.key))), footer] }));
}
