import { describe, expect, it } from 'vitest';
import {
  applicationSchema,
  isRepeatedPin,
  isSequentialPin,
  pinChangeSchema,
} from '../lib/validation';

describe('validation schemas', () => {
  it('accepts a valid credit card application', () => {
    const result = applicationSchema.safeParse({
      firstName: 'Alex',
      lastName: 'Morgan',
      dateOfBirth: '1992-05-10',
      email: 'alex@novabank.test',
      phone: '+1 555 201 8899',
      addressLine1: '100 Harbor Way',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'USA',
      employerName: 'Acme Corp',
      employmentType: 'FULL_TIME',
      annualSalaryUsd: 240000,
      existingCreditCards: 1,
      identityDocType: 'PASSPORT',
      identityDocNumber: 'P98765432',
    });
    expect(result.success).toBe(true);
  });

  it('rejects applicants under 18 years old', () => {
    const now = new Date();
    const underage = `${now.getFullYear() - 16}-01-01`;
    const result = applicationSchema.safeParse({
      firstName: 'Sam',
      lastName: 'Lee',
      dateOfBirth: underage,
      email: 'sam@novabank.test',
      phone: '+1 555 201 8899',
      addressLine1: '100 Harbor Way',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'USA',
      employerName: 'Acme Corp',
      employmentType: 'FULL_TIME',
      annualSalaryUsd: 60000,
      existingCreditCards: 0,
      identityDocType: 'PASSPORT',
      identityDocNumber: 'P98765432',
    });
    expect(result.success).toBe(false);
  });

  it('detects repeated and sequential PINs', () => {
    expect(isRepeatedPin('1111')).toBe(true);
    expect(isRepeatedPin('1212')).toBe(false);
    expect(isSequentialPin('1234')).toBe(true);
    expect(isSequentialPin('9876')).toBe(true);
    expect(isSequentialPin('7395')).toBe(false);
  });

  it('rejects invalid new PIN patterns and accepts valid ones', () => {
    const base = {
      cardNumber: '4539 1234 5678 9012',
      firstTimePin: '4829',
      identityDocNumber: 'P98765432',
    };

    expect(pinChangeSchema.safeParse({ ...base, newPin: '4829', confirmPin: '4829' }).success).toBe(false);
    expect(pinChangeSchema.safeParse({ ...base, newPin: '2222', confirmPin: '2222' }).success).toBe(false);
    expect(pinChangeSchema.safeParse({ ...base, newPin: '1234', confirmPin: '1234' }).success).toBe(false);
    expect(pinChangeSchema.safeParse({ ...base, newPin: '7395', confirmPin: '7396' }).success).toBe(false);
    expect(pinChangeSchema.safeParse({ ...base, newPin: '7395', confirmPin: '7395' }).success).toBe(true);
  });
});
