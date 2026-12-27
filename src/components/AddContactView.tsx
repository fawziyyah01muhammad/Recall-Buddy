import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookUser,
  Calendar,
  CheckCircle2,
  Download,
  MapPin,
  Phone,
  Share2,
  ShieldCheck,
  Smartphone,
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
  COUNTRY_CODES,
  PhoneSaveOutcome,
  canShareVCardFile,
  combinePhoneWithCountryCode,
  downloadVCard,
  findDuplicateContact,
  isContactPickerSupported,
  isValidPhoneNumber,
  pickNativeContact,
  saveContactToPhone,
  shareContactVCard,
  splitCountryCode,
} from '../lib/phoneContacts';
import { Avatar } from './Avatar';

interface AddContactViewProps {
  existingContacts: ContactRecord[];
  onBack: () => void;
  onSave: (input: ContactInput) => Promise<string>;
  onUpdateExisting: (contactId: string, input: ContactInput) => Promise<void>;
  onOpenExisting: (contactId: string) => void;
}

interface SavedResultState {
  contactId: string;
  contact: ContactInput;
  wasUpdate: boolean;
  requestedPhoneSave: boolean;
  phoneOutcome: PhoneSaveOutcome | null;
  phoneConfirmed: boolean;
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

  const [selectedPresetId, setSelectedPresetId] = useState<string>('manual');
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+234');
  const [localPhone, setLocalPhone] = useState('');
  const [nativePhones, setNativePhones] = useState<string[]>([]);
  const [avatarKey, setAvatarKey] = useState<AvatarKey>('initials');
  const [dateMet, setDateMet] = useState(today);
  const [whereMet, setWhereMet] = useState('');
  const [notes, setNotes] = useState('');
  const [saveToPhone, setSaveToPhone] = useState(true);
  const [fromExistingPhoneContact, setFromExistingPhoneContact] = useState(false);

  const [pickerNotice, setPickerNotice] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedResult, setSavedResult] = useState<SavedResultState | null>(null);
  const [phoneActionNotice, setPhoneActionNotice] = useState<string | null>(null);

  const fullPhone = useMemo(
    () => combinePhoneWithCountryCode(countryCode, localPhone),
    [countryCode, localPhone]
  );

  const duplicateMatch = useMemo(() => {
    if (!fullPhone.trim() || !isValidPhoneNumber(fullPhone)) return null;
    return findDuplicateContact(existingContacts, fullPhone);
  }, [existingContacts, fullPhone]);

  const canShareCard = useMemo(() => {
    if (!savedResult) return false;
    return canShareVCardFile({
      name: savedResult.contact.name,
      phone: savedResult.contact.phone,
      dateMet: savedResult.contact.dateMet,
      whereMet: savedResult.contact.whereMet,
      notes: savedResult.contact.notes,
    });
  }, [savedResult]);

  const applyFullPhoneToInputs = (rawPhone: string) => {
    const split = splitCountryCode(rawPhone);
    if (split.countryCode) {
      setCountryCode(split.countryCode);
      setLocalPhone(split.localNumber);
    } else {
      setLocalPhone(rawPhone.trim());
    }
  };

  const handleSelectPreset = (presetId: string) => {
    setError(null);
    setPickerNotice(null);
    setNativePhones([]);
    setSavedResult(null);
    setSelectedPresetId(presetId);

    if (presetId === 'manual') {
      setName('');
      setLocalPhone('');
      setCountryCode('+234');
      setAvatarKey('initials');
      setFromExistingPhoneContact(false);
      setSaveToPhone(true);
      return;
    }

    const found = PHONE_PICKER_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setName(found.name);
      applyFullPhoneToInputs(found.phone);
      setAvatarKey(found.avatarKey);
      setFromExistingPhoneContact(false);
      setSaveToPhone(true);
    }
  };

  const handlePickNativeContact = async () => {
    setError(null);
    setPickerNotice(null);
    setSavedResult(null);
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
        if (result.phones[0]) {
          applyFullPhoneToInputs(result.phones[0]);
        } else {
          setLocalPhone('');
          setPickerNotice(
            'This contact has no saved phone number. Please enter one below.'
          );
        }
        setAvatarKey('initials');
        // Contact already exists in phone address book — avoid duplicating it
        setFromExistingPhoneContact(true);
        setSaveToPhone(false);
        return;
      }

      setPickerNotice(result.message);
      setSelectedPresetId('manual');
    } finally {
      setPicking(false);
    }
  };

  const handleResetForAnother = () => {
    setSavedResult(null);
    setPhoneActionNotice(null);
    setError(null);
    setPickerNotice(null);
    setNativePhones([]);
    setSelectedPresetId('manual');
    setName('');
    setLocalPhone('');
    setCountryCode('+234');
    setAvatarKey('initials');
    setDateMet(today);
    setWhereMet('');
    setNotes('');
    setFromExistingPhoneContact(false);
    setSaveToPhone(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setPhoneActionNotice(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a full name.');
      return;
    }

    if (!isValidPhoneNumber(fullPhone)) {
      setError('Please enter a valid phone number (7–15 digits).');
      return;
    }

    const result = sanitizeContactInput({
      name: trimmedName,
      phone: fullPhone,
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
      let contactId: string;
      let wasUpdate = false;

      if (duplicateMatch) {
        const updatedInput: ContactInput = {
          ...result.data,
          avatarKey:
            duplicateMatch.avatarKey !== 'initials'
              ? duplicateMatch.avatarKey
              : result.data.avatarKey,
        };
        await onUpdateExisting(duplicateMatch.id, updatedInput);
        contactId = duplicateMatch.id;
        wasUpdate = true;
      } else {
        contactId = await onSave(result.data);
      }

      let phoneOutcome: PhoneSaveOutcome | null = null;
      const shouldSaveToPhone = saveToPhone && !fromExistingPhoneContact;
      if (shouldSaveToPhone) {
        phoneOutcome = await saveContactToPhone({
          name: result.data.name,
          phone: result.data.phone,
          dateMet: result.data.dateMet,
          whereMet: result.data.whereMet,
          notes: result.data.notes,
        });
      }

      setSavedResult({
        contactId,
        contact: result.data,
        wasUpdate,
        requestedPhoneSave: shouldSaveToPhone,
        phoneOutcome,
        phoneConfirmed: phoneOutcome?.status === 'saved_native',
      });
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

  if (savedResult) {
    const needsPhoneConfirmation =
      savedResult.requestedPhoneSave && !savedResult.phoneConfirmed;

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
            Contact Saved
          </h1>
        </header>

        <article className="w-full rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-5 flex items-center gap-4">
          <Avatar
            name={savedResult.contact.name}
            avatarKey={savedResult.contact.avatarKey}
            size="lg"
            className="ring-2 ring-secondary-container"
          />
          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
            <h2 className="font-headline text-xl font-semibold text-on-surface truncate">
              {savedResult.contact.name}
            </h2>
            <p className="font-mono text-[13px] text-on-surface-variant tabular-nums truncate">
              {savedResult.contact.phone}
            </p>
            <p className="font-body text-xs text-on-surface-variant truncate">
              {savedResult.contact.whereMet} · {formatShortDate(savedResult.contact.dateMet)}
            </p>
          </div>
        </article>

        <div className="rounded-2xl bg-secondary-container text-on-secondary-container p-4 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-label text-sm font-semibold text-on-surface">
              {savedResult.wasUpdate
                ? 'Updated in Recall Buddy'
                : 'Saved to Recall Buddy'}
            </p>
            <p className="font-body text-xs text-on-secondary-container">
              Your meeting date, location, and phone number are saved in the app.
            </p>
          </div>
        </div>

        {savedResult.requestedPhoneSave && (
          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-5 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary-container text-primary flex items-center justify-center shrink-0">
                {savedResult.phoneConfirmed ? (
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Smartphone className="w-5 h-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-label text-sm font-semibold text-on-surface">
                  {savedResult.phoneConfirmed
                    ? 'Confirmed saved to phone contacts'
                    : 'Finish saving to your phone Contacts app'}
                </p>
                <p className="font-body text-xs text-on-surface-variant mt-0.5">
                  {savedResult.phoneConfirmed
                    ? `${savedResult.contact.name} is saved in Recall Buddy and confirmed in your phone contacts.`
                    : savedResult.phoneOutcome?.message ??
                      'Open the downloaded contact card (.vcf) or share it to Contacts to confirm saving.'}
                </p>
              </div>
            </div>

            {needsPhoneConfirmation && (
              <div className="flex flex-col gap-2 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {canShareCard && (
                    <button
                      type="button"
                      onClick={() => {
                        void shareContactVCard({
                          name: savedResult.contact.name,
                          phone: savedResult.contact.phone,
                          dateMet: savedResult.contact.dateMet,
                          whereMet: savedResult.contact.whereMet,
                          notes: savedResult.contact.notes,
                        }).then((out) => setPhoneActionNotice(out.message));
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-secondary-container text-on-secondary-container px-4 py-2.5 min-h-[44px] font-label text-xs font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors cursor-pointer"
                    >
                      <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Share to Contacts</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const { filename } = downloadVCard({
                        name: savedResult.contact.name,
                        phone: savedResult.contact.phone,
                        dateMet: savedResult.contact.dateMet,
                        whereMet: savedResult.contact.whereMet,
                        notes: savedResult.contact.notes,
                      });
                      setPhoneActionNotice(
                        `Downloaded ${filename}. Open it to save in your phone's Contacts app.`
                      );
                    }}
                    className={`inline-flex items-center justify-center gap-2 rounded-full border border-outline-variant/40 bg-surface-container-low text-on-surface px-4 py-2.5 min-h-[44px] font-label text-xs font-semibold hover:bg-secondary-container transition-colors cursor-pointer ${
                      canShareCard ? '' : 'sm:col-span-2'
                    }`}
                  >
                    <Download className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>Download .vcf again</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSavedResult((prev) =>
                      prev ? { ...prev, phoneConfirmed: true } : prev
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-5 py-3 min-h-[44px] font-label text-sm font-semibold hover:bg-on-primary-container transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>I saved it to my phone</span>
                </button>
              </div>
            )}

            {phoneActionNotice && !savedResult.phoneConfirmed && (
              <p
                role="status"
                className="rounded-xl bg-surface-container-low text-on-secondary-container px-3.5 py-2 font-body text-xs"
              >
                {phoneActionNotice}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={() => onOpenExisting(savedResult.contactId)}
            className={`flex-1 inline-flex items-center justify-center rounded-full px-5 py-3.5 min-h-[48px] font-label text-sm font-semibold transition-colors cursor-pointer ${
              needsPhoneConfirmation
                ? 'bg-secondary-container text-on-secondary-container hover:bg-primary-container'
                : 'bg-primary text-on-primary hover:bg-on-primary-container'
            }`}
          >
            View contact
          </button>
          <button
            type="button"
            onClick={handleResetForAnother}
            className="flex-1 inline-flex items-center justify-center rounded-full border border-outline-variant/40 bg-surface-container-lowest text-on-surface px-5 py-3.5 min-h-[48px] font-label text-sm font-semibold hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            Add another
          </button>
        </div>
      </div>
    );
  }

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

      <section aria-label="Import existing phone contact" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-label text-sm font-semibold text-on-surface">
            Pick an existing contact
          </span>
          <span className="font-label text-xs font-medium text-on-surface-variant">
            Optional
          </span>
        </div>

        <button
          type="button"
          disabled={picking}
          onClick={() => void handlePickNativeContact()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-secondary-container text-on-secondary-container px-5 py-3 min-h-[46px] font-label text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 cursor-pointer"
        >
          <BookUser className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {picking
              ? 'Opening phone contacts...'
              : pickerSupported
              ? 'Select from phone contacts'
              : 'Select from phone contacts (Android Chrome)'}
          </span>
        </button>

        {pickerNotice && (
          <p
            role="status"
            className="rounded-xl bg-surface-container-low text-on-secondary-container border border-outline-variant/25 px-4 py-2.5 font-body text-xs"
          >
            {pickerNotice}
          </p>
        )}

        <div className="grid grid-cols-4 gap-2 pt-0.5">
          {PHONE_PICKER_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectPreset(preset.id)}
                className={`rounded-xl border p-2 flex flex-col items-center gap-1 text-center transition-colors cursor-pointer ${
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
            aria-pressed={selectedPresetId === 'manual'}
            onClick={() => handleSelectPreset('manual')}
            className={`rounded-xl border p-2 flex flex-col items-center justify-center gap-1 text-center transition-colors cursor-pointer ${
              selectedPresetId === 'manual'
                ? 'bg-secondary-container border-primary/50 text-on-secondary-container'
                : 'bg-surface-container-lowest border-outline-variant/40 text-on-surface hover:bg-surface-container-low'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-surface-container text-primary flex items-center justify-center">
              <UserIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="font-label text-xs font-medium leading-tight">
              New
            </span>
          </button>
        </div>
      </section>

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
                onClick={() => applyFullPhoneToInputs(num)}
                className={`rounded-full px-3.5 py-1.5 font-mono text-xs tabular-nums border transition-colors cursor-pointer ${
                  fullPhone.replace(/\s+/g, '') === num.replace(/\s+/g, '')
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

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
        <label className="w-full flex flex-col gap-1.5">
          <span className="font-label text-sm font-semibold text-on-surface">
            Full Name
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
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 pl-11 pr-4 py-3.5 font-body text-base text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
        </label>

        <div className="w-full flex flex-col gap-1.5">
          <span className="font-label text-sm font-semibold text-on-surface">
            Phone Number
          </span>
          <div className="flex items-stretch gap-2">
            <select
              aria-label="Country code"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="rounded-xl bg-surface-container-lowest border border-outline-variant/60 px-3 py-3.5 font-mono text-[13px] text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none shrink-0"
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
              <option value="">Other</option>
            </select>
            <div className="relative flex-1 flex items-center min-w-0">
              <Phone
                className="w-[18px] h-[18px] text-primary absolute left-4 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="tel"
                required
                maxLength={CONTACT_LIMITS.phoneMax}
                value={localPhone}
                onChange={(e) => setLocalPhone(e.target.value)}
                placeholder={countryCode === '+234' ? '803 000 0000' : '+...'}
                className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 pl-11 pr-4 py-3.5 font-mono text-[13px] text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none tabular-nums"
              />
            </div>
          </div>
          {fullPhone && (
            <span className="font-mono text-xs text-on-surface-variant tabular-nums px-1">
              Will save as {fullPhone}
            </span>
          )}
        </div>

        {duplicateMatch && (
          <div
            role="status"
            className="rounded-2xl bg-secondary-container/75 border border-primary/30 p-4 flex flex-col gap-2"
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

        <label className="w-full flex flex-col gap-1.5">
          <span className="font-label text-sm font-semibold text-on-surface">
            Date Met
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

        <label className="w-full flex flex-col gap-1.5">
          <span className="font-label text-sm font-semibold text-on-surface">
            Where We Met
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

        <label className="w-full flex flex-col gap-1.5">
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

        <label className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-4 flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={saveToPhone}
            disabled={fromExistingPhoneContact}
            onChange={(e) => setSaveToPhone(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary shrink-0 cursor-pointer disabled:opacity-50"
          />
          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
            <span className="font-label text-sm font-semibold text-on-surface">
              Also save to my phone contacts
            </span>
            <span className="font-body text-xs text-on-surface-variant">
              {fromExistingPhoneContact
                ? 'Disabled because this contact was picked from your phone address book.'
                : 'Creates a contact card (.vcf) you can open to confirm saving in your Android Contacts app.'}
            </span>
          </div>
        </label>

        <p className="flex items-start gap-1.5 font-body text-xs text-on-surface-variant px-1">
          <ShieldCheck
            className="w-4 h-4 text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            Recall Buddy never reads your full address book or modifies existing phone
            contacts.
          </span>
        </p>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-error-container text-on-error-container px-4 py-3 font-body text-sm"
          >
            {error}
          </p>
        )}

        <div className="pt-1">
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
                : 'Save Contact'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
