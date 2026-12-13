"use server";

import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureCatalogBranchSchema } from "@/lib/ensure-schema";
import { parseBranchOverridesInput } from "@/lib/branch-catalog-visibility";
import { parsePromotionPriceFields } from "@/lib/product-pricing";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

interface VariantInput {
  name: string;
  price?: number | string | null;
}

function parseVariants(rawJson: string | null): VariantInput[] {
  if (!rawJson) return [];
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is VariantInput =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).name === "string"
    );
  } catch (e) {
    console.error("Failed to parse variants JSON", e);
    return [];
  }
}

function parseSpecifications(rawJson: string | null): Prisma.InputJsonValue | undefined {
  if (!rawJson) return undefined;
  try {
    return JSON.parse(rawJson) as Prisma.InputJsonValue;
  } catch (e) {
    console.error("Failed to parse specifications JSON", e);
    return undefined;
  }
}

export async function deleteProduct(id: string) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "Unauthorized" };

  try {
    await prisma.product.delete({ where: { id } });
    revalidatePath("/admin/products");
    return { success: true };
  } catch {
    return { error: "Failed to delete product" };
  }
}

export async function createProduct(formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "Unauthorized" };

  const name = (formData.get("name") as string) || "";
  const price = Number(formData.get("price"));
  const description = (formData.get("description") as string) || null;
  const categoryId = (formData.get("categoryId") as string) || "";
  const image = (formData.get("image") as string) || "";
  const isActive = formData.get("isActive") === "true";
  const isDailySpecial = formData.get("isDailySpecial") === "true";
  const availableDays = (formData.getAll("availableDays") as string[])
    .map((d) => parseInt(d, 10))
    .filter((d) => !Number.isNaN(d));

  if (!name || Number.isNaN(price) || !categoryId) {
    return { error: "Missing required fields" };
  }

  const promoParsed = parsePromotionPriceFields({
    promotionPrice: formData.get("promotionPrice"),
    promotionStart: formData.get("promotionStart"),
    promotionEnd: formData.get("promotionEnd"),
  });
  if (!promoParsed.ok) {
    return { error: promoParsed.error };
  }

  try {
    await ensureCatalogBranchSchema();
    const variantsData = parseVariants(formData.get("variants") as string | null);
    const specifications = parseSpecifications(formData.get("specifications") as string | null) ?? {};
    const branchOverrides = parseBranchOverridesInput(
      formData.get("branchOverrides") as string | null
    );

    await prisma.product.create({
      data: {
        name,
        description,
        price,
        promotionPrice: promoParsed.data.promotionPrice,
        promotionStart: promoParsed.data.promotionStart,
        promotionEnd: promoParsed.data.promotionEnd,
        categoryId,
        images: image ? [image] : [],
        specifications,
        isActive,
        isDailySpecial,
        availableDays,
        variants: {
          create: variantsData.map((v) => ({
            name: v.name,
            price: Number(v.price) || null,
            stock: 0,
          })),
        },
        ...(branchOverrides.length > 0
          ? {
              branchConfigs: {
                create: branchOverrides.map((b) => ({
                  branchId: b.branchId,
                  isActive: b.isActive,
                })),
              },
            }
          : {}),
      },
    });
  } catch (error) {
    console.error(error);
    return { error: "Failed to create product" };
  }

  revalidatePath("/admin/products");
  revalidatePath("/promotions");
  revalidatePath("/products");
  redirect("/admin/products");
}

export async function updateProduct(id: string, formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "Unauthorized" };

  const name = (formData.get("name") as string) || "";
  const price = Number(formData.get("price"));
  const description = (formData.get("description") as string) || null;
  const categoryId = (formData.get("categoryId") as string) || "";
  const image = (formData.get("image") as string) || "";
  const isActive = formData.get("isActive") === "true";
  const isDailySpecial = formData.get("isDailySpecial") === "true";
  const availableDays = (formData.getAll("availableDays") as string[])
    .map((d) => parseInt(d, 10))
    .filter((d) => !Number.isNaN(d));

  const promoParsed = parsePromotionPriceFields({
    promotionPrice: formData.get("promotionPrice"),
    promotionStart: formData.get("promotionStart"),
    promotionEnd: formData.get("promotionEnd"),
  });
  if (!promoParsed.ok) {
    return { error: promoParsed.error };
  }

  try {
    await ensureCatalogBranchSchema();
    const variantsData = parseVariants(formData.get("variants") as string | null);
    const specifications = parseSpecifications(formData.get("specifications") as string | null);
    const branchOverrides = parseBranchOverridesInput(
      formData.get("branchOverrides") as string | null
    );

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          name,
          description,
          price,
          promotionPrice: promoParsed.data.promotionPrice,
          promotionStart: promoParsed.data.promotionStart,
          promotionEnd: promoParsed.data.promotionEnd,
          categoryId,
          isActive,
          isDailySpecial,
          availableDays,
          ...(image ? { images: [image] } : {}),
          ...(specifications !== undefined ? { specifications } : {}),
        },
      });

      if (variantsData.length > 0) {
        await tx.productVariant.deleteMany({ where: { productId: id } });
        await tx.productVariant.createMany({
          data: variantsData.map((v) => ({
            productId: id,
            name: v.name,
            price: Number(v.price) || null,
            stock: 0,
          })),
        });
      }

      for (const override of branchOverrides) {
        await tx.productBranch.upsert({
          where: { productId_branchId: { productId: id, branchId: override.branchId } },
          update: { isActive: override.isActive },
          create: { productId: id, branchId: override.branchId, isActive: override.isActive },
        });
      }
    });
  } catch (error) {
    console.error(error);
    return { error: "Failed to update product" };
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/promotions");
  revalidatePath("/products");
  redirect("/admin/products");
}
