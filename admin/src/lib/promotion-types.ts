export type PromotionStatus = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "INACTIVE" | "ARCHIVED";

export interface PromotionItemDTO {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  regularPrice: number;
  promoPrice: number;
  sortOrder: number;
}

export interface PromotionItemInput {
  productId: string;
  promoPrice: number;
  sortOrder: number;
}

export interface PromotionDTO {
  id: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  bannerTitle: string | null;
  description: string | null;
  footerText: string | null;
  lineOrderUrl: string | null;
  imageUrl: string;
  actionLabel: string;
  actionUrl: string | null;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  archivedAt: string | null;
  sortOrder: number;
  branchId: string | null;
  branchName?: string | null;
  items: PromotionItemDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface ValidatedPromotionInput {
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  bannerTitle: string | null;
  description: string | null;
  footerText: string | null;
  lineOrderUrl: string | null;
  imageUrl: string;
  actionLabel: string;
  actionUrl: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isActive: boolean;
  sortOrder: number;
  branchId: string | null;
  items: PromotionItemInput[];
}

export type PromotionValidationResult =
  | { ok: true; data: ValidatedPromotionInput }
  | { ok: false; error: string };
