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

export interface PhonePickerPreset {
  id: string;
  name: string;
  shortName: string;
  phone: string;
  avatarKey: AvatarKey;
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

export const PHONE_PICKER_PRESETS: PhonePickerPreset[] = [
  {
    id: 'preset-zainab',
    name: 'Zainab Bello',
    shortName: 'Zainab B.',
    phone: '+234 805 219 7734',
    avatarKey: 'hannah',
  },
  {
    id: 'preset-emeka',
    name: 'Emeka Nwosu',
    shortName: 'Emeka N.',
    phone: '+234 814 662 4908',
    avatarKey: 'david',
  },
  {
    id: 'preset-funke',
    name: 'Funke Balogun',
    shortName: 'Funke B.',
    phone: '+234 708 943 1285',
    avatarKey: 'elena',
  },
];

export const STARTER_CONTACTS: ContactRecord[] = [
  {
    id: 'amina-yusuf',
    ownerId: 'local-preview',
    name: 'Amina Yusuf',
    phone: '+234 803 412 8910',
    avatarKey: 'maya',
    dateMet: '2026-10-14',
    whereMet: 'Maitama Amusement Park, Abuja',
    notes: 'Product architect from Abuja; recommended a quiet bookstore near Wuse II.',
    createdAtMs: 1791993600000,
    updatedAtMs: 1791993600000,
  },
  {
    id: 'chidinma-okafor',
    ownerId: 'local-preview',
    name: 'Chidinma Okafor',
    phone: '+234 809 551 3402',
    avatarKey: 'priya',
    dateMet: '2026-12-18',
    whereMet: 'Terra Kulture, Victoria Island',
    notes: 'Curator hosting a contemporary textile showcase; promised to share the exhibition calendar.',
    createdAtMs: 1797609600000,
    updatedAtMs: 1797609600000,
  },
  {
    id: 'ngozi-eze',
    ownerId: 'local-preview',
    name: 'Ngozi Eze',
    phone: '+234 701 628 9431',
    avatarKey: 'elena',
    dateMet: '2026-12-01',
    whereMet: 'Nike Art Gallery, Lekki',
    notes: 'Independent bookshop founder; loves hosting Sunday literary salons.',
    createdAtMs: 1796140800000,
    updatedAtMs: 1796140800000,
  },
  {
    id: 'tunde-adeyemi',
    ownerId: 'local-preview',
    name: 'Tunde Adeyemi',
    phone: '+234 812 774 2056',
    avatarKey: 'marcus',
    dateMet: '2026-11-03',
    whereMet: 'Lekki Phase 1 Coffee Co.',
    notes: 'Fintech engineer working on cross-border payments; great chat about cycling routes.',
    createdAtMs: 1793721600000,
    updatedAtMs: 1793721600000,
  },
  {
    id: 'sadiq-ibrahim',
    ownerId: 'local-preview',
    name: 'Sadiq Ibrahim',
    phone: '+234 806 398 1147',
    avatarKey: 'david',
    dateMet: '2026-09-22',
    whereMet: 'Jabi Lake Mall, Abuja',
    notes: 'Documentary photographer covering northern architecture and markets.',
    createdAtMs: 1790092800000,
    updatedAtMs: 1790092800000,
  },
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
