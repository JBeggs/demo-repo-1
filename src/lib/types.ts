export interface User {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  is_owner?: boolean;
  is_staff?: boolean;
  is_superuser?: boolean;
}

export interface Profile {
  user: number;
  username?: string;
  first_name: string;
  last_name: string;
  full_name: string;
  bio?: string;
  avatar_url?: string;
  role: 'user' | 'admin' | 'editor' | 'author' | 'business_owner' | 'subscriber' | 'premium_subscriber';
  is_verified: boolean;
  phone?: string;
  email_verified_at?: string;
  phone_e164?: string;
  phone_verified_at?: string;
}

export interface LoginProfile {
  role: Profile['role'];
  is_verified?: boolean;
  email_verified?: boolean;
  pending_email?: string;
  phone_verified?: boolean;
  phone_e164?: string;
}

export interface Company {
  id: string;
  slug: string;
  name: string;
  is_owner?: boolean;
  first_name?: string;
  last_name?: string;
  legal_name?: string;
  description?: string;
  email: string;
  phone?: string;
  website?: string;
  address_street?: string;
  address_suburb?: string;
  address_city?: string;
  address_province?: string;
  address_postal_code?: string;
  address_country: string;
  registration_number?: string;
  tax_number?: string;
  business_hours?: Record<string, unknown>;
  logo?: Media | null;
  logo_url?: string;
  brand_color?: string;
  currency: string;
  timezone: string;
  language: string;
  status: 'active' | 'suspended' | 'trial' | 'cancelled';
  plan: 'free' | 'basic' | 'premium' | 'enterprise';
  created_at: string;
  updated_at: string;
}

/** Fields accepted by PATCH on EcommerceCompanySerializer (write). */
export interface CompanyUpdatePayload {
  name?: string;
  description?: string;
  email?: string;
  phone?: string;
  website?: string;
  address_street?: string;
  address_suburb?: string;
  address_city?: string;
  address_province?: string;
  address_postal_code?: string;
  address_country?: string;
  brand_color?: string;
  logo_id?: string | null;
}

export interface Media {
  id: string;
  filename: string;
  original_filename?: string;
  file_path: string;
  file_url: string;
  file_size?: number;
  mime_type: string;
  media_type: 'image' | 'video' | 'audio' | 'document' | 'embed';
  width?: number;
  height?: number;
  thumbnail_url?: string;
  alt_text?: string;
  caption?: string;
  is_public: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  short_description?: string;
  price: string;
  compare_at_price?: string;
  image: string;
  image_thumbnail?: string;
  images?: string[];
  /** UUID on write; expanded object on read */
  category: Category | string;
  category_name?: string;
  category_slug?: string;
  currency?: string;
  tags?: string[];
  in_stock: boolean;
  stock_quantity?: number | null;
  track_inventory?: boolean;
  sku?: string;
  status: 'active' | 'draft' | 'archived';
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductCreatePayload {
  name: string;
  description: string;
  price: string;
  image?: string;
  /** Up to 5 gallery URLs; first should match `image` (main photo). */
  images?: string[];
  category: string;
  status?: 'active' | 'draft';
  in_stock?: boolean;
  stock_quantity?: number | null;
  track_inventory?: boolean;
  sku?: string;
  short_description?: string;
}

export interface ProductImageUpload {
  id: string;
  url: string;
  thumbnail_url?: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
  profile?: LoginProfile;
  company?: Company;
}

export interface RegisterData {
  email: string;
  password: string;
  password2: string;
  company_name: string;
  first_name?: string;
  last_name?: string;
  company_email?: string;
}

export interface RegisterResponse {
  message: string;
  user: User;
  company: Company;
  profile?: Profile;
  account_linked?: boolean;
  account_created?: boolean;
  pending_approval?: boolean;
  email_verification_required?: boolean;
  access?: string;
  refresh?: string;
}

export interface SocialPost {
  id: string;
  content: string;
  link?: string;
  media?: Media[];
  platforms: SocialPlatform[];
  scheduled_for?: string;
  published_at?: string;
  status: 'draft' | 'scheduled' | 'published';
  created_at: string;
  updated_at: string;
}

export type SocialPlatform = 'whatsapp' | 'facebook' | 'twitter' | 'linkedin' | 'instagram' | 'youtube';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  type: 'post' | 'reminder';
  post?: SocialPost;
  color?: string;
}

export interface WizardStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

export interface BrandingConfig {
  logo?: Media | null;
  logo_url?: string;
  brand_color: string;
  secondary_color?: string;
  font_family?: string;
  layout: 'modern' | 'classic' | 'minimal' | 'bold';
}

export interface StoreConfig {
  company: Company;
  branding: BrandingConfig;
  products: Product[];
  categories: Category[];
}
