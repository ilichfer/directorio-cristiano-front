export interface Review {
  id: string;
  businessId: string;
  userId?: string;
  authorName: string;
  rating: number;
  comment: string;
  date?: string;
  createdAt?: string;
  honesty: number;
  quality: number;
  punctuality: number;
  kindness: number;
  verifiedClient: boolean;
}

export interface ServiceItem {
  id?: string;
  name: string;
  price?: string;
  description?: string;
  sortOrder?: number;
}

export interface Business {
  id: string;
  name: string;
  ownerName: string;
  ownerId?: string;
  category: string;
  zone: string;
  description: string;
  slogan?: string;
  logoUrl?: string;
  coverUrl?: string;
  rating: number;
  featured: boolean;
  values: string[];
  services: ServiceItem[];
  reviews?: Review[];
  reviewsCount?: number;
  contactPhone: string;
  contactWhatsapp: string;
  contactEmail: string;
  contactWebsite?: string;
  contactAddress: string;
  createdAt: string;
}

export type BusinessStatus = "draft" | "in_review" | "published" | "paused" | "suspended";

export interface User {
  id: string;
  email: string;
  displayName: string;
  password?: string;
  isVerified: boolean;
  pastoralVerification?: boolean;
  verificationStep?: "unverified" | "pending" | "verified";
  userType: "buyer" | "entrepreneur";
  /** Cliente siempre; emprendedor si activó el perfil (specs/002). */
  isEntrepreneur?: boolean;
  isModerator?: boolean;
  entrepreneurAgreementAt?: string;
  church?: string;
  pastorName?: string;
  authProvider?: "local" | "google" | "google_demo";
  /** Datos de contacto para solicitar servicios (specs/003). */
  phone?: string;
  zone?: string;
  address?: string;
  hasContactData?: boolean;
}

export type ServiceRequestStatus = "new" | "accepted" | "rejected" | "completed" | "cancelled";

/** Solicitud de servicio, vista por el cliente que la envió o por el dueño de la tienda (specs/003). */
export interface ServiceRequest {
  id: string;
  version: number;
  status: ServiceRequestStatus;
  businessId: string;
  businessName: string;
  services: string[];
  message: string;
  preferredDate: string | null;
  createdAt: string;
  respondedAt: string | null;
  completedAt: string | null;
  rejectionReason: string | null;
  requester: { name: string; phone: string; zone: string; address: string | null };
}
