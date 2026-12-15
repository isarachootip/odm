"use client";

import Link from "next/link";
import { Calendar, Edit, Search, Trash2, User } from "lucide-react";
import {
  formatCustomerRegisteredDate,
  type AdminCustomerItem,
} from "@/lib/customer-list-helpers";

interface CustomersTableProps {
  customers: readonly AdminCustomerItem[];
  onEdit: (customer: AdminCustomerItem) => void;
  onDelete: (id: string, name: string) => void;
}

export function CustomersTable({
  customers,
  onEdit,
  onDelete,
}: CustomersTableProps) {
  return (
    <div className="bg-white rounded-lg shadow overflow-x-auto">
      <table className="w-full text-left">
        <thead className="bg-gray-50 border-b">
          <tr>
            <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase">
              ลูกค้า
            </th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase">
              เบอร์โทร
            </th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase">
              ซอย (Soi)
            </th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase whitespace-nowrap">
              วันที่เพิ่ม / ลงทะเบียน
            </th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase text-center">
              ออเดอร์
            </th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase text-right">
              ยอดรวม
            </th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase text-right">
              จัดการ
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {customers.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-6 py-12 text-center text-gray-400">
                ไม่พบข้อมูลลูกค้า
              </td>
            </tr>
          ) : (
            customers.map((customer) => {
              const registered = formatCustomerRegisteredDate(customer.createdAt);

              return (
                <tr key={customer.id} className="hover:bg-gray-50 group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="font-medium text-gray-900">
                        {customer.nickname || "ไม่ระบุชื่อ"}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-gray-600 text-sm whitespace-nowrap">
                    {customer.phone || "-"}
                  </td>
                  <td className="px-6 py-4">
                    {customer.department ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                        {customer.department}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </td>
                  <td
                    className="px-6 py-4 whitespace-nowrap"
                    suppressHydrationWarning
                  >
                    <div className="flex items-start gap-1.5 text-sm text-gray-700">
                      <Calendar className="h-3.5 w-3.5 text-gray-400 mt-0.5 shrink-0" />
                      <div className="leading-tight">
                        <div className="font-medium text-gray-800">
                          {registered.dateLabel}
                        </div>
                        {registered.timeLabel && (
                          <div className="text-xs text-gray-400">
                            {registered.timeLabel}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                      {customer._count.Order}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-gray-900 whitespace-nowrap">
                    ฿{customer.totalSpent.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          onEdit(customer);
                        }}
                        className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                        title="แก้ไข"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <Link
                        href={`/admin/customers/${customer.id}`}
                        className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                        title="ดูรายละเอียด"
                      >
                        <Search className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          onDelete(customer.id, customer.nickname || "ไม่ระบุชื่อ");
                        }}
                        className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                        title="ลบข้อมูล"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
