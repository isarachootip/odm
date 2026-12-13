import { prisma } from "@/lib/prisma";
import { CheckoutPaymentSection } from "@/components/checkout/CheckoutPaymentSection";
import { resolveSlipImageUrl } from "@/lib/slip-verification-rules";

export const dynamic = "force-dynamic";

export default async function OrderSuccessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { Product: true } } },
  });

  if (!order) {
    return <div className="p-8 text-center">Order not found</div>;
  }

  const paymentConfig = await prisma.paymentConfig.findFirst({
    where: { paymentType: "PROMPTPAY", isDefault: true },
  });
  const promptpayId = paymentConfig?.promptpayNumber || "0636395619";
  const qrUrl = `https://promptpay.io/${promptpayId}/${Number(order.total)}`;
  const lineOaLink = process.env.NEXT_PUBLIC_LINE_OA_LINK || "https://lin.ee/zHNI1PO";

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <CheckoutPaymentSection
        orderId={order.id}
        orderNumber={order.orderNumber || order.id.slice(-6)}
        status={order.status}
        total={Number(order.total)}
        queueNumber={order.queueNumber}
        customerName={order.customerName || "ลูกค้า"}
        customerPhone={order.customerPhone || "-"}
        deliveryType={order.deliveryType || "PICKUP"}
        deliveryLocation={order.deliveryLocation}
        paymentSlipUrl={order.paymentSlipUrl ? resolveSlipImageUrl(order.paymentSlipUrl) : null}
        qrUrl={qrUrl}
        lineOaLink={lineOaLink}
      />
    </div>
  );
}
