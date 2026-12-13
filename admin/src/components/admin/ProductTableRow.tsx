"use client";

import Link from "next/link";
import Image from "next/image";
import { Edit } from "lucide-react";
import { ProductDeleteButton } from "./ProductDeleteButton";
import { BranchStatusToggle } from "./BranchStatusToggle";
import { toggleProductBranchStatus } from "@/actions/branch-catalog";
import {
  countDisabledBranches,
  resolveEffectiveCategoryActive,
} from "@/lib/branch-catalog-visibility";

export interface BranchConfigSummary {
  branchId: string;
  isActive: boolean;
}

export interface ProductListItem {
  id: string;
  name: string;
  price: number;
  images: string[];
  categoryId: string | null;
  isActive: boolean;
  category: {
    id: string;
    name: string;
    isActive: boolean;
    branchConfigs: BranchConfigSummary[];
  } | null;
  branchConfigs: BranchConfigSummary[];
}

interface ProductTableRowProps {
  product: ProductListItem;
  isAdmin: boolean;
  selectedBranchId: string | null;
}

export function ProductTableRow({
  product,
  isAdmin,
  selectedBranchId,
}: ProductTableRowProps) {
  const branchOverride = selectedBranchId
    ? product.branchConfigs.find((c) => c.branchId === selectedBranchId)?.isActive ?? true
    : product.isActive;

  const categoryBranchOverride = selectedBranchId && product.category
    ? product.category.branchConfigs.find((c) => c.branchId === selectedBranchId)?.isActive ?? null
    : null;

  const isCategoryActiveForBranch = product.category
    ? resolveEffectiveCategoryActive({
        masterIsActive: product.category.isActive,
        branchOverrideIsActive: categoryBranchOverride,
      })
    : true;

  const disabledBranchCount = countDisabledBranches(product.branchConfigs);

  return (
    <tr className="hover:bg-yellow-50/30 transition-colors group">
      <td className="px-6 py-4">
        <div className="h-16 w-16 rounded-xl bg-gray-100 overflow-hidden relative border border-gray-200">
          {product.images.length > 0 ? (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              className="object-cover"
              sizes="64px"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-300 text-[10px]">
              No Img
            </div>
          )}
        </div>
      </td>

      <td className="px-6 py-4">
        <div className="flex flex-col space-y-1">
          <span className="font-bold text-gray-900 text-base">{product.name}</span>
          <span className="font-mono text-[10px] text-gray-400">ID: {product.id.slice(-6)}</span>
        </div>
      </td>

      <td className="px-6 py-4">
        <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
          {product.category?.name || "Uncategorized"}
        </span>
      </td>

      <td className="px-6 py-4">
        {selectedBranchId ? (
          <div className="flex flex-col gap-1">
            <BranchStatusToggle
              key={`${product.id}-${selectedBranchId}-${branchOverride}-${product.isActive}`}
              initialActive={product.isActive ? branchOverride : false}
              disabled={!product.isActive}
              disabledReason={!product.isActive ? "ปิดจาก Master (ADMIN)" : undefined}
              label={`Toggle ${product.name}`}
              onToggle={(nextActive) =>
                toggleProductBranchStatus({
                  productId: product.id,
                  branchId: selectedBranchId,
                  isActive: nextActive,
                })
              }
            />
            {product.isActive && !isCategoryActiveForBranch && (
              <span className="inline-flex w-fit items-center rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                หมวดหมู่ปิดในสาขานี้ (ซ่อนจากลูกค้า)
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-start gap-1">
            {product.isActive ? (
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
            {product.isActive && disabledBranchCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                ปิด {disabledBranchCount} สาขา
              </span>
            )}
          </div>
        )}
      </td>

      <td className="px-6 py-4">
        <span className="font-bold text-gray-900 text-base">
          ฿{product.price.toLocaleString()}
        </span>
      </td>

      {isAdmin && (
        <td className="px-6 py-4 text-right">
          <div className="flex items-center justify-end gap-2">
            <Link href={`/admin/products/${product.id}`}>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50">
                <Edit className="w-3.5 h-3.5" />
                Edit
              </button>
            </Link>
            <ProductDeleteButton id={product.id} />
          </div>
        </td>
      )}
    </tr>
  );
}
