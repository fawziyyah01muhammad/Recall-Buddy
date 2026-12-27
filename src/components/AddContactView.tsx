import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Phone,
  User as UserIcon,
} from 'lucide-react';
import {
  AvatarKey,
  CONTACT_LIMITS,
  ContactInput,
  PHONE_PICKER_PRESETS,
  getTodayIso,
  getYesterdayIso,
  sanitizeContactInput,
} from '../data/contacts';
import { Avatar } from './Avatar';

interface AddContactViewProps {
  onBack: () => void;
  onSave: (input: ContactInput) => Promise<void>;
}

export function AddContactView({ onBack, onSave }: AddContactViewProps) {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    PHONE_PICKER_PRESETS[0].id
  );
  const [name, setName] = useState(PHONE_PICKER_PRESETS[0].name);
  const [phone, setPhone] = useState(PHONE_PICKER_PRESETS[0].phone);
  const [avatarKey, setAvatarKey] = useState<AvatarKey>(
    PHONE_PICKER_PRESETS[0].avatarKey
  );
  const [dateMet, setDateMet] = useState(today);
  const [whereMet, setWhereMet] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [saving, setSaving] = useState(false);

  const isCustomMode = selectedPresetId === 'custom';

  const handleSelectPreset = (presetId: string) => {
    setError(null);
    setSavedBanner(false);
    setSelectedPresetId(presetId);
    if (presetId === 'custom') {
      setName('');
      setPhone('');
      setAvatarKey('initials');
      return;
    }
    const found = PHONE_PICKER_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setName(found.name);
      setPhone(found.phone);
      setAvatarKey(found.avatarKey);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedBanner(false);

    const result = sanitizeContactInput({
      name,
      phone,
      avatarKey,
      dateMet,
      whereMet,
      notes,
    });
    if (!result.valid || !result.data) {
      setError(result.error ?? 'Please complete the required fields.');
      return;
    }

    setSaving(true);
    try {
      await onSave(result.data);
      setSavedBanner(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save contact. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-5">
      <header className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant/40 transition-colors hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-primary shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <h1 className="font-headline text-2xl font-semibold tracking-[-0.25px] text-on-surface">
          Add Contact
        </h1>
      </header>

      <section aria-label="Choose from phone contacts" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-label text-sm font-semibold text-on-surface">
            From phone contacts
          </span>
          <span className="font-label text-xs font-medium text-on-surface-variant">
            Tap to select
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {PHONE_PICKER_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectPreset(preset.id)}
                className={`rounded-xl border p-2.5 flex flex-col items-center gap-1.5 text-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-secondary-container border-primary/50 text-on-secondary-container'
                    : 'bg-surface-container-lowest border-outline-variant/40 text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <Avatar name={preset.name} avatarKey={preset.avatarKey} size="sm" />
                <span className="font-label text-xs font-medium leading-tight truncate max-w-full">
                  {preset.shortName}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={isCustomMode}
            onClick={() => handleSelectPreset('custom')}
            className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer ${
              isCustomMode
                ? 'bg-secondary-container border-primary/50 text-on-secondary-container'
                : 'bg-surface-container-lowest border-outline-variant/40 text-on-surface hover:bg-surface-container-low'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-surface-container text-primary flex items-center justify-center">
              <UserIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="font-label text-xs font-medium leading-tight">
              Custom
            </span>
          </button>
        </div>
      </section>

      <article className="w-full rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-4 flex items-center gap-4">
        <Avatar
          name={name || 'New Contact'}
          avatarKey={avatarKey}
          size="lg"
          className="ring-2 ring-secondary-container"
        />
        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
          <span className="font-label text-xs font-medium text-primary">
            Selected contact
          </span>
          <h2 className="font-headline text-xl font-semibold text-on-surface truncate">
            {name.trim() || 'New Contact'}
          </h2>
          <p className="font-mono text-[13px] text-on-surface-variant tabular-nums truncate">
            {phone.trim() || 'Enter phone number below'}
          </p>
        </div>
      </article>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
        {isCustomMode && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="w-full flex flex-col gap-2">
              <span className="font-label text-sm font-semibold text-on-surface">
                Full name
              </span>
              <div className="relative flex items-center">
                <UserIcon
                  className="w-[18px] h-[18px] text-primary absolute left-4 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  required
                  maxLength={CONTACT_LIMITS.nameMax}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Kemi Adewale"
                  className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 pl-11 pr-4 py-3.5 font-body text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>
            </label>

            <label className="w-full flex flex-col gap-2">
              <span className="font-label text-sm font-semibold text-on-surface">
                Phone number
              </span>
              <div className="relative flex items-center">
                <Phone
                  className="w-[18px] h-[18px] text-primary absolute left-4 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="tel"
                  required
                  maxLength={CONTACT_LIMITS.phoneMax}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 803 000 0000"
                  className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 pl-11 pr-4 py-3.5 font-mono text-[13px] text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none tabular-nums"
                />
              </div>
            </label>
          </div>
        )}

        <label className="w-full flex flex-col gap-2">
          <span className="font-label text-sm font-semibold text-on-surface">
            When did you meet?
          </span>
          <div className="relative flex items-center">
            <Calendar
              className="w-5 h-5 text-primary absolute left-4 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="date"
              required
              value={dateMet}
              onChange={(e) => setDateMet(e.target.value)}
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 pl-11 pr-4 py-3.5 font-mono text-[13px] text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none tabular-nums"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDateMet(today)}
              className={`rounded-full px-3.5 py-1.5 font-label text-xs font-medium transition-colors cursor-pointer ${
                dateMet === today
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-secondary-container'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setDateMet(yesterday)}
              className={`rounded-full px-3.5 py-1.5 font-label text-xs font-medium transition-colors cursor-pointer ${
                dateMet === yesterday
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-secondary-container'
              }`}
            >
              Yesterday
            </button>
          </div>
        </label>

        <label className="w-full flex flex-col gap-2">
          <span className="font-label text-sm font-semibold text-on-surface">
            Where did you meet?
          </span>
          <div className="relative flex items-center">
            <MapPin
              className="w-5 h-5 text-primary absolute left-4 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              required
              maxLength={CONTACT_LIMITS.whereMetMax}
              value={whereMet}
              onChange={(e) => setWhereMet(e.target.value)}
              placeholder="e.g., Terra Kulture, Victoria Island"
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 pl-11 pr-4 py-3.5 font-body text-base text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
        </label>

        <label className="w-full flex flex-col gap-2">
          <span className="font-label text-sm font-semibold text-on-surface">
            Memory note <span className="text-on-surface-variant font-normal">(optional)</span>
          </span>
          <textarea
            rows={2}
            maxLength={CONTACT_LIMITS.notesMax}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What did you talk about?"
            className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 px-4 py-3 font-body text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none resize-none"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-error-container text-on-error-container px-4 py-3 font-body text-sm">
            {error}
          </p>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-6 py-4 font-label text-sm font-semibold transition-colors duration-150 hover:bg-on-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            <span>{saving ? 'Saving...' : 'Save'}</span>
          </button>
        </div>

        {savedBanner && (
          <div
            role="status"
            className="rounded-xl bg-secondary-container text-on-secondary-container px-4 py-3 flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <span className="font-body text-sm">Saved to Recall Buddy.</span>
          </div>
        )}
      </form>
    </div>
  );
}
