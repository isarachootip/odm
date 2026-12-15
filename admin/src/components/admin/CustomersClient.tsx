"use client";

import { useState, type FormEvent } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import {
  createCustomer,
  deleteCustomer,
  updateCustomer,
} from "@/actions/customers";
import {
  filterAndSortCustomers,
  sortCustomersByNewestFirst,
  type AdminCustomerItem,
  type CustomerFormValues,
} from "@/lib/customer-list-helpers";
import { CustomerFormModal } from "@/components/admin/CustomerFormModal";
import { CustomersTable } from "@/components/admin/CustomersTable";

interface Props {
  initialCustomers: AdminCustomerItem[];
}

const EMPTY_FORM: CustomerFormValues = {
  nickname: "",
  phone: "",
  department: "",
  lineUserId: "",
};

export function CustomersClient({ initialCustomers }: Props) {
  const [customers, setCustomers] = useState<AdminCustomerItem[]>(() =>
    sortCustomersByNewestFirst(initialCustomers)
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] =
    useState<AdminCustomerItem | null>(null);
  const [formData, setFormData] = useState<CustomerFormValues>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totalCustomers = customers.length;
  const totalOrders = customers.reduce((sum, c) => sum + c._count.Order, 0);
  const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);
  const avgSpent = totalCustomers > 0 ? totalRevenue / totalCustomers : 0;

  const filteredCustomers = filterAndSortCustomers(customers, searchTerm);

  const handleOpenCreate = () => {
    setEditingCustomer(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (customer: AdminCustomerItem) => {
    setEditingCustomer(customer);
    setFormData({
      nickname: customer.nickname || "",
      phone: customer.phone || "",
      department: customer.department || "",
      lineUserId: customer.lineUserId || "",
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (editingCustomer) {
        const result = await updateCustomer(editingCustomer.id, formData);
        if (result.success && result.customer) {
          const updated = result.customer;
          setCustomers((prev) =>
            sortCustomersByNewestFirst(
              prev.map((c) =>
                c.id === updated.id
                  ? { ...updated, _count: c._count, totalSpent: c.totalSpent }
                  : c
              )
            )
          );
          setIsModalOpen(false);
          toast.success("อัปเดตข้อมูลลูกค้าเรียบร้อยแล้ว");
        } else {
          toast.error(result.error || "เกิดข้อผิดพลาดในการอัปเดต");
        }
      } else {
        const result = await createCustomer(formData);
        if (result.success && result.customer) {
          const newCustomer: AdminCustomerItem = {
            ...result.customer,
            _count: { Order: 0 },
            totalSpent: 0,
          };
          setCustomers((prev) =>
            sortCustomersByNewestFirst([newCustomer, ...prev])
          );
          setIsModalOpen(false);
          toast.success("เพิ่มลูกค้าใหม่เรียบร้อยแล้ว");
        } else {
          toast.error(result.error || "เกิดข้อผิดพลาดในการเพิ่มลูกค้า");
        }
      }
    } catch (error) {
      console.error(error);
      toast.error("เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const confirmed = window.confirm(
      `คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลลูกค้ารายนี้ (${name || "ไม่ระบุชื่อ"})?\n\n*ประวัติออเดอร์ของลูกค้าจะยังคงอยู่ในระบบ*`
    );
    if (!confirmed) return;

    try {
      const result = await deleteCustomer(id);
      if (result.success) {
        setCustomers((prev) => prev.filter((c) => c.id !== id));
        toast.success("ลบข้อมูลลูกค้าเรียบร้อยแล้ว");
      } else {
        toast.error(result.error || "ลบข้อมูลล้มเหลว");
      }
    } catch (error) {
      console.error(error);
      toast.error("เกิดข้อผิดพลาดในการลบข้อมูล");
    }
  };

  const statsCards = [
    { label: "ลูกค้าทั้งหมด", value: String(totalCustomers), valueClass: "text-gray-900" },
    { label: "ออเดอร์รวม", value: String(totalOrders), valueClass: "text-gray-900" },
    {
      label: "ยอดใช้จ่ายรวม",
      value: `฿${totalRevenue.toLocaleString()}`,
      valueClass: "text-green-600",
    },
    {
      label: "เฉลี่ยต่อคน",
      value: `฿${avgSpent.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
      valueClass: "text-blue-600",
    },
  ];

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">ลูกค้า</h2>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          เพิ่มลูกค้าใหม่
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((card) => (
          <div key={card.label} className="bg-white p-6 rounded-lg shadow space-y-2">
            <div className="text-sm font-medium text-gray-500">{card.label}</div>
            <div className={`text-2xl font-bold ${card.valueClass}`}>{card.value}</div>
          </div>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        <input
          type="text"
          placeholder="ค้นหาชื่อ, เบอร์โทร, หรือซอย..."
          className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <CustomersTable
        customers={filteredCustomers}
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
      />

      <CustomerFormModal
        isOpen={isModalOpen}
        isEditing={Boolean(editingCustomer)}
        isSubmitting={isSubmitting}
        formData={formData}
        onChange={setFormData}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
