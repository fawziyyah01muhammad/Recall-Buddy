import { Home, Settings, UserPlus, Users } from 'lucide-react';
import { User } from 'firebase/auth';

export type AppScreen = 'home' | 'search' | 'add' | 'details' | 'settings';

interface NavProps {
  activeTab: 'home' | 'search' | 'settings';
  onNavigate: (tab: 'home' | 'search' | 'settings') => void;
  onAddContact: () => void;
  user: User | null;
  onOpenAccount: () => void;
  contactCount: number;
}

export function BottomNav({ activeTab, onNavigate }: Pick<NavProps, 'activeTab' | 'onNavigate'>) {
  const items: { id: 'home' | 'search' | 'settings'; label: string; Icon: typeof Home }[] = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'search', label: 'Contacts', Icon: Users },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/30 px-6 py-2 z-30"
    >
      <ul className="max-w-[440px] mx-auto grid grid-cols-3 items-center">
        {items.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex flex-col items-center gap-0.5 py-1 min-h-[48px] justify-center cursor-pointer transition-colors ${
                  isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center px-4 py-1 rounded-full transition-colors ${
                    isActive ? 'bg-secondary-container text-on-secondary-container' : ''
                  }`}
                >
                  <Icon
                    className="w-5 h-5"
                    strokeWidth={isActive ? 2.25 : 1.75}
                    aria-hidden="true"
                  />
                </span>
                <span className="font-label text-xs font-medium">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function DesktopSidebar({
  activeTab,
  onNavigate,
  onAddContact,
  user,
  onOpenAccount,
  contactCount,
}: NavProps) {
  const items: { id: 'home' | 'search' | 'settings'; label: string; Icon: typeof Home }[] = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'search', label: 'Contacts', Icon: Users },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-outline-variant/25 bg-surface-container-low/70 p-5 gap-6 sticky top-0 h-screen">
      <div className="px-2 pt-1 flex items-center gap-3">
        <img
          src="/pwa-192x192.png"
          alt="Recall Buddy"
          className="w-10 h-10 rounded-xl shrink-0"
        />
        <div className="min-w-0">
          <p className="font-label text-xs font-medium text-primary truncate">Personal memory log</p>
          <p className="font-headline text-xl font-bold tracking-tight text-on-surface truncate">
            Recall Buddy
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onAddContact}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-5 py-3 font-label text-sm font-semibold transition-colors duration-150 hover:bg-on-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] cursor-pointer whitespace-nowrap"
      >
        <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Add Contact</span>
      </button>

      <nav aria-label="Primary navigation" className="flex flex-col gap-1">
        {items.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-full font-label text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-secondary-container text-on-secondary-container font-semibold'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} aria-hidden="true" />
              <span className="flex-1 text-left">{label}</span>
              {id === 'search' && (
                <span className="font-mono text-xs tabular-nums text-on-surface-variant">
                  {contactCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto pt-4 border-t border-outline-variant/25">
        <button
          type="button"
          onClick={onOpenAccount}
          className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-surface-container transition-colors text-left cursor-pointer"
        >
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName ?? 'Account'}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover shrink-0 bg-secondary-container"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-headline font-semibold text-sm shrink-0">
              {user ? (user.displayName?.[0] ?? user.email?.[0] ?? 'U').toUpperCase() : 'G'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-label text-sm font-semibold text-on-surface truncate">
              {user ? user.displayName || 'Signed in' : 'Not signed in'}
            </p>
            <p className="font-body text-xs text-on-surface-variant truncate">
              {user ? user.email : 'Sign in to sync'}
            </p>
          </div>
        </button>
      </div>
    </aside>
  );
}
