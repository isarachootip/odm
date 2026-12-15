"use client";

import type { FormEvent } from "react";
import { Building2, Phone, User } from "lucide-react";
import type { CustomerFormValues } from "@/lib/customer-list-helpers";

interface CustomerFormModalProps {
  isOpen: boolean;
  isEditing: boolean;
  isSubmitting: boolean;
  formData: CustomerFormValues;
  onChange: (next: CustomerFormValues) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}

export function CustomerFormModal({
  isOpen,
  isEditing,
  isSubmitting,
  formData,
  onChange,
  onClose,
  onSubmit,
}: CustomerFormModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-gray-900">
          {isEditing ? "แก้ไขข้อมูลลูกค้า" : "เพิ่มลูกค้าใหม่"}
        </h3>

        <div className="mb-4 p-3 bg-blue-50 border border-blue-100 rounded-lg text-sm text-blue-800">
          <p className="font-medium mb-1">คำแนะนำในการกรอกข้อมูล</p>
          <p>
            ตัวอย่าง: อนุกูน ชื่นใจ (ชื่อ-นามสกุล), SD (แผนก), 0635678899
            (เบอร์โทร)
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-100 space-y-4">
              <h4 className="font-medium text-gray-900 border-b pb-2 mb-3">
                ข้อมูลหลัก (Required)
              </h4>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    ชื่อ-นามสกุล <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      value={formData.nickname}
                      onChange={(e) =>
                        onChange({ ...formData, nickname: e.target.value })
                      }
                      className="w-full pl-9 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                      placeholder="ระบุชื่อลูกค้า"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    เบอร์โทรศัพท์ <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) =>
                        onChange({ ...formData, phone: e.target.value })
                      }
                      className="w-full pl-9 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                      placeholder="0812345678"
                      required
                      pattern="[0-9]{10}"
                      title="กรุณากรอกเบอร์โทร 10 หลัก"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg border border-gray-100 space-y-4">
              <h4 className="font-medium text-gray-900 border-b pb-2 mb-3">
                ข้อมูลเพิ่มเติม (Optional)
              </h4>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    ซอย (Soi)
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      value={formData.department}
                      onChange={(e) =>
                        onChange({ ...formData, department: e.target.value })
                      }
                      className="w-full pl-9 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                      placeholder="เช่น ซอย 1, ซอย 2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    LINE User ID
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-bold text-xs">
                      ID
                    </span>
                    <input
                      type="text"
                      value={formData.lineUserId}
                      onChange={(e) =>
                        onChange({ ...formData, lineUserId: e.target.value })
                      }
                      className="w-full pl-9 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                      placeholder="ไอดีไลน์ (ไม่บังคับ)"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium transition-colors"
              disabled={isSubmitting}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              {isSubmitting ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
