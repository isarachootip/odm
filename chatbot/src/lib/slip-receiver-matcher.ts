export interface ExpectedReceiverConfig {
  expectedReceiverName?: string | null;
  expectedPromptpayNumber?: string | null;
  expectedAccountNumber?: string | null;
}

export interface ReceiverMatchOutcome {
  passed: boolean;
  nameMatch: boolean | null;
  accountMatch: boolean | null;
  detail: string;
  failureReason: string | null;
}

const MIN_NAME_LENGTH = 3;

export function normalizeAccountName(name: string): string {
  return name
    .toLowerCase()
    .replace(/(นาย|นางสาว|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|บริษัท|บจก\.|หจก\.|mr\.|mrs\.|ms\.|miss)/gi, "")
    .replace(/[^a-z0-9\u0E00-\u0E7F]/g, "");
}

function normalizePhoneOrAccountDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("66") && digits.length === 11) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function matchReceiverName(
  slipName: string | null | undefined,
  expectedName: string | null | undefined
): boolean | null {
  if (!slipName?.trim() || !expectedName?.trim()) return null;

  const slipNorm = normalizeAccountName(slipName);
  const expectedNorm = normalizeAccountName(expectedName);
  if (slipNorm.length < MIN_NAME_LENGTH || expectedNorm.length < MIN_NAME_LENGTH) {
    return false;
  }

  return slipNorm.includes(expectedNorm) || expectedNorm.includes(slipNorm);
}

function matchesSingleExpectedNumber(slipAccount: string, expectedRaw: string): boolean {
  const expectedDigits = normalizePhoneOrAccountDigits(expectedRaw);
  if (expectedDigits.length < 4) return false;

  const hasMask = /[xX*]/.test(slipAccount);
  const slipAllDigits = normalizePhoneOrAccountDigits(slipAccount);

  if (!hasMask && slipAllDigits.length >= 9) {
    return slipAllDigits === expectedDigits;
  }

  const digitRuns = slipAccount.match(/\d{3,}/g) ?? [];
  const totalVisibleDigits = digitRuns.reduce((sum, run) => sum + run.length, 0);
  if (totalVisibleDigits < 4) {
    return false;
  }

  if (digitRuns.length === 1) {
    const run = digitRuns[0];
    if (expectedDigits.endsWith(run)) return true;
    // Thai bank account masking frequently hides the last check digit: xxx-x-x6789-x
    if (expectedDigits.length >= 5 && expectedDigits.slice(-5, -1) === run) return true;
    return false;
  }

  // Multiple visible runs (e.g. 081-xxx-5678): all runs must appear in order in expectedDigits
  let cursor = 0;
  for (const run of digitRuns) {
    const idx = expectedDigits.indexOf(run, cursor);
    if (idx === -1) return false;
    cursor = idx + run.length;
  }
  return true;
}

export function matchReceiverAccount(
  slipAccount: string | null | undefined,
  config: Pick<ExpectedReceiverConfig, "expectedPromptpayNumber" | "expectedAccountNumber">
): boolean | null {
  const expectedNumbers = [config.expectedPromptpayNumber, config.expectedAccountNumber].filter(
    (v): v is string => Boolean(v && v.replace(/\D/g, "").length >= 4)
  );
  if (!slipAccount?.trim() || expectedNumbers.length === 0) return null;

  return expectedNumbers.some((expected) => matchesSingleExpectedNumber(slipAccount, expected));
}

export function evaluateReceiverMatch(
  slipName: string | null | undefined,
  slipAccount: string | null | undefined,
  config: ExpectedReceiverConfig
): ReceiverMatchOutcome {
  const hasShopReceiverConfig = Boolean(
    config.expectedReceiverName?.trim() ||
      config.expectedPromptpayNumber?.replace(/\D/g, "").length ||
      config.expectedAccountNumber?.replace(/\D/g, "").length
  );

  if (!hasShopReceiverConfig) {
    const msg = "ร้านยังไม่ได้ตั้งค่าชื่อบัญชีหรือเลขพร้อมเพย์สำหรับเทียบผู้รับเงิน";
    return { passed: false, nameMatch: null, accountMatch: null, detail: msg, failureReason: msg };
  }

  const nameMatch = matchReceiverName(slipName, config.expectedReceiverName);
  const accountMatch = matchReceiverAccount(slipAccount, config);

  if (nameMatch === null && accountMatch === null) {
    const msg = "ไม่สามารถอ่านชื่อผู้รับเงินหรือเลขบัญชี/พร้อมเพย์ผู้รับจากภาพสลิปได้";
    return { passed: false, nameMatch, accountMatch, detail: msg, failureReason: msg };
  }

  const hasConflict = nameMatch === false || accountMatch === false;
  const hasAnyMatch = nameMatch === true || accountMatch === true;

  if (hasAnyMatch && !hasConflict) {
    const matchedParts: string[] = [];
    if (nameMatch === true && slipName) matchedParts.push(`ชื่อ "${slipName}"`);
    if (accountMatch === true && slipAccount) matchedParts.push(`บัญชี/พร้อมเพย์ "${slipAccount}"`);
    return {
      passed: true,
      nameMatch,
      accountMatch,
      detail: `ตรงกับบัญชีร้าน (${matchedParts.join(" และ ")})`,
      failureReason: null,
    };
  }

  const mismatchParts: string[] = [];
  if (nameMatch === false) {
    mismatchParts.push(`ชื่อผู้รับในสลิป "${slipName || "-"}" ไม่ตรงกับ "${config.expectedReceiverName || "-"}"`);
  }
  if (accountMatch === false) {
    mismatchParts.push(`เลขบัญชี/พร้อมเพย์ผู้รับในสลิป "${slipAccount || "-"}" ไม่ตรงกับบัญชีร้าน`);
  }
  const detail = mismatchParts.join(" และ ") || "ข้อมูลผู้รับเงินในสลิปไม่ตรงกับบัญชีร้าน";
  return {
    passed: false,
    nameMatch,
    accountMatch,
    detail,
    failureReason: detail,
  };
}
