import { useState } from 'react';
import { Search, UserCheck, X } from 'lucide-react';
import { searchContacts, type Contact } from '../../lib/contacts';

interface ContactSearchProps {
  /** e.g. "customer" / "supplier" (already in the business's own wording). */
  noun: string;
  contacts: Contact[];
  onPick: (contact: Contact) => void;
}

/**
 * Search-first field: type a phone number, TIN or name, pick a match and the
 * form fills itself. Nothing found → just fill the fields below as usual.
 */
export default function ContactSearch({ noun, contacts, onPick }: ContactSearchProps) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Contact | null>(null);
  const [open, setOpen] = useState(false);
  const matches = searchContacts(contacts, query);

  const pick = (c: Contact) => {
    setPicked(c);
    setQuery('');
    setOpen(false);
    onPick(c);
  };

  return (
    <div className="border border-brand-line border-l-4 border-l-brand bg-brand-soft p-3">
      <label className="accounting-label !text-brand-strong">Find a saved {noun} — search by phone number, TIN or name</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (matches[0]) pick(matches[0]);
            }
          }}
          placeholder={`e.g. 0788 123 456 or TIN 102394118`}
          className="accounting-input w-full !pl-9"
          autoComplete="off"
        />
        {open && query.trim() && (
          <div className="absolute left-0 right-0 top-full z-30 border border-slate-400 bg-white shadow-modal">
            {matches.length === 0 ? (
              <div className="px-3 py-2.5 text-sm text-slate-600">
                No saved {noun} matches “{query}”. Fill in the details below — they are remembered next time.
              </div>
            ) : (
              matches.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(c)}
                  className="flex w-full items-center justify-between gap-3 border-b border-slate-200 px-3 py-2 text-left last:border-b-0 hover:bg-brand-soft"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">{c.name}</span>
                    <span className="block truncate font-mono text-xs text-slate-500">
                      {[c.phone, c.tin && `TIN ${c.tin}`, c.location].filter(Boolean).join(' · ') || 'No phone or TIN saved'}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {c.uses} record{c.uses === 1 ? '' : 's'}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
      {picked && (
        <div className="mt-2 flex items-center justify-between gap-2 bg-white px-3 py-1.5 text-xs text-success-ink">
          <span className="flex items-center gap-1.5">
            <UserCheck className="h-4 w-4 text-success" /> Filled from saved {noun}: <strong>{picked.name}</strong>
          </span>
          <button type="button" onClick={() => setPicked(null)} className="text-slate-500 hover:text-ink" aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
