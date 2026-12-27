export type AvatarKey =
  | 'maya'
  | 'priya'
  | 'elena'
  | 'marcus'
  | 'david'
  | 'hannah'
  | 'initials';

export interface ContactRecord {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  avatarKey: AvatarKey;
  dateMet: string;
  whereMet: string;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ContactInput {
  name: string;
  phone: string;
  avatarKey: AvatarKey;
  dateMet: string;
  whereMet: string;
  notes: string;
}

export const AVATAR_IMAGES: Record<Exclude<AvatarKey, 'initials'>, string> = {
  maya: '/src/assets/images/ng_amina_1798351196356.jpg',
  priya: '/src/assets/images/ng_chidinma_1798351195636.jpg',
  elena: '/src/assets/images/ng_ngozi_1798351195554.jpg',
  marcus: '/src/assets/images/ng_tunde_1798351195373.jpg',
  david: '/src/assets/images/ng_sadiq_1798351196418.jpg',
  hannah: '/src/assets/images/ng_zainab_1798351196793.jpg',
};

export const CONTACT_LIMITS = {
  nameMin: 1,
  nameMax: 100,
  phoneMin: 1,
  phoneMax: 40,
  whereMetMin: 1,
  whereMetMax: 140,
  notesMax: 500,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const ALLOWED_AVATAR_KEYS: readonly AvatarKey[] = [
  'maya',
  'priya',
  'elena',
  'marcus',
  'david',
  'hannah',
  'initials',
];

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatShortDate(iso: string): string {
  if (!CONTACT_LIMITS.datePattern.test(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export function formatLongDate(iso: string): string {
  if (!CONTACT_LIMITS.datePattern.test(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sanitizeContactInput(raw: ContactInput): {
  valid: boolean;
  error?: string;
  data?: ContactInput;
} {
  const name = raw.name.trim().slice(0, CONTACT_LIMITS.nameMax);
  const phone = raw.phone.trim().slice(0, CONTACT_LIMITS.phoneMax);
  const whereMet = raw.whereMet.trim().slice(0, CONTACT_LIMITS.whereMetMax);
  const notes = raw.notes.trim().slice(0, CONTACT_LIMITS.notesMax);
  const dateMet = raw.dateMet.trim();
  const avatarKey: AvatarKey = ALLOWED_AVATAR_KEYS.includes(raw.avatarKey)
    ? raw.avatarKey
    : 'initials';

  if (name.length < CONTACT_LIMITS.nameMin) {
    return { valid: false, error: 'Please enter a contact name.' };
  }
  if (phone.length < CONTACT_LIMITS.phoneMin) {
    return { valid: false, error: 'Please enter a phone number.' };
  }
  if (!CONTACT_LIMITS.datePattern.test(dateMet)) {
    return { valid: false, error: 'Please choose a valid meeting date.' };
  }
  if (whereMet.length < CONTACT_LIMITS.whereMetMin) {
    return { valid: false, error: 'Please enter where you met.' };
  }

  return {
    valid: true,
    data: { name, phone, avatarKey, dateMet, whereMet, notes },
  };
}

export function makeSafeDocId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${slug || 'contact'}-${suffix}`;
}
