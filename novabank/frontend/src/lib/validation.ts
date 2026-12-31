import { z } from 'zod';

export const NAME_REGEX =
  /^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF][A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF\s'-]{1,59}$/;
export const PHONE_E164_REGEX = /^\+[1-9]\d{6,14}$/;
export const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;

export function isAtLeast18(dob: string): boolean {
  const birth = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 18;
}

export function validateIdentityDocument(docType: string, docNumber: string): boolean {
  const val = docNumber.trim().toUpperCase();
  switch (docType) {
    case 'SSN':
      return /^(\d{3}-\d{2}-\d{4}|\d{9})$/.test(val);
    case 'PASSPORT':
      return /^[A-Z0-9]{6,9}$/.test(val);
    case 'DRIVERS_LICENSE':
    case 'DRIVER_LICENSE':
      return /^[A-Z0-9-]{5,20}$/.test(val);
    case 'NATIONAL_ID':
      return /^[A-Z0-9-]{6,20}$/.test(val);
    default:
      return false;
  }
}

export function identityDocHint(docType: string): string {
  switch (docType) {
    case 'SSN':
      return 'SSN must be 9 digits or XXX-XX-XXXX';
    case 'PASSPORT':
      return 'Passport must be 6-9 uppercase letters/digits';
    case 'DRIVERS_LICENSE':
    case 'DRIVER_LICENSE':
      return 'Driver license must be 5-20 letters, digits, or hyphens';
    case 'NATIONAL_ID':
      return 'National ID must be 6-20 letters, digits, or hyphens';
    default:
      return 'Enter a valid identity document number';
  }
}

const normalizedPhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ''))
  .refine((v) => PHONE_E164_REGEX.test(v), 'Enter a valid international phone number (e.g. +14155552671)');

export const signupSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, 'First name must be 2-60 characters')
      .max(60, 'First name must be 2-60 characters')
      .regex(NAME_REGEX, 'Letters, spaces, apostrophes, and hyphens only'),
    lastName: z
      .string()
      .trim()
      .min(2, 'Last name must be 2-60 characters')
      .max(60, 'Last name must be 2-60 characters')
      .regex(NAME_REGEX, 'Letters, spaces, apostrophes, and hyphens only'),
    email: z.string().trim().email('Enter a valid email address').max(180),
    phone: normalizedPhoneSchema,
    dateOfBirth: z
      .string()
      .min(1, 'Date of birth is required')
      .refine(isAtLeast18, 'You must be 18 years or older'),
    password: z
      .string()
      .min(8, 'Password must be 8-64 characters')
      .max(64, 'Password must be 8-64 characters')
      .regex(PASSWORD_REGEX, 'Must include uppercase, lowercase, digit, and symbol'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export type SignupFormValues = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Reset token is required'),
    newPassword: z
      .string()
      .min(8, 'Password must be 8-64 characters')
      .max(64)
      .regex(PASSWORD_REGEX, 'Must include uppercase, lowercase, digit, and symbol'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'Password must be 8-64 characters')
      .max(64)
      .regex(PASSWORD_REGEX, 'Must include uppercase, lowercase, digit, and symbol'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const applicationSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, 'First name must be 2-60 characters')
      .max(60)
      .regex(NAME_REGEX, 'Letters, spaces, apostrophes, and hyphens only'),
    lastName: z
      .string()
      .trim()
      .min(2, 'Last name must be 2-60 characters')
      .max(60)
      .regex(NAME_REGEX, 'Letters, spaces, apostrophes, and hyphens only'),
    dateOfBirth: z
      .string()
      .min(1, 'Date of birth is required')
      .refine(isAtLeast18, 'Applicant must be at least 18 years old'),
    email: z.string().trim().email('Enter a valid email address'),
    phone: normalizedPhoneSchema,
    addressLine1: z.string().trim().min(1, 'Address line 1 is required').max(180),
    addressLine2: z.string().trim().max(180).optional(),
    city: z.string().trim().min(1, 'City is required').max(100),
    state: z.string().trim().min(1, 'State is required').max(100),
    postalCode: z.string().trim().min(1, 'Postal code is required').max(30),
    country: z.string().trim().min(1, 'Country is required').max(80),
    employerName: z.string().trim().min(1, 'Employer name is required').max(150),
    employmentType: z.enum([
      'FULL_TIME',
      'PART_TIME',
      'SELF_EMPLOYED',
      'CONTRACT',
      'RETIRED',
      'UNEMPLOYED',
    ]),
    annualSalaryUsd: z.coerce
      .number({ invalid_type_error: 'Enter a valid salary' })
      .positive('Annual salary must be a positive number'),
    existingCreditCards: z.coerce
      .number({ invalid_type_error: 'Enter a valid number' })
      .int('Must be a whole number')
      .min(0, 'Must be zero or greater')
      .max(50, 'Maximum allowed value is 50'),
    identityDocType: z.enum(['SSN', 'PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE']),
    identityDocNumber: z
      .string()
      .trim()
      .min(5, 'Identity document number must be at least 5 characters')
      .max(40),
    preferredCardTier: z.enum(['VISA', 'GOLD', 'PLATINUM']).default('VISA'),
  })
  .superRefine((data, ctx) => {
    if (!validateIdentityDocument(data.identityDocType, data.identityDocNumber)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['identityDocNumber'],
        message: identityDocHint(data.identityDocType),
      });
    }
  });

export type ApplicationFormValues = z.infer<typeof applicationSchema>;

export const statusLookupSchema = z.object({
  applicationId: z.string().trim().uuid('Enter a valid application ID (UUID format)'),
  identityDocNumber: z.string().trim().min(5, 'Enter your identity document number'),
});

export type StatusLookupValues = z.infer<typeof statusLookupSchema>;

export function isRepeatedPin(pin: string): boolean {
  return /^\d{4}$/.test(pin) && new Set(pin.split('')).size === 1;
}

export function isSequentialPin(pin: string): boolean {
  if (!/^\d{4}$/.test(pin)) return false;
  let asc = true;
  let desc = true;
  for (let i = 1; i < pin.length; i += 1) {
    const diff = pin.charCodeAt(i) - pin.charCodeAt(i - 1);
    if (diff !== 1) asc = false;
    if (diff !== -1) desc = false;
  }
  return asc || desc;
}

export const pinChangeSchema = z
  .object({
    cardNumber: z
      .string()
      .transform((v) => v.replace(/[\s-]+/g, ''))
      .refine((v) => /^\d{13,19}$/.test(v), 'Enter a valid card number'),
    firstTimePin: z.string().regex(/^\d{4}$/, 'First-time PIN must be 4 digits'),
    identityDocNumber: z.string().trim().min(5, 'Identity document number is required'),
    newPin: z
      .string()
      .regex(/^\d{4}$/, 'New PIN must be exactly 4 digits')
      .refine((v) => !isRepeatedPin(v), 'New PIN cannot be repeated digits (e.g., 1111)')
      .refine((v) => !isSequentialPin(v), 'New PIN cannot be sequential (e.g., 1234 or 9876)'),
    confirmPin: z.string().regex(/^\d{4}$/, 'Confirm PIN must be exactly 4 digits'),
  })
  .refine((data) => data.newPin !== data.firstTimePin, {
    path: ['newPin'],
    message: 'New PIN must differ from the first-time PIN',
  })
  .refine((data) => data.newPin === data.confirmPin, {
    path: ['confirmPin'],
    message: 'PIN confirmation does not match',
  });

export type PinChangeFormValues = z.infer<typeof pinChangeSchema>;

export function formatCardDisplay(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}
