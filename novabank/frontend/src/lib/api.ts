import type {
  ActiveSession,
  ApiErrorResponse,
  ApplicationStatusResponse,
  AuditEntry,
  AuthTokenResponse,
  BillPayment,
  CardSummary,
  CardTransaction,
  DocumentSubmission,
  FirstLoginPinChangePayload,
  FirstLoginPinChangeResponse,
  LimitIncreaseRequest,
  LoginHistoryEntry,
  NotificationItem,
  NotificationPreferences,
  RevealedCredentialsResponse,
  RewardRedemption,
  SubmitApplicationPayload,
  SubmitApplicationResponse,
  SupportTicket,
  UserProfile,
} from '../types/api';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

// Access token kept strictly in memory (never localStorage/sessionStorage)
let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<AuthTokenResponse | null> | null = null;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: { field: string; message: string }[];

  constructor(payload: ApiErrorResponse) {
    super(payload.message);
    this.status = payload.status;
    this.code = payload.code;
    this.fieldErrors = payload.fieldErrors ?? [];
  }
}

async function ensureCsrfToken(): Promise<string> {
  const existing = getCookie('XSRF-TOKEN');
  if (existing) return existing;
  const res = await fetch(`${BASE_URL}/api/v1/auth/csrf`, { credentials: 'include' });
  if (res.ok) {
    const data = (await res.json()) as { csrfToken: string };
    return data.csrfToken;
  }
  return '';
}

export async function refreshAccessToken(): Promise<AuthTokenResponse | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const csrf = await ensureCsrfToken();
      const res = await fetch(`${BASE_URL}/api/v1/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrf ? { 'X-XSRF-TOKEN': csrf } : {}),
        },
      });
      if (!res.ok) {
        setAccessToken(null);
        return null;
      }
      const data = (await res.json()) as AuthTokenResponse;
      setAccessToken(data.accessToken);
      return data;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

async function request<T>(path: string, init: RequestInit = {}, retryOn401 = true): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) ?? {}),
  };
  if (inMemoryAccessToken && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${inMemoryAccessToken}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });

  if (response.status === 401 && retryOn401 && !path.startsWith('/api/v1/auth/login') && !path.startsWith('/api/v1/auth/refresh')) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.accessToken) {
      return request<T>(path, init, false);
    }
  }

  if (!response.ok) {
    let errorBody: ApiErrorResponse;
    try {
      errorBody = (await response.json()) as ApiErrorResponse;
    } catch {
      errorBody = {
        timestamp: new Date().toISOString(),
        status: response.status,
        code: 'INTERNAL_ERROR',
        message: 'Unable to reach NovaBank servers. Please try again.',
        fieldErrors: [],
      };
    }
    throw new ApiError(errorBody);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const novaBankApi = {
  // Auth
  async signup(payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    password: string;
    confirmPassword: string;
  }) {
    return request<{ message: string }>('/api/v1/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async verifyEmail(token: string) {
    return request<{ message: string }>('/api/v1/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  async resendVerification(email: string) {
    return request<{ message: string }>('/api/v1/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async login(email: string, password: string): Promise<AuthTokenResponse> {
    const data = await request<AuthTokenResponse>(
      '/api/v1/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      false,
    );
    setAccessToken(data.accessToken);
    return data;
  },

  async logout() {
    const csrf = await ensureCsrfToken();
    try {
      await request<{ message: string }>(
        '/api/v1/auth/logout',
        { method: 'POST', headers: csrf ? { 'X-XSRF-TOKEN': csrf } : {} },
        false,
      );
    } finally {
      setAccessToken(null);
    }
  },

  async logoutAll() {
    const csrf = await ensureCsrfToken();
    try {
      await request<{ message: string }>('/api/v1/auth/logout-all', {
        method: 'POST',
        headers: csrf ? { 'X-XSRF-TOKEN': csrf } : {},
      });
    } finally {
      setAccessToken(null);
    }
  },

  forgotPassword(email: string) {
    return request<{ message: string }>('/api/v1/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(payload: { token: string; newPassword: string; confirmPassword: string }) {
    return request<{ message: string }>('/api/v1/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: { currentPassword: string; newPassword: string; confirmPassword: string }) {
    return request<{ message: string }>('/api/v1/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  reauthenticate(password: string) {
    return request<{ verified: boolean }>('/api/v1/auth/reauthenticate', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  getSessions() {
    return request<ActiveSession[]>('/api/v1/auth/sessions');
  },

  revokeSession(sessionId: string) {
    return request<void>(`/api/v1/auth/sessions/${sessionId}`, { method: 'DELETE' });
  },

  getLoginHistory() {
    return request<LoginHistoryEntry[]>('/api/v1/auth/login-history');
  },

  // Profile
  getProfile() {
    return request<UserProfile>('/api/v1/profile');
  },

  updateProfile(payload: Partial<UserProfile> & { identityDocNumber?: string }) {
    return request<UserProfile>('/api/v1/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  uploadPhoto(photoDataUrl: string) {
    return request<UserProfile>('/api/v1/profile/photo', {
      method: 'POST',
      body: JSON.stringify({ photoDataUrl }),
    });
  },

  getNotificationPreferences() {
    return request<NotificationPreferences>('/api/v1/profile/notifications');
  },

  updateNotificationPreferences(prefs: NotificationPreferences) {
    return request<NotificationPreferences>('/api/v1/profile/notifications', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
  },

  // Applications
  submitApplication(payload: SubmitApplicationPayload): Promise<SubmitApplicationResponse> {
    return request<SubmitApplicationResponse>('/api/v1/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMyApplications(params?: { status?: string; cardTier?: string; search?: string }) {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.cardTier) qs.set('cardTier', params.cardTier);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<ApplicationStatusResponse[]>(`/api/v1/applications/my${suffix}`);
  },

  getApplicationDetail(applicationId: string) {
    return request<ApplicationStatusResponse>(`/api/v1/applications/${applicationId}`);
  },

  respondToOffer(applicationId: string, accepted: boolean) {
    return request<ApplicationStatusResponse>(`/api/v1/applications/${applicationId}/offer`, {
      method: 'POST',
      body: JSON.stringify({ accepted }),
    });
  },

  submitDocuments(applicationId: string, payload: { docType: string; description: string; fileName?: string }) {
    return request<DocumentSubmission>(`/api/v1/applications/${applicationId}/documents`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  lookupStatus(applicationId: string, identityDocNumber: string): Promise<ApplicationStatusResponse> {
    return request<ApplicationStatusResponse>('/api/v1/applications/status', {
      method: 'POST',
      body: JSON.stringify({ applicationId, identityDocNumber }),
    });
  },

  revealCredentials(applicationId: string, identityDocNumber: string): Promise<RevealedCredentialsResponse> {
    return request<RevealedCredentialsResponse>(`/api/v1/applications/${applicationId}/reveal`, {
      method: 'POST',
      body: JSON.stringify({ identityDocNumber }),
    });
  },

  changeFirstTimePin(payload: FirstLoginPinChangePayload): Promise<FirstLoginPinChangeResponse> {
    return request<FirstLoginPinChangeResponse>('/api/v1/cards/first-login/pin-change', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getActivityHistory() {
    return request<AuditEntry[]>('/api/v1/activity');
  },

  // Banking & Cards
  getMyCards() {
    return request<CardSummary[]>('/api/v1/cards/my');
  },

  freezeCard(cardId: string) {
    return request<CardSummary>(`/api/v1/cards/${cardId}/freeze`, { method: 'POST' });
  },

  unfreezeCard(cardId: string) {
    return request<CardSummary>(`/api/v1/cards/${cardId}/unfreeze`, { method: 'POST' });
  },

  reportLostCard(cardId: string) {
    return request<CardSummary>(`/api/v1/cards/${cardId}/report-lost`, { method: 'POST' });
  },

  replaceCard(cardId: string) {
    return request<CardSummary>(`/api/v1/cards/${cardId}/replace`, { method: 'POST' });
  },

  changeActivePin(cardId: string, payload: { currentPin: string; newPin: string; confirmPin: string }) {
    return request<void>(`/api/v1/cards/${cardId}/pin`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateCardControls(
    cardId: string,
    payload: { dailySpendLimitUsd: number; monthlySpendLimitUsd: number; onlineEnabled: boolean; internationalEnabled: boolean },
  ) {
    return request<CardSummary>(`/api/v1/cards/${cardId}/controls`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getTransactions(cardId: string, params?: { search?: string; category?: string; txType?: string }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.category) qs.set('category', params.category);
    if (params?.txType) qs.set('txType', params.txType);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<CardTransaction[]>(`/api/v1/cards/${cardId}/transactions${suffix}`);
  },

  async downloadStatementPdf(cardId: string) {
    const res = await fetch(`${BASE_URL}/api/v1/cards/${cardId}/statement/pdf`, {
      credentials: 'include',
      headers: inMemoryAccessToken ? { Authorization: `Bearer ${inMemoryAccessToken}` } : {},
    });
    if (!res.ok) throw new Error('Failed to download statement PDF');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `novabank-statement-${cardId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  },

  payBill(cardId: string, payload: { paymentType: 'MINIMUM' | 'FULL' | 'CUSTOM'; customAmountUsd?: number }) {
    return request<BillPayment>(`/api/v1/cards/${cardId}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getPayments(cardId: string) {
    return request<BillPayment[]>(`/api/v1/cards/${cardId}/payments`);
  },

  redeemRewards(cardId: string, payload: { points: number; rewardType: string }) {
    return request<RewardRedemption>(`/api/v1/cards/${cardId}/rewards/redeem`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getRewardRedemptions(cardId: string) {
    return request<RewardRedemption[]>(`/api/v1/cards/${cardId}/rewards/redemptions`);
  },

  requestLimitIncrease(cardId: string, payload: { requestedLimitUsd: number; reason: string }) {
    return request<LimitIncreaseRequest>(`/api/v1/cards/${cardId}/limit-increase`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getLimitIncreaseRequests(cardId: string) {
    return request<LimitIncreaseRequest[]>(`/api/v1/cards/${cardId}/limit-increase`);
  },

  // Notifications & Support
  getNotifications() {
    return request<NotificationItem[]>('/api/v1/notifications');
  },

  getUnreadNotificationCount() {
    return request<{ unreadCount: number }>('/api/v1/notifications/unread-count');
  },

  markNotificationRead(id: string) {
    return request<void>(`/api/v1/notifications/${id}/read`, { method: 'POST' });
  },

  markAllNotificationsRead() {
    return request<void>('/api/v1/notifications/read-all', { method: 'POST' });
  },

  createTicket(payload: { subject: string; category: string; message: string }) {
    return request<SupportTicket>('/api/v1/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMyTickets() {
    return request<SupportTicket[]>('/api/v1/tickets');
  },

  // Admin
  adminGetApplications(status?: string) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return request<ApplicationStatusResponse[]>(`/api/v1/admin/applications${qs}`);
  },

  adminGetDocumentSubmissions() {
    return request<DocumentSubmission[]>('/api/v1/admin/applications/documents');
  },

  adminReviewDocument(submissionId: string, approved: boolean, adminNote: string) {
    return request<DocumentSubmission>(`/api/v1/admin/applications/documents/${submissionId}/review`, {
      method: 'POST',
      body: JSON.stringify({ approved, adminNote }),
    });
  },

  adminGetTickets() {
    return request<SupportTicket[]>('/api/v1/admin/tickets');
  },

  adminReplyTicket(ticketId: string, reply: string, close: boolean) {
    return request<SupportTicket>(`/api/v1/admin/tickets/${ticketId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply, close }),
    });
  },

  adminGetLimitRequests() {
    return request<LimitIncreaseRequest[]>('/api/v1/admin/limit-requests');
  },

  adminReviewLimitRequest(requestId: string, approved: boolean, adminNote: string) {
    return request<LimitIncreaseRequest>(`/api/v1/admin/limit-requests/${requestId}/review`, {
      method: 'POST',
      body: JSON.stringify({ approved, adminNote }),
    });
  },

  adminGetAuditLogs() {
    return request<AuditEntry[]>('/api/v1/admin/audit-logs');
  },
};
