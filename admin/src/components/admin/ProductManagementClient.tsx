"use client";

import { useState } from "react";
import type { Branch } from "@prisma/client";
import Link from "next/link";
import { Search, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";
import { BranchScopeBanner } from "./BranchScopeBanner";
import { ProductTableRow, type ProductListItem } from "./ProductTableRow";

interface CategoryOption {
  id: string;
  name: string;
}

interface Props {
  initialProducts: ProductListItem[];
  categories: CategoryOption[];
  branches: Branch[];
  isAdmin: boolean;
  selectedBranchId: string | null;
  selectedBranchLabel: string | null;
}

const ITEMS_PER_PAGE = 20;

export function ProductManagementClient({
  initialProducts,
  categories,
  branches,
  isAdmin,
  selectedBranchId,
  selectedBranchLabel,
}: Props) {
  const [searchTerm, setSearchTerm] = useState("");
  const [tempSearch, setTempSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [sortField, setSortField] = useState<"name" | "price" | "category">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredProducts = initialProducts.filter((product) => {
    if (searchTerm && !product.name.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (filterCategory !== "ALL" && product.categoryId !== filterCategory) {
      return false;
    }
    return true;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    let comparison = 0;
    if (sortField === "name") {
      comparison = a.name.localeCompare(b.name);
    } else if (sortField === "price") {
      comparison = a.price - b.price;
    } else {
      comparison = (a.category?.name || "").localeCompare(b.category?.name || "");
    }
    return sortOrder === "asc" ? comparison : -comparison;
  });

  const totalPages = Math.ceil(sortedProducts.length / ITEMS_PER_PAGE);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = sortedProducts.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  const handleSort = (field: "name" | "price" | "category") => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchTerm(tempSearch);
    setCurrentPage(1);
  };

  const colSpan = isAdmin ? 6 : 5;

  return (
    <div className="space-y-6 bg-gray-50/50 min-h-screen p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Product Management</h1>
          <p className="text-sm text-gray-500">
            จัดการรายการสินค้าและสถานะเปิด-ปิดการขายรายสาขา ({sortedProducts.length} จาก {initialProducts.length} รายการ)
          </p>
        </div>
        {isAdmin && (
          <Link href="/admin/products/new">
            <button className="inline-flex items-center justify-center rounded-lg text-sm font-bold transition-all bg-[#EAB308] text-white hover:bg-[#CA8A04] h-11 px-6 shadow-md">
              + Add New Product
            </button>
          </Link>
        )}
      </div>

      <BranchScopeBanner
        branches={branches}
        isAdmin={isAdmin}
        selectedBranchId={selectedBranchId}
        selectedBranchLabel={selectedBranchLabel}
        entityLabel="สินค้า"
        staffHint="สามารถกดเปิด-ปิดสถานะขายของสาขาตัวเองได้ทันที"
      />

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by product name... (Press Enter)"
              className="w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400 outline-none bg-white"
              value={tempSearch}
              onChange={(e) => setTempSearch(e.target.value)}
            />
          </div>
        </form>

        <select
          className="px-4 py-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-yellow-400/50 focus:border-yellow-400 outline-none cursor-pointer bg-white min-w-[200px]"
          value={filterCategory}
          onChange={(e) => {
            setFilterCategory(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="ALL">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f8f9fa] text-xs uppercase text-gray-500 font-bold tracking-wider border-b">
              <tr>
                <th className="px-6 py-4 w-[90px]">Image</th>
                <th className="px-6 py-4 cursor-pointer hover:bg-gray-100 select-none" onClick={() => handleSort("name")}>
                  <div className="flex items-center gap-2">Product Name <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                <th className="px-6 py-4 cursor-pointer hover:bg-gray-100 select-none" onClick={() => handleSort("category")}>
                  <div className="flex items-center gap-2">Category <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                <th className="px-6 py-4">
                  {selectedBranchId ? "Branch Status" : "Master Status"}
                </th>
                <th className="px-6 py-4 cursor-pointer hover:bg-gray-100 select-none" onClick={() => handleSort("price")}>
                  <div className="flex items-center gap-2">Price <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                {isAdmin && <th className="px-6 py-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} className="px-6 py-16 text-center text-gray-400">
                    <p className="font-medium">No products found</p>
                    <p className="text-xs mt-1">Try adjusting your search or filters</p>
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((product) => (
                  <ProductTableRow
                    key={product.id}
                    product={product}
                    isAdmin={isAdmin}
                    selectedBranchId={selectedBranchId}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded border text-sm font-medium disabled:opacity-50 hover:bg-gray-50"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm text-gray-700">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded border text-sm font-medium disabled:opacity-50 hover:bg-gray-50"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <div className="text-xs text-gray-500">
              Showing {startIdx + 1}-{Math.min(startIdx + ITEMS_PER_PAGE, sortedProducts.length)} of {sortedProducts.length}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
