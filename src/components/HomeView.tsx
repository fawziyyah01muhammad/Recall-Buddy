import { useMemo, useState } from 'react';
import { Search, UserPlus, Sparkles } from 'lucide-react';
import { ContactRecord } from '../data/contacts';
import { ContactCard } from './ContactCard';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  contacts: ContactRecord[];
  loading: boolean;
  isSignedIn: boolean;
  onSelectContact: (contactId: string) => void;
  onAddContact: () => void;
  onViewAll: () => void;
  onLoadSamples: () => Promise<void>;
  seeding: boolean;
}

export function HomeView({
  contacts,
  loading,
  isSignedIn,
  onSelectContact,
  onAddContact,
  onViewAll,
  onLoadSamples,
  seeding,
}: HomeViewProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...contacts].sort((a, b) => b.dateMet.localeCompare(a.dateMet) || b.updatedAtMs - a.updatedAtMs);
    if (!q) return sorted.slice(0, 4);
    return sorted.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.whereMet.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q)
    );
  }, [contacts, query]);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between gap-3 pt-2">
        <div className="min-w-0 flex-1">
          <p className="font-label text-xs font-medium text-primary lg:hidden">Recall Buddy</p>
          <h1 className="font-headline text-[28px] leading-[34px] lg:text-[32px] lg:leading-[38px] font-bold tracking-[-0.35px] text-on-surface">
            Recently Met
          </h1>
        </div>
        <button
          type="button"
          onClick={onAddContact}
          className="lg:hidden inline-flex items-center justify-center gap-1.5 rounded-full bg-primary text-on-primary px-4 py-2.5 min-h-[44px] font-label text-sm font-semibold transition-colors duration-150 hover:bg-on-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] shrink-0 whitespace-nowrap cursor-pointer"
        >
          <UserPlus className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>Add Contact</span>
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
          aria-label="Search contacts"
          placeholder="Search contacts..."
          className="w-full rounded-full bg-surface-container-lowest border border-outline-variant/40 pl-11 pr-4 py-3 font-body text-sm text-on-surface placeholder:text-on-surface-variant/80 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
      </form>

      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-[17px] leading-[22px] font-semibold text-on-surface">
          {query.trim() ? 'Matching contacts' : 'Saved contacts'}
        </h2>
        <div className="flex items-center gap-3">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={onViewAll}
            className="font-label text-xs font-medium text-primary hover:underline cursor-pointer whitespace-nowrap py-1 tabular-nums"
          >
            View all ({contacts.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" aria-label="Loading contacts">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 rounded-2xl bg-surface-container-low border border-outline-variant/20 animate-pulse"
            />
          ))}
        </div>
      ) : contacts.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-8 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-secondary-container text-primary flex items-center justify-center">
            <Sparkles className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1 max-w-sm">
            <h3 className="font-headline text-lg font-semibold text-on-surface">
              Your memory list is empty
            </h3>
            <p className="font-body text-sm text-on-surface-variant">
              Add someone you recently met to remember the date, place, and details.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onAddContact}
              className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2.5 font-label text-sm font-semibold hover:bg-on-primary-container transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Add first contact</span>
            </button>
            {isSignedIn && (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void onLoadSamples()}
                className="inline-flex items-center gap-2 rounded-full bg-secondary-container text-on-secondary-container px-5 py-2.5 font-label text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <span>{seeding ? 'Adding...' : 'Load 5 sample contacts'}</span>
              </button>
            )}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-8 text-center">
          <p className="font-body text-sm text-on-surface-variant">
            No contacts match &ldquo;{query.trim()}&rdquo;.
          </p>
        </div>
      ) : (
        <section
          aria-label="Recently saved contacts"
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
