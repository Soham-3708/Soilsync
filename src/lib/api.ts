import type { User } from '@supabase/supabase-js';
import type {
  Inquiry,
  InquiryInput,
  ListingStatus,
  Profile,
  Property,
  PropertyFilters,
  PropertyInput,
  SignUpInput,
  UserRole,
} from '../types';
import { friendlyAuthError, normalizeEmail } from './format';
import {
  demoCreateInquiry,
  demoCreateProperty,
  demoDeleteProperty,
  demoGetProperty,
  demoGetSession,
  demoListInquiries,
  demoListProperties,
  demoSignIn,
  demoSignOut,
  demoSignUp,
  demoUpdateProfile,
  demoUpdateProperty,
  type PropertyPatch,
} from './store';
import { isSupabaseConfigured, PROPERTY_IMAGES_BUCKET, supabase } from './supabase';

function isRole(value: unknown): value is UserRole {
  return value === 'user' || value === 'owner' || value === 'admin';
}

function normalizeProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id ?? ''),
    full_name: String(row.full_name ?? 'SoilSync member'),
    email: String(row.email ?? ''),
    role: isRole(row.role) ? row.role : 'user',
    phone: (row.phone as string | null | undefined) ?? null,
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

function normalizeProperty(row: Record<string, unknown>): Property {
  const city = String(row.city ?? '');
  const state = String(row.state ?? '');
  const images = Array.isArray(row.images) ? row.images.map(String) : [];
  const highlights = Array.isArray(row.highlights) ? row.highlights.map(String) : [];
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? 'Untitled land'),
    description: String(row.description ?? ''),
    category: (row.category as Property['category']) ?? 'residential',
    listing_type: row.listing_type === 'rent' ? 'rent' : 'sale',
    status: (['pending', 'approved', 'rejected'].includes(String(row.status))
      ? row.status
      : 'pending') as ListingStatus,
    price: Number(row.price ?? 0),
    city,
    state,
    location: `${city}, ${state}`.replace(/^, |, $/g, ''),
    acreage: Number(row.acreage ?? 0),
    images,
    highlights,
    featured: Boolean(row.featured),
    owner_id: (row.owner_id as string | null | undefined) ?? null,
    owner_name: String(row.owner_name ?? 'SoilSync Owner'),
    owner_email: String(row.owner_email ?? ''),
    owner_phone: (row.owner_phone as string | null | undefined) ?? null,
    latitude: row.latitude === null || row.latitude === undefined ? null : Number(row.latitude),
    longitude: row.longitude === null || row.longitude === undefined ? null : Number(row.longitude),
    views: Number(row.views ?? 0),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function normalizeInquiry(row: Record<string, unknown>): Inquiry {
  return {
    id: String(row.id ?? ''),
    property_id: String(row.property_id ?? ''),
    property_title: String(row.property_title ?? ''),
    owner_id: (row.owner_id as string | null | undefined) ?? null,
    name: String(row.name ?? 'Guest'),
    email: String(row.email ?? ''),
    phone: (row.phone as string | null | undefined) ?? null,
    message: String(row.message ?? ''),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

function fallbackProfileFromAuthUser(user: User): Profile {
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const role: UserRole = metadata.role === 'owner' ? 'owner' : 'user';
  return {
    id: user.id,
    full_name: String(metadata.full_name ?? user.email?.split('@')[0] ?? 'SoilSync member'),
    email: user.email ?? '',
    role,
    phone: typeof metadata.phone === 'string' ? metadata.phone : null,
    created_at: user.created_at ?? new Date().toISOString(),
  };
}

async function fetchSupabaseProfile(user: User): Promise<Profile> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (!error && data) return normalizeProfile(data as Record<string, unknown>);

  // The sign-up trigger normally creates the profile. If it has not run (or
  // the migration was applied late), create a sensible fallback record.
  const fallback = fallbackProfileFromAuthUser(user);
  const { data: created } = await supabase
    .from('profiles')
    .upsert(
      {
        id: fallback.id,
        full_name: fallback.full_name,
        email: fallback.email,
        role: fallback.role,
        phone: fallback.phone,
      },
      { onConflict: 'id' },
    )
    .select('*')
    .maybeSingle();
  return created ? normalizeProfile(created as Record<string, unknown>) : fallback;
}

async function fileToResizedDataUrl(file: File, maxWidth = 1280, quality = 0.76): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('That file could not be read.'));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file is not a valid image.'));
    img.src = dataUrl;
  });

  const scale = Math.min(1, maxWidth / image.width);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return dataUrl;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export const api = {
  isRemote: isSupabaseConfigured,

  auth: {
    async getCurrentProfile(): Promise<Profile | null> {
      if (!supabase) return demoGetSession();
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session?.user) return null;
      return fetchSupabaseProfile(data.session.user);
    },

    async signIn(email: string, password: string): Promise<Profile> {
      if (!supabase) return demoSignIn(email, password);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
      });
      if (error) throw new Error(friendlyAuthError(error.message));
      if (!data.user) throw new Error('Unable to sign in. Please try again.');
      return fetchSupabaseProfile(data.user);
    },

    async signUp(
      input: SignUpInput,
    ): Promise<{ profile: Profile | null; needsConfirmation: boolean }> {
      if (!supabase) return { profile: demoSignUp(input), needsConfirmation: false };
      const { data, error } = await supabase.auth.signUp({
        email: normalizeEmail(input.email),
        password: input.password,
        options: {
          data: {
            full_name: input.fullName.trim(),
            role: input.role,
            phone: input.phone?.trim() || null,
          },
        },
      });
      if (error) throw new Error(friendlyAuthError(error.message));
      if (!data.user) throw new Error('Unable to create your account. Please try again.');
      if (!data.session) return { profile: null, needsConfirmation: true };
      return { profile: await fetchSupabaseProfile(data.user), needsConfirmation: false };
    },

    async signOut(): Promise<void> {
      if (!supabase) {
        demoSignOut();
        return;
      }
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(friendlyAuthError(error.message));
    },

    async updateProfile(
      userId: string,
      patch: { full_name?: string; phone?: string | null },
    ): Promise<Profile> {
      if (!supabase) return demoUpdateProfile(userId, patch);
      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...(patch.full_name !== undefined ? { full_name: patch.full_name.trim() } : {}),
          ...(patch.phone !== undefined ? { phone: patch.phone?.trim() || null } : {}),
        })
        .eq('id', userId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return normalizeProfile(data as Record<string, unknown>);
    },
  },

  properties: {
    async list(filters: PropertyFilters = {}): Promise<Property[]> {
      if (!supabase) return demoListProperties(filters);
      let query = supabase.from('properties').select('*').order('created_at', { ascending: false });
      if (filters.status && filters.status !== 'all') query = query.eq('status', filters.status);
      if (filters.ownerId) query = query.eq('owner_id', filters.ownerId);
      if (filters.featured) query = query.eq('featured', true);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return ((data ?? []) as Record<string, unknown>[]).map(normalizeProperty);
    },

    async get(id: string, viewer?: Profile | null): Promise<Property | null> {
      if (!supabase) return demoGetProperty(id, viewer);
      const { data, error } = await supabase.from('properties').select('*').eq('id', id).maybeSingle();
      if (error || !data) return null;
      return normalizeProperty(data as Record<string, unknown>);
    },

    async create(input: PropertyInput, owner: Profile): Promise<Property> {
      if (!supabase) return demoCreateProperty(input, owner);
      const { data, error } = await supabase
        .from('properties')
        .insert({
          title: input.title,
          description: input.description,
          category: input.category,
          listing_type: input.listing_type,
          price: input.price,
          city: input.city,
          state: input.state,
          acreage: input.acreage,
          images: input.images,
          highlights: input.highlights,
          owner_id: owner.id,
          owner_name: owner.full_name,
          owner_email: owner.email,
          owner_phone: input.owner_phone?.trim() || owner.phone || null,
          status: 'pending',
          featured: false,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return normalizeProperty(data as Record<string, unknown>);
    },

    async update(
      id: string,
      patch: PropertyPatch,
      actor: Profile,
    ): Promise<Property> {
      if (!supabase) return demoUpdateProperty(id, patch, actor);
      const update: Record<string, unknown> = { ...patch };
      if (patch.owner_phone !== undefined) {
        update.owner_phone = patch.owner_phone?.trim() || null;
      }
      if (actor.role !== 'admin') {
        delete update.status;
        delete update.featured;
        const { data: current } = await supabase
          .from('properties')
          .select('status')
          .eq('id', id)
          .maybeSingle();
        if ((current as { status?: string } | null)?.status === 'rejected') {
          update.status = 'pending';
        }
      }
      update.updated_at = new Date().toISOString();
      const { data, error } = await supabase
        .from('properties')
        .update(update)
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return normalizeProperty(data as Record<string, unknown>);
    },

    async remove(id: string, actor: Profile): Promise<void> {
      if (!supabase) {
        demoDeleteProperty(id, actor);
        return;
      }
      const { error } = await supabase.from('properties').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },

    async listInquiries(actor: Profile): Promise<Inquiry[]> {
      if (!supabase) return demoListInquiries(actor.id, actor.role === 'admin');
      let query = supabase.from('inquiries').select('*').order('created_at', { ascending: false });
      if (actor.role !== 'admin') query = query.eq('owner_id', actor.id);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return ((data ?? []) as Record<string, unknown>[]).map(normalizeInquiry);
    },

    async createInquiry(input: InquiryInput): Promise<Inquiry> {
      if (!supabase) return demoCreateInquiry(input);
      const { data, error } = await supabase
        .from('inquiries')
        .insert({
          property_id: input.property_id,
          property_title: input.property_title,
          owner_id: input.owner_id,
          name: input.name,
          email: input.email,
          phone: input.phone?.trim() || null,
          message: input.message,
        })
        .select('*')
        .single();
      if (error) throw new Error('We couldn’t send your message right now. Please try again.');
      return normalizeInquiry(data as Record<string, unknown>);
    },

    async uploadImage(file: File, userId?: string): Promise<string> {
      if (!supabase) return fileToResizedDataUrl(file);
      if (!file.type.startsWith('image/')) {
        throw new Error('Please choose an image file (JPG, PNG, or WebP).');
      }
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('Images must be smaller than 10 MB.');
      }
      const extension = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `${userId ?? 'listings'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension || 'jpg'}`;
      const { error } = await supabase.storage
        .from(PROPERTY_IMAGES_BUCKET)
        .upload(path, file, { cacheControl: '31536000', upsert: false });
      if (error) {
        throw new Error(
          `Photo upload failed: ${error.message}. Check that the "${PROPERTY_IMAGES_BUCKET}" storage bucket exists.`,
        );
      }
      const { data } = supabase.storage.from(PROPERTY_IMAGES_BUCKET).getPublicUrl(path);
      return data.publicUrl;
    },
  },
};

export type { PropertyPatch };
