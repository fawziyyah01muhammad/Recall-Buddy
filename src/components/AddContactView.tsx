import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookUser,
  Calendar,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import {
  AvatarKey,
  CONTACT_LIMITS,
  ContactInput,
  ContactRecord,
  PHONE_PICKER_PRESETS,
  formatShortDate,
  getTodayIso,
  getYesterdayIso,
  sanitizeContactInput,
} from '../data/contacts';
import {
  findDuplicateContact,
  isContactPickerSupported,
  pickNativeContact,
} from '../lib/phoneContacts';
import { Avatar } from './Avatar';

interface AddContactViewProps {
  existingContacts: ContactRecord[];
  onBack: () => void;
  onSave: (input: ContactInput) => Promise<void>;
  onUpdateExisting: (contactId: string, input: ContactInput) => Promise<void>;
  onOpenExisting: (contactId: string) => void;
}

export function AddContactView({
  existingContacts,
  onBack,
  onSave,
  onUpdateExisting,
  onOpenExisting,
}: AddContactViewProps) {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const pickerSupported = useMemo(() => isContactPickerSupported(), []);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    pickerSupported ? 'native' : PHONE_PICKER_PRESETS[0].id
  );
  const [name, setName] = useState(
    pickerSupported ? '' : PHONE_PICKER_PRESETS[0].name
  );
  const [phone, setPhone] = useState(
    pickerSupported ? '' : PHONE_PICKER_PRESETS[0].phone
  );
  const [nativePhones, setNativePhones] = useState<string[]>([]);
  const [avatarKey, setAvatarKey] = useState<AvatarKey>(
    pickerSupported ? 'initials' : PHONE_PICKER_PRESETS[0].avatarKey
  );
  const [dateMet, setDateMet] = useState(today);
  const [whereMet, setWhereMet] = useState('');
  const [notes, setNotes] = useState('');
  const [pickerNotice, setPickerNotice] = useState<string | null>(
    pickerSupported
      ? null
      : 'Native phone contact picker is available in Android Chrome. Pick a sample below or enter a contact manually.'
  );
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isCustomMode = selectedPresetId === 'custom';
  const isNativeMode = selectedPresetId === 'native';

  const duplicateMatch = useMemo(() => {
    if (!phone.trim()) return null;
    return findDuplicateContact(existingContacts, phone);
  }, [existingContacts, phone]);

  const handleSelectPreset = (presetId: string) => {
    setError(null);
    setSavedMessage(null);
    setPickerNotice(null);
    setNativePhones([]);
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

  const handlePickNativeContact = async () => {
    setError(null);
    setSavedMessage(null);
    setPickerNotice(null);
    setPicking(true);

    try {
      const result = await pickNativeContact();
      if (result.status === 'cancelled') {
        return;
      }
      if (result.status === 'selected') {
        setSelectedPresetId('native');
        setName(result.name);
        setNativePhones(result.phones);
        setPhone(result.phones[0] ?? '');
        setAvatarKey('initials');
        if (!result.phones.length) {
          setPickerNotice(
            'This contact has no saved phone number. Please enter one below.'
          );
          setSelectedPresetId('custom');
        }
        return;
      }

      setPickerNotice(result.message);
      if (
        result.status === 'unsupported' ||
        result.status === 'blocked' ||
        result.status === 'empty'
      ) {
        setSelectedPresetId('custom');
      }
    } finally {
      setPicking(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);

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
      if (duplicateMatch) {
        await onUpdateExisting(duplicateMatch.id, {
          ...result.data,
          avatarKey:
            duplicateMatch.avatarKey !== 'initials'
              ? duplicateMatch.avatarKey
              : result.data.avatarKey,
        });
        setSavedMessage(
          `Updated ${duplicateMatch.name}'s meeting details (no duplicate created).`
        );
      } else {
        await onSave(result.data);
        setSavedMessage('Saved to Recall Buddy.');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save contact. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const hasSelectedDetails = Boolean(name.trim() || phone.trim());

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

        <button
          type="button"
          disabled={picking}
          onClick={() => void handlePickNativeContact()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-secondary-container text-on-secondary-container px-5 py-3 min-h-[48px] font-label text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 cursor-pointer"
        >
          <BookUser className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {picking
              ? 'Opening phone contacts...'
              : pickerSupported
              ? 'Choose from phone contacts'
              : 'Try phone contact picker'}
          </span>
        </button>

        <p className="flex items-start gap-1.5 font-body text-xs text-on-surface-variant px-1">
          <ShieldCheck
            className="w-4 h-4 text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            Only the single contact you pick is read (name &amp; phone number). Your
            address book is never uploaded or modified.
          </span>
        </p>

        {pickerNotice && (
          <p
            role="status"
            className="rounded-xl bg-surface-container-low text-on-secondary-container border border-outline-variant/25 px-4 py-2.5 font-body text-xs"
          >
            {pickerNotice}
          </p>
        )}

        <div className="grid grid-cols-4 gap-2 pt-1">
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
              Manual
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
            {isNativeMode && hasSelectedDetails
              ? 'From your phone contacts'
              : 'Selected contact'}
          </span>
          <h2 className="font-headline text-xl font-semibold text-on-surface truncate">
            {name.trim() || 'No contact selected yet'}
          </h2>
          <p className="font-mono text-[13px] text-on-surface-variant tabular-nums truncate">
            {phone.trim() || 'Pick a contact above or enter manually'}
          </p>
        </div>
      </article>

      {nativePhones.length > 1 && (
        <div className="flex flex-col gap-2">
          <span className="font-label text-xs font-semibold text-on-surface">
            This contact has multiple numbers — pick one:
          </span>
          <div className="flex flex-wrap gap-2">
            {nativePhones.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPhone(num)}
                className={`rounded-full px-3.5 py-1.5 font-mono text-xs tabular-nums border transition-colors cursor-pointer ${
                  phone === num
                    ? 'bg-secondary-container border-primary/50 text-on-secondary-container font-medium'
                    : 'bg-surface-container-lowest border-outline-variant/40 text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>
      )}

      {duplicateMatch && (
        <div
          role="status"
          className="rounded-2xl bg-secondary-container/75 border border-primary/30 p-4 flex flex-col gap-2.5"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="w-5 h-5 text-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="font-label text-sm font-semibold text-on-surface">
                Already saved as {duplicateMatch.name}
              </p>
              <p className="font-body text-xs text-on-secondary-container">
                Previously met at {duplicateMatch.whereMet} on{' '}
                {formatShortDate(duplicateMatch.dateMet)}. Saving will update this
                record instead of creating a duplicate.
              </p>
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onOpenExisting(duplicateMatch.id)}
              className="font-label text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              View existing contact
            </button>
          </div>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
        {(isCustomMode || (isNativeMode && !phone.trim())) && (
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
            <span>
              {saving
                ? 'Saving...'
                : duplicateMatch
                ? 'Update existing contact'
                : 'Save'}
            </span>
          </button>
        </div>

        {savedMessage && (
          <div
            role="status"
            className="rounded-xl bg-secondary-container text-on-secondary-container px-4 py-3 flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <span className="font-body text-sm">{savedMessage}</span>
          </div>
        )}
      </form>
    </div>
  );
}
