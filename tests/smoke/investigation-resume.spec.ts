import { test, expect } from '@playwright/test';

test('local checkpoint restores selected sibling and a newly compiled representation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status-message')).toHaveText('Ready');
  await page.locator('#action-load-sample').click();
  await expect(page.locator('#status-message')).toContainText('Loaded', { timeout: 15_000 });

  await page.locator('#investigation-notice').fill('A testable pattern');
  await page.locator('#investigation-notice-save').click();
  await expect(page.locator('#investigation-feedback')).toContainText('Notice saved');
  await page.locator('#investigation-question').fill('Does the pattern hold?');
  await page.locator('#investigation-question-save').click();
  await expect(page.locator('#investigation-feedback')).toContainText('Research question saved');
  await page.locator('#investigation-hypothesis').fill('Hypothesis A');
  await page.locator('#investigation-hypothesis-save').click();
  await expect(page.locator('#investigation-feedback')).toContainText('Hypothesis saved');
  const select = page.locator('#investigation-discovery');
  const selectedA = await select.inputValue();
  expect(selectedA).not.toBe('');

  await page.locator('#continuity-save-now').click();
  await expect(page.locator('#continuity-feedback')).toContainText('Investigation saved locally');
  await page.locator('#continuity-checkpoint').click();
  await expect(page.locator('#continuity-feedback')).toContainText('Checkpoint created');

  await page.locator('#investigation-question').fill('Does the pattern hold?');
  await page.locator('#investigation-question-save').click();
  await expect(page.locator('#investigation-feedback')).toContainText('Research question saved');
  await expect(select).not.toHaveValue(selectedA);
  await page.locator('#investigation-hypothesis').fill('Hypothesis B');
  await page.locator('#investigation-hypothesis-save').click();
  await expect(page.locator('#investigation-evidence')).toContainText('Hypothesis B');

  await page.locator('#action-load-sample').click();
  await expect(page.locator('#status-message')).toContainText('Loaded', { timeout: 15_000 });
  await page.locator('#continuity-restore-checkpoint').click();
  await expect(page.locator('#continuity-feedback')).toContainText('Checkpoint restored', { timeout: 20_000 });
  await expect(select).toHaveValue(selectedA);
  await expect(page.locator('#investigation-evidence')).toContainText('Hypothesis A');
  await expect(page.locator('#investigation-evidence')).not.toContainText('Hypothesis B');

  const review = page.locator('#desktop-review-recovery-rail');
  await review.locator('summary').click();
  await expect(review).toHaveAttribute('open', '');
  await page.locator('#review-direct-compile').click();
  await expect(page.locator('#review-direct-action-state'))
    .toContainText('Governed direct compilation ready', { timeout: 20_000 });
});
