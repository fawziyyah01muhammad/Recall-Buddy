import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ContactInput,
  ContactRecord,
  makeSafeDocId,
  sanitizeContactInput,
} from '../data/contacts';
import { db, handleFirestoreError, OperationType } from './firebase';
import { findDuplicateContact } from './phoneContacts';

const LOCAL_STORAGE_KEY = 'recall_buddy_preview_contacts_v2';

// Exact fingerprints of previously seeded local demo records so they are removed
// without touching any real user-created contacts.
const LEGACY_DEMO_FINGERPRINTS = new Set<string>([
  'amina-yusuf|+234 803 412 8910',
  'chidinma-okafor|+234 809 551 3402',
  'ngozi-eze|+234 701 628 9431',
  'tunde-adeyemi|+234 812 774 2056',
  'sadiq-ibrahim|+234 806 398 1147',
]);

function toMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

export function loadLocalContacts(): ContactRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as ContactRecord[]).filter((record) => {
      if (!record || typeof record !== 'object') return false;
      const isLegacyDemo =
        record.ownerId === 'local-preview' &&
        LEGACY_DEMO_FINGERPRINTS.has(`${record.id}|${record.phone}`);
      return !isLegacyDemo;
    });
  } catch {
    return [];
  }
}

export function saveLocalContacts(contacts: ContactRecord[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(contacts));
  } catch {
    // ignore storage quota failures in preview mode
  }
}

export function subscribeUserContacts(
  uid: string,
  onData: (contacts: ContactRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/contacts`;
  const q = query(
    collection(db, 'users', uid, 'contacts'),
    where('ownerId', '==', uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ContactRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? uid),
          name: String(d.name ?? ''),
          phone: String(d.phone ?? ''),
          avatarKey: d.avatarKey ?? 'initials',
          dateMet: String(d.dateMet ?? ''),
          whereMet: String(d.whereMet ?? ''),
          notes: String(d.notes ?? ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createContactRemote(
  uid: string,
  raw: ContactInput
): Promise<string> {
  const check = sanitizeContactInput(raw);
  if (!check.valid || !check.data) {
    throw new Error(check.error ?? 'Invalid contact details.');
  }
  const contactId = makeSafeDocId(check.data.name);
  const path = `users/${uid}/contacts/${contactId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'contacts', contactId), {
      ownerId: uid,
      name: check.data.name,
      phone: check.data.phone,
      avatarKey: check.data.avatarKey,
      dateMet: check.data.dateMet,
      whereMet: check.data.whereMet,
      notes: check.data.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return contactId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateContactRemote(
  uid: string,
  contactId: string,
  raw: ContactInput
): Promise<void> {
  const check = sanitizeContactInput(raw);
  if (!check.valid || !check.data) {
    throw new Error(check.error ?? 'Invalid contact details.');
  }
  const path = `users/${uid}/contacts/${contactId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'contacts', contactId), {
      name: check.data.name,
      phone: check.data.phone,
      avatarKey: check.data.avatarKey,
      dateMet: check.data.dateMet,
      whereMet: check.data.whereMet,
      notes: check.data.notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteContactRemote(
  uid: string,
  contactId: string
): Promise<void> {
  const path = `users/${uid}/contacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'contacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncLocalContactsToRemote(
  uid: string,
  localContacts: ContactRecord[],
  existingRemote: ContactRecord[]
): Promise<{ uploaded: number; remaining: ContactRecord[] }> {
  const toUpload = localContacts.filter((local) => {
    if (!local.name.trim() || !local.phone.trim() || !local.dateMet.trim() || !local.whereMet.trim()) {
      return false;
    }
    return !findDuplicateContact(existingRemote, local.phone);
  });

  if (toUpload.length === 0) {
    return { uploaded: 0, remaining: [] };
  }

  let uploaded = 0;
  const remaining: ContactRecord[] = [];
  for (const contact of toUpload) {
    try {
      await createContactRemote(uid, {
        name: contact.name,
        phone: contact.phone,
        avatarKey: contact.avatarKey,
        dateMet: contact.dateMet,
        whereMet: contact.whereMet,
        notes: contact.notes,
      });
      uploaded += 1;
    } catch {
      remaining.push(contact);
    }
  }
  return { uploaded, remaining };
}
