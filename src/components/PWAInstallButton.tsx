import { useState } from 'react';
import { CheckCircle2, Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'card' | 'compact';
}

export function PWAInstallButton({ variant = 'card' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  if (variant === 'compact') {
    if (isInstalled || !isInstallable) {
      return null;
    }
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container text-on-secondary-container px-3 py-1 font-label text-xs font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  return (
    <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-5 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        {isInstalled ? (
          <div className="w-12 h-12 rounded-2xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
        ) : (
          <img
            src="/pwa-192x192.png"
            alt="Recall Buddy"
            className="w-12 h-12 rounded-2xl shrink-0"
          />
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-headline text-[17px] font-semibold text-on-surface">
            Install App
          </h2>
          <p className="font-body text-sm text-on-surface-variant">
            {isInstalled
              ? 'Recall Buddy is installed on this device.'
              : 'Add Recall Buddy to your home screen for quick full-screen access.'}
          </p>
        </div>
      </div>

      {!isInstalled && (
        <>
          <button
            type="button"
            onClick={() => {
              if (isInstallable) {
                void install();
              } else {
                setShowInstructions((prev) => !prev);
              }
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-5 py-3 font-label text-sm font-semibold hover:bg-on-primary-container transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{showInstructions ? 'Hide instructions' : 'Install App'}</span>
          </button>

          {showInstructions && !isInstallable && (
            <div className="rounded-xl bg-surface-container-low text-on-secondary-container px-4 py-3 flex flex-col gap-2 font-body text-sm">
              {isIOS ? (
                <>
                  <p className="font-label font-semibold text-on-surface">
                    Install on iPhone or iPad
                  </p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Tap the Share button in Safari.</li>
                    <li>Scroll down and tap Add to Home Screen.</li>
                    <li>Tap Add to finish installing.</li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-label font-semibold text-on-surface">
                    Install on Android
                  </p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Open Recall Buddy in Chrome on your phone.</li>
                    <li>Tap the menu button (three dots) in the top corner.</li>
                    <li>Tap Install app or Add to Home screen.</li>
                  </ol>
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
