import { DEMO_USERS, SEED_INQUIRIES, SEED_PROPERTIES, type DemoUser } from '../data/seed';
import type {
  Inquiry,
  InquiryInput,
  Profile,
  Property,
  PropertyFilters,
  PropertyInput,
  SignUpInput,
  UserRole,
} from '../types';
import { normalizeEmail } from './format';

const DB_KEY = 'soilsync.db.v1';
const SESSION_KEY = 'soilsync.session.v1';
const DB_VERSION = 1;

interface DemoDb {
  version: number;
  users: DemoUser[];
  properties: Property[];
  inquiries: Inquiry[];
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function seedDb(): DemoDb {
  return {
    version: DB_VERSION,
    users: clone(DEMO_USERS),
    properties: clone(SEED_PROPERTIES),
    inquiries: clone(SEED_INQUIRIES),
  };
}

function loadDb(): DemoDb {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDb;
      if (
        parsed &&
        parsed.version === DB_VERSION &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.properties) &&
        Array.isArray(parsed.inquiries)
      ) {
        return parsed;
      }
    }
  } catch {
    // Corrupt or unavailable storage falls back to a fresh demo database.
  }
  const fresh = seedDb();
  saveDb(fresh);
  return fresh;
}

function saveDb(db: DemoDb): void {
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // Storage can be full (for example after many image uploads); mutations
    // remain in memory for the current call.
  }
}

function toProfile(user: DemoUser): Profile {
  const { password: _password, ...profile } = user;
  return profile;
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function fullNameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? 'Guest';
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function demoGetSession(): Profile | null {
  try {
    const id = window.localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const db = loadDb();
    const user = db.users.find((entry) => entry.id === id);
    return user ? toProfile(user) : null;
  } catch {
    return null;
  }
}

export function demoSignIn(email: string, password: string): Profile {
  const db = loadDb();
  const normalized = normalizeEmail(email);
  const user = db.users.find((entry) => normalizeEmail(entry.email) === normalized);
  if (!user || user.password !== password) {
    throw new Error('That email and password combination doesn’t match our records.');
  }
  try {
    window.localStorage.setItem(SESSION_KEY, user.id);
  } catch {
    // ignore storage failures
  }
  return toProfile(user);
}

export function demoSignUp(input: SignUpInput): Profile {
  const db = loadDb();
  const email = normalizeEmail(input.email);
  if (db.users.some((entry) => normalizeEmail(entry.email) === email)) {
    throw new Error('An account with this email already exists. Try signing in instead.');
  }
  const user: DemoUser = {
    id: `user-${newId()}`,
    full_name: input.fullName.trim(),
    email,
    password: input.password,
    role: input.role,
    phone: input.phone?.trim() || null,
    created_at: new Date().toISOString(),
  };
  db.users.push(user);
  saveDb(db);
  try {
    window.localStorage.setItem(SESSION_KEY, user.id);
  } catch {
    // ignore storage failures
  }
  return toProfile(user);
}

export function demoSignOut(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function demoUpdateProfile(
  userId: string,
  patch: { full_name?: string; phone?: string | null },
): Profile {
  const db = loadDb();
  const user = db.users.find((entry) => entry.id === userId);
  if (!user) throw new Error('Your session has expired. Please sign in again.');
  if (patch.full_name !== undefined) user.full_name = patch.full_name.trim();
  if (patch.phone !== undefined) user.phone = patch.phone?.trim() || null;
  saveDb(db);
  return toProfile(user);
}

export function demoListProperties(filters: PropertyFilters = {}): Property[] {
  const db = loadDb();
  let items = [...db.properties];
  if (filters.status && filters.status !== 'all') {
    items = items.filter((property) => property.status === filters.status);
  }
  if (filters.ownerId) {
    items = items.filter((property) => property.owner_id === filters.ownerId);
  }
  if (filters.featured) {
    items = items.filter((property) => property.featured);
  }
  return items.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

export function demoGetProperty(id: string, viewer?: Profile | null): Property | null {
  const db = loadDb();
  const property = db.properties.find((entry) => entry.id === id);
  if (!property) return null;
  const canViewUnpublished =
    viewer && (viewer.role === 'admin' || (property.owner_id !== null && property.owner_id === viewer.id));
  if (property.status !== 'approved' && !canViewUnpublished) return null;
  return property;
}

export function demoCreateProperty(input: PropertyInput, owner: Profile): Property {
  const db = loadDb();
  const now = new Date().toISOString();
  const property: Property = {
    id: newId(),
    ...input,
    location: `${input.city.trim()}, ${input.state.trim()}`,
    status: 'pending',
    featured: false,
    owner_id: owner.id,
    owner_name: owner.full_name,
    owner_email: owner.email,
    owner_phone: input.owner_phone?.trim() || owner.phone || null,
    latitude: null,
    longitude: null,
    views: 0,
    created_at: now,
    updated_at: now,
  };
  db.properties.unshift(property);
  saveDb(db);
  return property;
}

export interface PropertyPatch extends Partial<PropertyInput> {
  status?: Property['status'];
  featured?: boolean;
}

export function demoUpdateProperty(
  id: string,
  patch: PropertyPatch,
  actor: Profile,
): Property {
  const db = loadDb();
  const property = db.properties.find((entry) => entry.id === id);
  if (!property) throw new Error('This listing could not be found.');
  const isAdmin = actor.role === 'admin';
  const isOwner = property.owner_id !== null && property.owner_id === actor.id;
  if (!isAdmin && !isOwner) throw new Error('You don’t have permission to edit this listing.');

  const next: PropertyPatch = { ...patch };
  if (!isAdmin) {
    delete next.status;
    delete next.featured;
  }
  Object.assign(property, next);
  property.city = property.city.trim();
  property.state = property.state.trim();
  property.location = `${property.city}, ${property.state}`;
  if (property.owner_phone !== undefined) {
    property.owner_phone = property.owner_phone?.trim() || null;
  }
  if (!isAdmin && property.status === 'rejected') {
    property.status = 'pending';
  }
  property.updated_at = new Date().toISOString();
  saveDb(db);
  return property;
}

export function demoDeleteProperty(id: string, actor: Profile): void {
  const db = loadDb();
  const property = db.properties.find((entry) => entry.id === id);
  if (!property) return;
  const isAdmin = actor.role === 'admin';
  const isOwner = property.owner_id !== null && property.owner_id === actor.id;
  if (!isAdmin && !isOwner) throw new Error('You don’t have permission to remove this listing.');
  db.properties = db.properties.filter((entry) => entry.id !== id);
  db.inquiries = db.inquiries.filter((entry) => entry.property_id !== id);
  saveDb(db);
}

export function demoListInquiries(ownerId?: string, includeAll = false): Inquiry[] {
  const db = loadDb();
  let items = [...db.inquiries];
  if (!includeAll && ownerId) {
    items = items.filter((entry) => entry.owner_id === ownerId);
  }
  return items.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

export function demoCreateInquiry(input: InquiryInput): Inquiry {
  const db = loadDb();
  const inquiry: Inquiry = {
    id: newId(),
    ...input,
    phone: input.phone?.trim() || null,
    created_at: new Date().toISOString(),
  };
  db.inquiries.unshift(inquiry);
  saveDb(db);
  return inquiry;
}

export function demoReset(): void {
  try {
    window.localStorage.removeItem(DB_KEY);
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function defaultRoleLabel(role: UserRole): string {
  if (role === 'admin') return 'Admin';
  if (role === 'owner') return 'Owner';
  return 'Buyer';
}

export function nameFromEmail(email: string): string {
  return fullNameFromEmail(email);
}
