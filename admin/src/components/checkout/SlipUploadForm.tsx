"use client";

import { useRef, useState } from "react";
import { Upload, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadSlip } from "@/actions/payment";
import type { SlipVerificationSummaryData } from "@/lib/slip-verification-rules";

interface SlipUploadFormProps {
  orderId: string;
  onResult?: (summary: SlipVerificationSummaryData) => void;
}

export function SlipUploadForm({ orderId, onResult }: SlipUploadFormProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsUploading(true);

    try {
      const formData = new FormData(e.currentTarget);
      const result = await uploadSlip(orderId, formData);

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      onResult?.(result.summary);
    } catch {
      setErrorMessage("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองอัปโหลดใหม่อีกครั้ง");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 flex flex-col items-center gap-4 p-6 border rounded-lg bg-gray-50 border-dashed"
    >
      <div className="space-y-1 text-center">
        <h3 className="font-semibold">แนบหลักฐานการโอนเงิน (Slip)</h3>
        <p className="text-xs text-muted-foreground">
          ระบบจะอ่านและสรุปข้อมูลสลิปให้อัตโนมัติ พร้อมแจ้งเตือนผ่าน LINE (หากผูกเบอร์โทรไว้)
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        name="slip"
        accept="image/*"
        required
        disabled={isUploading}
        className="w-full max-w-xs text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
      />

      {errorMessage && (
        <div className="w-full max-w-md rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <Button type="submit" disabled={isUploading} className="w-full max-w-xs">
        {isUploading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> กำลังอ่านและตรวจสอบสลิป...
          </>
        ) : (
          <>
            <Upload className="mr-2 h-4 w-4" /> ยืนยันการโอนเงิน
          </>
        )}
      </Button>
    </form>
  );
}
