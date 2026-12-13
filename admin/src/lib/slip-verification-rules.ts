import type {
  ExtractedSlipData,
  SlipCheckItem,
  SlipEvaluationContext,
  SlipEvaluationResult,
} from "./slip-verification-types.ts";

export type * from "./slip-verification-types.ts";

export function normalizeAccountName(name: string): string {
  return name
    .toLowerCase()
    .replace(/(นาย|นางสาว|นาง|น\.ส\.|mr\.|mrs\.|ms\.)/gi, "")
    .replace(/[^a-z0-9\u0E00-\u0E7F]/g, "");
}

export function resolveSlipImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
    return trimmed;
  }
  return `/uploads/${trimmed}`;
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

export function evaluateSlipReading(
  extracted: ExtractedSlipData,
  ctx: SlipEvaluationContext
): SlipEvaluationResult {
  const checks: SlipCheckItem[] = [];
  const hasAmount =
    typeof extracted.amount === "number" && Number.isFinite(extracted.amount) && extracted.amount > 0;
  const unreadable =
    extracted.provider === "NONE" ||
    !extracted.isSlip ||
    (!hasAmount && extracted.confidence === "low");

  if (unreadable) {
    const reason =
      extracted.rawError?.trim() ||
      "ภาพอาจไม่ชัด ไม่ใช่รูปสลิปโอนเงิน หรือระบบอ่านข้อมูลอัตโนมัติไม่ได้";
    checks.push({ label: "การอ่านข้อมูลจากภาพสลิป", passed: false, detail: reason });
    return {
      status: "MANUAL_REVIEW",
      readable: false,
      headline: "รับไฟล์แล้ว แต่อ่านข้อมูลสลิปอัตโนมัติไม่ได้",
      reason,
      nextStepText:
        "ระบบได้แนบไฟล์สลิปไว้กับคำสั่งซื้อเรียบร้อยแล้ว คุณสามารถอัปโหลดภาพสลิปที่คมชัดกว่าเดิม หรือรอแอดมินตรวจสอบและออกคิวให้ครับ",
      checks,
    };
  }

  checks.push({
    label: "การอ่านข้อมูลจากภาพสลิป",
    passed: true,
    detail:
      extracted.provider === "SLIPOK"
        ? "อ่านและยืนยันข้อมูลผ่าน SlipOK สำเร็จ"
        : `อ่านข้อมูลผ่าน AI สำเร็จ (ความมั่นใจ: ${extracted.confidence})`,
  });

  if (ctx.isDuplicateRef) {
    const refLabel = extracted.transRef || "-";
    checks.push({
      label: "ตรวจสอบสลิปซ้ำ",
      passed: false,
      detail: `รหัสอ้างอิง ${refLabel} เคยถูกใช้งานในคำสั่งซื้ออื่นแล้ว`,
    });
    return {
      status: "MISMATCH",
      readable: true,
      headline: "สลิปนี้ถูกใช้งานไปแล้ว",
      reason: `พบรหัสอ้างอิงธุรกรรมซ้ำ (${refLabel}) กรุณาตรวจสอบและแนบสลิปที่ถูกต้องสำหรับคำสั่งซื้อนี้`,
      nextStepText: "กรุณาอัปโหลดภาพสลิปการโอนเงินของออเดอร์นี้ใหม่อีกครั้ง",
      checks,
    };
  }

  checks.push({
    label: "ตรวจสอบสลิปซ้ำ",
    passed: true,
    detail: extracted.transRef ? `รหัสอ้างอิง ${extracted.transRef} ยังไม่เคยถูกใช้งาน` : "ไม่พบข้อมูลซ้ำ",
  });

  if (!hasAmount || extracted.amount === null) {
    checks.push({ label: "ตรวจสอบยอดเงิน", passed: null, detail: "อ่านยอดเงินจากสลิปไม่ครบถ้วน" });
    return {
      status: "MANUAL_REVIEW",
      readable: false,
      headline: "รับไฟล์แล้ว แต่ไม่สามารถอ่านยอดเงินในสลิปได้",
      reason: "พบว่าเป็นรูปสลิปแต่ไม่สามารถระบุยอดเงินได้อย่างชัดเจน",
      nextStepText: "แนบสลิปส่งให้แอดมินตรวจสอบแล้ว หรือคุณสามารถอัปโหลดภาพที่ชัดขึ้นใหม่ได้ครับ",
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

  let needsManualReviewReason: string | null = null;
  if (extracted.receiver && ctx.expectedReceiverName) {
    const slipName = normalizeAccountName(extracted.receiver);
    const expectedName = normalizeAccountName(ctx.expectedReceiverName);
    const receiverMatched =
      slipName.length > 0 &&
      expectedName.length > 0 &&
      (slipName.includes(expectedName) || expectedName.includes(slipName));
    checks.push({
      label: "ตรวจสอบชื่อบัญชีผู้รับ",
      passed: receiverMatched,
      detail: receiverMatched
        ? `ตรงกับบัญชีร้าน (${extracted.receiver})`
        : `ในสลิปเป็น "${extracted.receiver}" ต่างจากบัญชีร้าน "${ctx.expectedReceiverName}"`,
    });
    if (!receiverMatched) {
      needsManualReviewReason = `ชื่อบัญชีผู้รับในสลิป (${extracted.receiver}) ไม่ตรงกับชื่อบัญชีร้าน (${ctx.expectedReceiverName})`;
    }
  }

  const slipDate = parseSlipTimestamp(extracted.date, extracted.time);
  const timeLimit = ctx.isPreorder ? ctx.slipPreorderTimeLimitMinutes : ctx.slipTimeLimitMinutes;
  if (slipDate) {
    const now = ctx.now ?? new Date();
    const diffMinutes = Math.round((now.getTime() - slipDate.getTime()) / (1000 * 60));
    const withinWindow = diffMinutes <= timeLimit;
    checks.push({
      label: "ตรวจสอบเวลาทำรายการ",
      passed: withinWindow,
      detail: withinWindow
        ? `โอนเมื่อ ${extracted.date} ${extracted.time} น. (ภายใน ${timeLimit} นาที)`
        : `โอนเมื่อ ${extracted.date} ${extracted.time} น. (เกินเงื่อนไข ${timeLimit} นาที)`,
    });
    if (!withinWindow && !needsManualReviewReason) {
      needsManualReviewReason = `สลิปมีอายุเกินเงื่อนไขเวลาที่กำหนด (${timeLimit} นาที)`;
    }
  }

  if (extracted.confidence === "low" && !needsManualReviewReason) {
    needsManualReviewReason = "ระบบอ่านสลิปได้บางส่วนแต่ความมั่นใจต่ำ จึงส่งให้แอดมินยืนยันเพื่อความปลอดภัย";
  }

  if (needsManualReviewReason) {
    return {
      status: "MANUAL_REVIEW",
      readable: true,
      headline: "รับไฟล์และอ่านสลิปแล้ว — รอแอดมินตรวจสอบ",
      reason: needsManualReviewReason,
      nextStepText:
        "สลิปถูกบันทึกแนบกับออเดอร์เรียบร้อยแล้ว แอดมินจะตรวจสอบและยืนยันคิวให้โดยเร็ว หรือคุณสามารถอัปโหลดภาพใหม่ได้ครับ",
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
