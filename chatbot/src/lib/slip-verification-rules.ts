import type {
  ExtractedSlipData,
  SlipCheckItem,
  SlipEvaluationContext,
  SlipEvaluationResult,
} from "./slip-verification-types.ts";
import { evaluateReceiverMatch, normalizeAccountName } from "./slip-receiver-matcher.ts";

export type * from "./slip-verification-types.ts";
export { normalizeAccountName };

const DEFAULT_SKEW_MINUTES = 5;

export function resolveSlipImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  return /^(https?:\/\/|\/)/.test(trimmed) ? trimmed : `/uploads/${trimmed}`;
}

function formatBaht(value: number): string {
  return `฿${Number(value).toLocaleString("th-TH", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function parseSlipTimestamp(date: string | null, time: string | null): Date | null {
  if (!date || !time) return null;
  const normalizedTime = time.length === 5 ? `${time}:00` : time;
  const parsed = new Date(`${date}T${normalizedTime}+07:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function evaluateTimestamp(
  extracted: ExtractedSlipData,
  ctx: SlipEvaluationContext
): { check: SlipCheckItem; failureReason: string | null } {
  const slipDate = parseSlipTimestamp(extracted.date, extracted.time);
  if (!slipDate) {
    const reason = "ไม่สามารถอ่านวันและเวลาทำรายการจากสลิปได้";
    return { check: { label: "ตรวจสอบเวลาทำรายการ", passed: false, detail: reason }, failureReason: reason };
  }

  const now = ctx.now ?? new Date();
  const futureSkew = ctx.futureSkewMinutes ?? DEFAULT_SKEW_MINUTES;
  const orderSkew = ctx.orderTimeSkewMinutes ?? DEFAULT_SKEW_MINUTES;
  const timeLimit = ctx.isPreorder ? ctx.slipPreorderTimeLimitMinutes : ctx.slipTimeLimitMinutes;
  const diffMinutes = Math.round((now.getTime() - slipDate.getTime()) / (1000 * 60));

  if (diffMinutes < -futureSkew) {
    const reason = `เวลาบนสลิป (${extracted.date} ${extracted.time} น.) ล่วงหน้าเวลาปัจจุบันเกิน ${futureSkew} นาที`;
    return { check: { label: "ตรวจสอบเวลาทำรายการ", passed: false, detail: reason }, failureReason: reason };
  }
  if (ctx.orderCreatedAt) {
    const minsBeforeOrder = (ctx.orderCreatedAt.getTime() - slipDate.getTime()) / (1000 * 60);
    if (minsBeforeOrder > orderSkew) {
      const reason = `เวลาโอน (${extracted.date} ${extracted.time} น.) เกิดก่อนเวลาสั่งซื้อเกิน ${orderSkew} นาที`;
      return { check: { label: "ตรวจสอบเวลาทำรายการ", passed: false, detail: reason }, failureReason: reason };
    }
  }
  if (diffMinutes > timeLimit) {
    const reason = `สลิปมีอายุเกินเงื่อนไขเวลาที่กำหนด (${timeLimit} นาที)`;
    return {
      check: { label: "ตรวจสอบเวลาทำรายการ", passed: false, detail: `โอนเมื่อ ${extracted.date} ${extracted.time} น. (เกินเงื่อนไข ${timeLimit} นาที)` },
      failureReason: reason,
    };
  }
  return {
    check: { label: "ตรวจสอบเวลาทำรายการ", passed: true, detail: `โอนเมื่อ ${extracted.date} ${extracted.time} น. (อยู่ในกรอบเวลาที่กำหนด)` },
    failureReason: null,
  };
}

export function evaluateSlipReading(
  extracted: ExtractedSlipData,
  ctx: SlipEvaluationContext
): SlipEvaluationResult {
  const checks: SlipCheckItem[] = [];

  if (extracted.readFailed || extracted.provider === "NONE") {
    const reason = extracted.rawError?.trim() || "ระบบอ่านข้อมูลสลิปอัตโนมัติไม่พร้อมใช้งาน จึงส่งให้แอดมินตรวจสอบแทน";
    checks.push({ label: "การอ่านข้อมูลจากภาพสลิป", passed: false, detail: reason });
    return {
      status: "MANUAL_REVIEW",
      readable: false,
      headline: "รับไฟล์แล้ว แต่อ่านข้อมูลสลิปอัตโนมัติไม่ได้",
      reason,
      nextStepText: "ระบบแนบสลิปไว้กับคำสั่งซื้อเรียบร้อยแล้ว รอแอดมินตรวจสอบและออกคิวให้ครับ (ยังไม่ออกคิวอัตโนมัติ)",
      checks,
    };
  }

  if (!extracted.isSlip) {
    const reason = extracted.rawError?.trim() || "ภาพที่อัปโหลดไม่ใช่สลิปการโอนเงินของธนาคาร";
    checks.push({ label: "การอ่านข้อมูลจากภาพสลิป", passed: false, detail: reason });
    return {
      status: "MISMATCH",
      readable: true,
      headline: "ภาพที่อัปโหลดไม่ใช่สลิปการโอนเงิน",
      reason,
      nextStepText: "กรุณาอัปโหลดภาพสลิปโอนเงินฉบับเต็มที่คมชัดใหม่อีกครั้งครับ",
      checks,
    };
  }

  checks.push({
    label: "การอ่านข้อมูลจากภาพสลิป",
    passed: true,
    detail: extracted.provider === "SLIPOK"
      ? "อ่านและยืนยันข้อมูลผ่าน SlipOK สำเร็จ"
      : `อ่านข้อมูลผ่าน AI สำเร็จ (ความมั่นใจ: ${extracted.confidence})`,
  });

  if (ctx.isDuplicateRef || ctx.isDuplicateImage) {
    const reason = ctx.isDuplicateRef
      ? `พบรหัสอ้างอิงธุรกรรมซ้ำ (${extracted.transRef || "-"}) สลิปนี้เคยถูกใช้กับคำสั่งซื้ออื่นแล้ว`
      : "พบไฟล์ภาพสลิปซ้ำกับคำสั่งซื้ออื่นที่ใช้งานไปแล้ว";
    checks.push({ label: "ตรวจสอบสลิปซ้ำ", passed: false, detail: reason });
    return {
      status: "MISMATCH",
      readable: true,
      headline: "สลิปนี้ถูกใช้งานไปแล้ว",
      reason,
      nextStepText: "กรุณาอัปโหลดภาพสลิปการโอนเงินของออเดอร์นี้ใหม่อีกครั้ง",
      checks,
    };
  }

  checks.push({
    label: "ตรวจสอบสลิปซ้ำ",
    passed: true,
    detail: extracted.transRef ? `รหัสอ้างอิง ${extracted.transRef} ยังไม่เคยถูกใช้งาน` : "ไม่พบประวัติการใช้ภาพสลิปซ้ำ",
  });

  const hasAmount = typeof extracted.amount === "number" && Number.isFinite(extracted.amount) && extracted.amount > 0;
  if (!hasAmount || extracted.amount === null) {
    checks.push({ label: "ตรวจสอบยอดเงิน", passed: false, detail: "อ่านยอดเงินจากสลิปไม่ครบถ้วน" });
    return {
      status: "MANUAL_REVIEW",
      readable: false,
      headline: "รับไฟล์แล้ว แต่ไม่สามารถอ่านยอดเงินในสลิปได้",
      reason: "พบว่าเป็นรูปสลิปแต่ไม่สามารถระบุยอดเงินได้อย่างชัดเจน",
      nextStepText: "แนบสลิปส่งให้แอดมินตรวจสอบแล้ว (ยังไม่ออกคิว) หรือคุณสามารถอัปโหลดภาพที่ชัดขึ้นใหม่ได้ครับ",
      checks,
    };
  }

  const tolerance = extracted.provider === "SLIPOK" ? 0.01 : 0.5;
  const amountMatched = Math.abs(extracted.amount - ctx.orderTotal) <= tolerance;
  checks.push({
    label: "ตรวจสอบยอดเงิน",
    passed: amountMatched,
    detail: amountMatched
      ? `ยอดโอน ${formatBaht(extracted.amount)} ตรงกับยอดสั่งซื้อ ${formatBaht(ctx.orderTotal)}`
      : `ยอดในสลิป ${formatBaht(extracted.amount)} ไม่ตรงกับยอดสั่งซื้อ ${formatBaht(ctx.orderTotal)}`,
  });
  if (!amountMatched) {
    return {
      status: "MISMATCH",
      readable: true,
      headline: "ยอดเงินในสลิปไม่ตรงกับยอดสั่งซื้อ",
      reason: `ยอดเงินที่อ่านได้จากสลิปคือ ${formatBaht(extracted.amount)} แต่ยอดสั่งซื้อคือ ${formatBaht(ctx.orderTotal)}`,
      nextStepText: "กรุณาตรวจสอบยอดโอนแล้วอัปโหลดสลิปที่ถูกต้องอีกครั้ง หรือแจ้งแอดมินหากโอนแยกหลายรายการ",
      checks,
    };
  }

  const manualReasons: string[] = [];
  const receiverResult = evaluateReceiverMatch(extracted.receiver, extracted.receiverAccount, ctx);
  checks.push({ label: "ตรวจสอบผู้รับเงิน (ชื่อ/พร้อมเพย์)", passed: receiverResult.passed, detail: receiverResult.detail });
  if (!receiverResult.passed && receiverResult.failureReason) manualReasons.push(receiverResult.failureReason);

  const timeResult = evaluateTimestamp(extracted, ctx);
  checks.push(timeResult.check);
  if (timeResult.failureReason) manualReasons.push(timeResult.failureReason);

  if (extracted.confidence === "low") {
    manualReasons.push("ระบบอ่านสลิปได้ด้วยความมั่นใจต่ำ จึงส่งให้แอดมินยืนยันเพื่อความปลอดภัย");
  }
  if (manualReasons.length > 0) {
    return {
      status: "MANUAL_REVIEW",
      readable: true,
      headline: "รับสลิปแล้ว — รอแอดมินตรวจสอบ (ยังไม่ออกคิว)",
      reason: manualReasons[0],
      nextStepText: "สลิปถูกบันทึกแนบกับออเดอร์เรียบร้อยแล้ว แอดมินจะตรวจสอบและกดยืนยันออกคิวให้โดยเร็วครับ",
      checks,
    };
  }
  return {
    status: "APPROVED",
    readable: true,
    headline: "ตรวจสอบสลิปผ่านเรียบร้อย!",
    reason: `ยืนยันยอดชำระ ${formatBaht(extracted.amount)} สำเร็จ และออกบัตรคิวให้คุณแล้ว`,
    nextStepText: "กรุณารอเรียกคิว หรือติดตามสถานะคำสั่งซื้อแบบเรียลไทม์ผ่านหน้าติดตามออเดอร์ / LINE",
    checks,
  };
}
