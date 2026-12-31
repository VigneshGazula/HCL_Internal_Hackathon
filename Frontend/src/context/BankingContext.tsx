import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

/* Exact enum values from backend/src/main/java/com/hackathon/backend/entity/ */
export type DocumentType =
  | 'PASSPORT'
  | 'NATIONAL_ID'
  | 'DRIVERS_LICENSE'
  | 'PAN'
  | 'SSN'

export type EmploymentStatus =
  | 'EMPLOYED'
  | 'SELF_EMPLOYED'
  | 'UNEMPLOYED'
  | 'RETIRED'
  | 'STUDENT'

export type CardCategory = 'PLATINUM' | 'GOLD' | 'VISA'
export type ApplicationDecision =
  | 'APPROVED'
  | 'ADDITIONAL_DOCS_REQUIRED'
  | 'REJECTED'

export interface ApplicationSubmission {
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  dateOfBirth: string
  address: string
  employmentStatus: EmploymentStatus
  employerName: string
  occupation: string
  annualSalary: number
  salaryCurrency: string
  existingCreditCardCount: number
  documentType: DocumentType
  documentNumber: string
}

export interface IssuedCard {
  cardNumber: string
  cardType: CardCategory
  creditLimitUsd: number
  expiry: string
  defaultPin: string
  pinChanged: boolean
  activePin: string
  status: 'PENDING_PIN' | 'ACTIVE'
  issuedAt: string
}

export interface AdditionalDocumentRecord {
  docType: string
  fileName: string
  referenceNote: string
  uploadedAt: string
}

export interface CreditApplicationRecord {
  referenceId: string
  submittedAt: string
  submission: ApplicationSubmission
  creditScore: number
  scoreReason: string
  existingScoreFound: boolean
  decision: ApplicationDecision
  card: IssuedCard | null
  savedForLater?: boolean
  additionalDocuments?: AdditionalDocumentRecord[]
}

export type AuditCategory = 'APPLICATION' | 'SCORE' | 'CARD' | 'PIN'

export interface AuditEntry {
  id: string
  timestamp: string
  category: AuditCategory
  event: string
  detail: string
  maskedCard?: string
  status: 'SUCCESS' | 'INFO' | 'WARNING'
}

interface BankingState {
  application: CreditApplicationRecord | null
  applications: CreditApplicationRecord[]
  auditLog: AuditEntry[]
}

const STORAGE_KEY = 'bz_portal_state_v2'

interface BankingContextValue {
  application: CreditApplicationRecord | null
  applications: CreditApplicationRecord[]
  auditLog: AuditEntry[]
  submitApplication: (input: ApplicationSubmission) => CreditApplicationRecord
  changeFirstTimePin: (params: {
    cardNumber: string
    temporaryPin: string
    identityDocumentType: DocumentType
    identityDocumentNumber: string
    newPin: string
  }) => { ok: true } | { ok: false; field?: string; message: string }
  saveApplicationForLater: (referenceId: string) => void
  submitAdditionalDocuments: (
    referenceId: string,
    doc: { docType: string; fileName: string; referenceNote: string },
  ) => CreditApplicationRecord | null
  resetWorkflow: () => void
}

const BankingContext = createContext<BankingContextValue | null>(null)

function readInitialState(): BankingState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { application: null, applications: [], auditLog: [] }
    const parsed = JSON.parse(raw) as Partial<BankingState>
    const applications = Array.isArray(parsed.applications)
      ? parsed.applications
      : parsed.application
        ? [parsed.application]
        : []
    return {
      application: parsed.application ?? applications[0] ?? null,
      applications,
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
    }
  } catch {
    return { application: null, applications: [], auditLog: [] }
  }
}

function makeRef(prefix: string): string {
  const num = Math.floor(100000 + Math.random() * 900000)
  return `${prefix}-${num}`
}

function generateCardNumber(): string {
  const g2 = Math.floor(1000 + Math.random() * 9000)
  const g3 = Math.floor(1000 + Math.random() * 9000)
  const g4 = Math.floor(1000 + Math.random() * 9000)
  return `4532${g2}${g3}${g4}`
}

function generateDefaultPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000))
}

function getExpiryDate(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const year = String((now.getFullYear() + 5) % 100).padStart(2, '0')
  return `${month}/${year}`
}

/* Exact Flow 2 & Flow 3 rules from Problem Statement */
function evaluateScoreAndDecision(input: ApplicationSubmission): {
  creditScore: number
  scoreReason: string
  decision: ApplicationDecision
  cardType?: CardCategory
  creditLimitUsd?: number
} {
  if (input.existingCreditCardCount >= 2) {
    return {
      creditScore: 300,
      scoreReason: 'Already holds 2 or more credit cards',
      decision: 'APPROVED',
      cardType: 'GOLD',
      creditLimitUsd: 20000,
    }
  }
  if (input.annualSalary > 200000) {
    return {
      creditScore: 500,
      scoreReason: 'Annual salary greater than 200,000 USD',
      decision: 'APPROVED',
      cardType: 'PLATINUM',
      creditLimitUsd: 40000,
    }
  }
  if (input.annualSalary >= 50000) {
    return {
      creditScore: 150,
      scoreReason: 'Annual salary between 50,000 and 200,000 USD',
      decision: 'APPROVED',
      cardType: 'VISA',
      creditLimitUsd: 10000,
    }
  }
  return {
    creditScore: 50,
    scoreReason: 'Annual salary below 50,000 USD',
    decision: 'ADDITIONAL_DOCS_REQUIRED',
  }
}

export function BankingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BankingState>(readInitialState)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* ignore */
    }
  }, [state])

  const submitApplication = useCallback(
    (input: ApplicationSubmission): CreditApplicationRecord => {
      const now = new Date().toISOString()
      const refId = makeRef('APP')
      const evaluated = evaluateScoreAndDecision(input)

      const issuedCard: IssuedCard | null =
        evaluated.decision === 'APPROVED' &&
        evaluated.cardType &&
        evaluated.creditLimitUsd
          ? {
              cardNumber: generateCardNumber(),
              cardType: evaluated.cardType,
              creditLimitUsd: evaluated.creditLimitUsd,
              expiry: getExpiryDate(),
              defaultPin: generateDefaultPin(),
              pinChanged: false,
              activePin: '',
              status: 'PENDING_PIN',
              issuedAt: now,
            }
          : null

      const record: CreditApplicationRecord = {
        referenceId: refId,
        submittedAt: now,
        submission: input,
        creditScore: evaluated.creditScore,
        scoreReason: evaluated.scoreReason,
        existingScoreFound: false,
        decision: evaluated.decision,
        card: issuedCard,
      }

      const masked = issuedCard
        ? `4532 •••• •••• ${issuedCard.cardNumber.slice(-4)}`
        : undefined

      const newEntries: AuditEntry[] = [
        {
          id: makeRef('AUD'),
          timestamp: now,
          category: 'APPLICATION',
          event: 'Application Submitted',
          detail: `Application ${refId} submitted (${input.documentType}).`,
          status: 'INFO',
        },
        {
          id: makeRef('AUD'),
          timestamp: now,
          category: 'SCORE',
          event: 'Credit Score Updated',
          detail: `Calculated score ${evaluated.creditScore} — ${evaluated.scoreReason}.`,
          status: evaluated.creditScore === 50 ? 'WARNING' : 'SUCCESS',
        },
        issuedCard
          ? {
              id: makeRef('AUD'),
              timestamp: now,
              category: 'CARD',
              event: `${issuedCard.cardType} Card Issued`,
              detail: `Approved with ${issuedCard.creditLimitUsd.toLocaleString('en-US')} USD limit and default first-time PIN generated.`,
              maskedCard: masked,
              status: 'SUCCESS',
            }
          : {
              id: makeRef('AUD'),
              timestamp: now,
              category: 'APPLICATION',
              event: 'Additional Documents Requested',
              detail:
                'Score 50 triggered a Request Additional Documents decision (limit: N/A).',
              status: 'WARNING',
            },
      ]

      setState((prev) => ({
        application: record,
        applications: [record, ...prev.applications],
        auditLog: [...newEntries.reverse(), ...prev.auditLog],
      }))

      return record
    },
    [],
  )

  const changeFirstTimePin = useCallback(
    (params: {
      cardNumber: string
      temporaryPin: string
      identityDocumentType: DocumentType
      identityDocumentNumber: string
      newPin: string
    }): { ok: true } | { ok: false; field?: string; message: string } => {
      const cleanCard = params.cardNumber.replace(/\D/g, '')
      const app =
        state.applications.find((item) => item.card?.cardNumber === cleanCard) ??
        state.application
      if (!app || !app.card) {
        return {
          ok: false,
          message: 'No approved card found. Submit an application first.',
        }
      }

      if (cleanCard !== app.card.cardNumber) {
        return {
          ok: false,
          field: 'cardNumber',
          message: 'Card number does not match the issued card.',
        }
      }

      const expectedCurrentPin = app.card.pinChanged
        ? app.card.activePin
        : app.card.defaultPin
      if (params.temporaryPin !== expectedCurrentPin) {
        return {
          ok: false,
          field: 'temporaryPin',
          message: app.card.pinChanged
            ? 'Current PIN does not match.'
            : 'Default first-time PIN does not match the issued PIN.',
        }
      }

      if (params.identityDocumentType !== app.submission.documentType) {
        return {
          ok: false,
          field: 'identityDocumentType',
          message: 'Identity document type does not match your application.',
        }
      }

      if (
        params.identityDocumentNumber.trim().toUpperCase() !==
        app.submission.documentNumber.trim().toUpperCase()
      ) {
        return {
          ok: false,
          field: 'identityDocumentNumber',
          message: 'Identity document number does not match your application.',
        }
      }

      if (params.newPin === expectedCurrentPin) {
        return {
          ok: false,
          field: 'newPin',
          message: 'New PIN must differ from the current/default PIN.',
        }
      }

      const now = new Date().toISOString()
      const masked = `4532 •••• •••• ${app.card.cardNumber.slice(-4)}`

      setState((prev) => {
        const updateRecord = (
          item: CreditApplicationRecord,
        ): CreditApplicationRecord => {
          if (item.referenceId !== app.referenceId || !item.card) return item
          return {
            ...item,
            card: {
              ...item.card,
              pinChanged: true,
              activePin: params.newPin,
              status: 'ACTIVE',
            },
          }
        }

        const updatedApplications = prev.applications.map(updateRecord)
        const updatedLatest = prev.application
          ? updateRecord(prev.application)
          : null

        return {
          application: updatedLatest,
          applications: updatedApplications,
          auditLog: [
            {
              id: makeRef('AUD'),
              timestamp: now,
              category: 'PIN',
              event: app.card?.pinChanged
                ? 'Card PIN Updated'
                : 'First-Time PIN Changed',
              detail:
                'Validated card number, temporary PIN, identity type & number. Audit entry recorded.',
              maskedCard: masked,
              status: 'SUCCESS',
            },
            ...prev.auditLog,
          ],
        }
      })

      return { ok: true }
    },
    [state.application, state.applications],
  )

  const saveApplicationForLater = useCallback((referenceId: string) => {
    const now = new Date().toISOString()
    setState((prev) => {
      const updateItem = (
        item: CreditApplicationRecord,
      ): CreditApplicationRecord =>
        item.referenceId === referenceId
          ? { ...item, savedForLater: true }
          : item

      return {
        application: prev.application
          ? updateItem(prev.application)
          : null,
        applications: prev.applications.map(updateItem),
        auditLog: [
          {
            id: makeRef('AUD'),
            timestamp: now,
            category: 'APPLICATION',
            event: 'Saved for Later Review',
            detail: `Application ${referenceId} kept on later view for additional document upload.`,
            status: 'INFO',
          },
          ...prev.auditLog,
        ],
      }
    })
  }, [])

  const submitAdditionalDocuments = useCallback(
    (
      referenceId: string,
      doc: { docType: string; fileName: string; referenceNote: string },
    ): CreditApplicationRecord | null => {
      const now = new Date().toISOString()
      let updatedRecord: CreditApplicationRecord | null = null

      setState((prev) => {
        const updateItem = (
          item: CreditApplicationRecord,
        ): CreditApplicationRecord => {
          if (item.referenceId !== referenceId) return item

          const issuedCard: IssuedCard = item.card ?? {
            cardNumber: generateCardNumber(),
            cardType: 'VISA',
            creditLimitUsd: 5000,
            expiry: getExpiryDate(),
            defaultPin: generateDefaultPin(),
            pinChanged: false,
            activePin: '',
            status: 'PENDING_PIN',
            issuedAt: now,
          }

          const nextDoc: AdditionalDocumentRecord = {
            docType: doc.docType,
            fileName: doc.fileName,
            referenceNote: doc.referenceNote,
            uploadedAt: now,
          }

          const nextItem: CreditApplicationRecord = {
            ...item,
            decision: 'APPROVED',
            scoreReason: `${item.scoreReason} · Verified with ${doc.docType}`,
            savedForLater: false,
            additionalDocuments: [
              ...(item.additionalDocuments ?? []),
              nextDoc,
            ],
            card: issuedCard,
          }

          updatedRecord = nextItem
          return nextItem
        }

        const nextApplications = prev.applications.map(updateItem)
        const nextLatest = prev.application
          ? updateItem(prev.application)
          : null

        return {
          application: nextLatest,
          applications: nextApplications,
          auditLog: [
            {
              id: makeRef('AUD'),
              timestamp: now,
              category: 'APPLICATION',
              event: 'Additional Documents Submitted & Approved',
              detail: `Uploaded ${doc.docType} (${doc.fileName}) for ${referenceId}. Starter VISA card issued.`,
              status: 'SUCCESS',
            },
            ...prev.auditLog,
          ],
        }
      })

      return updatedRecord
    },
    [],
  )

  const resetWorkflow = useCallback(() => {
    setState({ application: null, applications: [], auditLog: [] })
  }, [])

  return (
    <BankingContext.Provider
      value={{
        application: state.application,
        applications: state.applications,
        auditLog: state.auditLog,
        submitApplication,
        changeFirstTimePin,
        saveApplicationForLater,
        submitAdditionalDocuments,
        resetWorkflow,
      }}
    >
      {children}
    </BankingContext.Provider>
  )
}

export function useBanking() {
  const ctx = useContext(BankingContext)
  if (!ctx) {
    throw new Error('useBanking must be used within BankingProvider')
  }
  return ctx
}
