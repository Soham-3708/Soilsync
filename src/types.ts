export type ListingType = 'sale' | 'rent';
export type ListingStatus = 'pending' | 'approved' | 'rejected';
export type UserRole = 'user' | 'owner' | 'admin';

export type CategoryId =
  | 'residential'
  | 'agricultural'
  | 'waterfront'
  | 'forest'
  | 'estates'
  | 'commercial';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  created_at: string;
}

export interface Property {
  id: string;
  title: string;
  description: string;
  category: CategoryId;
  listing_type: ListingType;
  status: ListingStatus;
  price: number;
  city: string;
  state: string;
  location: string;
  acreage: number;
  images: string[];
  highlights: string[];
  featured: boolean;
  owner_id: string | null;
  owner_name: string;
  owner_email: string;
  owner_phone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  views?: number;
  created_at: string;
  updated_at?: string;
}

export interface PropertyInput {
  title: string;
  description: string;
  category: CategoryId;
  listing_type: ListingType;
  price: number;
  city: string;
  state: string;
  acreage: number;
  images: string[];
  highlights: string[];
  owner_phone?: string;
}

export interface Inquiry {
  id: string;
  property_id: string;
  property_title: string;
  owner_id: string | null;
  name: string;
  email: string;
  phone?: string | null;
  message: string;
  created_at: string;
}

export interface InquiryInput {
  property_id: string;
  property_title: string;
  owner_id: string | null;
  name: string;
  email: string;
  phone?: string;
  message: string;
}

export interface Category {
  id: CategoryId;
  name: string;
  shortName: string;
  tagline: string;
  image: string;
}

export interface PropertyFilters {
  status?: ListingStatus | 'all';
  ownerId?: string;
  featured?: boolean;
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  role: Extract<UserRole, 'user' | 'owner'>;
  phone?: string;
}
