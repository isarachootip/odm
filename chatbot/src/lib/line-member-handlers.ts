import type * as line from "@line/bot-sdk";
import { prisma } from "./db";
import {
  getLoyaltyProfileByLineUserId,
  upsertFollowedCustomer,
} from "./loyalty-service";
import { createLoyaltyCardFlexMessage } from "./loyalty-flex";
import { createOrderTrackingFlexMessage } from "./tracking-flex";

export async function handleFollowEvent(
  userId: string,
  client: line.messagingApi.MessagingApiClient
): Promise<void> {
  let lineDisplayName: string | null = null;
  let linePictureUrl: string | null = null;

  try {
    const profile = await client.getProfile(userId);
    lineDisplayName = profile.displayName || null;
    linePictureUrl = profile.pictureUrl || null;
  } catch (err: unknown) {
    console.warn("[handleFollowEvent] Could not fetch LINE profile:", err);
  }

  await upsertFollowedCustomer({
    lineUserId: userId,
    lineDisplayName,
    linePictureUrl,
  });
}

export async function handleLoyaltyCheckCommand(
  userId: string,
  client: line.messagingApi.MessagingApiClient,
  replyToken: string
): Promise<void> {
  const view = await getLoyaltyProfileByLineUserId(userId);
  const flex = createLoyaltyCardFlexMessage(view);

  if (replyToken === "test-token-12345") return;

  await client.replyMessage({
    replyToken,
    messages: [flex],
  });
}

export async function handleTrackOrdersCommand(
  userId: string,
  client: line.messagingApi.MessagingApiClient,
  replyToken: string
): Promise<void> {
  const orders = await prisma.order.findMany({
    where: { lineUserId: userId },
    include: {
      items: {
        include: {
          Product: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 3,
  });

  if (replyToken === "test-token-12345") return;

  if (orders.length === 0) {
    await client.replyMessage({
      replyToken,
      messages: [
        {
          type: "text",
          text: "ยังไม่มีประวัติคำสั่งซื้อในระบบค่ะ 🍽️\nพิมพ์ 'เมนู' เพื่อเริ่มสั่งอาหารได้เลยนะคะ",
        },
      ],
    });
    return;
  }

  const flex = createOrderTrackingFlexMessage(
    orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      queueNumber: order.queueNumber,
      status: order.status,
      total: Number(order.total),
      createdAt: order.createdAt,
      itemNames: order.items.map(
        (item) => `${item.Product.name} x${item.quantity}`
      ),
    }))
  );

  await client.replyMessage({
    replyToken,
    messages: [flex],
  });
}
