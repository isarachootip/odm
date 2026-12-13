import type { FlexMessage } from "@line/bot-sdk";
import { prisma } from "./db";
import {
  buildActiveCategoryBranchWhere,
  buildActiveProductBranchWhere,
} from "./branch-catalog-visibility";
import { createCarousel, createCategoryBubble } from "./flex-templates";

const PREORDER_CATEGORY_FILTER = {
  OR: [
    { name: { contains: "ล่วงหน้า" } },
    { name: { contains: "จอง" } },
    { name: { contains: "preorder", mode: "insensitive" as const } },
  ],
};

export async function buildBranchCategoriesCarousel(
  branchId: string
): Promise<FlexMessage | null> {
  const categories = await prisma.category.findMany({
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
  });

  if (categories.length === 0) {
    return null;
  }

  const bubbles = categories.map((category) =>
    createCategoryBubble({
      name: category.name,
      image: category.image,
      count: category._count.Product,
    })
  );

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
