import React, { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatRWF } from '../../lib/mockData';
import type { SaleDetails } from '../../lib/saleModels';
import { RECEIVABLE_COLLECTED } from '../../lib/receivables';
import { toLocalInputDate } from '../../lib/ledgerClassification';

/**
 * Simple job form for repair, maintenance and installation businesses.
 *
 * The customer is charged one total fee. Consumables used are taken out of
 * stock (saved as zero-priced part lines, so only their cost counts), and the
 * labour on the job is kept with the job for reference.
 */

const WORK_TYPES = ['Repair', 'Maintenance', 'System installation'] as const;

const PAYMENT_METHODS = ['Cash', 'Mobile Money', 'Bank Transfer', 'Cheque'];

type PaymentState = 'paid' | 'partial' | 'unpaid';

interface ConsumableRow {
  id: string;
  productId: string;
  quantity: string;
}

interface LabourRow {
  id: string;
  name: string;
  hours: string;
  fee: string;
}

interface JobCardFormProps {
  formId: string;
  subType?: string | null;
  onSubmittingChange: (busy: boolean) => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}

const rowId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const newConsumable = (): ConsumableRow => ({ id: rowId(), productId: '', quantity: '1' });
const newLabour = (): LabourRow => ({ id: rowId(), name: '', hours: '', fee: '' });

export default function JobCardForm({ formId, subType, onSubmittingChange, onSaved, onError }: JobCardFormProps) {
  const { activeSme, products, recordSaleTransaction, addCashIn } = useApp();

  const [workType, setWorkType] = useState<string>(WORK_TYPES[0]);
  const [workDone, setWorkDone] = useState('');
  const [jobDate, setJobDate] = useState(() => toLocalInputDate());
  const [consumables, setConsumables] = useState<ConsumableRow[]>([]);
  const [fee, setFee] = useState('');
  const [labour, setLabour] = useState<LabourRow[]>([]);

  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');

  const [payment, setPayment] = useState<PaymentState>('paid');
  const [amountPaid, setAmountPaid] = useState('');
  const [method, setMethod] = useState('Cash');
  const [transactionRef, setTransactionRef] = useState('');
  const [invoiceRef, setInvoiceRef] = useState('');

  const [saving, setSaving] = useState(false);

  const total = Number(fee) || 0;
  const paidNow = payment === 'paid' ? total : payment === 'partial' ? Number(amountPaid) || 0 : 0;
  const labourCost = labour.reduce((sum, l) => sum + (Number(l.fee) || 0), 0);
  const labourHours = labour.reduce((sum, l) => sum + (Number(l.hours) || 0), 0);

  const updateConsumable = (id: string, patch: Partial<ConsumableRow>) =>
    setConsumables((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const updateLabour = (id: string, patch: Partial<LabourRow>) => setLabour((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));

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

  const setBusy = (busy: boolean) => {
    setSaving(busy);
    onSubmittingChange(busy);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workDone.trim()) return onError('Describe the work done.');
    if (!customer.trim()) return onError('Enter the customer name.');
    if (!(total > 0)) return onError('Enter the total fee for this job.');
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

    const details: SaleDetails = {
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
            const p = products.find((x) => x.id === c.productId)!;
            return { productId: p.id, productName: p.name, unit: p.unit || 'pcs', quantity: Number(c.quantity), unitPrice: 0, details: { lineType: 'part' as const } };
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
        } catch {
          onError(`The job was saved, but the ${formatRWF(paidNow)} payment was not. Record it from the ledger with "Receive payment".`);
          reset();
          return;
        }
      }

      onSaved(
        payment === 'paid'
          ? `Job for ${customer.trim()} saved: ${formatRWF(total)} paid.`
          : payment === 'partial'
          ? `Job for ${customer.trim()} saved: ${formatRWF(paidNow)} paid, ${formatRWF(total - paidNow)} still owed.`
          : `Job for ${customer.trim()} saved: ${formatRWF(total)} still owed.`
      );
      reset();
    } catch (err) {
      onError(err instanceof Error && err.message ? err.message : 'Failed to save the job. Nothing was recorded.');
    } finally {
      setBusy(false);
    }
  };

  const th = 'py-2 px-3 text-left';
  const cellInput = 'accounting-input w-full !h-9 !min-h-9 text-sm';

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-4">
      {/* Job */}
      <div className="ebm-form" data-title="Job">
        <div>
          <label className="accounting-label">
            Work type <span className="text-rose-600">*</span>
          </label>
          <select value={workType} onChange={(e) => setWorkType(e.target.value)} className="accounting-select w-full">
            {WORK_TYPES.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="accounting-label">
            Work done <span className="text-rose-600">*</span>
          </label>
          <textarea
            rows={2}
            value={workDone}
            onChange={(e) => setWorkDone(e.target.value)}
            placeholder={workType === 'System installation' ? 'e.g. Installed 3 kW solar system with 2 batteries' : 'e.g. Replaced compressor relay and recharged gas'}
            required
            className="accounting-textarea w-full"
          />
        </div>
        <div>
          <label className="accounting-label">
            Date <span className="text-rose-600">*</span>
          </label>
          <input type="date" value={jobDate} onChange={(e) => setJobDate(e.target.value)} required className="accounting-input w-full" />
        </div>
        <div>
          <label className="accounting-label">
            Total fee (FRW) <span className="text-rose-600">*</span>
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            placeholder="What the customer pays for the job"
            required
            className="accounting-input w-full font-mono"
          />
        </div>
      </div>

      {/* Consumables */}
      <div className="ebm-items">
        <div className="flex items-center justify-between">
          <span className="accounting-label font-bold text-slate-800">Consumables used (taken out of stock)</span>
          <button type="button" onClick={() => setConsumables((r) => [...r, newConsumable()])} className="flex items-center gap-1 text-xs font-semibold text-info hover:text-info-hover">
            <Plus className="h-3.5 w-3.5" /> Add consumable
          </button>
        </div>
        {consumables.length > 0 && (
          <div className="ebm-table overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-100 text-xs font-bold uppercase tracking-wider text-body">
                  <th className={`${th} min-w-[220px]`}>Consumable</th>
                  <th className={`${th} w-32`}>Quantity</th>
                  <th className={`${th} w-14 text-center`}>Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-white">
                {consumables.map((row) => {
                  const p = products.find((x) => x.id === row.productId);
                  return (
                    <tr key={row.id}>
                      <td className="px-2 py-2">
                        <select value={row.productId} onChange={(e) => updateConsumable(row.id, { productId: e.target.value })} className={cellInput}>
                          <option value="">Select a consumable</option>
                          {products.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.name} ({x.stockQuantity} {x.unit} in stock)
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={row.quantity}
                            onChange={(e) => updateConsumable(row.id, { quantity: e.target.value })}
                            className={`${cellInput} font-mono`}
                          />
                          {p && <span className="text-slate-500">{p.unit}</span>}
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => setConsumables((r) => r.filter((x) => x.id !== row.id))}
                          className="rounded p-1 text-slate-400 hover:text-rose-600"
                          aria-label="Remove consumable"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Labour */}
      <div className="ebm-items">
        <div className="flex items-center justify-between">
          <span className="accounting-label font-bold text-slate-800">Labour</span>
          <button type="button" onClick={() => setLabour((r) => [...r, newLabour()])} className="flex items-center gap-1 text-xs font-semibold text-info hover:text-info-hover">
            <Plus className="h-3.5 w-3.5" /> Add worker
          </button>
        </div>
        {labour.length > 0 && (
          <div className="ebm-table overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-100 text-xs font-bold uppercase tracking-wider text-body">
                  <th className={`${th} min-w-[180px]`}>Worker</th>
                  <th className={`${th} w-28`}>Time (hours)</th>
                  <th className={`${th} w-36`}>Fee (FRW)</th>
                  <th className={`${th} w-14 text-center`}>Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-white">
                {labour.map((row) => (
                  <tr key={row.id}>
                    <td className="px-2 py-2">
                      <input value={row.name} onChange={(e) => updateLabour(row.id, { name: e.target.value })} placeholder="e.g. Jean (technician)" className={cellInput} />
                    </td>
                    <td className="px-2 py-2">
                      <input type="number" min="0" step="any" value={row.hours} onChange={(e) => updateLabour(row.id, { hours: e.target.value })} className={`${cellInput} font-mono`} />
                    </td>
                    <td className="px-2 py-2">
                      <input type="number" min="0" step="any" value={row.fee} onChange={(e) => updateLabour(row.id, { fee: e.target.value })} className={`${cellInput} font-mono`} />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => setLabour((r) => r.filter((x) => x.id !== row.id))}
                        className="rounded p-1 text-slate-400 hover:text-rose-600"
                        aria-label="Remove worker"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer */}
      <div className="ebm-form" data-title="Customer details">
        <div>
          <label className="accounting-label">
            Customer name <span className="text-rose-600">*</span>
          </label>
          <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="e.g. Kigali Heights Ltd" required className="accounting-input w-full" />
        </div>
        <div>
          <label className="accounting-label">Phone</label>
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 078 000 0000" className="accounting-input w-full" />
        </div>
        <div>
          <label className="accounting-label">Location</label>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Kimihurura, KG 7 Ave" className="accounting-input w-full" />
        </div>
      </div>

      {/* Payment */}
      <div className="ebm-form" data-title="Payment">
        <div>
          <label className="accounting-label">Status</label>
          <select value={payment} onChange={(e) => setPayment(e.target.value as PaymentState)} className="accounting-select w-full">
            <option value="paid">Paid completely</option>
            <option value="partial">Partially paid</option>
            <option value="unpaid">No payment yet</option>
          </select>
        </div>
        {payment === 'partial' && (
          <div>
            <label className="accounting-label">
              Amount paid (FRW) <span className="text-rose-600">*</span>
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              placeholder={total > 0 ? `Less than ${total.toLocaleString()}` : 'e.g. 50000'}
              required
              className="accounting-input w-full font-mono"
            />
          </div>
        )}
        {payment !== 'unpaid' && (
          <>
            <div>
              <label className="accounting-label">Payment method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value)} className="accounting-select w-full">
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="accounting-label">Transaction ref (optional)</label>
              <input value={transactionRef} onChange={(e) => setTransactionRef(e.target.value)} placeholder="e.g. MoMo ID 1234567890" className="accounting-input w-full" />
            </div>
          </>
        )}
        <div>
          <label className="accounting-label">Invoice ref (optional)</label>
          <input value={invoiceRef} onChange={(e) => setInvoiceRef(e.target.value)} placeholder="Leave blank to number it automatically" className="accounting-input w-full" />
        </div>
      </div>

      {/* Totals */}
      <div className="ebm-totalbar flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="text-xs font-semibold uppercase text-slate-500">
            Total fee <span className="ml-1 font-mono text-lg font-bold normal-case text-emerald-700">{formatRWF(total)}</span>
          </span>
          {payment !== 'paid' && total > 0 && (
            <span className="text-xs font-semibold uppercase text-slate-500">
              Still owed <span className="ml-1 font-mono text-base font-bold normal-case text-amber-700">{formatRWF(Math.max(0, total - paidNow))}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button type="submit" disabled={saving} className="accounting-btn-primary">
            <Check className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save'}</span>
          </button>
          <button type="button" onClick={reset} className="accounting-btn-secondary">
            <X className="h-4 w-4" />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </form>
  );
}
