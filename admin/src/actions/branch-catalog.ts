"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureCatalogBranchSchema } from "@/lib/ensure-schema";
import { canToggleBranchCatalog } from "@/lib/branch-catalog-visibility";
import { revalidatePath } from "next/cache";

export interface ToggleResult {
  success?: boolean;
  error?: string;
}

export async function toggleProductBranchStatus(input: {
  productId: string;
  branchId: string;
  isActive: boolean;
}): Promise<ToggleResult> {
  const session = await auth();
  const productId = typeof input.productId === "string" ? input.productId.trim() : "";
  const branchId = typeof input.branchId === "string" ? input.branchId.trim() : "";

  if (!productId || !branchId || typeof input.isActive !== "boolean") {
    return { error: "ข้อมูลไม่ถูกต้อง (Invalid input)" };
  }

  if (!canToggleBranchCatalog(session?.user, branchId)) {
    return { error: "ไม่มีสิทธิ์ปรับสถานะสินค้าของสาขานี้ (Unauthorized)" };
  }

  try {
    await ensureCatalogBranchSchema();

    const [product, branch] = await Promise.all([
      prisma.product.findUnique({ where: { id: productId }, select: { id: true } }),
      prisma.branch.findUnique({ where: { id: branchId }, select: { id: true } }),
    ]);

    if (!product || !branch) {
      return { error: "ไม่พบสินค้าหรือสาขาที่ระบุ" };
    }

    await prisma.productBranch.upsert({
      where: { productId_branchId: { productId, branchId } },
      update: { isActive: input.isActive },
      create: { productId, branchId, isActive: input.isActive },
    });

    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${productId}`);
    return { success: true };
  } catch (error) {
    console.error("[toggleProductBranchStatus] Error:", error);
    return { error: "บันทึกสถานะสินค้าไม่สำเร็จ" };
  }
}

export async function toggleCategoryBranchStatus(input: {
  categoryId: string;
  branchId: string;
  isActive: boolean;
}): Promise<ToggleResult> {
  const session = await auth();
  const categoryId = typeof input.categoryId === "string" ? input.categoryId.trim() : "";
  const branchId = typeof input.branchId === "string" ? input.branchId.trim() : "";

  if (!categoryId || !branchId || typeof input.isActive !== "boolean") {
    return { error: "ข้อมูลไม่ถูกต้อง (Invalid input)" };
  }

  if (!canToggleBranchCatalog(session?.user, branchId)) {
    return { error: "ไม่มีสิทธิ์ปรับสถานะหมวดหมู่ของสาขานี้ (Unauthorized)" };
  }

  try {
    await ensureCatalogBranchSchema();

    const [category, branch] = await Promise.all([
      prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }),
      prisma.branch.findUnique({ where: { id: branchId }, select: { id: true } }),
    ]);

    if (!category || !branch) {
      return { error: "ไม่พบหมวดหมู่หรือสาขาที่ระบุ" };
    }

    await prisma.categoryBranch.upsert({
      where: { categoryId_branchId: { categoryId, branchId } },
      update: { isActive: input.isActive },
      create: { categoryId, branchId, isActive: input.isActive },
    });

    revalidatePath("/admin/categories");
    revalidatePath("/admin/products");
    revalidatePath(`/admin/categories/${categoryId}`);
    return { success: true };
  } catch (error) {
    console.error("[toggleCategoryBranchStatus] Error:", error);
    return { error: "บันทึกสถานะหมวดหมู่ไม่สำเร็จ" };
  }
}
