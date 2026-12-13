export type SlipProvider = "SLIPOK" | "GEMINI_VISION" | "NONE";
export type SlipConfidence = "high" | "medium" | "low";
export type SlipDecisionStatus = "APPROVED" | "MISMATCH" | "MANUAL_REVIEW";
export type PersistedSlipVerificationStatus =
  | SlipDecisionStatus
  | "MANUAL_APPROVED";

export interface ExtractedSlipData {
  isSlip: boolean;
  amount: number | null;
  date: string | null;
  time: string | null;
  bank: string | null;
  sender: string | null;
  receiver: string | null;
  receiverAccount: string | null;
  transRef: string | null;
  confidence: SlipConfidence;
  provider: SlipProvider;
  readFailed?: boolean;
  rawError?: string | null;
}

export interface SlipEvaluationContext {
  orderTotal: number;
  expectedReceiverName: string | null;
  expectedPromptpayNumber?: string | null;
  expectedAccountNumber?: string | null;
  orderCreatedAt?: Date | null;
  isPreorder: boolean;
  slipTimeLimitMinutes: number;
  slipPreorderTimeLimitMinutes: number;
  orderTimeSkewMinutes?: number;
  futureSkewMinutes?: number;
  isDuplicateRef: boolean;
  isDuplicateImage?: boolean;
  now?: Date;
}

export interface SlipCheckItem {
  label: string;
  passed: boolean | null;
  detail: string;
}

export interface SlipEvaluationResult {
  status: SlipDecisionStatus;
  readable: boolean;
  headline: string;
  reason: string;
  nextStepText: string;
  checks: SlipCheckItem[];
}

export interface PersistedSlipVerificationData {
  status: PersistedSlipVerificationStatus;
  provider: SlipProvider;
  readable: boolean;
  headline: string;
  reason: string;
  verifiedAt: string;
  orderTotal: number;
  extracted: ExtractedSlipData;
  checks: SlipCheckItem[];
}

export interface LineNotificationOutcome {
  attempted: boolean;
  sent: boolean;
  reason: string;
}

export interface SlipVerificationSummaryData extends SlipEvaluationResult {
  fileName: string;
  slipUrl: string | null;
  provider: SlipProvider;
  extracted: ExtractedSlipData;
  orderTotal: number;
  queueNumber: number | null;
  orderNumber: string | null;
  pointsAwarded: { delta: number; balance: number } | null;
  lineNotification: LineNotificationOutcome;
}
