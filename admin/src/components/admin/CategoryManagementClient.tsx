"use client";

import type { Branch } from "@prisma/client";
import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BranchScopeBanner } from "./BranchScopeBanner";
import { BranchStatusToggle } from "./BranchStatusToggle";
import { CategoryDeleteButton } from "./CategoryDeleteButton";
import { toggleCategoryBranchStatus } from "@/actions/branch-catalog";
import { countDisabledBranches } from "@/lib/branch-catalog-visibility";

export interface CategoryListItem {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  isActive: boolean;
  productCount: number;
  branchConfigs: Array<{ branchId: string; isActive: boolean }>;
}

interface CategoryManagementClientProps {
  categories: CategoryListItem[];
  branches: Branch[];
  isAdmin: boolean;
  selectedBranchId: string | null;
  selectedBranchLabel: string | null;
}

export function CategoryManagementClient({
  categories,
  branches,
  isAdmin,
  selectedBranchId,
  selectedBranchLabel,
}: CategoryManagementClientProps) {
  const colSpan = isAdmin ? 6 : 5;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Categories</h1>
          <p className="text-muted-foreground text-sm">
            จัดการหมวดหมู่สินค้าและสถานะเปิด-ปิดการแสดงผลรายสาขา
          </p>
        </div>
        {isAdmin && (
          <Link href="/admin/categories/new">
            <Button className="bg-yellow-400 text-black hover:bg-yellow-500 border border-yellow-500 shadow-sm">
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </Link>
        )}
      </div>

      <BranchScopeBanner
        branches={branches}
        isAdmin={isAdmin}
        selectedBranchId={selectedBranchId}
        selectedBranchLabel={selectedBranchLabel}
        entityLabel="หมวดหมู่"
        branchHint="ปิดหมวดหมู่ = ซ่อนสินค้าทั้งหมดในหมวดของสาขานี้"
        staffHint="ปิดหมวดหมู่จะซ่อนสินค้าทั้งหมดในหมวดของสาขานี้ทันที"
      />

      <div className="border rounded-lg bg-white shadow-sm overflow-hidden">
        <div className="relative w-full overflow-auto">
          <table className="w-full caption-bottom text-sm text-left">
            <thead className="bg-yellow-50/80 border-b border-yellow-100">
              <tr>
                <th className="h-12 px-4 font-medium text-muted-foreground">Image</th>
                <th className="h-12 px-4 font-medium text-muted-foreground">Name</th>
                <th className="h-12 px-4 font-medium text-muted-foreground">Slug</th>
                <th className="h-12 px-4 font-medium text-muted-foreground">
                  {selectedBranchId ? "Branch Status" : "Master Status"}
                </th>
                <th className="h-12 px-4 font-medium text-muted-foreground">Products</th>
                {isAdmin && (
                  <th className="h-12 px-4 font-medium text-muted-foreground text-right">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {categories.map((category) => {
                const branchOverride = selectedBranchId
                  ? category.branchConfigs.find((c) => c.branchId === selectedBranchId)?.isActive ??
                    true
                  : category.isActive;
                const disabledBranchCount = countDisabledBranches(category.branchConfigs);

                return (
                  <tr key={category.id} className="border-b transition-colors hover:bg-muted/50">
                    <td className="p-4 align-middle">
                      <div className="h-12 w-12 rounded-lg bg-gray-100 overflow-hidden relative border border-gray-200">
                        {category.image ? (
                          <Image
                            src={category.image}
                            alt={category.name}
                            fill
                            className="object-cover"
                            sizes="48px"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full text-[10px] text-gray-400">
                            No Img
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-4 align-middle font-medium">{category.name}</td>
                    <td className="p-4 align-middle text-muted-foreground">{category.slug}</td>
                    <td className="p-4 align-middle">
                      {selectedBranchId ? (
                        <BranchStatusToggle
                          key={`${category.id}-${selectedBranchId}-${branchOverride}-${category.isActive}`}
                          initialActive={category.isActive ? branchOverride : false}
                          disabled={!category.isActive}
                          disabledReason={!category.isActive ? "ปิดจาก Master (ADMIN)" : undefined}
                          label={`Toggle ${category.name}`}
                          onToggle={(nextActive) =>
                            toggleCategoryBranchStatus({
                              categoryId: category.id,
                              branchId: selectedBranchId,
                              isActive: nextActive,
                            })
                          }
                        />
                      ) : (
                        <div className="flex flex-col items-start gap-1">
                          {category.isActive ? (
                            <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-700 border border-green-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />
                              Active (Master)
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 border border-gray-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-gray-400 mr-1.5" />
                              Hidden (Master)
                            </span>
                          )}
                          {category.isActive && disabledBranchCount > 0 && (
                            <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                              ปิด {disabledBranchCount} สาขา
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="p-4 align-middle">{category.productCount}</td>
                    {isAdmin && (
                      <td className="p-4 align-middle text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/admin/categories/${category.id}`}>
                            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50 hover:text-gray-900 transition-colors">
                              Edit
                            </button>
                          </Link>
                          <CategoryDeleteButton id={category.id} />
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={colSpan} className="p-4 text-center text-muted-foreground">
                    No categories found. Create one to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
