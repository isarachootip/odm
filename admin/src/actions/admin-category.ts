"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureCatalogBranchSchema } from "@/lib/ensure-schema";
import { parseBranchOverridesInput } from "@/lib/branch-catalog-visibility";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createCategory(formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const name = ((formData.get("name") as string) || "").trim();
  const slug = ((formData.get("slug") as string) || "").trim();
  const image = ((formData.get("image") as string) || "").trim();
  const isActive = formData.get("isActive") === "true";

  if (!name || !slug) {
    throw new Error("Name and Slug are required");
  }

  try {
    await ensureCatalogBranchSchema();
    const branchOverrides = parseBranchOverridesInput(
      formData.get("branchOverrides") as string | null
    );

    await prisma.category.create({
      data: {
        name,
        slug: slug.toLowerCase().replace(/\s+/g, "-"),
        image: image || null,
        isActive,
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
    console.error("Create Category Error:", error);
    throw new Error("Failed to create category. Slug might already exist.");
  }

  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/categories");
  redirect("/admin/categories");
}

export async function updateCategory(id: string, formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const name = ((formData.get("name") as string) || "").trim();
  const slug = ((formData.get("slug") as string) || "").trim();
  const image = ((formData.get("image") as string) || "").trim();
  const isActive = formData.get("isActive") === "true";

  if (!name || !slug) {
    throw new Error("Name and Slug are required");
  }

  try {
    await ensureCatalogBranchSchema();
    const branchOverrides = parseBranchOverridesInput(
      formData.get("branchOverrides") as string | null
    );

    await prisma.$transaction(async (tx) => {
      await tx.category.update({
        where: { id },
        data: {
          name,
          slug: slug.toLowerCase().replace(/\s+/g, "-"),
          isActive,
          ...(image ? { image } : {}),
        },
      });

      for (const override of branchOverrides) {
        await tx.categoryBranch.upsert({
          where: { categoryId_branchId: { categoryId: id, branchId: override.branchId } },
          update: { isActive: override.isActive },
          create: { categoryId: id, branchId: override.branchId, isActive: override.isActive },
        });
      }
    });
  } catch (error) {
    console.error("Update Category Error:", error);
    throw new Error("Failed to update category. Slug might already exist.");
  }

  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath(`/admin/categories/${id}`);
  revalidatePath("/categories");
  redirect("/admin/categories");
}

export async function deleteCategory(id: string) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  try {
    await prisma.category.delete({
      where: { id },
    });
    revalidatePath("/admin/categories");
    revalidatePath("/admin/products");
    revalidatePath("/categories");
  } catch (error) {
    console.error("Delete Category Error:", error);
    throw new Error("Failed to delete category");
  }
}
