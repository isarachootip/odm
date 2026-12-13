"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Clock, MapPin, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SlipUploadForm } from "@/components/checkout/SlipUploadForm";
import { SlipVerificationSummary } from "@/components/checkout/SlipVerificationSummary";
import { LineOaInviteCard } from "@/components/checkout/LineOaInviteCard";
import type { SlipVerificationSummaryData } from "@/lib/slip-verification-rules";

export interface CheckoutOrderViewProps {
  orderId: string;
  orderNumber: string;
  status: string;
  total: number;
  queueNumber: number | null;
  customerName: string;
  customerPhone: string;
  deliveryType: string;
  deliveryLocation: string | null;
  paymentSlipUrl: string | null;
  qrUrl: string;
  lineOaLink: string;
}

function getDeliveryLabel(deliveryType: string): string {
  if (deliveryType === "TAKEAWAY") return "Takehome";
  if (deliveryType === "DELIVERY") return "จัดส่ง (Delivery)";
  if (deliveryType === "DINE_IN") return "ทานที่ร้าน (Dine-in)";
  return "รับเอง (Pick up)";
}

export function CheckoutPaymentSection(props: CheckoutOrderViewProps) {
  const [summary, setSummary] = useState<SlipVerificationSummaryData | null>(null);
  const uploadSectionRef = useRef<HTMLDivElement | null>(null);

  const isPaid =
    ["PAID", "PROCESSING", "SHIPPED", "COMPLETED"].includes(props.status) ||
    summary?.status === "APPROVED";

  const activeQueue = summary?.queueNumber ?? props.queueNumber;
  const existingSlipPending = !isPaid && !summary && Boolean(props.paymentSlipUrl);

  const scrollToUpload = () => {
    uploadSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  if (isPaid) {
    return (
      <div className="flex flex-col items-center text-center space-y-6 animate-in zoom-in-95 duration-500">
        <div className="rounded-full bg-green-100 p-6">
          <CheckCircle2 className="h-16 w-16 text-green-600" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-green-700">ชำระเงินเรียบร้อย!</h1>
          <p className="text-muted-foreground">ออเดอร์ #{props.orderNumber} — ขอบคุณที่ใช้บริการครับ</p>
        </div>

        <div className="w-full bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-2xl p-8 shadow-xl">
          <h2 className="text-xl font-medium opacity-90 mb-2">บัตรคิวของคุณ</h2>
          <div className="text-6xl font-black tracking-widest bg-white/20 rounded-lg py-4 backdrop-blur-sm">
            A-{activeQueue || props.orderId.slice(-4)}
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 text-sm opacity-80">
            <Clock className="w-4 h-4" />
            <span>กรุณารอเรียกคิวสักครู่นะครับ</span>
          </div>
        </div>

        {summary && <SlipVerificationSummary summary={summary} />}

        <LineOaInviteCard
          customerPhone={props.customerPhone}
          lineOaLink={props.lineOaLink}
          description="เพื่อรับการแจ้งเตือนเมื่ออาหารของคุณเสร็จหรือมีโปรโมชันพิเศษ เพิ่มเพื่อน LINE Official Account และลงทะเบียนด้วยเบอร์โทรศัพท์"
        />

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/tracker">
            <Button>ติดตามสถานะคำสั่งซื้อ</Button>
          </Link>
          <Link href="/">
            <Button variant="outline">กลับหน้าหลัก</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold">ยืนยันคำสั่งซื้อ</h1>
        <p className="text-muted-foreground">Order ID: #{props.orderNumber}</p>
      </div>

      <div className="bg-white border rounded-xl p-6 shadow-sm space-y-6">
        <div className="flex justify-between items-center border-b pb-4">
          <span className="font-semibold">ยอดชำระทั้งหมด</span>
          <span className="text-2xl font-bold text-primary">
            ฿{props.total.toLocaleString("th-TH")}
          </span>
        </div>

        <div className="flex flex-col items-center space-y-3">
          <div className="relative w-64 h-64 border-2 border-primary rounded-lg overflow-hidden">
            <Image src={props.qrUrl} alt="PromptPay QR" fill className="object-contain" unoptimized />
          </div>
          <p className="text-xs text-muted-foreground">สแกน QR Code เพื่อชำระเงิน</p>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 text-sm space-y-2">
          <div className="flex gap-2">
            <span className="font-medium">ชื่อ:</span>
            <span>{props.customerName}</span>
          </div>
          <div className="flex gap-2">
            <span className="font-medium">เบอร์:</span>
            <span>{props.customerPhone}</span>
          </div>
          <div className="flex gap-2">
            <span className="font-medium">รูปแบบรับสินค้า:</span>
            <span>{getDeliveryLabel(props.deliveryType)}</span>
          </div>
          {props.deliveryLocation && (
            <div className="flex gap-2">
              <span className="font-medium">
                <MapPin className="inline w-3 h-3" /> ที่อยู่:
              </span>
              <span>{props.deliveryLocation}</span>
            </div>
          )}
        </div>

        {summary && <SlipVerificationSummary summary={summary} onRetryUpload={scrollToUpload} />}

        {existingSlipPending && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>ได้รับไฟล์สลิปแล้ว — กำลังรอแอดมินตรวจสอบ</span>
            </div>
            <p className="text-xs text-amber-800">
              คุณสามารถติดตามสถานะคำสั่งซื้อ หรืออัปโหลดภาพสลิปที่ชัดขึ้นใหม่ด้านล่างได้เลยครับ
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link href="/tracker">
                <Button type="button" size="sm">ติดตามสถานะคำสั่งซื้อ</Button>
              </Link>
              {props.paymentSlipUrl && (
                <a href={props.paymentSlipUrl} target="_blank" rel="noreferrer">
                  <Button type="button" size="sm" variant="outline">ดูสลิปที่แนบไว้</Button>
                </a>
              )}
            </div>
          </div>
        )}

        <div ref={uploadSectionRef}>
          <SlipUploadForm orderId={props.orderId} onResult={setSummary} />
        </div>

        <LineOaInviteCard
          customerPhone={props.customerPhone}
          lineOaLink={props.lineOaLink}
          description="เพื่อรับการแจ้งเตือนเมื่อการโอนเงินได้รับการยืนยันและติดตามคิวอาหาร เพิ่มเพื่อน LINE Official Account ของเรา และลงทะเบียนด้วยเบอร์โทรศัพท์"
        />
      </div>
    </div>
  );
}
