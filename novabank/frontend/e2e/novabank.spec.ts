import { expect, test, type Page } from '@playwright/test';

function uniqueDoc(prefix: string): string {
  return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

async function submitApplication(
  page: Page,
  opts: { salary: number; existingCards: number; docNumber: string },
): Promise<string> {
  await page.goto('/apply');

  // Step 1: Personal
  await page.fill('#firstName', 'Alex');
  await page.fill('#lastName', 'Morgan');
  await page.fill('#dateOfBirth', '1992-05-10');
  await page.fill('#phone', '+1 555 201 8899');
  await page.fill('#email', `alex.${opts.docNumber.toLowerCase()}@novabank.test`);
  await page.getByRole('button', { name: /Continue/i }).click();

  // Step 2: Address
  await page.fill('#addressLine1', '100 Harbor Way');
  await page.fill('#city', 'New York');
  await page.fill('#state', 'NY');
  await page.fill('#postalCode', '10001');
  await page.fill('#country', 'USA');
  await page.getByRole('button', { name: /Continue/i }).click();

  // Step 3: Employment
  await page.fill('#employerName', 'FinTech Corp');
  await page.selectOption('#employmentType', 'FULL_TIME');
  await page.fill('#existingCreditCards', String(opts.existingCards));
  await page.fill('#annualSalaryUsd', String(opts.salary));
  await page.getByRole('button', { name: /Continue/i }).click();

  // Step 4: Identity & Review
  await page.selectOption('#identityDocType', 'PASSPORT');
  await page.fill('#identityDocNumber', opts.docNumber);
  await page.getByRole('button', { name: /Submit Application/i }).click();

  const idLocator = page.getByTestId('submitted-application-id');
  await expect(idLocator).toBeVisible();
  return (await idLocator.textContent())!.trim();
}

async function checkStatusAndWaitForDecision(
  page: Page,
  applicationId: string,
  docNumber: string,
  expectedStatusText: string,
) {
  await page.goto(`/status?applicationId=${applicationId}`);
  await page.fill('#identityDocNumber', docNumber);
  await page.getByRole('button', { name: /Check Status/i }).click();

  await expect(page.getByTestId('application-status-badge')).toHaveText(expectedStatusText, {
    timeout: 20_000,
  });
}

test.describe('NovaBank End-to-End Flows', () => {
  test('score 500 -> PLATINUM approval, one-time reveal, and PIN change', async ({ page }) => {
    const doc = uniqueDoc('PLAT');
    const appId = await submitApplication(page, { salary: 250_000, existingCards: 0, docNumber: doc });

    await checkStatusAndWaitForDecision(page, appId, doc, 'APPROVED');
    await expect(page.getByText(/PLATINUM/)).toBeVisible();
    await expect(page.getByText(/\$40,000/)).toBeVisible();

    await page.getByRole('button', { name: /Reveal Card & First-Time PIN/i }).click();
    await expect(page.getByTestId('revealed-card-panel')).toBeVisible();
    const cardNumber = (await page.getByTestId('revealed-card-number').textContent())!.trim();
    const firstPin = (await page.getByTestId('revealed-first-pin').textContent())!.trim();

    // Complete first login & PIN change
    await page.getByRole('link', { name: /Proceed to First Login/i }).click();
    await page.fill('#cardNumber', cardNumber);
    await page.fill('#firstTimePin', firstPin);
    await page.fill('#identityDocNumber', doc);
    await page.fill('#newPin', '7395');
    await page.fill('#confirmPin', '7395');
    await page.getByRole('button', { name: /Activate Card & Update PIN/i }).click();

    await expect(page.getByText(/Your Card Is Active/i)).toBeVisible();
  });

  test('score 300 -> GOLD (2+ existing cards precedence)', async ({ page }) => {
    const doc = uniqueDoc('GOLD');
    const appId = await submitApplication(page, { salary: 300_000, existingCards: 2, docNumber: doc });

    await checkStatusAndWaitForDecision(page, appId, doc, 'APPROVED');
    await expect(page.getByText(/GOLD/)).toBeVisible();
    await expect(page.getByText(/\$20,000/)).toBeVisible();
  });

  test('score 150 -> VISA (salary 50k..200k inclusive)', async ({ page }) => {
    const doc = uniqueDoc('VISA');
    const appId = await submitApplication(page, { salary: 120_000, existingCards: 1, docNumber: doc });

    await checkStatusAndWaitForDecision(page, appId, doc, 'APPROVED');
    await expect(page.getByText(/VISA/)).toBeVisible();
    await expect(page.getByText(/\$10,000/)).toBeVisible();
  });

  test('score 50 -> DOCUMENTS_REQUIRED', async ({ page }) => {
    const doc = uniqueDoc('DOCS');
    const appId = await submitApplication(page, { salary: 35_000, existingCards: 0, docNumber: doc });

    await checkStatusAndWaitForDecision(page, appId, doc, 'DOCUMENTS REQUIRED');
  });

  test('wrong PIN decrements remaining attempts and locks card after 3 failures', async ({ page }) => {
    const doc = uniqueDoc('LOCK');
    const appId = await submitApplication(page, { salary: 220_000, existingCards: 0, docNumber: doc });
    await checkStatusAndWaitForDecision(page, appId, doc, 'APPROVED');

    await page.getByRole('button', { name: /Reveal Card & First-Time PIN/i }).click();
    const cardNumber = (await page.getByTestId('revealed-card-number').textContent())!.trim();
    const realPin = (await page.getByTestId('revealed-first-pin').textContent())!.trim();
    const wrongPin = realPin === '0102' ? '0203' : '0102';

    await page.goto('/activate');
    await page.fill('#cardNumber', cardNumber);
    await page.fill('#firstTimePin', wrongPin);
    await page.fill('#identityDocNumber', doc);
    await page.fill('#newPin', '7395');
    await page.fill('#confirmPin', '7395');

    await page.getByRole('button', { name: /Activate Card & Update PIN/i }).click();
    await expect(page.getByTestId('pin-error-banner')).toContainText(/Attempts remaining: 2/i);

    await page.getByRole('button', { name: /Activate Card & Update PIN/i }).click();
    await expect(page.getByTestId('pin-error-banner')).toContainText(/Attempts remaining: 1/i);

    await page.getByRole('button', { name: /Activate Card & Update PIN/i }).click();
    await expect(page.getByTestId('pin-error-banner')).toContainText(/locked/i);
  });

  test('blocks duplicate active application for same identity document', async ({ page }) => {
    const doc = uniqueDoc('DUPE');
    await submitApplication(page, { salary: 100_000, existingCards: 0, docNumber: doc });

    await page.goto('/apply');
    await page.fill('#firstName', 'Alex');
    await page.fill('#lastName', 'Morgan');
    await page.fill('#dateOfBirth', '1992-05-10');
    await page.fill('#phone', '+1 555 201 8899');
    await page.fill('#email', 'dupe@novabank.test');
    await page.getByRole('button', { name: /Continue/i }).click();

    await page.fill('#addressLine1', '100 Harbor Way');
    await page.fill('#city', 'New York');
    await page.fill('#state', 'NY');
    await page.fill('#postalCode', '10001');
    await page.fill('#country', 'USA');
    await page.getByRole('button', { name: /Continue/i }).click();

    await page.fill('#employerName', 'FinTech Corp');
    await page.selectOption('#employmentType', 'FULL_TIME');
    await page.fill('#existingCreditCards', '0');
    await page.fill('#annualSalaryUsd', '100000');
    await page.getByRole('button', { name: /Continue/i }).click();

    await page.selectOption('#identityDocType', 'PASSPORT');
    await page.fill('#identityDocNumber', doc);
    await page.getByRole('button', { name: /Submit Application/i }).click();

    await expect(page.getByRole('alert')).toContainText(/active credit card application already exists/i);
  });

  test('shows inline validation errors for invalid input', async ({ page }) => {
    await page.goto('/apply');
    await page.getByRole('button', { name: /Continue/i }).click();
    await expect(page.getByText(/First name is required/i)).toBeVisible();
    await expect(page.getByText(/Last name is required/i)).toBeVisible();
    await expect(page.getByText(/Date of birth is required/i)).toBeVisible();
  });
});
