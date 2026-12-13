import type { FlexBubble, FlexMessage } from "@line/bot-sdk";
import { prisma } from "./db";
import {
  buildActiveCategoryBranchWhere,
  buildActiveProductBranchWhere,
} from "./branch-catalog-visibility";
import { createCarousel, createCategoryBubble } from "./flex-templates";
import { getUnifiedLinePromotionCatalog } from "./promotion-service";

const FALLBACK_PROMO_IMAGE =
  "https://images.unsplash.com/photo-1509042239860-f550ce710b93?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60";

const PREORDER_CATEGORY_FILTER = {
  OR: [
    { name: { contains: "ล่วงหน้า" } },
    { name: { contains: "จอง" } },
    { name: { contains: "preorder", mode: "insensitive" as const } },
  ],
};

function resolvePromoMenuImageUrl(rawUrl: string | null | undefined): string {
  const baseUrl = (process.env.ADMIN_URL || "https://jhousec.online").replace(/\/+$/, "");
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) return FALLBACK_PROMO_IMAGE;

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `${baseUrl}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:" && parsed.href.length < 1000) {
      return parsed.href;
    }
  } catch {
    // Fallback below
  }
  return FALLBACK_PROMO_IMAGE;
}

function createPromotionMenuBubble(params: {
  imageUrl: string | null;
  totalProductCount: number;
  campaignCount: number;
}): FlexBubble {
  const subtitle =
    params.totalProductCount > 0
      ? `${params.totalProductCount} เมนูลดราคา`
      : `${params.campaignCount} แคมเปญพิเศษ`;

  return {
    type: "bubble",
    size: "kilo",
    hero: {
      type: "image",
      url: resolvePromoMenuImageUrl(params.imageUrl),
      size: "full",
      aspectMode: "cover",
      aspectRatio: "20:13",
    },
    body: {
      type: "box",
      layout: "vertical",
      contents: [
        {
          type: "text",
          text: "🔥 โปรโมชันพิเศษ",
          weight: "bold",
          size: "sm",
          color: "#DC2626",
          wrap: true,
          align: "center",
        },
        {
          type: "text",
          text: subtitle,
          size: "xs",
          color: "#EA580C",
          weight: "bold",
          align: "center",
          margin: "sm",
        },
      ],
      paddingAll: "12px",
    },
    footer: {
      type: "box",
      layout: "vertical",
      contents: [
        {
          type: "button",
          action: {
            type: "message",
            label: "ดูโปรโมชัน",
            text: "โปรโมชัน",
          },
          style: "primary",
          color: "#EA580C",
          height: "sm",
        },
      ],
      paddingAll: "12px",
    },
  };
}

export async function buildBranchCategoriesCarousel(
  branchId: string
): Promise<FlexMessage | null> {
  const [categories, promoCatalog] = await Promise.all([
    prisma.category.findMany({
      where: {
        AND: [
          buildActiveCategoryBranchWhere(branchId),
          { NOT: PREORDER_CATEGORY_FILTER },
        ],
      },
      include: {
        _count: {
          select: {
            Product: {
              where: buildActiveProductBranchWhere(branchId),
            },
          },
        },
      },
      orderBy: { name: "asc" },
      take: 12,
    }),
    getUnifiedLinePromotionCatalog(branchId),
  ]);

  const bubbles: FlexBubble[] = [];

  if (promoCatalog.hasPromotions) {
    bubbles.push(
      createPromotionMenuBubble({
        imageUrl: promoCatalog.featuredImageUrl,
        totalProductCount: promoCatalog.totalProductCount,
        campaignCount: promoCatalog.campaigns.length,
      })
    );
  }

  const remainingSlots = Math.max(0, 12 - bubbles.length);
  for (const category of categories.slice(0, remainingSlots)) {
    bubbles.push(
      createCategoryBubble({
        name: category.name,
        image: category.image,
        count: category._count.Product,
      })
    );
  }

  if (bubbles.length === 0) {
    return null;
  }

  return createCarousel(bubbles);
}

export async function buildCategoriesCarouselByBranchCode(
  branchCode: string | null | undefined
): Promise<FlexMessage | null> {
  if (branchCode) {
    const branch = await prisma.branch.findUnique({
      where: { code: branchCode.toUpperCase() },
      select: { id: true },
    });
    if (branch) {
      return buildBranchCategoriesCarousel(branch.id);
    }
  }

  const fallbackBranch = await prisma.branch.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!fallbackBranch) return null;
  return buildBranchCategoriesCarousel(fallbackBranch.id);
}
