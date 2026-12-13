import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { ensureFulfillmentSchema } from '@/lib/ensure-schema';

export async function POST(request: Request): Promise<NextResponse> {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const data = await request.json();

        const updateData = {
            isBusyMode: data.isBusyMode ?? false,
            busyMessage: data.busyMessage ?? null,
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
            packagingFeeAmount: data.packagingFeeAmount !== undefined ? data.packagingFeeAmount : 0,
            freePackagingMinOrder: data.freePackagingMinOrder !== undefined ? data.freePackagingMinOrder : 0,
            // Delivery
            isDeliveryEnabled: data.isDeliveryEnabled ?? true,
            deliveryFeeFlat: data.deliveryFeeFlat !== undefined ? data.deliveryFeeFlat : 50,
            freeDeliveryThreshold: data.freeDeliveryThreshold !== undefined ? data.freeDeliveryThreshold : 1000,
            riderDispatchMode: data.riderDispatchMode ?? "INTERNAL_LINE",
            riderLineGroupId: data.riderLineGroupId ?? null,
            // Pre-order
            isPreorderEnabled: data.isPreorderEnabled ?? true,
            preorderMinDaysAhead: data.preorderMinDaysAhead !== undefined ? Number(data.preorderMinDaysAhead) : 1,
            preorderMaxDaysAhead: data.preorderMaxDaysAhead !== undefined ? Number(data.preorderMaxDaysAhead) : 7,
        };

        await ensureFulfillmentSchema();
        const config = await prisma.shopConfig.findFirst();

        if (config) {
            await prisma.shopConfig.update({
                where: { id: config.id },
                data: updateData,
            });
        } else {
            await prisma.shopConfig.create({
                data: updateData,
            });
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('ShopConfig save error:', error);
        return NextResponse.json({ error: error.message || 'Failed to save' }, { status: 500 });
    }
}

export async function GET(): Promise<NextResponse> {
    try {
        await ensureFulfillmentSchema();
        const config = await prisma.shopConfig.findFirst();
        return NextResponse.json(config || {});
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
