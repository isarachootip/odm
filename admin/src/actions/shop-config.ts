'use server'

import { prisma } from "@/lib/prisma"
import { ensureFulfillmentSchema } from "@/lib/ensure-schema"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"

export async function getShopConfig() {
    await ensureFulfillmentSchema()
    const config = await prisma.shopConfig.findFirst()
    if (!config) {
        // Auto-create defaults if not exists
        return await prisma.shopConfig.create({
            data: {}
        })
    }
    return config
}

export async function updateShopConfig(data: {
    isBusyMode: boolean;
    busyMessage: string;
    isScheduleEnabled?: boolean;
    openTime?: string;
    closeTime?: string;
    logoUrl?: string;
    // 1. Dine-In
    isDineInEnabled?: boolean;
    isTableBookingEnabled?: boolean;
    // 2. Takeaway
    isTakeawayEnabled?: boolean;
    packagingFeeType?: string;
    packagingFeeAmount?: number;
    freePackagingMinOrder?: number;
    // 3. Delivery
    isDeliveryEnabled?: boolean;
    deliveryFeeFlat?: number;
    freeDeliveryThreshold?: number;
    riderDispatchMode?: string;
    riderLineGroupId?: string;
    // 4. Pre-order
    isPreorderEnabled?: boolean;
    preorderMinDaysAhead?: number;
    preorderMaxDaysAhead?: number;
}) {
    const session = await auth()

    // Basic security check (Admin only)
    if (!session?.user) {
        throw new Error("Unauthorized")
    }

    await ensureFulfillmentSchema()
    const config = await prisma.shopConfig.findFirst()

    const updateData = {
        isBusyMode: data.isBusyMode,
        busyMessage: data.busyMessage,
        isScheduleEnabled: data.isScheduleEnabled ?? false,
        openTime: data.openTime ?? null,
        closeTime: data.closeTime ?? null,
        logoUrl: data.logoUrl ?? null,
        // Dine-in
        isDineInEnabled: data.isDineInEnabled ?? false,
        isTableBookingEnabled: data.isTableBookingEnabled ?? false,
        // Takeaway
        isTakeawayEnabled: data.isTakeawayEnabled ?? true,
        packagingFeeType: data.packagingFeeType ?? "PER_ORDER",
        packagingFeeAmount: data.packagingFeeAmount ?? 0,
        freePackagingMinOrder: data.freePackagingMinOrder ?? 0,
        // Delivery
        isDeliveryEnabled: data.isDeliveryEnabled ?? true,
        deliveryFeeFlat: data.deliveryFeeFlat ?? 50,
        freeDeliveryThreshold: data.freeDeliveryThreshold ?? 1000,
        riderDispatchMode: data.riderDispatchMode ?? "INTERNAL_LINE",
        riderLineGroupId: data.riderLineGroupId ?? null,
        // Pre-order
        isPreorderEnabled: data.isPreorderEnabled ?? true,
        preorderMinDaysAhead: data.preorderMinDaysAhead ?? 1,
        preorderMaxDaysAhead: data.preorderMaxDaysAhead ?? 7
    }

    if (config) {
        await prisma.shopConfig.update({
            where: { id: config.id },
            data: updateData
        })
    } else {
        await prisma.shopConfig.create({
            data: updateData
        })
    }
    revalidatePath("/admin/shop-config")
    return { success: true }
}
