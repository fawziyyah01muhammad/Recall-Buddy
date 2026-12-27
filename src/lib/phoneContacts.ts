import { ContactRecord } from '../data/contacts';

interface NativeContactEntry {
  name?: string[];
  tel?: string[];
}

interface ContactsManager {
  select: (
    properties: Array<'name' | 'tel'>,
    options?: { multiple?: boolean }
  ) => Promise<NativeContactEntry[]>;
  getProperties?: () => Promise<string[]>;
  // Not implemented in Chrome on Android today, typed strictly for feature detection only
  save?: (contacts: Array<{ name: string[]; tel: string[] }>) => Promise<void>;
}

declare global {
  interface Navigator {
    contacts?: ContactsManager;
  }
}

export interface CountryCodeOption {
  code: string;
  label: string;
}

export const COUNTRY_CODES: CountryCodeOption[] = [
  { code: '+234', label: 'NG +234' },
  { code: '+1', label: 'US/CA +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+233', label: 'GH +233' },
  { code: '+254', label: 'KE +254' },
  { code: '+27', label: 'ZA +27' },
  { code: '+971', label: 'AE +971' },
];

export type PickContactResult =
  | {
      status: 'selected';
      name: string;
      phones: string[];
    }
  | {
      status: 'cancelled';
    }
  | {
      status: 'unsupported';
      message: string;
    }
  | {
      status: 'blocked';
      message: string;
    }
  | {
      status: 'empty';
      message: string;
    }
  | {
      status: 'error';
      message: string;
    };

export type PhoneSaveOutcome =
  | {
      status: 'saved_native';
      message: string;
    }
  | {
      status: 'vcard_downloaded';
      filename: string;
      message: string;
    }
  | {
      status: 'vcard_shared';
      filename: string;
      message: string;
    }
  | {
      status: 'cancelled';
      message: string;
    }
  | {
      status: 'error';
      message: string;
    };

export function isContactPickerSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean(
    navigator.contacts && typeof navigator.contacts.select === 'function'
  );
}

export function isNativeContactSaveSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean(
    navigator.contacts && typeof navigator.contacts.save === 'function'
  );
}

export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent);
}

export async function pickNativeContact(): Promise<PickContactResult> {
  if (!isContactPickerSupported() || !navigator.contacts) {
    return {
      status: 'unsupported',
      message:
        'Your browser does not support picking native phone contacts. You can enter the details manually below.',
    };
  }

  try {
    const requestedProps: Array<'name' | 'tel'> = ['name', 'tel'];
    const selected = await navigator.contacts.select(requestedProps, {
      multiple: false,
    });

    if (!Array.isArray(selected) || selected.length === 0) {
      return { status: 'cancelled' };
    }

    const entry = selected[0];
    const name = (entry.name ?? [])
      .map((n) => n.trim())
      .filter(Boolean)
      .join(' ');
    const phones = Array.from(
      new Set((entry.tel ?? []).map((p) => p.trim()).filter(Boolean))
    );

    if (!name && phones.length === 0) {
      return {
        status: 'empty',
        message:
          'The selected contact has no name or phone number. Please try another contact or enter details manually.',
      };
    }

    return { status: 'selected', name, phones };
  } catch (error) {
    if (error instanceof DOMException) {
      if (error.name === 'AbortError') {
        return { status: 'cancelled' };
      }
      if (error.name === 'SecurityError') {
        return {
          status: 'blocked',
          message:
            'Android blocks phone contact access inside embedded frames. Open the installed app or the direct HTTPS link in Android Chrome, or enter details manually.',
        };
      }
      if (error.name === 'InvalidStateError') {
        return {
          status: 'error',
          message:
            'The contact picker is already open or unavailable right now. Please tap again or enter details manually.',
        };
      }
    }
    return {
      status: 'error',
      message:
        'Could not open your phone contacts. Please enter the contact details manually below.',
    };
  }
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function isValidPhoneNumber(phone: string): boolean {
  const digits = normalizePhoneDigits(phone);
  return digits.length >= 7 && digits.length <= 15;
}

export function combinePhoneWithCountryCode(
  countryCode: string,
  localNumber: string
): string {
  const trimmed = localNumber.trim();
  if (!trimmed) return '';
  // If the user already typed an international prefix starting with +, keep it as entered
  if (trimmed.startsWith('+')) {
    return trimmed;
  }
  const cleanCode = countryCode.trim();
  if (!cleanCode) return trimmed;
  // Strip single leading trunk zero (e.g. Nigerian 0803 412 8910 -> +234 803 412 8910)
  const stripped = trimmed.replace(/^0+/, '');
  return `${cleanCode} ${stripped}`.trim();
}

export function splitCountryCode(fullPhone: string): {
  countryCode: string;
  localNumber: string;
} {
  const trimmed = fullPhone.trim();
  const match = COUNTRY_CODES.find((c) => trimmed.startsWith(c.code));
  if (match) {
    return {
      countryCode: match.code,
      localNumber: trimmed.slice(match.code.length).trim(),
    };
  }
  return {
    countryCode: trimmed.startsWith('+') ? '' : '+234',
    localNumber: trimmed,
  };
}

export function sanitizeDialablePhone(phone: string): string {
  const trimmed = phone.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

export function buildTelHref(phone: string): string {
  const dialable = sanitizeDialablePhone(phone);
  return dialable ? `tel:${dialable}` : '#';
}

export function buildSmsHref(phone: string): string {
  const dialable = sanitizeDialablePhone(phone);
  return dialable ? `sms:${dialable}` : '#';
}

export function buildWhatsAppHref(phone: string): string {
  const trimmed = phone.trim();
  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return '#';
  // Normalize 11-digit local Nigerian numbers (e.g. 0803...) for wa.me
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `234${digits.slice(1)}`;
  }
  return `https://wa.me/${encodeURIComponent(digits)}`;
}

export function findDuplicateContact(
  contacts: ContactRecord[],
  phone: string
): ContactRecord | null {
  const targetDigits = normalizePhoneDigits(phone);
  if (targetDigits.length < 7) return null;
  const targetTail =
    targetDigits.length >= 10 ? targetDigits.slice(-10) : targetDigits;

  return (
    contacts.find((existing) => {
      const existingDigits = normalizePhoneDigits(existing.phone);
      if (!existingDigits) return false;
      if (existingDigits === targetDigits) return true;
      if (existingDigits.length >= 10 && targetDigits.length >= 10) {
        return existingDigits.slice(-10) === targetTail;
      }
      return false;
    }) ?? null
  );
}

function escapeVCardValue(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildVCardFilename(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || 'contact'}.vcf`;
}

export function buildVCardContent(params: {
  name: string;
  phone: string;
  dateMet: string;
  whereMet: string;
  notes?: string;
}): string {
  const cleanName = params.name.trim();
  const parts = cleanName.split(/\s+/).filter(Boolean);
  const firstName = parts[0] ?? cleanName;
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : '';
  const dialable = sanitizeDialablePhone(params.phone);

  const noteLines = [
    `Met at ${params.whereMet.trim()} on ${params.dateMet.trim()}`,
    params.notes?.trim() ? params.notes.trim() : '',
    'Added via Recall Buddy',
  ]
    .filter(Boolean)
    .join('\n');

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCardValue(cleanName)}`,
    `N:${escapeVCardValue(lastName)};${escapeVCardValue(firstName)};;;`,
    `TEL;TYPE=CELL:${dialable || params.phone.trim()}`,
    `NOTE:${escapeVCardValue(noteLines)}`,
    'END:VCARD',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadVCard(params: {
  name: string;
  phone: string;
  dateMet: string;
  whereMet: string;
  notes?: string;
}): { filename: string } {
  const filename = buildVCardFilename(params.name);
  const content = buildVCardContent(params);
  const blob = new Blob([content], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  // Keep blob URL alive long enough for Android Chrome's download manager and open prompt
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  return { filename };
}

export function canShareVCardFile(params: {
  name: string;
  phone: string;
  dateMet: string;
  whereMet: string;
  notes?: string;
}): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function' ||
    typeof File === 'undefined'
  ) {
    return false;
  }
  try {
    const file = new File([buildVCardContent(params)], buildVCardFilename(params.name), {
      type: 'text/vcard',
    });
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function saveContactToPhone(params: {
  name: string;
  phone: string;
  dateMet: string;
  whereMet: string;
  notes?: string;
}): Promise<PhoneSaveOutcome> {
  // Feature-detect hypothetical Contact Manager save API (not shipped in Android Chrome today)
  if (isNativeContactSaveSupported() && navigator.contacts?.save) {
    try {
      await navigator.contacts.save([
        {
          name: [params.name.trim()],
          tel: [sanitizeDialablePhone(params.phone) || params.phone.trim()],
        },
      ]);
      return {
        status: 'saved_native',
        message: `${params.name.trim()} was saved to your phone contacts.`,
      };
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return {
          status: 'cancelled',
          message: 'Phone contact save was cancelled.',
        };
      }
      // Fall through cleanly to vCard fallback if native save rejects
    }
  }

  // Fallback for Android Chrome: download a standards-compliant vCard (.vcf) file.
  // Tapping the downloaded .vcf opens Android's native Contacts "Save contact" dialog.
  try {
    const { filename } = downloadVCard(params);
    return {
      status: 'vcard_downloaded',
      filename,
      message: `Contact card (${filename}) prepared. Open it from your notification bar or Downloads to save ${params.name.trim()} in your phone's Contacts app — or tap a button below if it didn't open automatically.`,
    };
  } catch {
    return {
      status: 'error',
      message:
        'Could not generate the contact card automatically. Please use the Share or Download button below.',
    };
  }
}

export async function shareContactVCard(params: {
  name: string;
  phone: string;
  dateMet: string;
  whereMet: string;
  notes?: string;
}): Promise<PhoneSaveOutcome> {
  const filename = buildVCardFilename(params.name);
  if (!canShareVCardFile(params)) {
    return saveContactToPhone(params);
  }
  try {
    const file = new File([buildVCardContent(params)], filename, {
      type: 'text/vcard',
    });
    await navigator.share({
      title: params.name.trim(),
      files: [file],
    });
    return {
      status: 'vcard_shared',
      filename,
      message:
        'Share sheet opened. Choose Contacts to confirm and save this person in your phone.',
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return {
        status: 'cancelled',
        message: 'Share cancelled. You can download the .vcf contact card instead.',
      };
    }
    return saveContactToPhone(params);
  }
}
