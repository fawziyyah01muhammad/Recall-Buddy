import { useCallback, useEffect, useRef, useState } from 'react';
import { signOut, onAuthStateChanged, User } from 'firebase/auth';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import {
  ContactInput,
  ContactRecord,
  makeSafeDocId,
} from './data/contacts';
import {
  auth,
  completeRedirectSignIn,
  signInWithGoogle,
} from './lib/firebase';
import {
  createContactRemote,
  deleteContactRemote,
  loadLocalContacts,
  saveLocalContacts,
  subscribeUserContacts,
  syncLocalContactsToRemote,
  updateContactRemote,
} from './lib/contactsService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppScreen, BottomNav, DesktopSidebar } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { SearchView } from './components/SearchView';
import { AddContactView } from './components/AddContactView';
import { ContactDetailsView } from './components/ContactDetailsView';
import { SettingsView } from './components/SettingsView';

function RecallBuddyApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [localContacts, setLocalContacts] = useState<ContactRecord[]>(() =>
    loadLocalContacts()
  );
  const [remoteContacts, setRemoteContacts] = useState<ContactRecord[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  const [screen, setScreen] = useState<AppScreen>('home');
  const [previousTab, setPreviousTab] = useState<'home' | 'search' | 'settings'>('home');
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [syncBannerDismissed, setSyncBannerDismissed] = useState(false);

  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [syncingLocal, setSyncingLocal] = useState(false);

  const migratedForUidRef = useRef<string | null>(null);
  const localContactsRef = useRef<ContactRecord[]>(localContacts);
  localContactsRef.current = localContacts;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setRemoteContacts([]);
        setLoadingRemote(false);
        migratedForUidRef.current = null;
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    completeRedirectSignIn()
      .then((cred) => {
        if (active && cred?.user) {
          setAuthError(null);
          setAuthNotice(`Signed in as ${cred.user.email || cred.user.displayName || 'Google user'}.`);
        }
      })
      .catch((err) => {
        if (active) {
          setAuthError(
            err instanceof Error ? err.message : 'Google sign-in could not be completed.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleOffline = () => {
      setOfflineNotice('You are offline. Changes will sync when connected.');
    };
    const handleOnline = () => {
      setOfflineNotice(null);
    };
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      handleOffline();
    }
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;
    setLoadingRemote(true);
    setOfflineNotice(null);
    const unsubscribe = subscribeUserContacts(
      uid,
      (items) => {
        setRemoteContacts(items);
        setLoadingRemote(false);
        setOfflineNotice(null);

        if (migratedForUidRef.current !== uid) {
          migratedForUidRef.current = uid;
          const pendingLocal = localContactsRef.current;
          if (pendingLocal.length > 0) {
            setSyncingLocal(true);
            void syncLocalContactsToRemote(uid, pendingLocal, items)
              .then(({ uploaded, remaining }) => {
                setLocalContacts(remaining);
                saveLocalContacts(remaining);
                if (uploaded > 0) {
                  setAuthNotice(
                    `Synced ${uploaded} ${uploaded === 1 ? 'contact' : 'contacts'} from this device to your Google account.`
                  );
                }
              })
              .catch(() => {
                // Keep local contacts intact for the next sign-in/sync attempt
              })
              .finally(() => {
                setSyncingLocal(false);
              });
          }
        }
      },
      (err) => {
        setLoadingRemote(false);
        const msg = err.message.toLowerCase();
        if (
          msg.includes('offline') ||
          msg.includes('unavailable') ||
          msg.includes('could not reach')
        ) {
          setOfflineNotice('Connection interrupted. Changes will sync when back online.');
          return;
        }
        setFatalError(err);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  useEffect(() => {
    if (!user) {
      saveLocalContacts(localContacts);
    }
  }, [localContacts, user]);

  if (fatalError) {
    throw fatalError;
  }

  const contacts = user ? remoteContacts : localContacts;
  const selectedContact =
    selectedContactId ? contacts.find((c) => c.id === selectedContactId) ?? null : null;

  const activeTab: 'home' | 'search' | 'settings' =
    screen === 'home' || screen === 'search' || screen === 'settings'
      ? screen
      : previousTab;

  const navigateTab = useCallback((tab: 'home' | 'search' | 'settings') => {
    setPreviousTab(tab);
    setScreen(tab);
  }, []);

  const handleOpenAdd = useCallback(() => {
    if (screen === 'home' || screen === 'search' || screen === 'settings') {
      setPreviousTab(screen);
    }
    setScreen('add');
  }, [screen]);

  const handleSelectContact = useCallback(
    (contactId: string) => {
      if (screen === 'home' || screen === 'search') {
        setPreviousTab(screen);
      }
      setSelectedContactId(contactId);
      setScreen('details');
    },
    [screen]
  );

  const handleBack = useCallback(() => {
    setScreen(previousTab);
  }, [previousTab]);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    try {
      const cred = await signInWithGoogle();
      if (cred?.user) {
        setAuthNotice(
          `Signed in as ${cred.user.email || cred.user.displayName || 'Google user'}. Your contacts are synced.`
        );
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in could not be completed.'
      );
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    try {
      await signOut(auth);
      setSelectedContactId(null);
      setScreen('home');
      setAuthNotice('Signed out. Cloud contacts remain safely saved in your Google account.');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not sign out right now. Please try again.'
      );
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleCreateContact = useCallback(
    async (input: ContactInput): Promise<string> => {
      if (user) {
        const newId = await createContactRemote(user.uid, input);
        setSelectedContactId(newId);
        return newId;
      }

      const now = Date.now();
      const newContact: ContactRecord = {
        id: makeSafeDocId(input.name),
        ownerId: 'local-preview',
        name: input.name,
        phone: input.phone,
        avatarKey: input.avatarKey,
        dateMet: input.dateMet,
        whereMet: input.whereMet,
        notes: input.notes,
        createdAtMs: now,
        updatedAtMs: now,
      };
      setLocalContacts((prev) => [newContact, ...prev]);
      setSelectedContactId(newContact.id);
      return newContact.id;
    },
    [user]
  );

  const handleUpdateContact = useCallback(
    async (contactId: string, input: ContactInput) => {
      if (user) {
        await updateContactRemote(user.uid, contactId, input);
        return;
      }
      const now = Date.now();
      setLocalContacts((prev) =>
        prev.map((c) =>
          c.id === contactId
            ? {
                ...c,
                name: input.name,
                phone: input.phone,
                avatarKey: input.avatarKey,
                dateMet: input.dateMet,
                whereMet: input.whereMet,
                notes: input.notes,
                updatedAtMs: now,
              }
            : c
        )
      );
    },
    [user]
  );

  const handleDeleteContact = useCallback(
    async (contactId: string) => {
      if (user) {
        await deleteContactRemote(user.uid, contactId);
      } else {
        setLocalContacts((prev) => prev.filter((c) => c.id !== contactId));
      }
      setSelectedContactId(null);
      setScreen(previousTab);
    },
    [user, previousTab]
  );

  const showMobileBottomNav = screen !== 'add';

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      <DesktopSidebar
        activeTab={activeTab}
        onNavigate={navigateTab}
        onAddContact={handleOpenAdd}
        user={user}
        onOpenAccount={() => navigateTab('settings')}
        contactCount={contacts.length}
      />

      <main
        className={`flex-1 min-w-0 w-full max-w-5xl mx-auto px-5 pt-4 lg:px-10 lg:pt-8 ${
          showMobileBottomNav ? 'pb-24 lg:pb-12' : 'pb-10'
        }`}
      >
        {offlineNotice && (
          <div
            role="status"
            className="mb-4 rounded-2xl bg-secondary-container text-on-secondary-container px-4 py-2.5 flex items-center justify-between gap-3"
          >
            <p className="font-body text-xs sm:text-sm min-w-0">{offlineNotice}</p>
            <button
              type="button"
              aria-label="Dismiss connection notice"
              onClick={() => setOfflineNotice(null)}
              className="text-on-secondary-container/80 hover:text-on-secondary-container p-1 rounded-full cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {authError && screen !== 'settings' && (
          <div
            role="alert"
            className="mb-4 rounded-2xl bg-error-container text-on-error-container px-4 py-3 flex items-start justify-between gap-3"
          >
            <p className="font-body text-xs sm:text-sm min-w-0">{authError}</p>
            <button
              type="button"
              aria-label="Dismiss sign-in error"
              onClick={() => setAuthError(null)}
              className="text-on-error-container/80 hover:text-on-error-container p-1 rounded-full cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {authNotice && screen !== 'settings' && (
          <div
            role="status"
            className="mb-4 rounded-2xl bg-secondary-container text-on-secondary-container px-4 py-2.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <p className="font-body text-xs sm:text-sm min-w-0">{authNotice}</p>
            </div>
            <button
              type="button"
              aria-label="Dismiss notice"
              onClick={() => setAuthNotice(null)}
              className="text-on-secondary-container/80 hover:text-on-secondary-container p-1 rounded-full cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {!user && authReady && !syncBannerDismissed && screen === 'home' && (
          <div className="mb-4 rounded-2xl bg-surface-container-low border border-outline-variant/30 px-4 py-2.5 flex items-center justify-between gap-3">
            <p className="font-body text-xs sm:text-sm text-on-secondary-container min-w-0">
              Sign in with Google to back up and sync your contacts.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleSignIn()}
                className="inline-flex items-center gap-1.5 font-label text-xs font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap py-1 disabled:opacity-60"
              >
                {authBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>{authBusy ? 'Signing in...' : 'Sign in to sync'}</span>
              </button>
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={() => setSyncBannerDismissed(true)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {screen === 'home' && (
          <HomeView
            contacts={contacts}
            loading={Boolean(user && loadingRemote)}
            onSelectContact={handleSelectContact}
            onAddContact={handleOpenAdd}
            onViewAll={() => navigateTab('search')}
          />
        )}

        {screen === 'search' && (
          <SearchView
            contacts={contacts}
            onSelectContact={handleSelectContact}
            onAddContact={handleOpenAdd}
          />
        )}

        {screen === 'add' && (
          <AddContactView
            existingContacts={contacts}
            onBack={handleBack}
            onSave={handleCreateContact}
            onUpdateExisting={async (contactId, input) => {
              await handleUpdateContact(contactId, input);
              setSelectedContactId(contactId);
            }}
            onOpenExisting={(contactId) => {
              setSelectedContactId(contactId);
              setScreen('details');
            }}
          />
        )}

        {screen === 'details' && selectedContact && (
          <ContactDetailsView
            contact={selectedContact}
            onBack={handleBack}
            onUpdate={handleUpdateContact}
            onDelete={handleDeleteContact}
          />
        )}

        {screen === 'details' && !selectedContact && (
          <div className="max-w-md mx-auto text-center py-16 flex flex-col items-center gap-4">
            <p className="font-body text-sm text-on-surface-variant">
              This contact is no longer available.
            </p>
            <button
              type="button"
              onClick={() => navigateTab('home')}
              className="rounded-full bg-primary text-on-primary px-5 py-2.5 font-label text-sm font-semibold cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        )}

        {screen === 'settings' && (
          <SettingsView
            user={user}
            authLoading={!authReady}
            authBusy={authBusy}
            syncing={syncingLocal || Boolean(user && loadingRemote)}
            authError={authError}
            authNotice={authNotice}
            contacts={contacts}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {showMobileBottomNav && (
        <BottomNav activeTab={activeTab} onNavigate={navigateTab} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RecallBuddyApp />
    </ErrorBoundary>
  );
}
