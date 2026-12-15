"use client";

import { useState, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CreditCard, Truck, Banknote } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { createOrder } from "@/actions/order";
import { getAvailableTables } from "@/actions/reservation";
import { useShopStatus } from "@/context/ShopStatusContext";
import { evaluateShopOrderAvailability } from "@/lib/shop-availability";
import { DiningTable } from "@prisma/client";

export default function CheckoutPage() {
    const { items, cartTotal, clearCart } = useCart();
    const router = useRouter();
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [shopConfig, setShopConfig] = useState<any>(null);
    const { availability: globalAvailability } = useShopStatus();
    const [deliveryType, setDeliveryType] = useState<"PICKUP" | "TAKEAWAY" | "DELIVERY" | "DINE_IN">("PICKUP");

    const shopAvailability = shopConfig
        ? evaluateShopOrderAvailability(shopConfig)
        : globalAvailability;

    useEffect(() => {
        fetch('/api/admin/shop-config', { cache: 'no-store' })
            .then(res => res.json())
            .then(data => {
                if (data && !data.error) {
                    setShopConfig(data);
                    // If DINE_IN was default but disabled, fallback to PICKUP
                    if (data.isDineInEnabled === false && deliveryType === "DINE_IN") {
                        setDeliveryType("PICKUP");
                    }
                }
            })
            .catch(err => console.error("Failed to load shop config:", err));
    }, []);

    // Pre-order detection
    const preorderItems = items.filter(item => 
        item.category?.includes("จองล่วงหน้า") || 
        item.category?.toLowerCase().includes("preorder") || 
        item.category?.toLowerCase().includes("pre-order") ||
        item.nameTh?.includes("จองล่วงหน้า")
    );
    const hasPreorderItems = preorderItems.length > 0;

    // Find allowed days of the week (intersection)
    const getAllowedDays = () => {
        let allowed = [0, 1, 2, 3, 4, 5, 6];
        preorderItems.forEach(item => {
            const days = item.availableDays && item.availableDays.length > 0
                ? item.availableDays
                : [0, 1, 2, 3, 4, 5, 6];
            allowed = allowed.filter(d => days.includes(d));
        });
        return allowed;
    };
    const allowedDays = getAllowedDays();

    const [preorderDate, setPreorderDate] = useState("");
    const [preorderTime, setPreorderTime] = useState("");

    const isPreorderDateValid = () => {
        if (!hasPreorderItems) return true;
        if (!preorderDate) return false;
        const selectedDay = new Date(preorderDate).getDay();
        return allowedDays.includes(selectedDay);
    };

    const isPreorderTimeValid = () => {
        if (!hasPreorderItems) return true;
        if (!preorderTime) return false;
        const [h, m] = preorderTime.split(":").map(Number);
        const totalMinutes = h * 60 + m;
        const isInSlot1 = totalMinutes >= 11 * 60 && totalMinutes <= 13 * 60;
        const isInSlot2 = totalMinutes >= (15 * 60 + 30) && totalMinutes <= 17 * 60;
        return isInSlot1 || isInSlot2;
    };

    const [reservationDate, setReservationDate] = useState(new Date().toISOString().split('T')[0]);
    const [reservationTimeSlot, setReservationTimeSlot] = useState("");
    const [availableTables, setAvailableTables] = useState<DiningTable[]>([]);
    const [isLoadingTables, setIsLoadingTables] = useState(false);
    
    useEffect(() => {
        if (deliveryType === "DINE_IN" && reservationDate && reservationTimeSlot) {
            setIsLoadingTables(true);
            getAvailableTables(reservationDate, reservationTimeSlot).then(res => {
                setIsLoadingTables(false);
                if (res.success && res.availableTables) {
                    setAvailableTables(res.availableTables);
                } else {
                    setAvailableTables([]);
                }
            }).catch(() => {
                setIsLoadingTables(false);
                setAvailableTables([]);
            });
        }
    }, [deliveryType, reservationDate, reservationTimeSlot]);

    // Dynamic Packaging Fee Calculation
    const calculatePackagingFee = () => {
        if (deliveryType !== "TAKEAWAY" || !shopConfig) return 0;
        const minFree = Number(shopConfig.freePackagingMinOrder || 0);
        if (minFree > 0 && cartTotal >= minFree) return 0;

        const feeAmount = Number(shopConfig.packagingFeeAmount || 0);
        if (shopConfig.packagingFeeType === "PER_ITEM") {
            const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
            return feeAmount * totalQty;
        } else if (shopConfig.packagingFeeType === "PER_ORDER") {
            return feeAmount;
        }
        return 0;
    };

    // Dynamic Shipping Cost Calculation
    const calculateShippingCost = () => {
        if (deliveryType !== "DELIVERY") return 0;
        const threshold = Number(shopConfig?.freeDeliveryThreshold ?? 1000);
        if (threshold > 0 && cartTotal >= threshold) return 0;
        return Number(shopConfig?.deliveryFeeFlat ?? 50);
    };

    const packagingFee = calculatePackagingFee();
    const shippingCost = calculateShippingCost();
    const total = cartTotal + packagingFee + shippingCost;

    const handlePlaceOrder = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!shopAvailability.canOrder) {
            setError(shopAvailability.message || "ขออภัย ขณะนี้ร้านปิดรับออเดอร์ชั่วคราว");
            return;
        }
        setIsProcessing(true);
        setError(null);

        // Preorder date & time validation
        if (hasPreorderItems) {
            if (!preorderDate || !preorderTime) {
                setError("กรุณาระบุวันและเวลานัดรับสินค้าสั่งจองล่วงหน้า");
                setIsProcessing(false);
                return;
            }
            const selectedDay = new Date(preorderDate).getDay();
            if (!allowedDays.includes(selectedDay)) {
                const thaiDays = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
                const allowedNames = allowedDays.map(d => thaiDays[d]).join(", ");
                setError(`กรุณาเลือกวันนัดรับให้ตรงกับวันเปิดจำหน่ายสินค้า (สินค้าเปิดขายเฉพาะวัน: ${allowedNames})`);
                setIsProcessing(false);
                return;
            }
            if (!isPreorderTimeValid()) {
                setError("เวลานัดรับสินค้าสั่งจองล่วงหน้าต้องอยู่ในช่วง 11:00 - 13:00 น. หรือ 15:30 - 17:00 น.");
                setIsProcessing(false);
                return;
            }
        }

        const formData = new FormData(e.currentTarget);
        
        let deliveryLocation = (formData.get("location") as string) || "";
        if (deliveryType === "DELIVERY") {
            const houseNo = (formData.get("houseNumber") as string || "").trim();
            const soi = (formData.get("soi") as string || "").trim();
            const landmark = (formData.get("landmark") as string || "").trim();
            
            const parts = [];
            if (houseNo) parts.push(`บ้านเลขที่/อาคาร: ${houseNo}`);
            if (soi) parts.push(`ซอย/ถนน: ${soi}`);
            if (landmark) parts.push(`จุดสังเกต: ${landmark}`);
            
            deliveryLocation = parts.length > 0 ? parts.join(", ") : deliveryLocation;
        }

        const shipping: any = {
            customerName: formData.get("name") as string,
            customerPhone: formData.get("phone") as string,
            deliveryType: deliveryType,
            deliveryLocation: deliveryLocation,
            isPreorder: hasPreorderItems,
            preorderDateTime: hasPreorderItems ? `${preorderDate}T${preorderTime}:00` : undefined,
        };

        if (deliveryType === "DINE_IN") {
            shipping.reservation = {
                date: formData.get("reservationDate") as string,
                timeSlot: formData.get("reservationTimeSlot") as string,
                tableId: formData.get("tableId") as string
            };
        }

        const cartItemsInput = items.map(item => ({
            id: item.id,
            quantity: item.quantity,
            selectedOptions: item.selectedOptions,
            finalPrice: item.finalPrice,
            promotionId: item.promotionId,
        }));

        const result = await createOrder(cartItemsInput, shipping);

        if (result.error) {
            setError(result.error);
            setIsProcessing(false);
        } else {
            clearCart();
            setIsProcessing(false);
            // Redirect to Success Page with Order ID
            router.push(`/checkout/success/${result.orderId}`);
        }
    };

    if (items.length === 0) {
        return (
            <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4">
                <h1 className="text-2xl font-bold">Your cart is empty</h1>
                <p className="mt-2 text-muted-foreground">Add some items to get started.</p>
                <Link href="/">
                    <Button className="mt-6">
                        Back to Shop
                    </Button>
                </Link>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8 lg:py-12">
            <div className="mb-8">
                <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Continue Shopping
                </Link>
                <h1 className="mt-4 text-3xl font-bold tracking-tight">Checkout</h1>
            </div>

            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
                {/* Left Column: Shipping Form */}
                <div className="lg:col-span-7">
                    <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-8">
                        <section>
                            <h2 className="text-xl font-semibold mb-4">ข้อมูลลูกค้า & การจัดส่ง</h2>
                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-2">
                                    <label htmlFor="name" className="text-sm font-medium">ชื่อผู้สั่ง</label>
                                    <input required type="text" name="name" placeholder="ระดม" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
                                </div>
                                <div className="space-y-2">
                                    <label htmlFor="phone" className="text-sm font-medium">เบอร์โทรศัพท์</label>
                                    <input required type="tel" name="phone" placeholder="08x-xxx-xxxx" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
                                </div>

                                <div className="space-y-3 pt-2">
                                    <label className="text-sm font-medium">วิธีการรับสินค้า</label>
                                    <div className="flex flex-wrap gap-3">
                                        <label className={`flex items-center gap-2 border p-3 rounded-lg cursor-pointer transition-all flex-1 min-w-[120px] ${deliveryType === "PICKUP" ? "border-orange-500 bg-orange-50/50 font-medium" : "hover:bg-gray-50"}`}>
                                            <input type="radio" name="deliveryType" value="PICKUP" checked={deliveryType === "PICKUP"} onChange={() => setDeliveryType("PICKUP")} />
                                            <span>รับเอง (Pick up)</span>
                                        </label>

                                        {(shopConfig?.isTakeawayEnabled ?? true) && (
                                            <label className={`flex items-center gap-2 border p-3 rounded-lg cursor-pointer transition-all flex-1 min-w-[120px] ${deliveryType === "TAKEAWAY" ? "border-emerald-500 bg-emerald-50/50 font-medium" : "hover:bg-gray-50"}`}>
                                                <input type="radio" name="deliveryType" value="TAKEAWAY" checked={deliveryType === "TAKEAWAY"} onChange={() => setDeliveryType("TAKEAWAY")} />
                                                <span>Takehome {packagingFee > 0 ? `(+฿${packagingFee})` : ''}</span>
                                            </label>
                                        )}

                                        {(shopConfig?.isDeliveryEnabled ?? true) && (
                                            <label className={`flex items-center gap-2 border p-3 rounded-lg cursor-pointer transition-all flex-1 min-w-[120px] ${deliveryType === "DELIVERY" ? "border-blue-500 bg-blue-50/50 font-medium" : "hover:bg-gray-50"}`}>
                                                <input type="radio" name="deliveryType" value="DELIVERY" checked={deliveryType === "DELIVERY"} onChange={() => setDeliveryType("DELIVERY")} />
                                                <span>จัดส่ง (Delivery)</span>
                                            </label>
                                        )}

                                        {/* ทานที่ร้าน (Dine-in) ปิดไว้ชั่วคราว ใช้เมนู รับเอง (Pick up) แทน */}
                                    </div>
                                </div>

                                {hasPreorderItems && (
                                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2 p-5 border border-orange-200 rounded-xl bg-orange-50/60 my-2">
                                        <h3 className="font-bold text-orange-950 flex items-center gap-2 text-sm sm:text-base">
                                            📅 วันเวลาที่นัดรับสินค้าสั่งจองล่วงหน้า (Pre-order Date/Time)
                                        </h3>
                                        <p className="text-xs text-orange-850">
                                            มีสินค้าสั่งจองล่วงหน้าในตะกร้าของคุณ กรุณาระบุวันนัดรับสินค้าให้ตรงกับวันเปิดขาย
                                        </p>
                                        
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-xs font-semibold text-slate-700">วันที่นัดรับ *</label>
                                                <input 
                                                    required 
                                                    type="date" 
                                                    value={preorderDate} 
                                                    min={new Date().toISOString().split('T')[0]}
                                                    onChange={(e) => setPreorderDate(e.target.value)} 
                                                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm" 
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-semibold text-slate-700">เวลานัดรับ * (11:00-13:00, 15:30-17:00)</label>
                                                <input 
                                                    required 
                                                    type="time" 
                                                    value={preorderTime} 
                                                    onChange={(e) => setPreorderTime(e.target.value)} 
                                                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm" 
                                                />
                                            </div>
                                        </div>

                                        {preorderTime && !isPreorderTimeValid() && (
                                            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs font-medium">
                                                ⚠️ เวลานัดรับสินค้าสั่งจองล่วงหน้าต้องอยู่ในช่วง 11:00 - 13:00 น. หรือ 15:30 - 17:00 น.
                                            </div>
                                        )}

                                        {preorderDate && (() => {
                                            const selectedDay = new Date(preorderDate).getDay();
                                            const isValid = allowedDays.includes(selectedDay);
                                            if (!isValid) {
                                                const thaiDays = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
                                                const allowedNames = allowedDays.map(d => thaiDays[d]).join(", ");
                                                return (
                                                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs font-medium">
                                                        ⚠️ วันนัดรับไม่ตรงกับวันเปิดขายสินค้าชิ้นนี้ (เปิดขายเฉพาะวัน: {allowedNames})
                                                    </div>
                                                );
                                            }
                                            return null;
                                        })()}
                                    </div>
                                )}

                                {deliveryType === "DELIVERY" && (
                                    <div className="space-y-3 animate-in fade-in slide-in-from-top-2 p-4 border border-blue-200 rounded-xl bg-blue-50/50">
                                        <h3 className="font-semibold text-blue-900 text-sm flex items-center gap-1.5">
                                            🚚 ที่อยู่สำหรับการจัดส่ง
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <label htmlFor="houseNumber" className="text-xs font-medium text-slate-700">บ้านเลขที่ / อาคาร / หมู่บ้าน *</label>
                                                <input required name="houseNumber" placeholder="เช่น 88/12 อาคาร A" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm" />
                                            </div>
                                            <div className="space-y-1">
                                                <label htmlFor="soi" className="text-xs font-medium text-slate-700">ซอย / ถนน *</label>
                                                <input required name="soi" placeholder="เช่น ซอย 8, ถ.วิภาวดี" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm" />
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <label htmlFor="landmark" className="text-xs font-medium text-slate-700">จุดสังเกต / รายละเอียดเพิ่มเติม</label>
                                            <input name="landmark" placeholder="เช่น ตรงข้ามเซเว่น, วางไว้หน้าห้องพัก" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm" />
                                        </div>
                                    </div>
                                )}
                                
                                {deliveryType === "DINE_IN" && (
                                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2 p-5 border border-orange-200 rounded-xl bg-orange-50/60">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-bold text-orange-900 flex items-center gap-2">
                                                🍽️ จองโต๊ะ (Table Reservation)
                                            </h3>
                                            <span className="text-xs text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full font-medium">ทานที่ร้าน</span>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-sm font-medium text-slate-700">วันที่</label>
                                                <input required type="date" name="reservationDate" value={reservationDate} onChange={(e) => setReservationDate(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm" />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-medium text-slate-700">เวลา (Time Slot)</label>
                                                <select required name="reservationTimeSlot" value={reservationTimeSlot} onChange={(e) => setReservationTimeSlot(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm">
                                                    <option value="">เลือกเวลา...</option>
                                                    <option value="11:00 - 12:00">11:00 - 12:00</option>
                                                    <option value="12:00 - 13:00">12:00 - 13:00</option>
                                                    <option value="15:30 - 16:30">15:30 - 16:30</option>
                                                    <option value="16:00 - 17:00">16:00 - 17:00</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">เลือกโต๊ะที่ว่าง</label>
                                            {isLoadingTables ? (
                                                <div className="p-3 text-sm text-slate-500 bg-white rounded-lg border text-center">
                                                    กำลังตรวจสอบโต๊ะว่าง...
                                                </div>
                                            ) : (
                                                <select required name="tableId" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm" disabled={!reservationDate || !reservationTimeSlot || availableTables.length === 0}>
                                                    <option value="">
                                                        {!reservationTimeSlot ? 'กรุณาเลือกวันที่และเวลาก่อน' : (availableTables.length > 0 ? 'เลือกโต๊ะที่ต้องการ...' : 'ไม่มีโต๊ะว่างในช่วงเวลานี้')}
                                                    </option>
                                                    {availableTables.map(t => (
                                                        <option key={t.id} value={t.id}>{t.name} (รองรับ {t.capacity} ท่าน)</option>
                                                    ))}
                                                </select>
                                            )}

                                            {reservationDate && reservationTimeSlot && !isLoadingTables && availableTables.length === 0 && (
                                                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm animate-in fade-in">
                                                    <p className="font-semibold">⚠️ ขออภัย ไม่มีโต๊ะว่างในช่วงเวลาที่คุณเลือก</p>
                                                    <p className="text-xs text-red-600 mt-1">โต๊ะเต็มสำหรับช่วงเวลานี้ กรุณาเลือกช่วงเวลาอื่น หรือติดต่อร้านค้า โทร 093-289-6292 / LINE Admin</p>
                                                </div>
                                            )}

                                            {(!reservationDate || !reservationTimeSlot || availableTables.length > 0) && (
                                                <p className="text-xs text-slate-500 mt-1">ระบบจะแสดงเฉพาะโต๊ะที่ว่างในช่วงเวลาที่คุณเลือก</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </section>
                    </form>
                </div>

                {/* Right Column: Order Summary */}
                <div className="lg:col-span-5">
                    <div className="sticky top-24 rounded-lg border bg-gray-50/50 p-6 shadow-sm">
                        <h2 className="text-lg font-semibold mb-4">Order Summary</h2>

                        {/* Items */}
                        <ul className="mb-6 space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                            {items.map((item, index) => (
                                <li key={`${item.id}-${index}`} className="flex gap-4">
                                    <div className="relative h-16 w-16 flex-none overflow-hidden rounded-md border bg-white">
                                        <Image
                                            src={item.images[0]}
                                            alt={item.name}
                                            fill
                                            className="object-cover"
                                        />
                                    </div>
                                    <div className="flex flex-1 flex-col justify-center">
                                        <h3 className="text-sm font-medium line-clamp-1">{item.name}</h3>
                                        {item.promotionTitle && item.salePrice !== undefined && item.salePrice < item.price && (
                                            <span className="mt-0.5 inline-block w-fit rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-800">
                                                โปร: {item.promotionTitle}
                                            </span>
                                        )}
                                        <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                                            {item.selectedOptions && Object.entries(item.selectedOptions).map(([key, value]) => (
                                                <div key={key} className="flex gap-1">
                                                    <span className="font-medium">{key}:</span>
                                                    <span>{Array.isArray(value) ? value.join(", ") : value}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="mt-1 flex justify-between text-sm">
                                            <span className="text-muted-foreground">Qty {item.quantity}</span>
                                            <span className="font-medium">
                                                ฿{((item.finalPrice !== undefined ? item.finalPrice : (item.salePrice !== undefined ? item.salePrice : item.price)) * item.quantity).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <div className="h-px bg-border mb-6" />

                        {/* Costs */}
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Subtotal (ค่าสินค้า)</span>
                                <span>฿{cartTotal.toLocaleString()}</span>
                            </div>

                            {deliveryType === "TAKEAWAY" && packagingFee > 0 && (
                                <div className="flex justify-between text-emerald-700">
                                    <span>Packaging Fee (ค่ากล่อง/บรรจุภัณฑ์)</span>
                                    <span>+฿{packagingFee.toLocaleString()}</span>
                                </div>
                            )}

                            {deliveryType === "DELIVERY" && (
                                <div className="flex justify-between text-blue-700">
                                    <span>Delivery Fee (ค่าจัดส่ง)</span>
                                    <span>{shippingCost === 0 ? "Free (ส่งฟรี)" : `+฿${shippingCost.toLocaleString()}`}</span>
                                </div>
                            )}
                        </div>

                        <div className="h-px bg-border my-4" />

                        <div className="flex justify-between text-lg font-bold">
                            <span>Total</span>
                            <span>฿{total.toLocaleString()}</span>
                        </div>

                        {!shopAvailability.canOrder && (
                             <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-xs whitespace-pre-line text-center">
                                 <p className="font-bold">{shopAvailability.title}</p>
                                 {shopAvailability.message && <p className="mt-1">{shopAvailability.message}</p>}
                             </div>
                         )}

                        {error && (
                             <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs font-semibold text-center animate-shake">
                                 ⚠️ {error}
                             </div>
                         )}

                         <Button
                             type="submit"
                             form="checkout-form"
                             className="w-full mt-6 text-lg h-12"
                             size="lg"
                             disabled={isProcessing || !shopAvailability.canOrder || (hasPreorderItems && !isPreorderDateValid())}
                         >
                             {!shopAvailability.canOrder
                                 ? shopAvailability.title || "งดรับออเดอร์ชั่วคราว"
                                 : isProcessing
                                   ? "Processing..."
                                   : "Place Order"}
                         </Button>

                        <p className="mt-4 text-center text-xs text-muted-foreground">
                            Secure checkout powered by Stripe (Mock)
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
