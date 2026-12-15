"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { resolveCampaignProductPricing } from "@/lib/campaign-pricing";
import { getEffectiveShopConfig, resolveDefaultStorefrontBranch } from "@/lib/shop-config-service";
import { evaluateShopOrderAvailability } from "@/lib/shop-availability";
import {
    buildOrderNumberPrefix,
    computeNextOrderNumber,
    normalizeBranchCode,
} from "@/lib/order-number";
import { ensureFulfillmentSchema, ensurePromotionSchema } from "@/lib/ensure-schema";
import { revalidatePath } from "next/cache";

interface CartItemInput {
    id: string; // Product ID
    quantity: number;
    selectedOptions?: Record<string, string | string[]>;
    finalPrice?: number;
    promotionId?: string;
}

interface ShippingInput {
    // Matching LINE Flow
    customerName: string;
    customerPhone: string;
    deliveryType: "PICKUP" | "TAKEAWAY" | "DELIVERY" | "DINE_IN";
    deliveryLocation?: string;
    isPreorder?: boolean;
    preorderDateTime?: string;
    reservation?: {
        date: string;
        timeSlot: string;
        tableId: string;
    }
}

// Helper to generate format: [BRANCH_UPPER] + YYMMDD + 0000 (running no, Asia/Bangkok)
async function generateOrderNumber(branchCode: string): Promise<string> {
    const now = new Date();
    const normalizedCode = normalizeBranchCode(branchCode);
    const datePrefix = buildOrderNumberPrefix(normalizedCode, now);

    // Query case-insensitively so legacy lowercase prefixes (e.g. hq261213xxxx) continue cleanly
    const existingOrders = await prisma.order.findMany({
        where: {
            orderNumber: {
                startsWith: datePrefix,
                mode: "insensitive",
            },
        },
        select: {
            orderNumber: true,
        },
    });

    return computeNextOrderNumber(
        normalizedCode,
        existingOrders.map((order) => order.orderNumber),
        now
    );
}

export async function createOrder(items: CartItemInput[], shipping: ShippingInput) {
    try {
        const session = await auth();
        const userId = session?.user?.id;

        if (items.length === 0) {
            return { error: "Cart is empty" };
        }

        // Validate Preorder Time Slots
        if (shipping.isPreorder && shipping.preorderDateTime) {
            const timeMatch = shipping.preorderDateTime.match(/T(\d{1,2}):(\d{1,2})/i);
            if (timeMatch) {
                const h = parseInt(timeMatch[1], 10);
                const m = parseInt(timeMatch[2], 10);
                const totalMinutes = h * 60 + m;

                const isInSlot1 = totalMinutes >= 11 * 60 && totalMinutes <= 13 * 60;
                const isInSlot2 = totalMinutes >= (15 * 60 + 30) && totalMinutes <= 17 * 60;

                if (!isInSlot1 && !isInSlot2) {
                    return { error: "เวลานัดรับสินค้าสั่งจองล่วงหน้าต้องอยู่ในช่วง 11:00 - 13:00 น. หรือ 15:30 - 17:00 น." };
                }
            }
        }

        // 1. Fetch products & referenced campaign promotions (server-side price verification)
        const productIds = items.map((item) => item.id);
        const promotionIds = Array.from(
            new Set(
                items
                    .map((item) => item.promotionId?.trim())
                    .filter((id): id is string => Boolean(id))
            )
        );

        const [dbProducts, dbPromotions] = await Promise.all([
            prisma.product.findMany({
                where: { id: { in: productIds } },
            }),
            promotionIds.length > 0
                ? ensurePromotionSchema().then(() =>
                    prisma.promotion.findMany({
                        where: { id: { in: promotionIds } },
                        include: { items: true },
                    })
                )
                : Promise.resolve([]),
        ]);

        const productsMap = new Map(dbProducts.map((p) => [p.id, p]));
        const promotionsMap = new Map(dbPromotions.map((promo) => [promo.id, promo]));

        // 2. Calculate Total & Prepare OrderItems
        let total = 0;
        const orderItemsData = [];

        for (const item of items) {
            const product = productsMap.get(item.id);
            if (!product) {
                return { error: `Product not found: ${item.id}` };
            }

            // Base Price (verified campaign promotion price or date-aware product promotion price)
            const campaign = item.promotionId ? promotionsMap.get(item.promotionId.trim()) ?? null : null;
            let price = resolveCampaignProductPricing(product, campaign).effectivePrice;

            // Calculate Options Price
            let optionsPrice = 0;
            if (item.selectedOptions && product.specifications) {
                try {
                    const specs = typeof product.specifications === 'string'
                        ? JSON.parse(product.specifications)
                        : product.specifications;
                    const optionGroups = (specs as any).options || [];

                    // Iterating over selections to find price
                    for (const [groupLabel, value] of Object.entries(item.selectedOptions)) {
                        // Find group by label
                        const group = optionGroups.find((g: any) => g.label === groupLabel);
                        if (group) {
                            if (Array.isArray(value)) {
                                // Multi-select
                                value.forEach(val => {
                                    // Match by label (since we store labels in selectedOptions for readabilty)
                                    // Wait, the client sends labels? Let's check ProductInfo.
                                    // ProductInfo sends: selectedOptionsSummary[group.label] = choice.label;
                                    // So we key by Label and Value is Label.
                                    // We need to match choice.label === val
                                    const choice = group.choices.find((c: any) => c.label === val);
                                    if (choice) optionsPrice += (choice.price || 0);
                                });
                            } else {
                                // Single select
                                const choice = group.choices.find((c: any) => c.label === value);
                                if (choice) optionsPrice += (choice.price || 0);
                            }
                        }
                    }
                } catch (e) {
                    console.error("Error calculating options price", e);
                }
            }

            price += optionsPrice;
            total += price * item.quantity;

            orderItemsData.push({
                productId: product.id,
                quantity: item.quantity,
                price: price, // Snapshot price per unit
                options: item.selectedOptions ? JSON.stringify(item.selectedOptions) : undefined
            });
        }

        // Fetch ShopConfig for storefront default branch (HQ -> fallback Global)
        const { config: shopConfig } = await getEffectiveShopConfig({ useStorefrontDefault: true });

        const availability = evaluateShopOrderAvailability(shopConfig);
        if (!availability.canOrder) {
            return {
                error: availability.message || "ขออภัย ขณะนี้ร้านปิดรับออเดอร์ชั่วคราว",
            };
        }

        if (shipping.deliveryType === "DINE_IN" && shopConfig && !shopConfig.isDineInEnabled) {
            return { error: "ขออภัย ทางร้านปิดให้บริการทานที่ร้านชั่วคราว" };
        }
        if (shipping.deliveryType === "TAKEAWAY" && shopConfig && !shopConfig.isTakeawayEnabled) {
            return { error: "ขออภัย ทางร้านปิดให้บริการสั่งกลับบ้านชั่วคราว" };
        }
        if (shipping.deliveryType === "DELIVERY" && shopConfig && !shopConfig.isDeliveryEnabled) {
            return { error: "ขออภัย ทางร้านปิดให้บริการจัดส่งชั่วคราว" };
        }

        // Calculate Packaging Fee (Takeaway)
        let packagingFee = 0;
        if (shipping.deliveryType === "TAKEAWAY" && shopConfig) {
            const minFree = Number(shopConfig.freePackagingMinOrder || 0);
            if (minFree > 0 && total >= minFree) {
                packagingFee = 0;
            } else {
                const feeAmount = Number(shopConfig.packagingFeeAmount || 0);
                if (shopConfig.packagingFeeType === "PER_ITEM") {
                    const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
                    packagingFee = feeAmount * totalQty;
                } else if (shopConfig.packagingFeeType === "PER_ORDER") {
                    packagingFee = feeAmount;
                }
            }
        }

        // Calculate Delivery Fee (Delivery)
        let deliveryFee = 0;
        if (shipping.deliveryType === "DELIVERY") {
            const freeThreshold = Number(shopConfig?.freeDeliveryThreshold ?? 1000);
            if (freeThreshold > 0 && total >= freeThreshold) {
                deliveryFee = 0;
            } else {
                deliveryFee = Number(shopConfig?.deliveryFeeFlat ?? 50);
            }
        }

        const grandTotal = total + packagingFee + deliveryFee;

        // Resolve storefront branch from DB (DEFAULT_BRANCH_CODE -> HQ -> first branch)
        const branch = await resolveDefaultStorefrontBranch();
        const branchCode = normalizeBranchCode(branch?.code);

        // Generate Custom Order Number ([BRANCH_UPPER]YYMMDDxxxx)
        const customOrderNumber = await generateOrderNumber(branchCode);

        // Try to link lineUserId automatically by phone number if a registered CustomerProfile exists
        let autoLineUserId = undefined;
        try {
            const customer = await prisma.customerProfile.findFirst({
                where: { phone: shipping.customerPhone }
            });
            if (customer && customer.lineUserId) {
                autoLineUserId = customer.lineUserId;
            }
        } catch (err) {
            console.error("Failed to auto-link customer LINE:", err);
        }

        // Prepare order data
        const orderData: any = {
            userId: userId || null,
            lineUserId: autoLineUserId || undefined,
            orderNumber: customOrderNumber,
            status: "PENDING",
            total: grandTotal,
            packagingFee: packagingFee,
            deliveryFee: deliveryFee,
            branchId: branch?.id || undefined,
            customerName: shipping.customerName,
            customerPhone: shipping.customerPhone,
            deliveryType: shipping.deliveryType,
            deliveryLocation: shipping.deliveryType === "DELIVERY" ? shipping.deliveryLocation : null,
            isPreorder: shipping.isPreorder || false,
            preorderDateTime: shipping.preorderDateTime ? new Date(shipping.preorderDateTime) : null,
            items: {
                create: orderItemsData,
            },
        };

        if (shipping.deliveryType === "DINE_IN" && shipping.reservation) {
            orderData.tableReservation = {
                create: {
                    date: shipping.reservation.date,
                    timeSlot: shipping.reservation.timeSlot,
                    tableId: shipping.reservation.tableId,
                    status: "RESERVED"
                }
            };
        }

        // 3. Create Order
        const order = await prisma.order.create({
            data: orderData,
        });

        revalidatePath("/admin/orders");

        return { success: true, orderId: order.id }; // Return internal ID for navigation, but user sees orderNumber later

    } catch (error) {
        console.error("Failed to create order:", error);
        return { error: "Failed to create order. Please try again." };
    }
}

export async function getPublicOrders(query: string) {
    if (!query || query.length < 4) {
        return { error: "Please enter at least 4 characters" };
    }

    try {
        await ensureFulfillmentSchema();
        const orders = await prisma.order.findMany({
            where: {
                OR: [
                    { customerPhone: { contains: query } },
                    { orderNumber: { contains: query, mode: "insensitive" } } // Allow searching by Order Number too
                ]
            },
            include: {
                items: {
                    include: {
                        Product: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 5
        });

        return { success: true, orders };
    } catch (error) {
        console.error("Tracking search error:", error);
        return { error: "Failed to search for orders" };
    }
}

export async function shipOrder(orderId: string, carrier: string, trackingNumber: string) {
    try {
        const session = await auth();
        // Check if Admin (Optional: Add role check here if strictly needed)

        await prisma.order.update({
            where: { id: orderId },
            data: {
                status: "SHIPPED",
                shippingCarrier: carrier,
                trackingNumber: trackingNumber
            }
        });

        revalidatePath("/admin/orders");
        return { success: true };
    } catch (error) {
        console.error("Shipping update error:", error);
        return { error: "Failed to update shipping status" };
    }
}
