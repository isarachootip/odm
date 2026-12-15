'use client';

import { useState, useTransition, useRef } from 'react';
import Image from 'next/image';
import { Utensils, ShoppingBag, Truck, Calendar, Store, Clock, AlertCircle } from 'lucide-react';
import ShopConfigBranchBar from '@/components/admin/ShopConfigBranchBar';
import TimeSelect24h from '@/components/admin/TimeSelect24h';
import type { BranchSummary, SerializedShopConfig } from '@/lib/shop-config-service';
import type { PackagingFeeType, RiderDispatchMode } from '@/lib/shop-config-normalizer';

interface ShopConfigProps {
    initialConfig: SerializedShopConfig;
    branches: BranchSummary[];
    initialOverrideBranchIds: string[];
    initialSelectedBranchId: string | null;
    initialIsCustomOverride: boolean;
}

export default function ShopConfigClient({
    initialConfig,
    branches,
    initialOverrideBranchIds,
    initialSelectedBranchId,
    initialIsCustomOverride,
}: ShopConfigProps) {
    const [selectedBranchId, setSelectedBranchId] = useState<string | null>(initialSelectedBranchId);
    const [overrideBranchIds, setOverrideBranchIds] = useState<string[]>(initialOverrideBranchIds);
    const [isCustomOverride, setIsCustomOverride] = useState<boolean>(initialIsCustomOverride);
    const [isLoadingBranch, setIsLoadingBranch] = useState<boolean>(false);
    const [isBusyMode, setIsBusyMode] = useState(initialConfig.isBusyMode);
    const [busyMessage, setBusyMessage] = useState(initialConfig.busyMessage || "ขออภัย ขณะนี้ร้านมีออเดอร์จำนวนมาก ของดรับออเดอร์ออนไลน์ชั่วคราวครับ");

    // Schedule States
    const [isScheduleEnabled, setIsScheduleEnabled] = useState(initialConfig.isScheduleEnabled || false);
    const [openTime, setOpenTime] = useState(initialConfig.openTime || "08:00");
    const [closeTime, setCloseTime] = useState(initialConfig.closeTime || "17:00");

    // Logo state
    const [logoUrl, setLogoUrl] = useState(initialConfig.logoUrl || null);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // 1. Dine-in states
    const [isDineInEnabled, setIsDineInEnabled] = useState(initialConfig.isDineInEnabled ?? false);
    const [isTableBookingEnabled, setIsTableBookingEnabled] = useState(initialConfig.isTableBookingEnabled ?? false);

    // 2. Takeaway states
    const [isTakeawayEnabled, setIsTakeawayEnabled] = useState(initialConfig.isTakeawayEnabled ?? true);
    const [packagingFeeType, setPackagingFeeType] = useState(initialConfig.packagingFeeType || "PER_ORDER");
    const [packagingFeeAmount, setPackagingFeeAmount] = useState(Number(initialConfig.packagingFeeAmount || 0));
    const [freePackagingMinOrder, setFreePackagingMinOrder] = useState(Number(initialConfig.freePackagingMinOrder || 0));

    // 3. Delivery states
    const [isDeliveryEnabled, setIsDeliveryEnabled] = useState(initialConfig.isDeliveryEnabled ?? true);
    const [deliveryFeeFlat, setDeliveryFeeFlat] = useState(Number(initialConfig.deliveryFeeFlat ?? 50));
    const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(Number(initialConfig.freeDeliveryThreshold ?? 1000));
    const [riderDispatchMode, setRiderDispatchMode] = useState(initialConfig.riderDispatchMode || "INTERNAL_LINE");
    const [riderLineGroupId, setRiderLineGroupId] = useState(initialConfig.riderLineGroupId || "");

    // 4. Pre-order states
    const [isPreorderEnabled, setIsPreorderEnabled] = useState(initialConfig.isPreorderEnabled ?? true);
    const [preorderMinDaysAhead, setPreorderMinDaysAhead] = useState(initialConfig.preorderMinDaysAhead ?? 1);
    const [preorderMaxDaysAhead, setPreorderMaxDaysAhead] = useState(initialConfig.preorderMaxDaysAhead ?? 7);

    const [isPending, startTransition] = useTransition();

    const applyConfigToForm = (cfg: SerializedShopConfig) => {
        setIsBusyMode(cfg.isBusyMode);
        setBusyMessage(cfg.busyMessage || "ขออภัย ขณะนี้ร้านมีออเดอร์จำนวนมาก ของดรับออเดอร์ออนไลน์ชั่วคราวครับ");
        setIsScheduleEnabled(cfg.isScheduleEnabled || false);
        setOpenTime(cfg.openTime || "08:00");
        setCloseTime(cfg.closeTime || "17:00");
        setLogoUrl(cfg.logoUrl || null);
        setIsDineInEnabled(cfg.isDineInEnabled ?? false);
        setIsTableBookingEnabled(cfg.isTableBookingEnabled ?? false);
        setIsTakeawayEnabled(cfg.isTakeawayEnabled ?? true);
        setPackagingFeeType(cfg.packagingFeeType || "PER_ORDER");
        setPackagingFeeAmount(Number(cfg.packagingFeeAmount || 0));
        setFreePackagingMinOrder(Number(cfg.freePackagingMinOrder || 0));
        setIsDeliveryEnabled(cfg.isDeliveryEnabled ?? true);
        setDeliveryFeeFlat(Number(cfg.deliveryFeeFlat ?? 50));
        setFreeDeliveryThreshold(Number(cfg.freeDeliveryThreshold ?? 1000));
        setRiderDispatchMode(cfg.riderDispatchMode || "INTERNAL_LINE");
        setRiderLineGroupId(cfg.riderLineGroupId || "");
        setIsPreorderEnabled(cfg.isPreorderEnabled ?? true);
        setPreorderMinDaysAhead(cfg.preorderMinDaysAhead ?? 1);
        setPreorderMaxDaysAhead(cfg.preorderMaxDaysAhead ?? 7);
    };

    const handleSelectBranch = async (branchId: string | null) => {
        setSelectedBranchId(branchId);
        setIsLoadingBranch(true);
        try {
            const query = branchId ? `branchId=${encodeURIComponent(branchId)}&meta=1` : 'branchId=global&meta=1';
            const res = await fetch(`/api/admin/shop-config?${query}`);
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Failed to load branch config');
            }
            if (data.config) {
                applyConfigToForm(data.config as SerializedShopConfig);
                setIsCustomOverride(Boolean(data.isCustomOverride));
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            alert(`ไม่สามารถโหลดการตั้งค่าสาขาได้: ${message}`);
        } finally {
            setIsLoadingBranch(false);
        }
    };

    const handleResetToGlobal = () => {
        if (!selectedBranchId) return;
        if (!confirm('ยืนยันรีเซ็ตสาขานี้กลับไปใช้ค่าเริ่มต้นกลาง (Global)?')) return;

        startTransition(async () => {
            try {
                const res = await fetch(`/api/admin/shop-config?branchId=${encodeURIComponent(selectedBranchId)}`, {
                    method: 'DELETE',
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(data.error || 'Failed to reset');
                }
                if (data.config) {
                    applyConfigToForm(data.config as SerializedShopConfig);
                }
                setIsCustomOverride(false);
                setOverrideBranchIds((prev) => prev.filter((id) => id !== selectedBranchId));
                alert('รีเซ็ตกลับไปใช้ค่าเริ่มต้นกลางเรียบร้อยแล้ว');
            } catch (error: unknown) {
                const message = error instanceof Error ? error.message : 'Unknown error';
                alert(`เกิดข้อผิดพลาดในการรีเซ็ต: ${message}`);
            }
        });
    };

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setIsUploading(true);
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch('/api/upload/logo', {
                method: 'POST',
                body: formData
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                throw new Error(data.error || 'Upload failed');
            }

            if (data.url) {
                setLogoUrl(data.url);
            }
        } catch (error: any) {
            console.error('Logo upload error:', error);
            alert(`เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ: ${error.message || 'Upload failed'}`);
        } finally {
            setIsUploading(false);
        }
    };

    const handleSave = () => {
        startTransition(async () => {
            try {
                const res = await fetch('/api/admin/shop-config', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        branchId: selectedBranchId,
                        isBusyMode,
                        busyMessage,
                        isScheduleEnabled,
                        openTime,
                        closeTime,
                        logoUrl,
                        // 1. Dine-In
                        isDineInEnabled,
                        isTableBookingEnabled,
                        // 2. Takeaway
                        isTakeawayEnabled,
                        packagingFeeType,
                        packagingFeeAmount: Number(packagingFeeAmount),
                        freePackagingMinOrder: Number(freePackagingMinOrder),
                        // 3. Delivery
                        isDeliveryEnabled,
                        deliveryFeeFlat: Number(deliveryFeeFlat),
                        freeDeliveryThreshold: Number(freeDeliveryThreshold),
                        riderDispatchMode,
                        riderLineGroupId,
                        // 4. Pre-order
                        isPreorderEnabled,
                        preorderMinDaysAhead: Number(preorderMinDaysAhead),
                        preorderMaxDaysAhead: Number(preorderMaxDaysAhead)
                    })
                });

                const data = await res.json().catch(() => ({}));

                if (!res.ok) {
                    throw new Error(data.error || 'Failed to save');
                }

                if (selectedBranchId) {
                    setIsCustomOverride(true);
                    setOverrideBranchIds((prev) =>
                        prev.includes(selectedBranchId) ? prev : [...prev, selectedBranchId]
                    );
                }

                alert('บันทึกการตั้งค่าเรียบร้อยแล้ว');
            } catch (error: unknown) {
                console.error(error);
                const message = error instanceof Error ? error.message : 'Unknown error';
                alert(`เกิดข้อผิดพลาดในการบันทึก: ${message}`);
            }
        });
    };

    return (
        <div className="space-y-8 max-w-4xl pb-16">
            {/* Branch Selector */}
            <ShopConfigBranchBar
                branches={branches}
                selectedBranchId={selectedBranchId}
                overrideBranchIds={overrideBranchIds}
                isCustomOverride={isCustomOverride}
                isLoading={isLoadingBranch}
                isPending={isPending}
                onSelectBranch={handleSelectBranch}
                onResetToGlobal={handleResetToGlobal}
            />

            {/* Header & Master Actions */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <Store className="w-6 h-6 text-orange-600" />
                        ตั้งค่าร้านค้าและบริการรับออเดอร์ (Store & Service Settings)
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        จัดการเปิด-ปิดประเภทการสั่งอาหาร ค่ากล่อง ค่าจัดส่ง และเงื่อนไขการสั่งล่วงหน้า
                    </p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={isPending}
                    className="bg-orange-600 hover:bg-orange-700 text-white font-medium py-2.5 px-6 rounded-lg shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {isPending ? 'กำลังบันทึก...' : '💾 บันทึกการเปลี่ยนแปลง'}
                </button>
            </div>

            {/* Logo & Basic Info */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 border-b pb-3">
                    🖼️ โลโก้และเวลาเปิดทำการ (General Info)
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Logo Section */}
                    <div className="flex items-center gap-5 p-4 bg-gray-50 rounded-lg border border-gray-100">
                        <div className="relative w-20 h-20 border border-gray-300 rounded-full overflow-hidden bg-white flex items-center justify-center flex-shrink-0">
                            {logoUrl ? (
                                <Image src={logoUrl} alt="Shop Logo" fill className="object-cover" />
                            ) : (
                                <span className="text-gray-400 text-xs text-center px-1">No Logo</span>
                            )}
                        </div>
                        <div>
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                ref={fileInputRef}
                                onChange={handleLogoUpload}
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploading}
                                className="px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-md text-xs font-semibold shadow-sm transition-colors"
                            >
                                {isUploading ? 'กำลังอัปโหลด...' : 'เปลี่ยนโลโก้'}
                            </button>
                            <p className="text-[11px] text-gray-500 mt-1.5">รองรับ JPG, PNG สูงสุด 5MB</p>
                        </div>
                    </div>

                    {/* Opening Hours Section */}
                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-100 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                                <Clock className="w-4 h-4 text-blue-600" />
                                เวลาเปิด-ปิดอัตโนมัติ
                            </span>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={isScheduleEnabled}
                                    onChange={(e) => setIsScheduleEnabled(e.target.checked)}
                                />
                                <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                        </div>
                        <div className={`grid grid-cols-2 gap-3 transition-opacity ${isScheduleEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">เวลาเปิด (24 ชม.)</label>
                                <TimeSelect24h
                                    value={openTime}
                                    onChange={setOpenTime}
                                    disabled={!isScheduleEnabled}
                                    ariaLabel="เวลาเปิดร้าน"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">เวลาปิด (24 ชม.)</label>
                                <TimeSelect24h
                                    value={closeTime}
                                    onChange={setCloseTime}
                                    disabled={!isScheduleEnabled}
                                    ariaLabel="เวลาปิดร้าน"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Busy Mode Section */}
                <div className="p-4 bg-red-50/70 rounded-lg border border-red-200 space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="font-semibold text-red-900 flex items-center gap-1.5 text-sm">
                                <AlertCircle className="w-4 h-4 text-red-600" />
                                Busy Mode (โหมดร้านยุ่ง / พักรับออเดอร์ชั่วคราว)
                            </div>
                            <div className="text-xs text-red-700 mt-0.5">
                                ปิดรับออเดอร์ทุกช่องทางชั่วคราวเมื่อร้านมีลูกค้าหน้าร้านจำนวนมาก
                            </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={isBusyMode}
                                onChange={(e) => setIsBusyMode(e.target.checked)}
                            />
                            <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                        </label>
                    </div>
                    {isBusyMode && (
                        <div>
                            <label className="block text-xs font-medium text-red-900 mb-1">ข้อความแจ้งลูกค้าอัตโนมัติ</label>
                            <textarea
                                rows={2}
                                className="w-full p-2.5 text-sm border border-red-300 rounded-md bg-white focus:ring-2 focus:ring-red-500"
                                value={busyMessage}
                                onChange={(e) => setBusyMessage(e.target.value)}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* 4 Service Fulfillment Configuration Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* 1. ทานที่ร้าน (Dine-in) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-5 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between border-b pb-3">
                            <div className="flex items-center gap-2">
                                <span className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                                    <Utensils className="w-5 h-5" />
                                </span>
                                <div>
                                    <h3 className="font-bold text-gray-900 text-base">1. ทานที่ร้าน (Dine-in)</h3>
                                    <p className="text-xs text-gray-500">จัดการการนั่งทานที่ร้านและระบบจองโต๊ะ</p>
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={isDineInEnabled}
                                    onChange={(e) => setIsDineInEnabled(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
                            </label>
                        </div>

                        <div className="mt-4 space-y-4">
                            <div className={`p-3 rounded-lg border text-sm ${isDineInEnabled ? 'bg-orange-50 border-orange-200 text-orange-950' : 'bg-gray-100 border-gray-200 text-gray-500'}`}>
                                {isDineInEnabled ? '🟢 เปิดให้บริการทานที่ร้านตามปกติ' : '🔴 ปิดให้บริการทานที่ร้านชั่วคราว (ซ่อนจาก Checkout / Bot)'}
                            </div>

                            <div className={`space-y-3 transition-opacity ${isDineInEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                                    <div>
                                        <div className="font-medium text-xs text-gray-800">ระบบจองโต๊ะล่วงหน้า</div>
                                        <div className="text-[11px] text-gray-500">ให้ลูกค้าเลือกวัน-เวลารอบจองโต๊ะ</div>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            className="sr-only peer"
                                            checked={isTableBookingEnabled}
                                            onChange={(e) => setIsTableBookingEnabled(e.target.checked)}
                                        />
                                        <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-600"></div>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. สั่งกลับบ้าน (Take Home / Packaging Fee) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-5 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between border-b pb-3">
                            <div className="flex items-center gap-2">
                                <span className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                                    <ShoppingBag className="w-5 h-5" />
                                </span>
                                <div>
                                    <h3 className="font-bold text-gray-900 text-base">2. Take Home & ค่ากล่อง</h3>
                                    <p className="text-xs text-gray-500">บริการรับกลับบ้านและค่าบรรจุภัณฑ์</p>
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={isTakeawayEnabled}
                                    onChange={(e) => setIsTakeawayEnabled(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                            </label>
                        </div>

                        <div className="mt-4 space-y-4">
                            <div className={`p-3 rounded-lg border text-sm ${isTakeawayEnabled ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : 'bg-gray-100 border-gray-200 text-gray-500'}`}>
                                {isTakeawayEnabled ? '🟢 เปิดรับออเดอร์ Take Home' : '🔴 ปิดรับออเดอร์ Take Home ชั่วคราว'}
                            </div>

                            <div className={`space-y-3 transition-opacity ${isTakeawayEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 mb-1">รูปแบบคิดค่ากล่อง</label>
                                        <select
                                            value={packagingFeeType}
                                            onChange={(e) => setPackagingFeeType(e.target.value as PackagingFeeType)}
                                            className="w-full p-2 text-xs border border-gray-300 rounded-md bg-white"
                                        >
                                            <option value="FREE">ฟรีค่ากล่อง (0฿)</option>
                                            <option value="PER_ORDER">คิดต่อออเดอร์ (Per Order)</option>
                                            <option value="PER_ITEM">คิดต่อชิ้น/กล่อง (Per Item)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 mb-1">ราคาค่ากล่อง (บาท)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={packagingFeeAmount}
                                            onChange={(e) => setPackagingFeeAmount(Number(e.target.value))}
                                            className="w-full p-2 text-xs border border-gray-300 rounded-md bg-white"
                                            disabled={packagingFeeType === 'FREE'}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">สั่งครบกี่บาท ฟรีค่ากล่อง (0 = ไม่ฟรี)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={freePackagingMinOrder}
                                        onChange={(e) => setFreePackagingMinOrder(Number(e.target.value))}
                                        placeholder="เช่น 300 (สั่งครบ 300 ฟรีค่ากล่อง)"
                                        className="w-full p-2 text-xs border border-gray-300 rounded-md bg-white"
                                        disabled={packagingFeeType === 'FREE'}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. จัดส่ง (Delivery & Rider) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-5 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between border-b pb-3">
                            <div className="flex items-center gap-2">
                                <span className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                                    <Truck className="w-5 h-5" />
                                </span>
                                <div>
                                    <h3 className="font-bold text-gray-900 text-base">3. จัดส่ง (Delivery) & ไรเดอร์</h3>
                                    <p className="text-xs text-gray-500">ค่าจัดส่งและการกระจายงานให้คนส่ง</p>
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={isDeliveryEnabled}
                                    onChange={(e) => setIsDeliveryEnabled(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                        </div>

                        <div className="mt-4 space-y-4">
                            <div className={`p-3 rounded-lg border text-sm ${isDeliveryEnabled ? 'bg-blue-50 border-blue-200 text-blue-950' : 'bg-gray-100 border-gray-200 text-gray-500'}`}>
                                {isDeliveryEnabled ? '🟢 เปิดบริการจัดส่ง Delivery' : '🔴 ปิดบริการจัดส่งชั่วคราว (เช่น ฝนตก/คนส่งไม่พอ)'}
                            </div>

                            <div className={`space-y-3 transition-opacity ${isDeliveryEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 mb-1">ค่าจัดส่งปกติ (บาท)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={deliveryFeeFlat}
                                            onChange={(e) => setDeliveryFeeFlat(Number(e.target.value))}
                                            className="w-full p-2 text-xs border border-gray-300 rounded-md bg-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 mb-1">ยอดสั่งซื้อส่งฟรี (บาท)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={freeDeliveryThreshold}
                                            onChange={(e) => setFreeDeliveryThreshold(Number(e.target.value))}
                                            className="w-full p-2 text-xs border border-gray-300 rounded-md bg-white"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="block text-xs font-semibold text-gray-700">โหมดเชื่อมต่อ Rider</label>
                                    <select
                                        value={riderDispatchMode}
                                        onChange={(e) => setRiderDispatchMode(e.target.value as RiderDispatchMode)}
                                        className="w-full p-2 text-xs border border-gray-300 rounded-md bg-white"
                                    >
                                        <option value="INTERNAL_LINE">แจ้งเตือนเข้ากลุ่ม LINE ไรเดอร์ (Recommended)</option>
                                        <option value="MANUAL">จัดการคนส่งเองหน้าร้าน (Manual)</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 4. สั่งจองล่วงหน้า (Pre-order) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-5 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between border-b pb-3">
                            <div className="flex items-center gap-2">
                                <span className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                                    <Calendar className="w-5 h-5" />
                                </span>
                                <div>
                                    <h3 className="font-bold text-gray-900 text-base">4. สั่งจองล่วงหน้า (Pre-order)</h3>
                                    <p className="text-xs text-gray-500">เงื่อนไขสินค้าและออเดอร์สั่งล่วงหน้า</p>
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={isPreorderEnabled}
                                    onChange={(e) => setIsPreorderEnabled(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                            </label>
                        </div>

                        <div className="mt-4 space-y-4">
                            <div className={`p-3 rounded-lg border text-sm ${isPreorderEnabled ? 'bg-purple-50 border-purple-200 text-purple-950' : 'bg-gray-100 border-gray-200 text-gray-500'}`}>
                                {isPreorderEnabled ? '🟢 เปิดรับออเดอร์สั่งจองล่วงหน้า' : '🔴 ปิดรับออเดอร์สั่งจองล่วงหน้าชั่วคราว'}
                            </div>

                            <div className={`grid grid-cols-2 gap-3 transition-opacity ${isPreorderEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">สั่งล่วงหน้าอย่างน้อย (วัน)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={preorderMinDaysAhead}
                                        onChange={(e) => setPreorderMinDaysAhead(Number(e.target.value))}
                                        className="w-full p-2 text-xs border border-gray-300 rounded-md bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">จองล่วงหน้าได้ไม่เกิน (วัน)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={preorderMaxDaysAhead}
                                        onChange={(e) => setPreorderMaxDaysAhead(Number(e.target.value))}
                                        className="w-full p-2 text-xs border border-gray-300 rounded-md bg-white"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
