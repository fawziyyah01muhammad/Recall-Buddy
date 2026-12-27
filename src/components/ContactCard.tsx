import { Calendar, ChevronRight, MapPin, Phone } from 'lucide-react';
import { ContactRecord, formatShortDate } from '../data/contacts';
import { buildTelHref } from '../lib/phoneContacts';
import { Avatar } from './Avatar';

interface ContactCardProps {
  contact: ContactRecord;
  isSelected?: boolean;
  onSelect: (contactId: string) => void;
}

export function ContactCard({ contact, isSelected = false, onSelect }: ContactCardProps) {
  const telHref = buildTelHref(contact.phone);

  return (
    <article
      onClick={() => onSelect(contact.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(contact.id);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${contact.name}`}
      className={`w-full text-left rounded-2xl border p-4 flex flex-col gap-3 transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        isSelected
          ? 'bg-surface-container-low border-primary/50'
          : 'bg-surface-container-lowest border-outline-variant/30 hover:bg-surface-container-low'
      }`}
    >
      <div className="flex items-center gap-3 w-full">
        <Avatar
          name={contact.name}
          avatarKey={contact.avatarKey}
          size="md"
          className="ring-2 ring-surface-container-lowest"
        />
        <div className="min-w-0 flex-1 flex flex-col items-start gap-0.5">
          <h3 className="font-title text-[17px] leading-[22px] font-semibold text-on-surface truncate max-w-full">
            {contact.name}
          </h3>
          <a
            href={telHref}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Call ${contact.name} at ${contact.phone}`}
            className="inline-flex items-center gap-1.5 font-mono text-[13px] leading-[18px] text-primary hover:underline tabular-nums max-w-full rounded-md py-0.5 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{contact.phone}</span>
          </a>
        </div>
        <ChevronRight
          className="w-5 h-5 text-on-surface-variant shrink-0"
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-surface-container w-full">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1 font-label text-xs font-medium text-on-secondary-container tabular-nums">
          <Calendar className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{formatShortDate(contact.dateMet)}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1 font-label text-xs font-medium text-on-secondary-container max-w-full">
          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
          <span className="truncate">{contact.whereMet}</span>
        </span>
      </div>
    </article>
  );
}
