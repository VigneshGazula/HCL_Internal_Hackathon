export interface FieldErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  code: string;
  message: string;
  fieldErrors: FieldErrorDetail[];
}

export type EmploymentType =
  | 'FULL_TIME'
  | 'PART_TIME'
  | 'SELF_EMPLOYED'
  | 'CONTRACT'
  | 'RETIRED'
  | 'UNEMPLOYED';

export type IdentityDocType = 'SSN' | 'PASSPORT' | 'NATIONAL_ID' | 'DRIVERS_LICENSE';
export type CardTier = 'VISA' | 'GOLD' | 'PLATINUM';

export interface UserSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'CUSTOMER' | 'ADMIN';
  emailVerified: boolean;
  kycStatus: string;
  photoDataUrl: string | null;
}

export interface AuthTokenResponse {
  accessToken: string;
  expiresInSeconds: number;
  tokenType: string;
  user: UserSummary;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  dateOfBirth: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  employerName: string | null;
  employmentType: string | null;
  annualSalaryUsd: number | null;
  identityDocType: string | null;
  maskedIdentityDoc: string | null;
  kycStatus: string;
  photoDataUrl: string | null;
  role: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  securityAlerts: boolean;
  statementAlerts: boolean;
  marketingAlerts: boolean;
}

export interface ActiveSession {
  id: string;
  deviceInfo: string;
  ipAddress: string;
  createdAt: string;
  expiresAt: string;
  current: boolean;
}

export interface LoginHistoryEntry {
  id: string;
  emailAttempted: string;
  success: boolean;
  failureReason: string | null;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

export interface SubmitApplicationPayload {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  employerName: string;
  employmentType: EmploymentType;
  annualSalaryUsd: number;
  existingCreditCards: number;
  identityDocType: IdentityDocType;
  identityDocNumber: string;
  preferredCardTier?: CardTier;
}

export interface SubmitApplicationResponse {
  applicationId: string;
  status: string;
  submittedAt: string;
}

export interface TimelineStep {
  key: string;
  label: string;
  state: 'COMPLETED' | 'CURRENT' | 'PENDING';
}

export interface ApplicationStatusResponse {
  applicationId: string;
  applicantName: string;
  maskedIdentity: string;
  status: string;
  creditScore: number | null;
  scoreRuleApplied: string | null;
  cardTier: string | null;
  preferredCardTier: string | null;
  eligibleCardTier: string | null;
  offeredCardTier: string | null;
  creditLimitUsd: number | null;
  maskedCardNumber: string | null;
  decisionReason: string | null;
  credentialsAvailable: boolean;
  credentialsRevealed: boolean;
  timeline: TimelineStep[];
  createdAt: string;
  updatedAt: string;
}

export interface RevealedCredentialsResponse {
  cardNumber: string;
  firstTimePin: string;
  cardTier: string;
  creditLimitUsd: number;
  expiryMonth: number;
  expiryYear: number;
}

export interface FirstLoginPinChangePayload {
  cardNumber: string;
  firstTimePin: string;
  identityDocNumber: string;
  newPin: string;
  confirmPin: string;
}

export interface FirstLoginPinChangeResponse {
  status: string;
  cardLast4: string;
  cardTier: string;
  firstLoginComplete: boolean;
  changedAt: string;
}

export interface CardSummary {
  id: string;
  applicationId: string;
  cardTier: CardTier;
  maskedCardNumber: string;
  cardLast4: string;
  creditLimitUsd: number;
  currentBalanceUsd: number;
  availableCreditUsd: number;
  dailySpendLimitUsd: number;
  monthlySpendLimitUsd: number;
  onlineEnabled: boolean;
  internationalEnabled: boolean;
  frozen: boolean;
  locked: boolean;
  credentialsRevealed: boolean;
  firstLoginComplete: boolean;
  cardStatus: string;
  expiryMonth: number;
  expiryYear: number;
  rewardPoints: number;
  statementDueDate: string | null;
  minimumDueUsd: number;
  createdAt: string;
}

export interface CardTransaction {
  id: string;
  cardId: string;
  merchant: string;
  category: string;
  amountUsd: number;
  txType: string;
  status: string;
  description: string | null;
  occurredAt: string;
}

export interface BillPayment {
  id: string;
  cardId: string;
  amountUsd: number;
  paymentType: string;
  paidAt: string;
}

export interface RewardRedemption {
  id: string;
  cardId: string;
  pointsRedeemed: number;
  rewardType: string;
  creditValueUsd: number;
  redeemedAt: string;
}

export interface LimitIncreaseRequest {
  id: string;
  cardId: string;
  userId: string;
  currentLimitUsd: number;
  requestedLimitUsd: number;
  reason: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface NotificationItem {
  id: string;
  userId: string;
  category: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  subject: string;
  category: string;
  message: string;
  status: string;
  adminReply: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentSubmission {
  id: string;
  applicationId: string;
  userId: string;
  docType: string;
  description: string;
  fileName: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface AuditEntry {
  id: string;
  action: string;
  details: string;
  createdAt: string;
}
