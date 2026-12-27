import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  MessageCircle,
  MessageSquare,
  NotebookPen,
  Phone,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  AVATAR_IMAGES,
  AvatarKey,
  CONTACT_LIMITS,
  ContactInput,
  ContactRecord,
  formatLongDate,
  sanitizeContactInput,
} from '../data/contacts';
import {
  buildSmsHref,
  buildTelHref,
  buildWhatsAppHref,
  shareContactVCard,
} from '../lib/phoneContacts';
import { Avatar } from './Avatar';

interface ContactDetailsViewProps {
  contact: ContactRecord;
  onBack: () => void;
  onUpdate: (contactId: string, input: ContactInput) => Promise<void>;
  onDelete: (contactId: string) => Promise<void>;
}

const EDITABLE_AVATAR_KEYS: AvatarKey[] = [
  'maya',
  'priya',
  'elena',
  'marcus',
  'david',
  'hannah',
  'initials',
];

export function ContactDetailsView({
  contact,
  onBack,
  onUpdate,
  onDelete,
}: ContactDetailsViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneNotice, setPhoneNotice] = useState<string | null>(null);

  const [name, setName] = useState(contact.name);
  const [phone, setPhone] = useState(contact.phone);
  const [avatarKey, setAvatarKey] = useState<AvatarKey>(contact.avatarKey);
  const [dateMet, setDateMet] = useState(contact.dateMet);
  const [whereMet, setWhereMet] = useState(contact.whereMet);
  const [notes, setNotes] = useState(contact.notes);

  const handleToggleEdit = () => {
    setError(null);
    setConfirmDelete(false);
    if (!isEditing) {
      setName(contact.name);
      setPhone(contact.phone);
      setAvatarKey(contact.avatarKey);
      setDateMet(contact.dateMet);
      setWhereMet(contact.whereMet);
      setNotes(contact.notes);
    }
    setIsEditing((prev) => !prev);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const check = sanitizeContactInput({
      name,
      phone,
      avatarKey,
      dateMet,
      whereMet,
      notes,
    });
    if (!check.valid || !check.data) {
      setError(check.error ?? 'Please fill in all required fields.');
      return;
    }

    setSaving(true);
    try {
      await onUpdate(contact.id, check.data);
      setIsEditing(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not update contact.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onDelete(contact.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete contact.'
      );
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-5">
      <header className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant/40 transition-colors hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-primary shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <h1 className="font-headline text-[17px] leading-[22px] font-semibold text-on-surface">
          Contact Details
        </h1>

        <button
          type="button"
          onClick={handleToggleEdit}
          className="inline-flex items-center justify-center rounded-full bg-secondary-container text-on-secondary-container px-4 py-2 min-h-[40px] font-label text-sm font-semibold transition-colors hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-2 focus-visible:outline-primary shrink-0 cursor-pointer"
        >
          {isEditing ? 'Cancel' : 'Edit'}
        </button>
      </header>

      <section
        aria-label="Contact identity"
        className="pt-4 pb-2 flex flex-col items-center text-center gap-3"
      >
        <Avatar
          name={isEditing ? name || contact.name : contact.name}
          avatarKey={isEditing ? avatarKey : contact.avatarKey}
          size="xl"
          className="ring-4 ring-surface-container-lowest shadow-sm"
        />
        <div className="flex flex-col items-center gap-1">
          <h2 className="font-headline text-[28px] leading-[34px] font-bold tracking-[-0.35px] text-on-surface">
            {contact.name}
          </h2>
          <a
            href={buildTelHref(contact.phone)}
            aria-label={`Call ${contact.name} at ${contact.phone}`}
            className="inline-flex items-center gap-1.5 font-mono text-[13px] leading-[18px] text-primary hover:underline tabular-nums py-0.5 rounded-md focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{contact.phone}</span>
          </a>
        </div>
        {!isEditing && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href={buildTelHref(contact.phone)}
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container text-on-secondary-container px-4 py-2 min-h-[40px] font-label text-xs font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Call</span>
            </a>
            <a
              href={buildSmsHref(contact.phone)}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low border border-outline-variant/30 px-4 py-2 min-h-[40px] font-label text-xs font-semibold text-primary hover:bg-secondary-container transition-colors whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>SMS</span>
            </a>
            <a
              href={buildWhatsAppHref(contact.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low border border-outline-variant/30 px-4 py-2 min-h-[40px] font-label text-xs font-semibold text-primary hover:bg-secondary-container transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => {
                void shareContactVCard({
                  name: contact.name,
                  phone: contact.phone,
                  dateMet: contact.dateMet,
                  whereMet: contact.whereMet,
                  notes: contact.notes,
                }).then((out) => setPhoneNotice(out.message));
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low border border-outline-variant/30 px-4 py-2 min-h-[40px] font-label text-xs font-semibold text-primary hover:bg-secondary-container transition-colors whitespace-nowrap cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Save to Phone</span>
            </button>
          </div>
        )}
        {!isEditing && phoneNotice && (
          <p
            role="status"
            className="max-w-sm rounded-xl bg-surface-container-low text-on-secondary-container border border-outline-variant/25 px-3.5 py-2 font-body text-xs text-left"
          >
            {phoneNotice}
          </p>
        )}
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-error-container text-on-error-container px-4 py-3 font-body text-sm"
        >
          {error}
        </p>
      )}

      {!isEditing ? (
        <section aria-label="Meeting details" className="flex flex-col gap-3">
          <article className="w-full rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-secondary-container text-primary flex items-center justify-center shrink-0">
              <Calendar className="w-[22px] h-[22px]" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <h3 className="font-label text-xs font-medium text-on-surface-variant">
                Date Met
              </h3>
              <p className="font-headline text-xl font-semibold text-on-surface tabular-nums">
                {formatLongDate(contact.dateMet)}
              </p>
            </div>
          </article>

          <article className="w-full rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-secondary-container text-primary flex items-center justify-center shrink-0">
              <MapPin className="w-[22px] h-[22px]" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <h3 className="font-label text-xs font-medium text-on-surface-variant">
                Where We Met
              </h3>
              <p className="font-headline text-xl font-semibold text-on-surface">
                {contact.whereMet}
              </p>
            </div>
          </article>

          {contact.notes.trim().length > 0 && (
            <article className="w-full rounded-2xl bg-surface-container-lowest border border-outline-variant/30 p-5 flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-secondary-container text-primary flex items-center justify-center shrink-0">
                <NotebookPen className="w-[22px] h-[22px]" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                <h3 className="font-label text-xs font-medium text-on-surface-variant">
                  Memory Note
                </h3>
                <p className="font-body text-sm leading-relaxed text-on-surface">
                  {contact.notes}
                </p>
              </div>
            </article>
          )}

          <div className="pt-4">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-outline-variant/40 bg-transparent text-error px-5 py-3 font-label text-sm font-medium hover:bg-error-container transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Delete contact</span>
              </button>
            ) : (
              <div className="rounded-2xl bg-error-container/70 border border-error/25 p-4 flex flex-col gap-3">
                <p className="font-body text-sm text-on-error-container text-center">
                  Remove {contact.name} from Recall Buddy?
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 rounded-full bg-surface-container-lowest text-on-surface px-4 py-2.5 font-label text-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer"
                  >
                    Keep
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDeleteConfirm()}
                    className="flex-1 rounded-full bg-error text-on-error px-4 py-2.5 font-label text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
                  >
                    {deleting ? 'Removing...' : 'Remove'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      ) : (
        <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="font-label text-sm font-semibold text-on-surface">
              Portrait
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {EDITABLE_AVATAR_KEYS.map((key) => {
                const active = avatarKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAvatarKey(key)}
                    className={`rounded-full p-0.5 border-2 transition-colors cursor-pointer ${
                      active ? 'border-primary' : 'border-transparent hover:border-outline-variant'
                    }`}
                  >
                    {key === 'initials' ? (
                      <Avatar name={name || contact.name} avatarKey="initials" size="sm" />
                    ) : (
                      <img
                        src={AVATAR_IMAGES[key]}
                        alt={key}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="w-full flex flex-col gap-1.5">
            <span className="font-label text-sm font-semibold text-on-surface">
              Full Name
            </span>
            <input
              type="text"
              required
              maxLength={CONTACT_LIMITS.nameMax}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 px-4 py-3 font-body text-base text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>

          <label className="w-full flex flex-col gap-1.5">
            <span className="font-label text-sm font-semibold text-on-surface">
              Phone Number
            </span>
            <input
              type="tel"
              required
              maxLength={CONTACT_LIMITS.phoneMax}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 px-4 py-3 font-mono text-[13px] text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none tabular-nums"
            />
          </label>

          <label className="w-full flex flex-col gap-1.5">
            <span className="font-label text-sm font-semibold text-on-surface">
              Date Met
            </span>
            <input
              type="date"
              required
              value={dateMet}
              onChange={(e) => setDateMet(e.target.value)}
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 px-4 py-3 font-mono text-[13px] text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none tabular-nums"
            />
          </label>

          <label className="w-full flex flex-col gap-1.5">
            <span className="font-label text-sm font-semibold text-on-surface">
              Where We Met
            </span>
            <input
              type="text"
              required
              maxLength={CONTACT_LIMITS.whereMetMax}
              value={whereMet}
              onChange={(e) => setWhereMet(e.target.value)}
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 px-4 py-3 font-body text-base text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>

          <label className="w-full flex flex-col gap-1.5">
            <span className="font-label text-sm font-semibold text-on-surface">
              Memory Note
            </span>
            <textarea
              rows={3}
              maxLength={CONTACT_LIMITS.notesMax}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional details to remember..."
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant/60 px-4 py-3 font-body text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none resize-none"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-6 py-3.5 font-label text-sm font-semibold transition-colors hover:bg-on-primary-container disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      )}
    </div>
  );
}
