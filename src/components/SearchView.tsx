import { useMemo, useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { ContactRecord } from '../data/contacts';
import { ContactCard } from './ContactCard';

interface SearchViewProps {
  contacts: ContactRecord[];
  onSelectContact: (contactId: string) => void;
  onAddContact: () => void;
}

type SortMode = 'alpha' | 'recent';

export function SearchView({
  contacts,
  onSelectContact,
  onAddContact,
}: SearchViewProps) {
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('alpha');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? contacts.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.whereMet.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q) ||
            c.notes.toLowerCase().includes(q)
        )
      : [...contacts];

    if (sortMode === 'alpha') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list.sort(
        (a, b) =>
          b.dateMet.localeCompare(a.dateMet) || b.updatedAtMs - a.updatedAtMs
      );
    }
    return list;
  }, [contacts, query, sortMode]);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between gap-3 pt-2">
        <div className="min-w-0 flex-1">
          <p className="font-label text-xs font-medium text-primary">All Contacts</p>
          <h1 className="font-headline text-[28px] leading-[34px] lg:text-[32px] lg:leading-[38px] font-bold tracking-[-0.35px] text-on-surface">
            Search
          </h1>
        </div>
        <button
          type="button"
          onClick={onAddContact}
          aria-label="Add contact"
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant/40 transition-colors hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-primary shrink-0 cursor-pointer"
        >
          <UserPlus className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className="w-full relative flex items-center"
      >
        <Search
          className="w-5 h-5 text-primary absolute left-4 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search contacts by name, place, or note"
          placeholder="Search contacts by name..."
          className="w-full rounded-full bg-surface-container-lowest border border-outline-variant/40 pl-11 pr-4 py-3 font-body text-sm text-on-surface placeholder:text-on-surface-variant/80 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
      </form>

      <div className="flex items-center justify-between gap-3">
        <span className="font-label text-xs font-medium text-on-surface-variant tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'saved contact' : 'saved contacts'}
        </span>

        <div
          role="group"
          aria-label="Sort contacts"
          className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container"
        >
          <button
            type="button"
            onClick={() => setSortMode('alpha')}
            className={`px-3 py-1 rounded-full font-label text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              sortMode === 'alpha'
                ? 'bg-surface-container-lowest text-on-surface'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            A–Z
          </button>
          <button
            type="button"
            onClick={() => setSortMode('recent')}
            className={`px-3 py-1 rounded-full font-label text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              sortMode === 'recent'
                ? 'bg-surface-container-lowest text-on-surface'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Recent
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="font-body text-sm text-on-surface-variant text-center py-10">
          No contacts found with that name.
        </p>
      ) : (
        <section
          aria-label="Saved contacts directory"
          className="grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          {filtered.map((contact) => (
            <ContactCard
              key={contact.id}
              contact={contact}
              onSelect={onSelectContact}
            />
          ))}
        </section>
      )}
    </div>
  );
}
