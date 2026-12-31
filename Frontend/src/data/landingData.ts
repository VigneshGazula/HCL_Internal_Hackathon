export interface NavLinkItem {
  label: string
  href: string
}

export type CardTierId = 'platinum' | 'gold' | 'visa'

export interface CreditCardTier {
  id: CardTierId
  name: string
  displayLabel: string
  creditLimit: string
  scoreCategory: number
  salaryCondition: string
  existingCardsCondition: string
  conditionNote: string
  description: string
  highlights: string[]
  maskedNumber: string
  cardholderPlaceholder: string
  networkLabel: string
}

export interface BenefitItem {
  id: string
  title: string
  description: string
  icon: 'file-text' | 'gauge' | 'shield-check' | 'key-round'
}

export interface WorkflowStep {
  number: string
  id: 'apply' | 'evaluate' | 'decide' | 'activate'
  shortTitle: string
  title: string
  summary: string
  icon: 'clipboard-list' | 'gauge' | 'badge-check' | 'key-round'
  acceptance: string
}

export interface ScoreRule {
  score: number
  condition: string
  outcome: string
  limit: string
  tier: 'Platinum' | 'Gold' | 'Visa' | 'Review'
}

export interface ApplicationStatusItem {
  id: 'approved' | 'rejected' | 'additional-docs'
  title: string
  description: string
  tone: 'success' | 'danger' | 'warning'
}

export interface SecurityControl {
  id: string
  step: string
  label: string
  detail: string
}

export interface FaqItem {
  id: string
  question: string
  answer: string
}

export const NAV_LINKS: NavLinkItem[] = [
  { label: 'Home', href: '#home' },
  { label: 'Credit Cards', href: '#credit-cards' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Benefits', href: '#benefits' },
  { label: 'FAQs', href: '#faqs' },
]

export const CREDIT_CARD_TIERS: CreditCardTier[] = [
  {
    id: 'platinum',
    name: 'PLATINUM',
    displayLabel: 'Zenith Platinum',
    creditLimit: '40,000 USD',
    scoreCategory: 500,
    salaryCondition: 'Greater than 200,000 USD',
    existingCardsCondition: '0–1 existing cards',
    conditionNote:
      'Applies when no existing score is found. Holding 2+ cards evaluates to Score 300 (Gold) first.',
    description: 'Assigned to approved applicants evaluated at score 500.',
    highlights: [
      'Credit limit: 40,000 USD (illustrative)',
      'Evaluated credit score: 500',
      'Card number & default first-time PIN generated on approval',
      'Activate online via identity check & PIN change',
    ],
    maskedNumber: '4532  ••••  ••••  9041',
    cardholderPlaceholder: 'ZENITH PLATINUM',
    networkLabel: 'PLATINUM',
  },
  {
    id: 'gold',
    name: 'GOLD',
    displayLabel: 'Zenith Gold',
    creditLimit: '20,000 USD',
    scoreCategory: 300,
    salaryCondition: 'Any salary band',
    existingCardsCondition: '2 or more credit cards',
    conditionNote:
      'Applies when no existing score is found and the customer already holds 2 or more credit cards.',
    description: 'Assigned to approved applicants evaluated at score 300.',
    highlights: [
      'Credit limit: 20,000 USD (illustrative)',
      'Evaluated credit score: 300',
      'Card number & default first-time PIN generated on approval',
      'Activate online via identity check & PIN change',
    ],
    maskedNumber: '4532  ••••  ••••  6318',
    cardholderPlaceholder: 'ZENITH GOLD',
    networkLabel: 'GOLD',
  },
  {
    id: 'visa',
    name: 'VISA',
    displayLabel: 'Zenith Visa',
    creditLimit: '10,000 USD',
    scoreCategory: 150,
    salaryCondition: '50,000 to 200,000 USD',
    existingCardsCondition: '0–1 existing cards',
    conditionNote:
      'Applies when no existing score is found. Salaries below 50,000 USD evaluate to Score 50 (Additional documents required).',
    description: 'Assigned to approved applicants evaluated at score 150.',
    highlights: [
      'Credit limit: 10,000 USD (illustrative)',
      'Evaluated credit score: 150',
      'Card number & default first-time PIN generated on approval',
      'Activate online via identity check & PIN change',
    ],
    maskedNumber: '4532  ••••  ••••  2754',
    cardholderPlaceholder: 'ZENITH VISA',
    networkLabel: 'VISA',
  },
]

export const BENEFITS: BenefitItem[] = [
  {
    id: 'simple-application',
    title: 'Minimal Digital Application',
    description: 'Apply online using only basic, employment, and ID details.',
    icon: 'file-text',
  },
  {
    id: 'score-evaluation',
    title: 'Automated Credit Rating',
    description: 'Checks existing scores first or calculates one from clear rules.',
    icon: 'gauge',
  },
  {
    id: 'transparent-decisions',
    title: 'Clear Application Decisions',
    description: 'Instant clarity on card approval, rejection, or extra docs.',
    icon: 'shield-check',
  },
  {
    id: 'pin-activation',
    title: 'Audited First-Time PIN Setup',
    description: 'Replace your default PIN online with full audit trail logging.',
    icon: 'key-round',
  },
]

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    number: '01',
    id: 'apply',
    shortTitle: 'Apply',
    title: 'Flow 1: Apply for a New Credit Card',
    summary:
      'Submit a credit card application with the minimal required customer, employment, and identity information.',
    icon: 'clipboard-list',
    acceptance:
      'On valid submission, the system automatically triggers a credit rating check for the customer.',
  },
  {
    number: '02',
    id: 'evaluate',
    shortTitle: 'Credit Rating',
    title: 'Flow 2: Customer Credit Rating',
    summary:
      'Returns an existing numeric credit score if available. Otherwise calculates one from existing credit card count and annual salary.',
    icon: 'gauge',
    acceptance:
      'Acceptance: updates the customer credit score after validating customer information. (Demo rules only.)',
  },
  {
    number: '03',
    id: 'decide',
    shortTitle: 'Decision',
    title: 'Flow 3: Approve or Activate Credit Card',
    summary:
      'Approves a Platinum, Gold, or Visa card, rejects the application, or requests additional documents based on the calculated score.',
    icon: 'badge-check',
    acceptance:
      'Acceptance: generates a card number and default first-time PIN for approved customers. Physical delivery & post-doc workflows are out of scope.',
  },
  {
    number: '04',
    id: 'activate',
    shortTitle: 'PIN Setup',
    title: 'Flow 4: First-Time Login & PIN Change',
    summary:
      'New customers replace the default first-time PIN online after validating their issued card number and identity document ID.',
    icon: 'key-round',
    acceptance:
      'Acceptance: on valid submission, updates the PIN and creates an audit entry.',
  },
]

export const APPLY_FIELDS = [
  { label: 'Basic user information', detail: 'Applicant profile & contact details' },
  { label: 'Employment information', detail: 'Employment status & annual salary (USD)' },
  { label: 'Identity document type', detail: 'Selected government ID category' },
  { label: 'Identity document number', detail: 'Document ID reused during PIN setup' },
]

/* Exact order & wording from the Hackathon Problem Statement (Flow 2 & 3) */
export const SCORE_RULES: ScoreRule[] = [
  {
    score: 300,
    condition: 'Already holds 2 or more credit cards',
    outcome: 'Gold card',
    limit: '20,000 USD',
    tier: 'Gold',
  },
  {
    score: 500,
    condition: 'Annual salary greater than 200,000 USD',
    outcome: 'Platinum card',
    limit: '40,000 USD',
    tier: 'Platinum',
  },
  {
    score: 150,
    condition: 'Annual salary between 50,000 and 200,000 USD',
    outcome: 'Visa card',
    limit: '10,000 USD',
    tier: 'Visa',
  },
  {
    score: 50,
    condition: 'Annual salary below 50,000 USD',
    outcome: 'Request additional documents',
    limit: 'N/A',
    tier: 'Review',
  },
]

export const APPLICATION_STATUSES: ApplicationStatusItem[] = [
  {
    id: 'approved',
    title: 'Approved',
    description:
      'Card type & limit assigned (500 → Platinum 40k, 300 → Gold 20k, 150 → Visa 10k). Generates card number & first-time PIN.',
    tone: 'success',
  },
  {
    id: 'rejected',
    title: 'Rejected',
    description: 'Application decision communicated directly in the portal.',
    tone: 'danger',
  },
  {
    id: 'additional-docs',
    title: 'Additional Documents Required',
    description:
      'Triggered at score 50 (limit: N/A). Workflow after requesting extra documents is out of hackathon scope.',
    tone: 'warning',
  },
]

/* Exact 5 bullets from Flow 4 of the Hackathon Problem Statement */
export const SECURITY_CONTROLS: SecurityControl[] = [
  {
    id: 'card-number',
    step: '01',
    label: 'Credit card number',
    detail: 'Enter the card number generated upon approval.',
  },
  {
    id: 'first-pin',
    step: '02',
    label: 'First-time PIN',
    detail: 'Enter the default temporary PIN issued with the card.',
  },
  {
    id: 'doc-id',
    step: '03',
    label: 'Identity document ID',
    detail: 'Match the exact document ID submitted during application.',
  },
  {
    id: 'new-pin',
    step: '04',
    label: 'New PIN & confirmation PIN',
    detail: 'Provide your new PIN and confirm it matches.',
  },
  {
    id: 'audit-entry',
    step: '05',
    label: 'Audit trail entry',
    detail: 'On valid submission, updates the PIN and records an audit entry.',
  },
]

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-apply',
    question: 'How do I apply for a credit card?',
    answer:
      'Submit a new application with basic user information, employment information, identity document type, and identity document number. Valid submissions automatically trigger a credit rating check.',
  },
  {
    id: 'faq-score',
    question: 'How is my credit score calculated?',
    answer:
      'The credit rating service returns an existing numeric score if available. Otherwise it calculates a score from existing card count and annual salary: 300 if you already hold 2 or more credit cards, 500 for salary above 200,000 USD, 150 for salary between 50,000 and 200,000 USD, and 50 for salary below 50,000 USD.',
  },
  {
    id: 'faq-after-submit',
    question: 'What happens after I submit my application?',
    answer:
      'Your customer credit score is updated after validation, and the system determines whether to approve a card (generating a card number and default first-time PIN), reject the application, or request additional documents.',
  },
  {
    id: 'faq-additional-docs',
    question: 'What happens if additional documents are requested?',
    answer:
      'A credit score of 50 results in a Request Additional Documents decision (limit N/A). Physical card/PIN delivery and follow-up workflows after requesting additional documents are out of scope for this hackathon demo.',
  },
  {
    id: 'faq-card-category',
    question: 'How is my card category determined?',
    answer:
      'Card allocation follows your evaluated score: 500 → Platinum (40,000 USD), 300 → Gold (20,000 USD), and 150 → Visa (10,000 USD). Customers cannot manually choose or guarantee a category.',
  },
  {
    id: 'faq-activate',
    question: 'How do I activate my credit card and set my PIN?',
    answer:
      'Approved customers receive a generated card number and default first-time PIN. Use the First-Time Login & PIN Change flow with your card number, first-time PIN, identity document ID, new PIN, and confirmation PIN.',
  },
  {
    id: 'faq-pin-change',
    question: 'Are PIN changes tracked?',
    answer:
      'Yes. On valid submission of a first-time PIN change, the system updates the PIN and creates an audit entry for traceability.',
  },
]
