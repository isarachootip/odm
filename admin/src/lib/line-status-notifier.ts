export async function sendOrderFulfillmentLineNotice(params: {
  accessToken: string;
  lineUserId: string;
  orderId: string;
  queueNumber: number | null;
  status: "SHIPPED" | "COMPLETED";
  deliveryType: string | null;
  deliveryLocation: string | null;
}): Promise<void> {
  let messagePayload: Record<string, unknown>;

  if (params.status === "SHIPPED") {
    let textMsg = "จัดส่งสินค้าเรียบร้อยแล้วค่ะ";
    if (params.deliveryType === "PICKUP") {
      textMsg = "🏬 สินค้าพร้อมแล้ว กรุณามารับที่เคาน์เตอร์ได้เลยค่ะ ☕";
    } else if (params.deliveryType === "DELIVERY") {
      const location = params.deliveryLocation || "จุดนัดหมาย";
      textMsg = `🛵 ไรเดอร์กำลังนำส่งไปที่: ${location}\nรอรับโทรศัพท์จากไรเดอร์นะคะ 📞`;
    }

    messagePayload = {
      type: "flex",
      altText: "อัปเดตสถานะออเดอร์: พร้อมรับสินค้า",
      contents: {
        type: "bubble",
        body: {
          type: "box",
          layout: "vertical",
          spacing: "md",
          contents: [
            {
              type: "text",
              text: `🎉 คิวที่ #${params.queueNumber ?? params.orderId.slice(-6)} ปรุงเสร็จแล้ว!`,
              weight: "bold",
              size: "lg",
              color: "#EAB308",
            },
            {
              type: "text",
              text: textMsg,
              wrap: true,
              size: "sm",
              color: "#666666",
            },
          ],
        },
        footer: {
          type: "box",
          layout: "vertical",
          contents: [
            {
              type: "text",
              text: "เมื่อได้รับสินค้าแล้ว กดปุ่มด้านล่าง",
              size: "xxs",
              color: "#888888",
              align: "center",
              margin: "none",
            },
            {
              type: "button",
              style: "primary",
              color: "#1DB446",
              margin: "md",
              height: "sm",
              action: {
                type: "postback",
                label: "ได้รับสินค้าแล้ว",
                data: `action=receive&orderId=${params.orderId}`,
                displayText: "ได้รับสินค้าแล้ว",
              },
            },
          ],
        },
      },
    };
  } else {
    messagePayload = {
      type: "text",
      text: `🎉 คิวที่ #${params.queueNumber ?? params.orderId.slice(-6)} เสร็จเรียบร้อย!\n\n✅ ออเดอร์ของคุณเสร็จสมบูรณ์ ขอบคุณที่ใช้บริการค่ะ 🙏`,
    };
  }

  try {
    await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.accessToken}`,
      },
      body: JSON.stringify({
        to: params.lineUserId,
        messages: [messagePayload],
      }),
    });
  } catch (error: unknown) {
    console.error("Failed to send LINE notification:", error);
  }
}
