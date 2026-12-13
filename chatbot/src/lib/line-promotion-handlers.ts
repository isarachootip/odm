import type * as line from "@line/bot-sdk";
import { createCarousel, createProductBubble } from "./flex-templates";
import { getProductBranchAvailability } from "./branch-catalog-service";
import { getCampaignStatus, resolveCampaignProductPricing } from "./campaign-pricing";
import { createPromotionCampaignCarousel } from "./promotion-flex";
import { getPromotionForLine, listPublicLinePromotions } from "./promotion-service";

export async function handlePromotionListCommand(
  branchId: string,
  client: line.messagingApi.MessagingApiClient,
  replyToken: string
): Promise<void> {
  if (replyToken === "test-token-12345") return;

  const promotions = await listPublicLinePromotions(branchId);
  if (promotions.length === 0) {
    await client.replyMessage({
      replyToken,
      messages: [
        {
          type: "text",
          text: "ตอนนี้ยังไม่มีโปรโมชันที่เปิดใช้งานครับ ลองพิมพ์ 'เมนู' เพื่อดูรายการอาหารได้เลย 🙏",
        },
      ],
    });
    return;
  }

  const carousel = createPromotionCampaignCarousel(promotions);
  await client.replyMessage({
    replyToken,
    messages: [
      { type: "text", text: "🔥 โปรโมชันพิเศษสำหรับคุณ กดดูเมนูเพื่อสั่งในราคาโปรโมชันได้เลยครับ 👇" },
      carousel,
    ],
  });
}

export async function handleViewPromotionPostback(
  promotionId: string,
  userId: string,
  branchId: string,
  branchCode: string,
  client: line.messagingApi.MessagingApiClient,
  replyToken: string
): Promise<void> {
  if (replyToken === "test-token-12345") return;

  const promotion = await getPromotionForLine(promotionId);
  if (!promotion) {
    await client.replyMessage({
      replyToken,
      messages: [{ type: "text", text: "ไม่พบแคมเปญโปรโมชันนี้ครับ 🙏" }],
    });
    return;
  }

  const status = getCampaignStatus(promotion);
  if (status !== "ACTIVE" && status !== "SCHEDULED") {
    await client.replyMessage({
      replyToken,
      messages: [{ type: "text", text: `ขออภัย โปรโมชัน "${promotion.title}" สิ้นสุดหรือปิดให้บริการแล้วครับ 🙏` }],
    });
    return;
  }

  const bubbles = [];
  for (const item of promotion.items.slice(0, 12)) {
    const availability = await getProductBranchAvailability(item.productId, branchId);
    if (!availability.exists || !availability.available) continue;

    const pricing = resolveCampaignProductPricing(item.product, promotion);
    bubbles.push(
      createProductBubble(
        {
          id: item.product.id,
          name: item.product.name,
          price: pricing.effectivePrice,
          originalPrice: pricing.isOnPromotion ? pricing.regularPrice : undefined,
          image: item.product.images.length > 0 ? item.product.images[0] : null,
          specifications: item.product.specifications,
          promotionId: promotion.id,
          promotionBadge:
            status === "SCHEDULED"
              ? `🕒 สั่งล่วงหน้าราคาโปร • ${promotion.title}`
              : `🔥 โปรโมชัน • ${promotion.title}`,
        },
        userId,
        branchCode
      )
    );
  }

  if (bubbles.length === 0) {
    await client.replyMessage({
      replyToken,
      messages: [{ type: "text", text: `ยังไม่มีเมนูที่เปิดจำหน่ายในโปรโมชัน "${promotion.title}" สำหรับสาขานี้ครับ 🙏` }],
    });
    return;
  }

  const headerText =
    status === "SCHEDULED"
      ? `🕒 เมนูโปรโมชันสั่งล่วงหน้า "${promotion.title}" กดสั่งในราคาพิเศษได้เลยครับ 👇`
      : `🔥 เมนูโปรโมชัน "${promotion.title}" กดสั่งในราคาพิเศษได้เลยครับ 👇`;

  await client.replyMessage({
    replyToken,
    messages: [
      { type: "text", text: headerText },
      createCarousel(bubbles) as unknown as line.messagingApi.FlexMessage,
    ],
  });
}
