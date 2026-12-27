import { useState } from 'react';
import { User } from 'firebase/auth';
import { Download, LogIn, LogOut, RotateCcw, Sparkles } from 'lucide-react';
import { ContactRecord } from '../data/contacts';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: User | null;
  authLoading: boolean;
  contacts: ContactRecord[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onLoadSamples: () => Promise<void>;
  onResetLocalPreview: () => void;
  seeding: boolean;
}

export function SettingsView({
  user,
  authLoading,
  contacts,
  onSignIn,
  onSignOut,
  onLoadSamples,
  onResetLocalPreview,
  seeding,
}: SettingsViewProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSignInClick = async () => {
    setAuthError(null);
    setFeedback(null);
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in could not be completed.'
      );
    }
  };

  const handleExportCsv = () => {
    const header = ['Name', 'Phone', 'Date Met', 'Where We Met', 'Notes'];
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = contacts.map((c) =>
      [c.name, c.phone, c.dateMet, c.whereMet, c.notes].map(escape).join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'recall-buddy-contacts.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setFeedback(`Exported ${contacts.length} contacts as CSV.`);
  };

  const handleSamples = async () => {
    setFeedback(null);
    setAuthError(null);
    try {
      await onLoadSamples();
      setFeedback('Starter contacts added.');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not load starter contacts.'
      );
    }
  };

  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-5">
      <header className="pt-2">
        <p className="font-label text-xs font-medium text-primary">Preferences</p>
        <h1 className="font-headline text-[28px] leading-[34px] lg:text-[32px] lg:leading-[38px] font-bold tracking-[-0.35px] text-on-surface">
          Settings
        </h1>
      </header>

      <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-5 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName ?? 'Google account'}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover bg-secondary-container shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-headline font-semibold text-lg shrink-0">
              {user ? (user.displayName?.[0] ?? user.email?.[0] ?? 'U').toUpperCase() : 'R'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="font-headline text-lg font-semibold text-on-surface truncate">
              {user ? user.displayName || 'Connected account' : 'Cloud Sync'}
            </h2>
            <p className="font-body text-sm text-on-surface-variant truncate">
              {user
                ? user.email
                : 'Sign in with Google to save and sync your contacts securely.'}
            </p>
          </div>
        </div>

        {authError && (
          <p
            role="alert"
            className="rounded-xl bg-error-container text-on-error-container px-4 py-3 font-body text-sm"
          >
            {authError}
          </p>
        )}

        {!user ? (
          <button
            type="button"
            disabled={authLoading}
            onClick={() => void handleSignInClick()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-5 py-3 font-label text-sm font-semibold hover:bg-on-primary-container transition-colors disabled:opacity-60 cursor-pointer"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Sign in with Google</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-surface-container-low border border-outline-variant/40 text-on-surface px-5 py-3 font-label text-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        )}
      </section>

      <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-5 flex flex-col gap-3">
        <h2 className="font-headline text-[17px] font-semibold text-on-surface">
          Your contacts
        </h2>
        <p className="font-body text-sm text-on-surface-variant tabular-nums">
          {contacts.length} {contacts.length === 1 ? 'contact' : 'contacts'} available
          {user ? ' in your private account.' : ' in local preview mode.'}
        </p>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            disabled={contacts.length === 0}
            onClick={handleExportCsv}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-secondary-container text-on-secondary-container px-5 py-3 font-label text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          {user ? (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSamples()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-outline-variant/40 bg-transparent text-on-surface px-5 py-3 font-label text-sm font-medium hover:bg-surface-container-low transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>{seeding ? 'Adding samples...' : 'Load 5 sample contacts'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onResetLocalPreview();
                setFeedback('Preview contacts restored.');
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-outline-variant/40 bg-transparent text-on-surface px-5 py-3 font-label text-sm font-medium hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Reset sample preview</span>
            </button>
          )}
        </div>

        {feedback && (
          <p
            role="status"
            className="rounded-xl bg-surface-container-low text-on-secondary-container px-4 py-2.5 font-body text-sm"
          >
            {feedback}
          </p>
        )}
      </section>

      <PWAInstallButton variant="card" />
    </div>
  );
}
