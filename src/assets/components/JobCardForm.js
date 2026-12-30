import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatRWF } from '../../lib/mockData';
import { RECEIVABLE_COLLECTED } from '../../lib/receivables';
import { toLocalInputDate } from '../../lib/ledgerClassification';
/**
 * Simple job form for repair, maintenance and installation businesses.
 *
 * The customer is charged one total fee. Consumables used are taken out of
 * stock (saved as zero-priced part lines, so only their cost counts), and the
 * labour on the job is kept with the job for reference.
 */
const WORK_TYPES = ['Repair', 'Maintenance', 'System installation'];
const PAYMENT_METHODS = ['Cash', 'Mobile Money', 'Bank Transfer', 'Cheque'];
const rowId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const newConsumable = () => ({ id: rowId(), productId: '', quantity: '1' });
const newLabour = () => ({ id: rowId(), name: '', hours: '', fee: '' });
export default function JobCardForm({ formId, subType, onSubmittingChange, onSaved, onError }) {
    const { activeSme, products, recordSaleTransaction, addCashIn } = useApp();
    const [workType, setWorkType] = useState(WORK_TYPES[0]);
    const [workDone, setWorkDone] = useState('');
    const [jobDate, setJobDate] = useState(() => toLocalInputDate());
    const [consumables, setConsumables] = useState([]);
    const [fee, setFee] = useState('');
    const [labour, setLabour] = useState([]);
    const [customer, setCustomer] = useState('');
    const [phone, setPhone] = useState('');
    const [location, setLocation] = useState('');
    const [payment, setPayment] = useState('paid');
    const [amountPaid, setAmountPaid] = useState('');
    const [method, setMethod] = useState('Cash');
    const [transactionRef, setTransactionRef] = useState('');
    const [invoiceRef, setInvoiceRef] = useState('');
    const [saving, setSaving] = useState(false);
    const total = Number(fee) || 0;
    const paidNow = payment === 'paid' ? total : payment === 'partial' ? Number(amountPaid) || 0 : 0;
    const labourCost = labour.reduce((sum, l) => sum + (Number(l.fee) || 0), 0);
    const labourHours = labour.reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
    const updateConsumable = (id, patch) => setConsumables((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    const updateLabour = (id, patch) => setLabour((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    const reset = () => {
        setWorkType(WORK_TYPES[0]);
        setWorkDone('');
        setJobDate(toLocalInputDate());
        setConsumables([]);
        setFee('');
        setLabour([]);
        setCustomer('');
        setPhone('');
        setLocation('');
        setPayment('paid');
        setAmountPaid('');
        setMethod('Cash');
        setTransactionRef('');
        setInvoiceRef('');
    };
    const setBusy = (busy) => {
        setSaving(busy);
        onSubmittingChange(busy);
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!workDone.trim())
            return onError('Describe the work done.');
        if (!customer.trim())
            return onError('Enter the customer name.');
        if (!(total > 0))
            return onError('Enter the total fee for this job.');
        if (payment === 'partial' && !(paidNow > 0 && paidNow < total)) {
            return onError(`The amount paid must be more than 0 and less than the total fee of ${formatRWF(total)}.`);
        }
        const used = consumables.filter((c) => c.productId && Number(c.quantity) > 0);
        for (const c of used) {
            const p = products.find((x) => x.id === c.productId);
            if (p && Number(c.quantity) > Number(p.stockQuantity || 0)) {
                return onError(`Only ${p.stockQuantity} ${p.unit} of ${p.name} left in stock.`);
            }
        }
        const workers = labour.filter((l) => l.name.trim() || Number(l.fee) > 0 || Number(l.hours) > 0);
        const labourText = workers
            .map((l) => [l.name.trim() || 'Worker', Number(l.hours) > 0 ? `${l.hours} h` : null, Number(l.fee) > 0 ? formatRWF(Number(l.fee)) : null].filter(Boolean).join(' · '))
            .join('; ');
        const details = {
            model: 'job_card',
            ...(subType ? { subType } : {}),
            workType,
            workDone: workDone.trim(),
            ...(location.trim() ? { location: location.trim() } : {}),
            ...(labourText ? { labour: labourText.slice(0, 300) } : {}),
            ...(labourCost > 0 ? { labourCost } : {}),
            ...(labourHours > 0 ? { labourHours } : {}),
            ...(transactionRef.trim() && payment !== 'unpaid' ? { transactionRef: transactionRef.trim() } : {})
        };
        try {
            setBusy(true);
            const sale = await recordSaleTransaction({
                customer: customer.trim(),
                customerContact: phone.trim() || undefined,
                invoiceNumber: invoiceRef.trim() || undefined,
                // Anything not paid in full is owed by the customer; a part payment is linked to it below.
                paymentStatus: payment === 'paid' ? 'Completed' : 'Pending',
                paymentMethod: payment === 'paid' ? method : 'Credit / Receivable',
                date: jobDate,
                notes: location.trim() ? `Location: ${location.trim()}` : undefined,
                details,
                items: [
                    { productName: `${workType}: ${workDone.trim()}`.slice(0, 190), unit: 'job', quantity: 1, unitPrice: total, details: { lineType: 'labour' } },
                    ...used.map((c) => {
                        const p = products.find((x) => x.id === c.productId);
                        return { productId: p.id, productName: p.name, unit: p.unit || 'pcs', quantity: Number(c.quantity), unitPrice: 0, details: { lineType: 'part' } };
                    })
                ]
            });
            if (payment === 'partial' && activeSme) {
                try {
                    await addCashIn(activeSme.id, {
                        amount: paidNow,
                        source: customer.trim(),
                        reason: RECEIVABLE_COLLECTED,
                        category: RECEIVABLE_COLLECTED,
                        paymentMethod: method,
                        date: jobDate,
                        metadata: {
                            saleId: sale.id,
                            invoiceNumber: sale.invoiceNumber || invoiceRef.trim() || undefined,
                            reference: transactionRef.trim() || undefined
                        }
                    });
                }
                catch {
                    onError(`The job was saved, but the ${formatRWF(paidNow)} payment was not. Record it from the ledger with "Receive payment".`);
                    reset();
                    return;
                }
            }
            onSaved(payment === 'paid'
                ? `Job for ${customer.trim()} saved: ${formatRWF(total)} paid.`
                : payment === 'partial'
                    ? `Job for ${customer.trim()} saved: ${formatRWF(paidNow)} paid, ${formatRWF(total - paidNow)} still owed.`
                    : `Job for ${customer.trim()} saved: ${formatRWF(total)} still owed.`);
            reset();
        }
        catch (err) {
            onError(err instanceof Error && err.message ? err.message : 'Failed to save the job. Nothing was recorded.');
        }
        finally {
            setBusy(false);
        }
    };
    const th = 'py-2 px-3 text-left';
    const cellInput = 'accounting-input w-full !h-9 !min-h-9 text-sm';
    return (_jsxs("form", { id: formId, onSubmit: handleSubmit, className: "space-y-4", children: [_jsxs("div", { className: "ebm-form", "data-title": "Job", children: [_jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Work type ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("select", { value: workType, onChange: (e) => setWorkType(e.target.value), className: "accounting-select w-full", children: WORK_TYPES.map((w) => (_jsx("option", { value: w, children: w }, w))) })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Work done ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("textarea", { rows: 2, value: workDone, onChange: (e) => setWorkDone(e.target.value), placeholder: workType === 'System installation' ? 'e.g. Installed 3 kW solar system with 2 batteries' : 'e.g. Replaced compressor relay and recharged gas', required: true, className: "accounting-textarea w-full" })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Date ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("input", { type: "date", value: jobDate, onChange: (e) => setJobDate(e.target.value), required: true, className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Total fee (FRW) ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("input", { type: "number", min: "0", step: "any", value: fee, onChange: (e) => setFee(e.target.value), placeholder: "What the customer pays for the job", required: true, className: "accounting-input w-full font-mono" })] })] }), _jsxs("div", { className: "ebm-items", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "accounting-label font-bold text-slate-800", children: "Consumables used (taken out of stock)" }), _jsxs("button", { type: "button", onClick: () => setConsumables((r) => [...r, newConsumable()]), className: "flex items-center gap-1 text-xs font-semibold text-info hover:text-info-hover", children: [_jsx(Plus, { className: "h-3.5 w-3.5" }), " Add consumable"] })] }), consumables.length > 0 && (_jsx("div", { className: "ebm-table overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse text-xs", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-300 bg-slate-100 text-xs font-bold uppercase tracking-wider text-body", children: [_jsx("th", { className: `${th} min-w-[220px]`, children: "Consumable" }), _jsx("th", { className: `${th} w-32`, children: "Quantity" }), _jsx("th", { className: `${th} w-14 text-center`, children: "Remove" })] }) }), _jsx("tbody", { className: "divide-y divide-line bg-white", children: consumables.map((row) => {
                                        const p = products.find((x) => x.id === row.productId);
                                        return (_jsxs("tr", { children: [_jsx("td", { className: "px-2 py-2", children: _jsxs("select", { value: row.productId, onChange: (e) => updateConsumable(row.id, { productId: e.target.value }), className: cellInput, children: [_jsx("option", { value: "", children: "Select a consumable" }), products.map((x) => (_jsxs("option", { value: x.id, children: [x.name, " (", x.stockQuantity, " ", x.unit, " in stock)"] }, x.id)))] }) }), _jsx("td", { className: "px-2 py-2", children: _jsxs("div", { className: "flex items-center gap-1.5", children: [_jsx("input", { type: "number", min: "0", step: "any", value: row.quantity, onChange: (e) => updateConsumable(row.id, { quantity: e.target.value }), className: `${cellInput} font-mono` }), p && _jsx("span", { className: "text-slate-500", children: p.unit })] }) }), _jsx("td", { className: "px-2 py-2 text-center", children: _jsx("button", { type: "button", onClick: () => setConsumables((r) => r.filter((x) => x.id !== row.id)), className: "rounded p-1 text-slate-400 hover:text-rose-600", "aria-label": "Remove consumable", children: _jsx(Trash2, { className: "h-3.5 w-3.5" }) }) })] }, row.id));
                                    }) })] }) }))] }), _jsxs("div", { className: "ebm-items", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "accounting-label font-bold text-slate-800", children: "Labour" }), _jsxs("button", { type: "button", onClick: () => setLabour((r) => [...r, newLabour()]), className: "flex items-center gap-1 text-xs font-semibold text-info hover:text-info-hover", children: [_jsx(Plus, { className: "h-3.5 w-3.5" }), " Add worker"] })] }), labour.length > 0 && (_jsx("div", { className: "ebm-table overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse text-xs", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-300 bg-slate-100 text-xs font-bold uppercase tracking-wider text-body", children: [_jsx("th", { className: `${th} min-w-[180px]`, children: "Worker" }), _jsx("th", { className: `${th} w-28`, children: "Time (hours)" }), _jsx("th", { className: `${th} w-36`, children: "Fee (FRW)" }), _jsx("th", { className: `${th} w-14 text-center`, children: "Remove" })] }) }), _jsx("tbody", { className: "divide-y divide-line bg-white", children: labour.map((row) => (_jsxs("tr", { children: [_jsx("td", { className: "px-2 py-2", children: _jsx("input", { value: row.name, onChange: (e) => updateLabour(row.id, { name: e.target.value }), placeholder: "e.g. Jean (technician)", className: cellInput }) }), _jsx("td", { className: "px-2 py-2", children: _jsx("input", { type: "number", min: "0", step: "any", value: row.hours, onChange: (e) => updateLabour(row.id, { hours: e.target.value }), className: `${cellInput} font-mono` }) }), _jsx("td", { className: "px-2 py-2", children: _jsx("input", { type: "number", min: "0", step: "any", value: row.fee, onChange: (e) => updateLabour(row.id, { fee: e.target.value }), className: `${cellInput} font-mono` }) }), _jsx("td", { className: "px-2 py-2 text-center", children: _jsx("button", { type: "button", onClick: () => setLabour((r) => r.filter((x) => x.id !== row.id)), className: "rounded p-1 text-slate-400 hover:text-rose-600", "aria-label": "Remove worker", children: _jsx(Trash2, { className: "h-3.5 w-3.5" }) }) })] }, row.id))) })] }) }))] }), _jsxs("div", { className: "ebm-form", "data-title": "Customer details", children: [_jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Customer name ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("input", { value: customer, onChange: (e) => setCustomer(e.target.value), placeholder: "e.g. Kigali Heights Ltd", required: true, className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Phone" }), _jsx("input", { type: "tel", value: phone, onChange: (e) => setPhone(e.target.value), placeholder: "e.g. 078 000 0000", className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Location" }), _jsx("input", { value: location, onChange: (e) => setLocation(e.target.value), placeholder: "e.g. Kimihurura, KG 7 Ave", className: "accounting-input w-full" })] })] }), _jsxs("div", { className: "ebm-form", "data-title": "Payment", children: [_jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Status" }), _jsxs("select", { value: payment, onChange: (e) => setPayment(e.target.value), className: "accounting-select w-full", children: [_jsx("option", { value: "paid", children: "Paid completely" }), _jsx("option", { value: "partial", children: "Partially paid" }), _jsx("option", { value: "unpaid", children: "No payment yet" })] })] }), payment === 'partial' && (_jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Amount paid (FRW) ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("input", { type: "number", min: "0", step: "any", value: amountPaid, onChange: (e) => setAmountPaid(e.target.value), placeholder: total > 0 ? `Less than ${total.toLocaleString()}` : 'e.g. 50000', required: true, className: "accounting-input w-full font-mono" })] })), payment !== 'unpaid' && (_jsxs(_Fragment, { children: [_jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Payment method" }), _jsx("select", { value: method, onChange: (e) => setMethod(e.target.value), className: "accounting-select w-full", children: PAYMENT_METHODS.map((m) => (_jsx("option", { value: m, children: m }, m))) })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Transaction ref (optional)" }), _jsx("input", { value: transactionRef, onChange: (e) => setTransactionRef(e.target.value), placeholder: "e.g. MoMo ID 1234567890", className: "accounting-input w-full" })] })] })), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Invoice ref (optional)" }), _jsx("input", { value: invoiceRef, onChange: (e) => setInvoiceRef(e.target.value), placeholder: "Leave blank to number it automatically", className: "accounting-input w-full" })] })] }), _jsxs("div", { className: "ebm-totalbar flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-x-5 gap-y-1", children: [_jsxs("span", { className: "text-xs font-semibold uppercase text-slate-500", children: ["Total fee ", _jsx("span", { className: "ml-1 font-mono text-lg font-bold normal-case text-emerald-700", children: formatRWF(total) })] }), payment !== 'paid' && total > 0 && (_jsxs("span", { className: "text-xs font-semibold uppercase text-slate-500", children: ["Still owed ", _jsx("span", { className: "ml-1 font-mono text-base font-bold normal-case text-amber-700", children: formatRWF(Math.max(0, total - paidNow)) })] }))] }), _jsxs("div", { className: "flex items-center gap-2 self-end sm:self-auto", children: [_jsxs("button", { type: "submit", disabled: saving, className: "accounting-btn-primary", children: [_jsx(Check, { className: "h-4 w-4" }), _jsx("span", { children: saving ? 'Saving...' : 'Save' })] }), _jsxs("button", { type: "button", onClick: reset, className: "accounting-btn-secondary", children: [_jsx(X, { className: "h-4 w-4" }), _jsx("span", { children: "Clear" })] })] })] })] }));
}
