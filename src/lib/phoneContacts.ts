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
}

declare global {
  interface Navigator {
    contacts?: ContactsManager;
  }
}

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

export function isContactPickerSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean(
    navigator.contacts && typeof navigator.contacts.select === 'function'
  );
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
